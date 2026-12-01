export type ConceptCategory = '定義' | '定理' | '公式' | '性質' | '專有名詞' | '方法';

export type MasteryLevel = 'new' | 'learning' | 'mastered';

export type MaskMode = 'none' | 'hide-statement' | 'hide-name';

export type QuizMode = 'mixed' | 'mcq' | 'cloze' | 'tf';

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
}
