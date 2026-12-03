import { allConcepts, BOOKS_BY_ID } from './books';
import { ConceptItem, ConceptUserRecord, ReadyBookId } from '../types';

export type ExamPackId = 'gsat_a' | 'gsat_b' | 'ast_jia' | 'ast_yi';

export interface ExamPack {
  id: ExamPackId;
  label: string;
  shortLabel: string;
  desc: string;
  bookIds: ReadyBookId[];
}

// 跨冊大考範圍（分科僅收錄選修冊，必修範圍請搭配學測數 A／數 B）
export const EXAM_PACKS: ExamPack[] = [
  {
    id: 'gsat_a',
    label: '學測數 A',
    shortLabel: '學測數A',
    desc: '數學 1＋2＋3A＋4A',
    bookIds: ['math1', 'math2', 'math3a', 'math4a']
  },
  {
    id: 'gsat_b',
    label: '學測數 B',
    shortLabel: '學測數B',
    desc: '數學 1＋2＋3B＋4B',
    bookIds: ['math1', 'math2', 'math3b', 'math4b']
  },
  {
    id: 'ast_jia',
    label: '分科數甲（選修）',
    shortLabel: '數甲選修',
    desc: '選修數學甲 上＋下',
    bookIds: ['math_jia_1', 'math_jia_2']
  },
  {
    id: 'ast_yi',
    label: '分科數乙（選修）',
    shortLabel: '數乙選修',
    desc: '選修數學乙 上＋下',
    bookIds: ['math_yi_1', 'math_yi_2']
  }
];

export const EXAM_PACKS_BY_ID: Record<ExamPackId, ExamPack> = {
  gsat_a: EXAM_PACKS[0],
  gsat_b: EXAM_PACKS[1],
  ast_jia: EXAM_PACKS[2],
  ast_yi: EXAM_PACKS[3]
};

export function isExamPackId(value: string | null | undefined): value is ExamPackId {
  return Boolean(value && value in EXAM_PACKS_BY_ID);
}

const packConceptCache = new Map<ExamPackId, ConceptItem[]>();

export function getPackConcepts(packId: ExamPackId): ConceptItem[] {
  const cached = packConceptCache.get(packId);
  if (cached) return cached;
  const list = EXAM_PACKS_BY_ID[packId].bookIds.flatMap((id) => BOOKS_BY_ID[id].concepts);
  packConceptCache.set(packId, list);
  return list;
}

export function isWeakRecord(rec: ConceptUserRecord): boolean {
  return rec.mastery === 'learning' || rec.wrongCount > 0;
}

export function getAllWeakConcepts(getRecord: (id: string) => ConceptUserRecord): ConceptItem[] {
  return allConcepts.filter((c) => isWeakRecord(getRecord(c.id)));
}
