// 保留向下相容匯出，實際冊別資料統一由 books.ts 管理
export { curriculumData, math1Concepts } from './books';
import { BOOKS_BY_ID } from './books';

export const math1Units = BOOKS_BY_ID.math1.units;
