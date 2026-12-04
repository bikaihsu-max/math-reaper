export type ConceptCategory = '定義' | '定理' | '公式' | '性質' | '專有名詞' | '方法';

export type MasteryLevel = 'new' | 'learning' | 'mastered';

export type MaskMode = 'none' | 'hide-statement' | 'hide-name';

export type QuizMode = 'mixed' | 'mcq' | 'cloze' | 'tf';

/** F04 死神測驗挑戰規則（標準／每題限時 15 秒／三命生存戰／死神雙重地獄） */
export type QuizChallengeMode = 'normal' | 'timed' | 'survival' | 'reaper';

export type TabId = 'units' | 'list' | 'quiz' | 'flashcard';

export type ReadyBookId =
  | 'math1'
  | 'math2'
  | 'math3a'
  | 'math3b'
  | 'math4a'
  | 'math4b'
  | 'math_jia_1'
  | 'math_jia_2'
  | 'math_yi_1'
  | 'math_yi_2';

export interface BookExamPreset {
  label: string;
  units: number[];
}

export interface ConceptQuizData {
  mcqPrompt: string;
  mcqCorrect: string;
  mcqDistractors: string[];
  clozeTemplate: string;
  clozeAnswer: string;
  clozeOptions: string[];
  tfStatement: string;
  tfAnswer: boolean;
  tfReason: string;
}

export interface ConceptItem {
  id: string;
  bookId: string;
  book: string;
  track: string[];
  unitNumber: number;
  unitTitle: string;
  section: string;
  curriculumCodes: string[];
  category: ConceptCategory;
  name: string;
  enName: string;
  symbol: string;
  statement: string;
  conditions: string;
  explanation: string;
  example: string;
  pitfall: string;
  importance: 1 | 2 | 3;
  quiz: ConceptQuizData;
}

export interface BookUnitMeta {
  unitNumber: number;
  title: string;
  codes: string[];
  ready: boolean;
}

export interface BookMeta {
  id: string;
  title: string;
  grade: string;
  track: string;
  status: 'ready' | 'partial' | 'planned';
  units: BookUnitMeta[];
}

export interface CurriculumItemMeta {
  title: string;
  description: string;
  performance: string[];
}

export interface CurriculumData {
  version: string;
  source: string;
  books: BookMeta[];
  curriculumItems: Record<string, CurriculumItemMeta>;
}

export interface ConceptUserRecord {
  starred: boolean;
  mastery: MasteryLevel;
  wrongCount: number;
  correctCount: number;
  note: string;
  lastReviewed?: string;
}

export interface StudyStore {
  records: Record<string, ConceptUserRecord>;
  theme: 'dark' | 'light';
  totalQuizAnswered: number;
  totalQuizCorrect: number;
  /** 歷史最高單場連斬（為 F11 排行榜預留並於本機同步記錄） */
  maxCombo?: number;
  /** 最後本機更新時間戳（供雲端合併參考） */
  updatedAt?: string;
}

/** 群體答對率統計題型粒度（F10：觀念 × 選擇／填空／是非） */
export type StatQuestionType = 'mcq' | 'cloze' | 'tf';

/** 單一觀念的累計答題統計 */
export interface ConceptStatCounters {
  totalA: number;
  totalC: number;
  mcqA: number;
  mcqC: number;
  clozeA: number;
  clozeC: number;
  tfA: number;
  tfC: number;
}

/** 冊別匿名彙總文件（global_stats/{bookId}） */
export interface BookGlobalStatsDoc {
  bookId: string;
  updatedAt: string;
  concepts: Record<string, ConceptStatCounters>;
}

/** 班級彙總文件（class_stats/{classId}） */
export interface ClassStatsDoc {
  classId: string;
  totalSubmissions: number;
  updatedAt: string;
  concepts: Record<string, ConceptStatCounters>;
}

/** 單次測驗作答結果（用於結算批次累加至雲端統計） */
export interface QuizAnswerBatchItem {
  conceptId: string;
  bookId: ReadyBookId;
  questionType: StatQuestionType;
  isCorrect: boolean;
}

