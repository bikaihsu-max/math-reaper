import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import katex from 'katex';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_ROOT = path.resolve(__dirname, '..', 'data');

// 與前端 MathText.tsx 同步之台灣高中標準數學符號巨集
const TW_MATH_MACROS = {
  '\\vec': '\\overrightharpoon',
  '\\overrightarrow': '\\overrightharpoon',
  '\\parallel': '\\mathrel{/\\mkern-4mu/}'
};

const BOOKS = [
  { id: 'math1', dir: 'math1', merged: 'math1_all.json', idPrefix: 'CON-10-1' },
  { id: 'math2', dir: 'math2', merged: 'math2_all.json', idPrefix: 'CON-10-2' },
  { id: 'math3a', dir: 'math3a', merged: 'math3a_all.json', idPrefix: 'CON-11A-1' },
  { id: 'math3b', dir: 'math3b', merged: 'math3b_all.json', idPrefix: 'CON-11B-1' },
  { id: 'math4a', dir: 'math4a', merged: 'math4a_all.json', idPrefix: 'CON-11A-2' },
  { id: 'math4b', dir: 'math4b', merged: 'math4b_all.json', idPrefix: 'CON-11B-2' },
  { id: 'math_jia_1', dir: 'math_jia_1', merged: 'math_jia_1_all.json', idPrefix: 'CON-12P-1' },
  { id: 'math_jia_2', dir: 'math_jia_2', merged: 'math_jia_2_all.json', idPrefix: 'CON-12P-2' },
  { id: 'math_yi_1', dir: 'math_yi_1', merged: 'math_yi_1_all.json', idPrefix: 'CON-12Q-1' },
  { id: 'math_yi_2', dir: 'math_yi_2', merged: 'math_yi_2_all.json', idPrefix: 'CON-12Q-2' }
];

const ID_PATTERN = /^CON-(10|11A|11B|12P|12Q)-[12]-U\d{2}-\d{2}$/;

const globalSeenIds = new Set();
let totalFormulaCount = 0;
let totalConcepts = 0;
const errors = [];
const dollarNames = [];

function checkText(id, field, txt) {
  if (typeof txt !== 'string' || !txt.trim()) {
    errors.push({ id, field, reason: 'Empty or non-string' });
    return;
  }
  const stripped = txt.replace(/\\\$/g, '');
  const dollarCount = (stripped.match(/\$/g) || []).length;
  if (dollarCount % 2 !== 0) {
    errors.push({ id, field, reason: 'Unbalanced $ delimiters', sample: txt });
  }
  const re = /\$(?:\\.|[^$\\])+\$/g;
  let match;
  while ((match = re.exec(txt)) !== null) {
    totalFormulaCount++;
    try {
      katex.renderToString(match[0].slice(1, -1), {
        throwOnError: true,
        strict: 'ignore',
        macros: { ...TW_MATH_MACROS }
      });
    } catch (err) {
      errors.push({ id, field, latex: match[0], reason: err.message });
    }
  }
}

