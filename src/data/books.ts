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

import m2u01 from '../../data/math2/u01.json';
import m2u02 from '../../data/math2/u02.json';
import m2u03 from '../../data/math2/u03.json';
import m2u04 from '../../data/math2/u04.json';
import m2u05 from '../../data/math2/u05.json';
import m2u06 from '../../data/math2/u06.json';
import m2u07 from '../../data/math2/u07.json';
import m2u08 from '../../data/math2/u08.json';
import m2u09 from '../../data/math2/u09.json';
import m2u10 from '../../data/math2/u10.json';
import m2u11 from '../../data/math2/u11.json';
import m2u12 from '../../data/math2/u12.json';

import m3au01 from '../../data/math3a/u01.json';
import m3au02 from '../../data/math3a/u02.json';
import m3au03 from '../../data/math3a/u03.json';
import m3au04 from '../../data/math3a/u04.json';
import m3au05 from '../../data/math3a/u05.json';
import m3au06 from '../../data/math3a/u06.json';
import m3au07 from '../../data/math3a/u07.json';
import m3au08 from '../../data/math3a/u08.json';
import m3au09 from '../../data/math3a/u09.json';
import m3au10 from '../../data/math3a/u10.json';

import m3bu01 from '../../data/math3b/u01.json';
import m3bu02 from '../../data/math3b/u02.json';
import m3bu03 from '../../data/math3b/u03.json';
import m3bu04 from '../../data/math3b/u04.json';
import m3bu05 from '../../data/math3b/u05.json';
import m3bu06 from '../../data/math3b/u06.json';
import m3bu07 from '../../data/math3b/u07.json';

import m4au01 from '../../data/math4a/u01.json';
import m4au02 from '../../data/math4a/u02.json';
import m4au03 from '../../data/math4a/u03.json';
import m4au04 from '../../data/math4a/u04.json';
import m4au05 from '../../data/math4a/u05.json';
import m4au06 from '../../data/math4a/u06.json';
import m4au07 from '../../data/math4a/u07.json';
import m4au08 from '../../data/math4a/u08.json';
import m4au09 from '../../data/math4a/u09.json';
import m4au10 from '../../data/math4a/u10.json';

import m4bu01 from '../../data/math4b/u01.json';
import m4bu02 from '../../data/math4b/u02.json';
import m4bu03 from '../../data/math4b/u03.json';
import m4bu04 from '../../data/math4b/u04.json';
import m4bu05 from '../../data/math4b/u05.json';
import m4bu06 from '../../data/math4b/u06.json';
import m4bu07 from '../../data/math4b/u07.json';
import m4bu08 from '../../data/math4b/u08.json';

import mj1u01 from '../../data/math_jia_1/u01.json';
import mj1u02 from '../../data/math_jia_1/u02.json';
import mj1u03 from '../../data/math_jia_1/u03.json';
import mj1u04 from '../../data/math_jia_1/u04.json';
import mj1u05 from '../../data/math_jia_1/u05.json';
import mj1u06 from '../../data/math_jia_1/u06.json';

import mj2u01 from '../../data/math_jia_2/u01.json';
import mj2u02 from '../../data/math_jia_2/u02.json';
import mj2u03 from '../../data/math_jia_2/u03.json';
import mj2u04 from '../../data/math_jia_2/u04.json';
import mj2u05 from '../../data/math_jia_2/u05.json';
import mj2u06 from '../../data/math_jia_2/u06.json';
import mj2u07 from '../../data/math_jia_2/u07.json';

import my1u01 from '../../data/math_yi_1/u01.json';
import my1u02 from '../../data/math_yi_1/u02.json';
import my1u03 from '../../data/math_yi_1/u03.json';
import my1u04 from '../../data/math_yi_1/u04.json';
import my1u05 from '../../data/math_yi_1/u05.json';
import my1u06 from '../../data/math_yi_1/u06.json';

import my2u01 from '../../data/math_yi_2/u01.json';
import my2u02 from '../../data/math_yi_2/u02.json';
import my2u03 from '../../data/math_yi_2/u03.json';
import my2u04 from '../../data/math_yi_2/u04.json';
import my2u05 from '../../data/math_yi_2/u05.json';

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

export const math2Concepts: ConceptItem[] = [
  ...(m2u01 as ConceptItem[]),
  ...(m2u02 as ConceptItem[]),
  ...(m2u03 as ConceptItem[]),
  ...(m2u04 as ConceptItem[]),
  ...(m2u05 as ConceptItem[]),
  ...(m2u06 as ConceptItem[]),
  ...(m2u07 as ConceptItem[]),
  ...(m2u08 as ConceptItem[]),
  ...(m2u09 as ConceptItem[]),
  ...(m2u10 as ConceptItem[]),
  ...(m2u11 as ConceptItem[]),
  ...(m2u12 as ConceptItem[])
];

