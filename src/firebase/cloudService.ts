import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  query,
  setDoc,
  where,
  writeBatch
} from 'firebase/firestore';
import {
  BookGlobalStatsDoc,
  ClassStatsDoc,
  QuizAnswerBatchItem,
  ReadyBookId,
  RosterClassMeta,
  RosterEntry,
  StudyStore,
  UserCloudProfile
} from '../types';
import { getFirebaseDb, isTeacherEmail } from './config';
import {
  AVATAR_EMOJIS,
  buildDefaultNickname,
  buildLeaderboardDoc,
  computeNextStreak,
  countMasteredConcepts,
  DEFAULT_COMPETITIVE_META,
  DEFAULT_MODERATION_META,
  getIsoWeekKey,
  getLocalDateKey,
  mergeStudyStores,
  normalizeEmail,
  ParsedRosterRow
} from './helpers';

const GLOBAL_STATS_CACHE_PREFIX = 'math_reaper_global_stats_cache_v1_';
const GLOBAL_STATS_TTL_MS = 24 * 60 * 60 * 1000; // 24 小時本機快取，大幅節省 Spark 讀取額度

interface CachedBookStats {
  fetchedAt: number;
  data: BookGlobalStatsDoc;
}

/** 登入後讀取個人名冊歸班、雲端檔案與學習紀錄，並與本機進度無損合併 */
export async function syncUserProfileOnSignIn(
  user: User,
  localStore: StudyStore
): Promise<{ profile: UserCloudProfile; mergedStore: StudyStore }> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error('Firebase 尚未設定');
  }

  const uid = user.uid;
  const email = normalizeEmail(user.email ?? '');
  const nowIso = new Date().toISOString();
  const currentWeek = getIsoWeekKey();
  const role: 'student' | 'teacher' = isTeacherEmail(email) ? 'teacher' : 'student';

  const userRef = doc(db, 'users', uid);
  const progressRef = doc(db, 'users', uid, 'private', 'study_store');
  const rosterRef = email ? doc(db, 'roster', email) : null;

  // 平行讀取雲端資料（最多 3 次讀取）
  const [userSnap, progressSnap, rosterSnap] = await Promise.all([
    getDoc(userRef),
    getDoc(progressRef),
    rosterRef ? getDoc(rosterRef).catch(() => null) : Promise.resolve(null)
  ]);

  const existingProfile = userSnap.exists() ? (userSnap.data() as Partial<UserCloudProfile>) : null;
  const remoteStore = progressSnap.exists()
    ? (progressSnap.data() as Partial<StudyStore>)
    : null;
  const rosterData =
    rosterSnap && rosterSnap.exists() ? (rosterSnap.data() as Partial<RosterEntry>) : null;

  const mergedStore = mergeStudyStores(localStore, remoteStore);
  const masteredCount = countMasteredConcepts(mergedStore.records);

  const prevStats = existingProfile?.stats;
  const sameWeek = prevStats?.weekKey === currentWeek;

  const nextProfile: UserCloudProfile = {
    uid,
    email,
    displayName: user.displayName ?? existingProfile?.displayName ?? '',
    nickname: existingProfile?.nickname?.trim() || buildDefaultNickname(uid),
    avatarEmoji: existingProfile?.avatarEmoji || AVATAR_EMOJIS[0],
    showOnLeaderboard: Boolean(existingProfile?.showOnLeaderboard ?? false),
    classId: rosterData?.classId ?? existingProfile?.classId ?? null,
    seatNo: rosterData?.seatNo ?? existingProfile?.seatNo ?? null,
    academicYear: rosterData?.academicYear ?? existingProfile?.academicYear ?? null,
    role,
    stats: {
      totalQuizAnswered: Math.max(
        mergedStore.totalQuizAnswered,
        prevStats?.totalQuizAnswered ?? 0
      ),
      totalQuizCorrect: Math.max(
        mergedStore.totalQuizCorrect,
        prevStats?.totalQuizCorrect ?? 0
      ),
      masteredCount,
      maxCombo: Math.max(mergedStore.maxCombo ?? 0, prevStats?.maxCombo ?? 0),
      weeklyCorrect: sameWeek ? (prevStats?.weeklyCorrect ?? 0) : 0,
      weeklyAnswered: sameWeek ? (prevStats?.weeklyAnswered ?? 0) : 0,
      weekKey: currentWeek,
      streakDays: prevStats?.streakDays ?? 0,
      lastStudyDate: prevStats?.lastStudyDate ?? null
    },
    competitive: {
      ...DEFAULT_COMPETITIVE_META,
      ...(existingProfile?.competitive ?? {})
    },
    moderation: {
      ...DEFAULT_MODERATION_META,
      ...(existingProfile?.moderation ?? {})
    },
    progressUpdatedAt: nowIso,
    createdAt: existingProfile?.createdAt ?? nowIso,
    updatedAt: nowIso
  };

  const batch = writeBatch(db);
  batch.set(userRef, nextProfile, { merge: true });
  batch.set(progressRef, mergedStore, { merge: true });
  batch.set(doc(db, 'leaderboard_profiles', uid), buildLeaderboardDoc(nextProfile), {
    merge: true
  });
  await batch.commit();

  return { profile: nextProfile, mergedStore };
}

