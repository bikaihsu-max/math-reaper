import m1u01 from '../../data/math1/u01.json';
import m1u02 from '../../data/math1/u02.json';
import m1u03 from '../../data/math1/u03.json';
import m1u04 from '../../data/math1/u04.json';
import m1u05 from '../../data/math1/u05.json';
import m1u06 from '../../data/math1/u06.json';
import m1u07 from '../../data/math1/u07.json';
import m1u08 from '../../data/math1/u08.json';
import m1u09 from '../../data/math1/u09.json';
import m1u10 from '../../data/math1/u10.json';
import m1u11 from '../../data/math1/u11.json';

import mj1u01 from '../../data/math_jia_1/u01.json';
import mj1u02 from '../../data/math_jia_1/u02.json';
import mj1u03 from '../../data/math_jia_1/u03.json';
import mj1u04 from '../../data/math_jia_1/u04.json';
import mj1u05 from '../../data/math_jia_1/u05.json';
import mj1u06 from '../../data/math_jia_1/u06.json';

import rawCurriculum from '../../data/curriculum_108_hs.json';
import {
  BookExamPreset,
  BookMeta,
  BookUnitMeta,
  ConceptItem,
  CurriculumData,
  ReadyBookId
} from '../types';

export const curriculumData = rawCurriculum as CurriculumData;

export const math1Concepts: ConceptItem[] = [
  ...(m1u01 as ConceptItem[]),
  ...(m1u02 as ConceptItem[]),
  ...(m1u03 as ConceptItem[]),
  ...(m1u04 as ConceptItem[]),
  ...(m1u05 as ConceptItem[]),
  ...(m1u06 as ConceptItem[]),
  ...(m1u07 as ConceptItem[]),
  ...(m1u08 as ConceptItem[]),
  ...(m1u09 as ConceptItem[]),
  ...(m1u10 as ConceptItem[]),
  ...(m1u11 as ConceptItem[])
];

export const mathJia1Concepts: ConceptItem[] = [
  ...(mj1u01 as ConceptItem[]),
  ...(mj1u02 as ConceptItem[]),
  ...(mj1u03 as ConceptItem[]),
  ...(mj1u04 as ConceptItem[]),
  ...(mj1u05 as ConceptItem[]),
  ...(mj1u06 as ConceptItem[])
];

export interface ReadyBookBundle {
  id: ReadyBookId;
  title: string;
  shortTitle: string;
  gradeLabel: string;
  meta: BookMeta;
  units: BookUnitMeta[];
  concepts: ConceptItem[];
  examPresets: BookExamPreset[];
}

function getBookMetaOrThrow(id: ReadyBookId): BookMeta {
  const found = curriculumData.books.find((b) => b.id === id);
  if (!found) {
    throw new Error(`Book metadata not found in curriculum_108_hs.json: ${id}`);
  }
  return found;
}

const math1Meta = getBookMetaOrThrow('math1');
const mathJia1Meta = getBookMetaOrThrow('math_jia_1');

export const READY_BOOKS: ReadyBookBundle[] = [
  {
    id: 'math1',
    title: math1Meta.title,
    shortTitle: '高一・數學 1',
    gradeLabel: `${math1Meta.grade}・${math1Meta.track}`,
    meta: math1Meta,
    units: math1Meta.units,
    concepts: math1Concepts,
    examPresets: [
      { label: '一段 U01–04', units: [1, 2, 3, 4] },
      { label: '二段 U05–07', units: [5, 6, 7] },
      { label: '三段 U08–11', units: [8, 9, 10, 11] }
    ]
  },
  {
    id: 'math_jia_1',
    title: mathJia1Meta.title,
    shortTitle: '高三・選修數甲(上)',
    gradeLabel: `${mathJia1Meta.grade}・${mathJia1Meta.track}`,
    meta: mathJia1Meta,
    units: mathJia1Meta.units,
    concepts: mathJia1Concepts,
    examPresets: [
      { label: '一段 極限 U01–02', units: [1, 2] },
      { label: '二段 微分 U03–04', units: [3, 4] },
      { label: '三段 積分 U05–06', units: [5, 6] }
    ]
  }
];

export const BOOKS_BY_ID: Record<ReadyBookId, ReadyBookBundle> = {
  math1: READY_BOOKS[0],
  math_jia_1: READY_BOOKS[1]
};

export const allConcepts: ConceptItem[] = [...math1Concepts, ...mathJia1Concepts];