export const math3aConcepts: ConceptItem[] = [
  ...(m3au01 as ConceptItem[]),
  ...(m3au02 as ConceptItem[]),
  ...(m3au03 as ConceptItem[]),
  ...(m3au04 as ConceptItem[]),
  ...(m3au05 as ConceptItem[]),
  ...(m3au06 as ConceptItem[]),
  ...(m3au07 as ConceptItem[]),
  ...(m3au08 as ConceptItem[]),
  ...(m3au09 as ConceptItem[]),
  ...(m3au10 as ConceptItem[])
];

export const math3bConcepts: ConceptItem[] = [
  ...(m3bu01 as ConceptItem[]),
  ...(m3bu02 as ConceptItem[]),
  ...(m3bu03 as ConceptItem[]),
  ...(m3bu04 as ConceptItem[]),
  ...(m3bu05 as ConceptItem[]),
  ...(m3bu06 as ConceptItem[]),
  ...(m3bu07 as ConceptItem[])
];

export const math4aConcepts: ConceptItem[] = [
  ...(m4au01 as ConceptItem[]),
  ...(m4au02 as ConceptItem[]),
  ...(m4au03 as ConceptItem[]),
  ...(m4au04 as ConceptItem[]),
  ...(m4au05 as ConceptItem[]),
  ...(m4au06 as ConceptItem[]),
  ...(m4au07 as ConceptItem[]),
  ...(m4au08 as ConceptItem[]),
  ...(m4au09 as ConceptItem[]),
  ...(m4au10 as ConceptItem[])
];

export const math4bConcepts: ConceptItem[] = [
  ...(m4bu01 as ConceptItem[]),
  ...(m4bu02 as ConceptItem[]),
  ...(m4bu03 as ConceptItem[]),
  ...(m4bu04 as ConceptItem[]),
  ...(m4bu05 as ConceptItem[]),
  ...(m4bu06 as ConceptItem[]),
  ...(m4bu07 as ConceptItem[]),
  ...(m4bu08 as ConceptItem[])
];

export const mathJia1Concepts: ConceptItem[] = [
  ...(mj1u01 as ConceptItem[]),
  ...(mj1u02 as ConceptItem[]),
  ...(mj1u03 as ConceptItem[]),
  ...(mj1u04 as ConceptItem[]),
  ...(mj1u05 as ConceptItem[]),
  ...(mj1u06 as ConceptItem[])
];

export const mathJia2Concepts: ConceptItem[] = [
  ...(mj2u01 as ConceptItem[]),
  ...(mj2u02 as ConceptItem[]),
  ...(mj2u03 as ConceptItem[]),
  ...(mj2u04 as ConceptItem[]),
  ...(mj2u05 as ConceptItem[]),
  ...(mj2u06 as ConceptItem[]),
  ...(mj2u07 as ConceptItem[])
];

export const mathYi1Concepts: ConceptItem[] = [
  ...(my1u01 as ConceptItem[]),
  ...(my1u02 as ConceptItem[]),
  ...(my1u03 as ConceptItem[]),
  ...(my1u04 as ConceptItem[]),
  ...(my1u05 as ConceptItem[]),
  ...(my1u06 as ConceptItem[])
];

