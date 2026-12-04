import { useCallback, useRef, useState } from 'react';
import { BookGlobalStatsDoc, ReadyBookId } from '../types';
import { isFirebaseConfigured } from '../firebase/config';
import { fetchBookGlobalStats } from '../firebase/cloudService';

/**
 * 依冊別按需讀取全體匿名答對率（內部含 24 小時 localStorage 快取＋去重防重複打 API）
 */
export function useGlobalBookStats() {
  const [statsByBook, setStatsByBook] = useState<Partial<Record<ReadyBookId, BookGlobalStatsDoc>>>(
    {}
  );
  const inFlightRef = useRef<Set<ReadyBookId>>(new Set());
  const loadedRef = useRef<Set<ReadyBookId>>(new Set());

  const ensureBooksLoaded = useCallback((bookIds: ReadyBookId[], forceRefresh = false) => {
    if (!isFirebaseConfigured) return;

    const uniqueIds = Array.from(new Set(bookIds));
    for (const bookId of uniqueIds) {
      if (!forceRefresh && (loadedRef.current.has(bookId) || inFlightRef.current.has(bookId))) {
        continue;
      }
      inFlightRef.current.add(bookId);
      fetchBookGlobalStats(bookId, forceRefresh)
        .then((docData) => {
          loadedRef.current.add(bookId);
          if (docData) {
            setStatsByBook((prev) => ({ ...prev, [bookId]: docData }));
          }
        })
        .finally(() => {
          inFlightRef.current.delete(bookId);
        });
    }
  }, []);

  const getBookStats = useCallback(
    (bookId: ReadyBookId): BookGlobalStatsDoc | null => statsByBook[bookId] ?? null,
    [statsByBook]
  );

  return {
    statsByBook,
    ensureBooksLoaded,
    getBookStats
  };
}