/** 使用者學習與排行榜摘要統計（供 F10 儀表板、F11 排行榜、F07 連勝共用） */
export interface UserCloudStats {
  totalQuizAnswered: number;
  totalQuizCorrect: number;
  masteredCount: number;
  maxCombo: number;
  /** 本週答對題數（隨 ISO 週次 weekKey 自動重置，供 F11 週榜使用） */
  weeklyCorrect: number;
  weeklyAnswered: number;
  weekKey: string;
  /** 連續打卡天數與最後學習日（為 F07 SRS／每日連勝預留） */
  streakDays: number;
  lastStudyDate: string | null;
}

/** 遠期對戰與段位競技預留欄位（F12 即時對戰、F13 排位賽） */
export interface UserCompetitiveMeta {
  eloRating: number;
  rankTier: 'apprentice' | 'bronze' | 'silver' | 'gold' | 'reaper';
  seasonId: string;
  battleWins: number;
  battlePlayed: number;
}

/** 遠期審核與安全管理預留欄位（F13 檢舉與審核） */
export interface UserModerationMeta {
  isBannedFromLeaderboard: boolean;
  nicknameLocked: boolean;
}

/** 雲端使用者主檔（users/{uid}） */
export interface UserCloudProfile {
  uid: string;
  email: string;
  displayName: string;
  /** F11 排行榜公開暱稱（不洩漏真實姓名） */
  nickname: string;
  /** F11 / F12 頭像表情 */
  avatarEmoji: string;
  /** F11 是否允許顯示於班級／全站排行榜 */
  showOnLeaderboard: boolean;
  /** F10 依名冊自動歸班資訊（未在名冊內則為 null） */
  classId: string | null;
  seatNo: string | null;
  academicYear: string | null;
  role: 'student' | 'teacher';
  stats: UserCloudStats;
  competitive: UserCompetitiveMeta;
  moderation: UserModerationMeta;
  progressUpdatedAt: string;
  createdAt: string;
  updatedAt: string;
}

/** 公開排行榜摘要文件（leaderboard_profiles/{uid}，嚴格不含 Email／座號／筆記） */
export interface LeaderboardProfileDoc {
  uid: string;
  nickname: string;
  avatarEmoji: string;
  classId: string | null;
  showOnLeaderboard: boolean;
  weekKey: string;
  weeklyCorrect: number;
  weeklyAnswered: number;
  maxCombo: number;
  masteredCount: number;
  totalQuizAnswered: number;
  totalQuizCorrect: number;
  /** F11 精準勝率榜排序分（滿 20 題為 0–1000 代表 0.0%–100.0%，未滿 20 題為 -1） */
  qualifiedAccuracy?: number;
  streakDays: number;
  eloRating: number;
  rankTier: UserCompetitiveMeta['rankTier'];
  seasonId: string;
  battleWins: number;
  battlePlayed: number;
  isBannedFromLeaderboard: boolean;
  updatedAt: string;
}

/** F11 排行榜範圍（本班／全站 Top 20） */
export type LeaderboardScope = 'class' | 'global';

/** F11 排行榜指標（本週答對／最高連斬／總斬獲／精準勝率） */
export type LeaderboardMetric = 'weekly' | 'combo' | 'mastered' | 'accuracy';

export interface LeaderboardQueryResult {
  entries: LeaderboardProfileDoc[];
  weekKey: string;
  fetchedAt: number;
  fromCache: boolean;
}

/** 班級名冊單筆（roster/{normalizedEmail}，嚴禁存放真實姓名） */
export interface RosterEntry {
  email: string;
  classId: string;
  seatNo: string;
  academicYear?: string;
  updatedAt: string;
  updatedBy?: string;
}

/** 班級名冊彙總索引（roster_meta/classes） */
export interface RosterClassMeta {
  classId: string;
  count: number;
  updatedAt: string;
}

export type CloudSyncState =
  | 'disabled'
  | 'signed-out'
  | 'syncing'
  | 'synced'
  | 'error';