for (const book of BOOKS) {
  const bookDir = path.join(DATA_ROOT, book.dir);
  const mergedOut = path.join(DATA_ROOT, book.merged);
  const files = fs
    .readdirSync(bookDir)
    .filter((f) => f.endsWith('.json'))
    .sort();

  const bookConcepts = [];
  let bookFormulaStart = totalFormulaCount;

  for (const file of files) {
    const fullPath = path.join(bookDir, file);
    let items;
    try {
      items = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
    } catch (err) {
      errors.push({ id: `${book.id}/${file}`, field: 'JSON', reason: err.message });
      continue;
    }

    for (const item of items) {
      if (globalSeenIds.has(item.id)) {
        errors.push({ id: item.id, field: 'id', reason: `Duplicate id in ${book.id}/${file}` });
      }
      if (!ID_PATTERN.test(item.id) || !item.id.startsWith(`${book.idPrefix}-`)) {
        errors.push({
          id: item.id,
          field: 'id',
          reason: `ID must match ${book.idPrefix}-UXX-XX (02_題庫編碼規範 v0.11)`
        });
      }
      globalSeenIds.add(item.id);
      bookConcepts.push(item);
      totalConcepts++;

      if (item.bookId !== book.id) {
        errors.push({
          id: item.id,
          field: 'bookId',
          reason: `Expected bookId "${book.id}", got "${item.bookId}"`
        });
      }

      if (typeof item.name === 'string' && item.name.includes('$')) {
        dollarNames.push({ id: item.id, name: item.name });
        checkText(item.id, 'name', item.name);
      }

      totalFormulaCount++;
      try {
        katex.renderToString(item.symbol, {
          throwOnError: true,
          strict: 'ignore',
          macros: { ...TW_MATH_MACROS }
        });
      } catch (err) {
        errors.push({ id: item.id, field: 'symbol', latex: item.symbol, reason: err.message });
      }

      for (const f of ['statement', 'conditions', 'explanation', 'example', 'pitfall']) {
        checkText(item.id, f, item[f]);
      }
      for (const f of [
        'mcqPrompt',
        'mcqCorrect',
        'clozeTemplate',
        'clozeAnswer',
        'tfStatement',
        'tfReason'
      ]) {
        checkText(item.id, `quiz.${f}`, item.quiz[f]);
      }
      if (!item.quiz.clozeTemplate.includes('{{blank}}')) {
        errors.push({ id: item.id, field: 'quiz.clozeTemplate', reason: 'Missing {{blank}}' });
      }
      {
        const reBlankInMath = /\$(?:\\.|[^$\\])+\$/g;
        let bm;
        while ((bm = reBlankInMath.exec(item.quiz.clozeTemplate)) !== null) {
          if (bm[0].includes('{{blank}}')) {
            errors.push({
              id: item.id,
              field: 'quiz.clozeTemplate',
              reason: '{{blank}} must not be placed inside $...$ math delimiters'
            });
          }
        }
      }
      const normOpt = (s) => String(s).replace(/\s+/g, '').trim();
      const mcqSet = new Set([item.quiz.mcqCorrect, ...item.quiz.mcqDistractors].map(normOpt));
      if (mcqSet.size !== item.quiz.mcqDistractors.length + 1) {
        errors.push({ id: item.id, field: 'quiz.mcq', reason: 'Duplicate MCQ options detected' });
      }
      const clozeSet = new Set(item.quiz.clozeOptions.map(normOpt));
      if (clozeSet.size !== item.quiz.clozeOptions.length) {
        errors.push({ id: item.id, field: 'quiz.clozeOptions', reason: 'Duplicate cloze options detected' });
      }
      if (!item.quiz.clozeOptions.includes(item.quiz.clozeAnswer)) {
        errors.push({
          id: item.id,
          field: 'quiz.clozeOptions',
          reason: 'Answer missing from options'
        });
      }
      if (typeof item.quiz.tfAnswer !== 'boolean') {
        errors.push({ id: item.id, field: 'quiz.tfAnswer', reason: 'tfAnswer must be boolean' });
      }
      item.quiz.mcqDistractors.forEach((t, i) =>
        checkText(item.id, `quiz.mcqDistractors[${i}]`, t)
      );
      item.quiz.clozeOptions.forEach((t, i) => checkText(item.id, `quiz.clozeOptions[${i}]`, t));
    }
  }

  const bookFormulaCount = totalFormulaCount - bookFormulaStart;
  console.log(
    `[${book.id}] Unit files: ${files.length}, Concepts: ${bookConcepts.length}, KaTeX formulas: ${bookFormulaCount}`
  );

  if (errors.length === 0) {
    fs.writeFileSync(mergedOut, JSON.stringify(bookConcepts, null, 2), 'utf8');
    console.log(`  -> Merged written to ${mergedOut}`);
  }
}

// 驗證 curriculum_108_hs.json JSON 格式
try {
  JSON.parse(fs.readFileSync(path.join(DATA_ROOT, 'curriculum_108_hs.json'), 'utf8'));
} catch (err) {
  errors.push({ id: 'curriculum_108_hs.json', field: 'JSON', reason: err.message });
}

console.log(
  `TOTAL: Concepts: ${totalConcepts}, Verified KaTeX formulas: ${totalFormulaCount}, Errors: ${errors.length}`
);
if (dollarNames.length > 0) {
  console.log(`Names containing $ (${dollarNames.length}):`, dollarNames);
}

if (errors.length > 0) {
  console.error(JSON.stringify(errors, null, 2));
  process.exit(1);
}