/** 同步個人學習進度與摘要統計至雲端（debounce 呼叫用） */
export async function saveProgressToCloud(
  profile: UserCloudProfile,
  store: StudyStore
): Promise<UserCloudProfile> {
  const db = getFirebaseDb();
  if (!db) return profile;

  const nowIso = new Date().toISOString();
  const currentWeek = getIsoWeekKey();
  const masteredCount = countMasteredConcepts(store.records);
  const sameWeek = profile.stats.weekKey === currentWeek;

  const nextProfile: UserCloudProfile = {
    ...profile,
    stats: {
      ...profile.stats,
      totalQuizAnswered: Math.max(store.totalQuizAnswered, profile.stats.totalQuizAnswered),
      totalQuizCorrect: Math.max(store.totalQuizCorrect, profile.stats.totalQuizCorrect),
      masteredCount,
      maxCombo: Math.max(store.maxCombo ?? 0, profile.stats.maxCombo),
      weeklyCorrect: sameWeek ? profile.stats.weeklyCorrect : 0,
      weeklyAnswered: sameWeek ? profile.stats.weeklyAnswered : 0,
      weekKey: currentWeek
    },
    progressUpdatedAt: nowIso,
    updatedAt: nowIso
  };

  const batch = writeBatch(db);
  batch.set(doc(db, 'users', profile.uid, 'private', 'study_store'), store, { merge: true });
  batch.set(
    doc(db, 'users', profile.uid),
    {
      stats: nextProfile.stats,
      progressUpdatedAt: nowIso,
      updatedAt: nowIso
    },
    { merge: true }
  );
  batch.set(doc(db, 'leaderboard_profiles', profile.uid), buildLeaderboardDoc(nextProfile), {
    merge: true
  });
  await batch.commit();

  return nextProfile;
}

/** 更新個人公開暱稱、頭像與排行榜意願（F11 預留欄位） */
export async function updateUserPreferences(
  profile: UserCloudProfile,
  updates: {
    nickname: string;
    avatarEmoji: string;
    showOnLeaderboard: boolean;
  }
): Promise<UserCloudProfile> {
  const db = getFirebaseDb();
  if (!db) return profile;

  const cleanNickname = updates.nickname.trim().slice(0, 16) || buildDefaultNickname(profile.uid);
  const nowIso = new Date().toISOString();
  const nextProfile: UserCloudProfile = {
    ...profile,
    nickname: profile.moderation.nicknameLocked ? profile.nickname : cleanNickname,
    avatarEmoji: updates.avatarEmoji || profile.avatarEmoji,
    showOnLeaderboard: updates.showOnLeaderboard,
    updatedAt: nowIso
  };

  const batch = writeBatch(db);
  batch.set(
    doc(db, 'users', profile.uid),
    {
      nickname: nextProfile.nickname,
      avatarEmoji: nextProfile.avatarEmoji,
      showOnLeaderboard: nextProfile.showOnLeaderboard,
      updatedAt: nowIso
    },
    { merge: true }
  );
  batch.set(doc(db, 'leaderboard_profiles', profile.uid), buildLeaderboardDoc(nextProfile), {
    merge: true
  });
  await batch.commit();

  return nextProfile;
}