export const mathYi2Concepts: ConceptItem[] = [
  ...(my2u01 as ConceptItem[]),
  ...(my2u02 as ConceptItem[]),
  ...(my2u03 as ConceptItem[]),
  ...(my2u04 as ConceptItem[]),
  ...(my2u05 as ConceptItem[])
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
const math2Meta = getBookMetaOrThrow('math2');
const math3aMeta = getBookMetaOrThrow('math3a');
const math3bMeta = getBookMetaOrThrow('math3b');
const math4aMeta = getBookMetaOrThrow('math4a');
const math4bMeta = getBookMetaOrThrow('math4b');
const mathJia1Meta = getBookMetaOrThrow('math_jia_1');
const mathJia2Meta = getBookMetaOrThrow('math_jia_2');
const mathYi1Meta = getBookMetaOrThrow('math_yi_1');
const mathYi2Meta = getBookMetaOrThrow('math_yi_2');

export const READY_BOOKS: ReadyBookBundle[] = [
  {
    id: 'math1',
    title: math1Meta.title,
    shortTitle: '高一上・數學 1',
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
    id: 'math2',
    title: math2Meta.title,
    shortTitle: '高一下・數學 2',
    gradeLabel: `${math2Meta.grade}・${math2Meta.track}`,
    meta: math2Meta,
    units: math2Meta.units,
    concepts: math2Concepts,
    examPresets: [
      { label: '一段 數列計數 U01–04', units: [1, 2, 3, 4] },
      { label: '二段 組合數據 U05–09', units: [5, 6, 7, 8, 9] },
      { label: '三段 三角比 U10–12', units: [10, 11, 12] }
    ]
  },
  {
    id: 'math3a',
    title: math3aMeta.title,
    shortTitle: '高二上・數學 3A',
    gradeLabel: `${math3aMeta.grade}・${math3aMeta.track}`,
    meta: math3aMeta,
    units: math3aMeta.units,
    concepts: math3aConcepts,
    examPresets: [
      { label: '一段 三角函數 U01–04', units: [1, 2, 3, 4] },
      { label: '二段 指對數 U05–07', units: [5, 6, 7] },
      { label: '三段 平面向量 U08–10', units: [8, 9, 10] }
    ]
  },
  {
    id: 'math3b',
    title: math3bMeta.title,
    shortTitle: '高二上・數學 3B',
    gradeLabel: `${math3bMeta.grade}・${math3bMeta.track}`,
    meta: math3bMeta,
    units: math3bMeta.units,
    concepts: math3bConcepts,
    examPresets: [
      { label: '一段 週期模型 U01–02', units: [1, 2] },
      { label: '二段 指對數與成長 U03–05', units: [3, 4, 5] },
      { label: '三段 平面向量 U06–07', units: [6, 7] }
    ]
  },
  {
    id: 'math4a',
    title: math4aMeta.title,
    shortTitle: '高二下・數學 4A',
    gradeLabel: `${math4aMeta.grade}・${math4aMeta.track}`,
    meta: math4aMeta,
    units: math4aMeta.units,
    concepts: math4aConcepts,
    examPresets: [
      { label: '一段 空間向量 U01–04', units: [1, 2, 3, 4] },
      { label: '二段 平直與機率 U05–07', units: [5, 6, 7] },
      { label: '三段 方程與矩陣 U08–10', units: [8, 9, 10] }
    ]
  },
  {
    id: 'math4b',
    title: math4bMeta.title,
    shortTitle: '高二下・數學 4B',
    gradeLabel: `${math4bMeta.grade}・${math4bMeta.track}`,
    meta: math4bMeta,
    units: math4bMeta.units,
    concepts: math4bConcepts,
    examPresets: [
      { label: '一段 空間與比例 U01–03', units: [1, 2, 3] },
      { label: '二段 機率與貝氏 U04–05', units: [4, 5] },
      { label: '三段 矩陣與圓錐 U06–08', units: [6, 7, 8] }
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
  },
  {
    id: 'math_jia_2',
    title: mathJia2Meta.title,
    shortTitle: '高三・選修數甲(下)',
    gradeLabel: `${mathJia2Meta.grade}・${mathJia2Meta.track}`,
    meta: mathJia2Meta,
    units: mathJia2Meta.units,
    concepts: mathJia2Concepts,
    examPresets: [
      { label: '一段 機率分布 U01–02', units: [1, 2] },
      { label: '二段 複數 U03–04', units: [3, 4] },
      { label: '三段 二次曲線 U05–07', units: [5, 6, 7] }
    ]
  },
  {
    id: 'math_yi_1',
    title: mathYi1Meta.title,
    shortTitle: '高三・選修數乙(上)',
    gradeLabel: `${mathYi1Meta.grade}・${mathYi1Meta.track}`,
    meta: mathYi1Meta,
    units: mathYi1Meta.units,
    concepts: mathYi1Concepts,
    examPresets: [
      { label: '一段 極限 U01–02', units: [1, 2] },
      { label: '二段 微分與邊際 U03–04', units: [3, 4] },
      { label: '三段 積分與剩餘 U05–06', units: [5, 6] }
    ]
  },
  {
    id: 'math_yi_2',
    title: mathYi2Meta.title,
    shortTitle: '高三・選修數乙(下)',
    gradeLabel: `${mathYi2Meta.grade}・${mathYi2Meta.track}`,
    meta: mathYi2Meta,
    units: mathYi2Meta.units,
    concepts: mathYi2Concepts,
    examPresets: [
      { label: '一段 機率分布 U01–02', units: [1, 2] },
      { label: '二段 複數與方程 U03–04', units: [3, 4] },
      { label: '三段 線性規劃 U05', units: [5] }
    ]
  }
];

export const BOOKS_BY_ID: Record<ReadyBookId, ReadyBookBundle> = {
  math1: READY_BOOKS[0],
  math2: READY_BOOKS[1],
  math3a: READY_BOOKS[2],
  math3b: READY_BOOKS[3],
  math4a: READY_BOOKS[4],
  math4b: READY_BOOKS[5],
  math_jia_1: READY_BOOKS[6],
  math_jia_2: READY_BOOKS[7],
  math_yi_1: READY_BOOKS[8],
  math_yi_2: READY_BOOKS[9]
};

export const allConcepts: ConceptItem[] = [
  ...math1Concepts,
  ...math2Concepts,
  ...math3aConcepts,
  ...math3bConcepts,
  ...math4aConcepts,
  ...math4bConcepts,
  ...mathJia1Concepts,
  ...mathJia2Concepts,
  ...mathYi1Concepts,
  ...mathYi2Concepts
];
