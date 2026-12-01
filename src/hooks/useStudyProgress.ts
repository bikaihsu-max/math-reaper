import { useState, useEffect, useCallback } from 'react';
import { ConceptUserRecord, MasteryLevel, StudyStore } from '../types';

const STORAGE_KEY = 'math_reaper_study_store_v1';

const DEFAULT_RECORD: ConceptUserRecord = {
  starred: false,
  mastery: 'new',
  wrongCount: 0,
  correctCount: 0,
  note: ''
};

const DEFAULT_STORE: StudyStore = {
  records: {},
  theme: 'dark',
  totalQuizAnswered: 0,
  totalQuizCorrect: 0
};

function loadStore(): StudyStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STORE;
    const parsed = JSON.parse(raw) as Partial<StudyStore>;
    return {
      records: parsed.records ?? {},
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      totalQuizAnswered: parsed.totalQuizAnswered ?? 0,
      totalQuizCorrect: parsed.totalQuizCorrect ?? 0
    };
  } catch {
    return DEFAULT_STORE;
  }
}

export function useStudyProgress() {
  const [store, setStore] = useState<StudyStore>(loadStore);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      // 忽略瀏覽器隱私模式配額錯誤
    }
    document.documentElement.setAttribute('data-theme', store.theme);
  }, [store]);

  const getRecord = useCallback(
    (id: string): ConceptUserRecord => store.records[id] ?? DEFAULT_RECORD,
    [store.records]
  );

  const toggleStar = useCallback((id: string) => {
    setStore((prev) => {
      const curr = prev.records[id] ?? DEFAULT_RECORD;
      return {
        ...prev,
        records: {
          ...prev.records,
          [id]: { ...curr, starred: !curr.starred }
        }
      };
    });
  }, []);

  const setMastery = useCallback((id: string, mastery: MasteryLevel) => {
    setStore((prev) => {
      const curr = prev.records[id] ?? DEFAULT_RECORD;
      return {
        ...prev,
        records: {
          ...prev.records,
          [id]: { ...curr, mastery, lastReviewed: new Date().toISOString() }
        }
      };
    });
  }, []);

  const cycleMastery = useCallback((id: string) => {
    setStore((prev) => {
      const curr = prev.records[id] ?? DEFAULT_RECORD;
      const next: MasteryLevel =
        curr.mastery === 'new' ? 'learning' : curr.mastery === 'learning' ? 'mastered' : 'new';
      return {
        ...prev,
        records: {
          ...prev.records,
          [id]: { ...curr, mastery: next, lastReviewed: new Date().toISOString() }
        }
      };
    });
  }, []);

  const saveNote = useCallback((id: string, note: string) => {
    setStore((prev) => {
      const curr = prev.records[id] ?? DEFAULT_RECORD;
      return {
        ...prev,
        records: {
          ...prev.records,
          [id]: { ...curr, note }
        }
      };
    });
  }, []);

  const recordQuizResult = useCallback((id: string, isCorrect: boolean) => {
    setStore((prev) => {
      const curr = prev.records[id] ?? DEFAULT_RECORD;
      const nextMastery: MasteryLevel = isCorrect
        ? curr.mastery === 'new'
          ? 'mastered'
          : curr.mastery === 'learning' && curr.correctCount + 1 >= 2
            ? 'mastered'
            : curr.mastery
        : 'learning';

      return {
        ...prev,
        totalQuizAnswered: prev.totalQuizAnswered + 1,
        totalQuizCorrect: prev.totalQuizCorrect + (isCorrect ? 1 : 0),
        records: {
          ...prev.records,
          [id]: {
            ...curr,
            mastery: nextMastery,
            wrongCount: curr.wrongCount + (isCorrect ? 0 : 1),
            correctCount: curr.correctCount + (isCorrect ? 1 : 0),
            lastReviewed: new Date().toISOString()
          }
        }
      };
    });
  }, []);

  const toggleTheme = useCallback(() => {
    setStore((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark'
    }));
  }, []);

  const resetProgress = useCallback(() => {
    setStore((prev) => ({
      ...DEFAULT_STORE,
      theme: prev.theme
    }));
  }, []);

  const exportProgressJson = useCallback((): string => {
    return JSON.stringify(
      {
        app: 'math-reaper',
        schemaVersion: 1,
        exportedAt: new Date().toISOString(),
        data: store
      },
      null,
      2
    );
  }, [store]);

  const importProgressJson = useCallback((rawText: string): { ok: boolean; message: string } => {
    try {
      const parsed = JSON.parse(rawText) as { data?: Partial<StudyStore> } & Partial<StudyStore>;
      const payload: Partial<StudyStore> = parsed.data ?? parsed;
      if (!payload || typeof payload.records !== 'object' || payload.records === null) {
        return { ok: false, message: '備份檔格式不正確（找不到 records 欄位）。' };
      }
      setStore((prev) => ({
        records: payload.records ?? {},
        theme: payload.theme === 'light' || payload.theme === 'dark' ? payload.theme : prev.theme,
        totalQuizAnswered: typeof payload.totalQuizAnswered === 'number' ? payload.totalQuizAnswered : 0,
        totalQuizCorrect: typeof payload.totalQuizCorrect === 'number' ? payload.totalQuizCorrect : 0
      }));
      return {
        ok: true,
        message: `成功還原 ${Object.keys(payload.records).length} 筆學習進度與筆記！`
      };
    } catch {
      return { ok: false, message: '無法解析 JSON 檔案，請確認是否為本 App 匯出的備份檔。' };
    }
  }, []);

  return {
    store,
    getRecord,
    toggleStar,
    setMastery,
    cycleMastery,
    saveNote,
    recordQuizResult,
    toggleTheme,
    resetProgress,
    exportProgressJson,
    importProgressJson
  };
}