/**
 * 測驗結算批次上報統計（F10 核心省寫入設計）：
 * 1. 依冊別打包成單一原子 increment 寫入 global_stats/{bookId}
 * 2. 若已歸班，打包成單一原子 increment 寫入 class_stats/{classId}
 * 3. 更新個人週榜數據、最高連斬與每日連勝（為 F11 / F07 預先累積數據）
 */
export async function submitQuizBatchStats(
  profile: UserCloudProfile,
  items: QuizAnswerBatchItem[],
  sessionMaxCombo: number,
  latestStore: StudyStore
): Promise<UserCloudProfile> {
  const db = getFirebaseDb();
  if (!db || items.length === 0) return profile;

  const nowIso = new Date().toISOString();
  const currentWeek = getIsoWeekKey();
  const todayKey = getLocalDateKey();

  // 按冊別彙總本場作答增量
  type DeltaMap = Record<
    string,
    {
      totalA: number;
      totalC: number;
      mcqA: number;
      mcqC: number;
      clozeA: number;
      clozeC: number;
      tfA: number;
      tfC: number;
    }
  >;

  const byBook = new Map<ReadyBookId, DeltaMap>();
  const classDeltas: DeltaMap = {};

  let sessionCorrect = 0;

  for (const item of items) {
    if (item.isCorrect) sessionCorrect += 1;

    const ensureBucket = (map: DeltaMap, conceptId: string) => {
      if (!map[conceptId]) {
        map[conceptId] = {
          totalA: 0,
          totalC: 0,
          mcqA: 0,
          mcqC: 0,
          clozeA: 0,
          clozeC: 0,
          tfA: 0,
          tfC: 0
        };
      }
      return map[conceptId];
    };

    const applyItem = (bucket: DeltaMap[string]) => {
      bucket.totalA += 1;
      if (item.isCorrect) bucket.totalC += 1;
      if (item.questionType === 'mcq') {
        bucket.mcqA += 1;
        if (item.isCorrect) bucket.mcqC += 1;
      } else if (item.questionType === 'cloze') {
        bucket.clozeA += 1;
        if (item.isCorrect) bucket.clozeC += 1;
      } else {
        bucket.tfA += 1;
        if (item.isCorrect) bucket.tfC += 1;
      }
    };

    if (!byBook.has(item.bookId)) {
      byBook.set(item.bookId, {});
    }
    applyItem(ensureBucket(byBook.get(item.bookId)!, item.conceptId));

    if (profile.classId) {
      applyItem(ensureBucket(classDeltas, item.conceptId));
    }
  }

  const buildConceptsIncrementPayload = (deltas: DeltaMap) => {
    const conceptsPayload: Record<string, Record<string, ReturnType<typeof increment>>> = {};
    for (const [conceptId, d] of Object.entries(deltas)) {
      const entry: Record<string, ReturnType<typeof increment>> = {};
      if (d.totalA) entry.totalA = increment(d.totalA);
      if (d.totalC) entry.totalC = increment(d.totalC);
      if (d.mcqA) entry.mcqA = increment(d.mcqA);
      if (d.mcqC) entry.mcqC = increment(d.mcqC);
      if (d.clozeA) entry.clozeA = increment(d.clozeA);
      if (d.clozeC) entry.clozeC = increment(d.clozeC);
      if (d.tfA) entry.tfA = increment(d.tfA);
      if (d.tfC) entry.tfC = increment(d.tfC);
      conceptsPayload[conceptId] = entry;
    }
    return conceptsPayload;
  };

  const sameWeek = profile.stats.weekKey === currentWeek;
  const nextStreak = computeNextStreak(
    profile.stats.streakDays,
    profile.stats.lastStudyDate,
    todayKey
  );

  const nextProfile: UserCloudProfile = {
    ...profile,
    stats: {
      totalQuizAnswered: Math.max(
        latestStore.totalQuizAnswered,
        profile.stats.totalQuizAnswered + items.length
      ),
      totalQuizCorrect: Math.max(
        latestStore.totalQuizCorrect,
        profile.stats.totalQuizCorrect + sessionCorrect
      ),
      masteredCount: countMasteredConcepts(latestStore.records),
      maxCombo: Math.max(profile.stats.maxCombo, latestStore.maxCombo ?? 0, sessionMaxCombo),
      weeklyCorrect: (sameWeek ? profile.stats.weeklyCorrect : 0) + sessionCorrect,
      weeklyAnswered: (sameWeek ? profile.stats.weeklyAnswered : 0) + items.length,
      weekKey: currentWeek,
      streakDays: nextStreak.streakDays,
      lastStudyDate: nextStreak.lastStudyDate
    },
    progressUpdatedAt: nowIso,
    updatedAt: nowIso
  };

  const batch = writeBatch(db);

  // 1. 寫入各冊匿名全體彙總
  for (const [bookId, deltas] of byBook.entries()) {
    batch.set(
      doc(db, 'global_stats', bookId),
      {
        bookId,
        updatedAt: nowIso,
        concepts: buildConceptsIncrementPayload(deltas)
      },
      { merge: true }
    );
  }

  // 2. 若已歸班，寫入班級彙總
  if (profile.classId && Object.keys(classDeltas).length > 0) {
    batch.set(
      doc(db, 'class_stats', profile.classId),
      {
        classId: profile.classId,
        totalSubmissions: increment(1),
        updatedAt: nowIso,
        concepts: buildConceptsIncrementPayload(classDeltas)
      },
      { merge: true }
    );
  }

  // 3. 同步更新個人檔案、進度與排行榜摘要
  batch.set(doc(db, 'users', profile.uid, 'private', 'study_store'), latestStore, {
    merge: true
  });
  batch.set(
    doc(db, 'users', profile.uid),
    {
      stats: nextProfile.stats,
      progressUpdatedAt: nowIso,
      updatedAt: nowIso
    },
    { merge: true }
  );
  batch.set(doc(db, 'leaderboard_profiles', profile.uid), buildLeaderboardDoc(nextProfile), {
    merge: true
  });

  await batch.commit();
  return nextProfile;
}

/** 讀取單冊全體匿名答對率（含 24 小時 localStorage 快取） */
export async function fetchBookGlobalStats(
  bookId: ReadyBookId,
  forceRefresh: boolean = false
): Promise<BookGlobalStatsDoc | null> {
  const cacheKey = `${GLOBAL_STATS_CACHE_PREFIX}${bookId}`;

  if (!forceRefresh) {
    try {
      const cachedRaw = localStorage.getItem(cacheKey);
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw) as CachedBookStats;
        if (Date.now() - cached.fetchedAt < GLOBAL_STATS_TTL_MS && cached.data) {
          return cached.data;
        }
      }
    } catch {
      // 忽略快取解析錯誤
    }
  }

  const db = getFirebaseDb();
  if (!db) return null;

  try {
    const snap = await getDoc(doc(db, 'global_stats', bookId));
    const docData: BookGlobalStatsDoc = snap.exists()
      ? (snap.data() as BookGlobalStatsDoc)
      : { bookId, updatedAt: '', concepts: {} };

    try {
      const payload: CachedBookStats = { fetchedAt: Date.now(), data: docData };
      localStorage.setItem(cacheKey, JSON.stringify(payload));
    } catch {
      // 忽略瀏覽器空間配額錯誤
    }
    return docData;
  } catch {
    return null;
  }
}

/** 教師後台：讀取單一班級的答對率彙總 */
export async function fetchClassStats(classId: string): Promise<ClassStatsDoc | null> {
  const db = getFirebaseDb();
  if (!db || !classId) return null;
  const snap = await getDoc(doc(db, 'class_stats', classId));
  if (!snap.exists()) {
    return { classId, totalSubmissions: 0, updatedAt: '', concepts: {} };
  }
  return snap.data() as ClassStatsDoc;
}

/** 教師後台：讀取已匯入的班級清單索引 */
export async function fetchRosterClasses(): Promise<RosterClassMeta[]> {
  const db = getFirebaseDb();
  if (!db) return [];
  const snap = await getDoc(doc(db, 'roster_meta', 'classes'));
  if (!snap.exists()) return [];
  const data = snap.data() as { classes?: Record<string, RosterClassMeta> };
  if (!data.classes) return [];
  return Object.values(data.classes).sort((a, b) => a.classId.localeCompare(b.classId));
}

/** 教師後台：讀取指定班級的名冊名單（不含真實姓名） */
export async function fetchRosterByClass(classId: string): Promise<RosterEntry[]> {
  const db = getFirebaseDb();
  if (!db || !classId) return [];
  const q = query(collection(db, 'roster'), where('classId', '==', classId));
  const snap = await getDocs(q);
  const rows = snap.docs.map((d) => d.data() as RosterEntry);
  return rows.sort((a, b) => (a.seatNo || '').localeCompare(b.seatNo || '') || a.email.localeCompare(b.email));
}

/** 教師後台：批次匯入班級名冊並自動重算各班人數 */
export async function batchImportRoster(
  rows: ParsedRosterRow[],
  teacherEmail: string
): Promise<{ imported: number; touchedClasses: string[] }> {
  const db = getFirebaseDb();
  if (!db || rows.length === 0) {
    return { imported: 0, touchedClasses: [] };
  }

  const nowIso = new Date().toISOString();
  const touchedClassSet = new Set<string>();

  // Firestore writeBatch 上限 500 筆，以 400 筆分批送出
  const CHUNK_SIZE = 400;
  for (let i = 0; i < rows.length; i += CHUNK_SIZE) {
    const chunk = rows.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    for (const row of chunk) {
      touchedClassSet.add(row.classId);
      const entry: RosterEntry = {
        email: row.email,
        classId: row.classId,
        seatNo: row.seatNo,
        ...(row.academicYear ? { academicYear: row.academicYear } : {}),
        updatedAt: nowIso,
        updatedBy: normalizeEmail(teacherEmail)
      };
      batch.set(doc(db, 'roster', row.email), entry, { merge: true });
    }
    await batch.commit();
  }

  // 重新統計受影響班級的實際人數並寫回 roster_meta/classes
  const metaUpdates: Record<string, RosterClassMeta> = {};
  for (const classId of touchedClassSet) {
    const classRows = await fetchRosterByClass(classId);
    metaUpdates[classId] = {
      classId,
      count: classRows.length,
      updatedAt: nowIso
    };
  }

  await setDoc(doc(db, 'roster_meta', 'classes'), { classes: metaUpdates }, { merge: true });

  return {
    imported: rows.length,
    touchedClasses: Array.from(touchedClassSet).sort()
  };
}

/** 教師後台：刪除單筆名冊並更新班級人數 */
export async function deleteRosterEntry(email: string, classId: string): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  await deleteDoc(doc(db, 'roster', normalizeEmail(email)));
  const remaining = await fetchRosterByClass(classId);
  await setDoc(
    doc(db, 'roster_meta', 'classes'),
    {
      classes: {
        [classId]: {
          classId,
          count: remaining.length,
          updatedAt: new Date().toISOString()
        }
      }
    },
    { merge: true }
  );
}
