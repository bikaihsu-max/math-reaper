import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BarChart3,
  Check,
  CheckCircle2,
  Flame,
  QrCode,
  RotateCcw,
  Swords,
  X,
  XCircle
} from 'lucide-react';
import {
  BookExamPreset,
  BookGlobalStatsDoc,
  BookUnitMeta,
  ConceptItem,
  ConceptUserRecord,
  QuizAnswerBatchItem,
  QuizMode,
  ReadyBookId,
  StatQuestionType
} from '../types';
import { extractPublicAccuracy } from '../firebase/helpers';
import { QuizLaunchConfig, QuizScopeKind, ShareModalPayload } from '../utils/shareLink';
import { BOOKS_BY_ID } from '../data/books';
import {
  EXAM_PACKS,
  ExamPackId,
  getAllWeakConcepts,
  getPackConcepts,
  isWeakRecord
} from '../data/examPacks';
import { MathFormula, MathText } from './MathText';

interface QuizViewProps {
  bookId: ReadyBookId;
  concepts: ConceptItem[];
  units: BookUnitMeta[];
  examPresets: BookExamPreset[];
  launchConfig: QuizLaunchConfig | null;
  getRecord: (id: string) => ConceptUserRecord;
  onRecordResult: (id: string, isCorrect: boolean) => void;
  onQuizComplete?: (items: QuizAnswerBatchItem[], sessionMaxCombo: number) => void;
  getGlobalBookStats?: (bookId: ReadyBookId) => BookGlobalStatsDoc | null;
  ensureGlobalBookStats?: (bookIds: ReadyBookId[]) => void;
  onShareQuiz: (payload: Extract<ShareModalPayload, { kind: 'quiz' }>) => void;
}

function toStatQuestionType(kind: BuiltQuestion['kind']): StatQuestionType {
  if (kind === 'cloze') return 'cloze';
  if (kind === 'tf') return 'tf';
  return 'mcq';
}

function statTypeLabel(type: StatQuestionType): string {
  switch (type) {
    case 'mcq':
      return '選擇題';
    case 'cloze':
      return '條件填空';
    case 'tf':
      return '觀念是非';
  }
}

interface BuiltQuestion {
  uid: string;
  concept: ConceptItem;
  kind: 'mcq' | 'reverse-mcq' | 'cloze' | 'tf';
  prompt: string;
  formulaHint?: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildQuestionForConcept(
  concept: ConceptItem,
  mode: QuizMode,
  allConcepts: ConceptItem[],
  idx: number
): BuiltQuestion {
  let pickedKind: BuiltQuestion['kind'];
  if (mode === 'mcq') {
    pickedKind = idx % 3 === 2 && allConcepts.length >= 4 ? 'reverse-mcq' : 'mcq';
  } else if (mode === 'cloze') {
    pickedKind = 'cloze';
  } else if (mode === 'tf') {
    pickedKind = 'tf';
  } else {
    const pool: BuiltQuestion['kind'][] = ['mcq', 'cloze', 'tf', 'reverse-mcq'];
    pickedKind = pool[idx % pool.length];
  }

  if (pickedKind === 'reverse-mcq') {
    const others = shuffle(allConcepts.filter((c) => c.id !== concept.id))
      .slice(0, 3)
      .map((c) => c.name);
    return {
      uid: `${concept.id}-rev-${idx}`,
      concept,
      kind: 'reverse-mcq',
      prompt: `下列哪一個專有名詞或定理，對應到敘述：「${concept.statement}」？`,
      formulaHint: concept.symbol,
      options: shuffle([concept.name, ...others]),
      correctAnswer: concept.name,
      explanation: `正解為「${concept.name}」。前提提醒：${concept.conditions}`
    };
  }

  if (pickedKind === 'cloze') {
    return {
      uid: `${concept.id}-cloze-${idx}`,
      concept,
      kind: 'cloze',
      prompt: concept.quiz.clozeTemplate,
      options: shuffle(concept.quiz.clozeOptions),
      correctAnswer: concept.quiz.clozeAnswer,
      explanation: `完整觀念：${concept.statement}`
    };
  }

  if (pickedKind === 'tf') {
    return {
      uid: `${concept.id}-tf-${idx}`,
      concept,
      kind: 'tf',
      prompt: concept.quiz.tfStatement,
      options: ['○ 正確', '× 錯誤'],
      correctAnswer: concept.quiz.tfAnswer ? '○ 正確' : '× 錯誤',
      explanation: concept.quiz.tfReason
    };
  }

  return {
    uid: `${concept.id}-mcq-${idx}`,
    concept,
    kind: 'mcq',
    prompt: concept.quiz.mcqPrompt,
    options: shuffle([concept.quiz.mcqCorrect, ...concept.quiz.mcqDistractors]),
    correctAnswer: concept.quiz.mcqCorrect,
    explanation: `核心定義：${concept.statement}（前提：${concept.conditions}）`
  };
}

export const QuizView: React.FC<QuizViewProps> = ({
  bookId,
  concepts,
  units,
  examPresets,
  launchConfig,
  getRecord,
  onRecordResult,
  onQuizComplete,
  getGlobalBookStats,
  ensureGlobalBookStats,
  onShareQuiz
}) => {
  const allUnitNums = useMemo(() => units.map((u) => u.unitNumber), [units]);
  const [scopeKind, setScopeKind] = useState<QuizScopeKind>('units');
  const [selectedUnits, setSelectedUnits] = useState<number[]>(allUnitNums);
  const [selectedPack, setSelectedPack] = useState<ExamPackId>('gsat_a');
  const [mode, setMode] = useState<QuizMode>('mixed');
  const [questionCount, setQuestionCount] = useState<number>(10);

  const [questions, setQuestions] = useState<BuiltQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Array<{ q: BuiltQuestion; chosen: string; ok: boolean }>>(
    []
  );
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [stage, setStage] = useState<'setup' | 'playing' | 'summary'>('setup');
  const consumedTokenRef = useRef<number | null>(null);
  const reportedCountRef = useRef<number>(0);

  const flushQuizBatch = (
    allAnswers: Array<{ q: BuiltQuestion; chosen: string; ok: boolean }>,
    sessionMaxCombo: number
  ) => {
    if (!onQuizComplete) return;
    if (allAnswers.length <= reportedCountRef.current) return;
    const pending = allAnswers.slice(reportedCountRef.current);
    reportedCountRef.current = allAnswers.length;
    const batchItems: QuizAnswerBatchItem[] = pending.map((a) => ({
      conceptId: a.q.concept.id,
      bookId: (a.q.concept.bookId as ReadyBookId) || bookId,
      questionType: toStatQuestionType(a.q.kind),
      isCorrect: a.ok
    }));
    onQuizComplete(batchItems, sessionMaxCombo);
  };

  const resolvePool = (
    scope: QuizScopeKind,
    unitNums: number[],
    packId: ExamPackId
  ): ConceptItem[] => {
    if (scope === 'pack') return getPackConcepts(packId);
    if (scope === 'allWeak') return getAllWeakConcepts(getRecord);
    return concepts.filter((c) => {
      if (scope === 'starred') return getRecord(c.id).starred;
      if (scope === 'weak') return isWeakRecord(getRecord(c.id));
      return unitNums.includes(c.unitNumber);
    });
  };

  // 誘答選項一律取自同一冊，跨冊抽考時也不會出現他冊名詞
  const buildQuestions = (pool: ConceptItem[], quizMode: QuizMode, count: number) =>
    shuffle(pool)
      .slice(0, Math.min(count, pool.length))
      .map((c, idx) =>
        buildQuestionForConcept(
          c,
          quizMode,
          BOOKS_BY_ID[c.bookId as ReadyBookId]?.concepts ?? concepts,
          idx
        )
      );

  useEffect(() => {
    if (!launchConfig) return;
    if (consumedTokenRef.current === launchConfig.token) return;
    consumedTokenRef.current = launchConfig.token;

    const nextScope = launchConfig.scopeKind;
    const validUnits = launchConfig.units?.filter((n) => allUnitNums.includes(n));
    const nextUnits = validUnits && validUnits.length > 0 ? validUnits : allUnitNums;
    const nextPack = launchConfig.packId ?? 'gsat_a';
    const nextMode = launchConfig.mode ?? 'mixed';
    const nextCount = launchConfig.count ?? 10;

    setScopeKind(nextScope);
    setSelectedUnits(nextUnits);
    setSelectedPack(nextPack);
    setMode(nextMode);
    setQuestionCount(nextCount);

    if (launchConfig.autostart) {
      const pool = resolvePool(nextScope, nextUnits, nextPack);
      if (pool.length > 0) {
        const built = buildQuestions(pool, nextMode, nextCount);
        reportedCountRef.current = 0;
        ensureGlobalBookStats?.(
          built.map((item) => (item.concept.bookId as ReadyBookId) || bookId)
        );
        setQuestions(built);
        setCurrentIndex(0);
        setSelectedOption(null);
        setAnswers([]);
        setCombo(0);
        setMaxCombo(0);
        setStage('playing');
      } else {
        setStage('setup');
      }
    } else {
      setStage('setup');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [launchConfig, allUnitNums, concepts, getRecord]);

  const toggleUnit = (uNum: number) => {
    setScopeKind('units');
    setSelectedUnits((prev) =>
      prev.includes(uNum) ? prev.filter((x) => x !== uNum) : [...prev, uNum].sort((a, b) => a - b)
    );
  };

  const applyPresetUnits = (nums: number[]) => {
    setScopeKind('units');
    setSelectedUnits(nums);
  };

  const scopedPool = useMemo(
    () => resolvePool(scopeKind, selectedUnits, selectedPack),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [concepts, scopeKind, selectedUnits, selectedPack, getRecord]
  );

  const startQuiz = (customPool?: ConceptItem[]) => {
    const source = customPool ?? scopedPool;
    if (source.length === 0) return;
    const built = buildQuestions(source, mode, questionCount);
    reportedCountRef.current = 0;
    ensureGlobalBookStats?.(
      built.map((item) => (item.concept.bookId as ReadyBookId) || bookId)
    );
    setQuestions(built);
    setCurrentIndex(0);
    setSelectedOption(null);
    setAnswers([]);
    setCombo(0);
    setMaxCombo(0);
    setStage('playing');
  };

  const handleSelectOption = (option: string) => {
    if (selectedOption !== null) return;
    const q = questions[currentIndex];
    const ok = option === q.correctAnswer;
    const nextCombo = ok ? combo + 1 : 0;
    const nextMaxCombo = Math.max(maxCombo, nextCombo);
    const nextAnswers = [...answers, { q, chosen: option, ok }];

    setSelectedOption(option);
    onRecordResult(q.concept.id, ok);
    setAnswers(nextAnswers);
    setCombo(nextCombo);
    setMaxCombo(nextMaxCombo);

    // 答完最後一題瞬間打包上報本場統計（單次批次寫入，防中途關閉漏記）
    if (currentIndex + 1 >= questions.length) {
      flushQuizBatch(nextAnswers, nextMaxCombo);
    }
  };

  const handleAbortQuiz = () => {
    flushQuizBatch(answers, maxCombo);
    setStage('setup');
  };

  const handleNext = () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((i) => i + 1);
      setSelectedOption(null);
    } else {
      flushQuizBatch(answers, maxCombo);
      setStage('summary');
    }
  };

  const kindLabel = (kind: BuiltQuestion['kind']) => {
    switch (kind) {
      case 'mcq':
        return '名義選擇';
      case 'reverse-mcq':
        return '公式猜名詞';
      case 'cloze':
        return '關鍵條件填空';
      case 'tf':
        return '觀念抓錯是非';
    }
  };

  if (stage === 'setup') {
    const weakCount = concepts.filter((c) => isWeakRecord(getRecord(c.id))).length;
    const starredCount = concepts.filter((c) => getRecord(c.id).starred).length;
    const allWeakCount = getAllWeakConcepts(getRecord).length;

    return (
      <div className="view-container">
        <div className="quiz-setup-card">
          <div className="setup-header">
            <Swords size={22} className="icon-red" />
            <div>
              <h2>死神觀念測驗</h2>
              <p className="section-sub">支援自訂跨單元複選、段考範圍與學測／分科跨冊抽考</p>
            </div>
          </div>

          <div className="setup-group">
            <label className="setup-label">0. 跨冊大考範圍（不受上方冊別限制）</label>
            <div className="pack-grid">
              {EXAM_PACKS.map((pack) => {
                const active = scopeKind === 'pack' && selectedPack === pack.id;
                return (
                  <button
                    key={pack.id}
                    type="button"
                    className={`pack-pill ${active ? 'active' : ''}`}
                    onClick={() => {
                      setScopeKind('pack');
                      setSelectedPack(pack.id);
                    }}
                  >
                    <strong>{pack.label}</strong>
                    <span>
                      {pack.desc}・{getPackConcepts(pack.id).length} 則
                    </span>
                  </button>
                );
              })}
              <button
                type="button"
                className={`pack-pill danger ${scopeKind === 'allWeak' ? 'active' : ''}`}
                onClick={() => setScopeKind('allWeak')}
              >
                <strong>跨冊總錯題本</strong>
                <span>全 10 冊不熟／錯題・{allWeakCount} 則</span>
              </button>
            </div>
          </div>

          <div className="setup-group">
            <label className="setup-label">1. 本冊範圍／段考組合（{BOOKS_BY_ID[bookId].title}）</label>
            <div className="scope-grid">
              <button
                className={`choice-pill ${
                  scopeKind === 'units' && selectedUnits.length === allUnitNums.length
                    ? 'active'
                    : ''
                }`}
                onClick={() => applyPresetUnits(allUnitNums)}
              >
                全冊 ({concepts.length})
              </button>
              {examPresets.map((preset) => {
                const presetKey = preset.units.join(',');
                const isActive =
                  scopeKind === 'units' && selectedUnits.join(',') === presetKey;
                return (
                  <button
                    key={preset.label}
                    className={`choice-pill ${isActive ? 'active' : ''}`}
                    onClick={() => applyPresetUnits(preset.units)}
                  >
                    {preset.label}
                  </button>
                );
              })}
              <button
                className={`choice-pill ${scopeKind === 'weak' ? 'active' : ''}`}
                onClick={() => setScopeKind('weak')}
              >
                不熟／錯題 ({weakCount})
              </button>
              <button
                className={`choice-pill ${scopeKind === 'starred' ? 'active' : ''}`}
                onClick={() => setScopeKind('starred')}
              >
                ★ 收藏 ({starredCount})
              </button>
            </div>

            <div className="unit-picker-head">
              <span className="setup-sub-label">
                自訂勾選單元（目前題庫池：{scopedPool.length} 則）
              </span>
              {scopeKind === 'units' && selectedUnits.length > 0 && (
                <button className="text-link-btn" onClick={() => setSelectedUnits([])}>
                  清空勾選
                </button>
              )}
            </div>

            <div className="unit-multi-grid">
              {units.map((u) => {
                const count = concepts.filter((c) => c.unitNumber === u.unitNumber).length;
                const active = scopeKind === 'units' && selectedUnits.includes(u.unitNumber);
                return (
                  <button
                    key={u.unitNumber}
                    className={`unit-toggle-chip ${active ? 'active' : ''}`}
                    onClick={() => toggleUnit(u.unitNumber)}
                  >
                    <span className="ut-code">U{String(u.unitNumber).padStart(2, '0')}</span>
                    <span className="ut-title">{u.title}</span>
                    <span className="ut-count">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="setup-group">
            <label className="setup-label">2. 測驗模式</label>
            <div className="mode-grid">
              {[
                {
                  id: 'mixed' as QuizMode,
                  title: '綜合死神試煉',
                  desc: '混合選擇、填空與觀念抓錯是非題'
                },
                {
                  id: 'mcq' as QuizMode,
                  title: '名義互測（選擇）',
                  desc: '看名稱選精確定義，或看公式猜名詞'
                },
                {
                  id: 'cloze' as QuizMode,
                  title: '關鍵條件填空',
                  desc: '專練公式關鍵項與必要前提條件'
                },
                {
                  id: 'tf' as QuizMode,
                  title: '觀念抓錯是非',
                  desc: '故意挖掉前提陷阱，訓練精準判讀'
                }
              ].map((m) => (
                <button
                  key={m.id}
                  className={`mode-card ${mode === m.id ? 'active' : ''}`}
                  onClick={() => setMode(m.id)}
                >
                  <strong>{m.title}</strong>
                  <span>{m.desc}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="setup-group">
            <label className="setup-label">3. 題數設定</label>
            <div className="count-row">
              {([5, 10, 20, 999].includes(questionCount)
                ? [5, 10, 20, 999]
                : [5, 10, 20, questionCount, 999].sort((a, b) => a - b)
              ).map((n) => (
                <button
                  key={n}
                  className={`choice-pill ${questionCount === n ? 'active' : ''}`}
                  onClick={() => setQuestionCount(n)}
                >
                  {n === 999 ? '全部' : `${n} 題`}
                </button>
              ))}
            </div>
          </div>

          <div className="quiz-setup-actions">
            <button
              className="primary-btn full-width large"
              disabled={scopedPool.length === 0}
              onClick={() => startQuiz()}
            >
              <Swords size={18} />
              <span>
                {scopedPool.length === 0
                  ? '請至少勾選一個單元或確認範圍內有題目'
                  : `開始挑戰（共 ${Math.min(questionCount, scopedPool.length)} 題）`}
              </span>
            </button>

            <button
              type="button"
              className="secondary-btn full-width"
              disabled={scopeKind === 'units' && selectedUnits.length === 0}
              onClick={() =>
                onShareQuiz({
                  kind: 'quiz',
                  bookId,
                  scopeKind,
                  selectedUnits,
                  packId: scopeKind === 'pack' ? selectedPack : undefined,
                  mode,
                  questionCount
                })
              }
            >
              <QrCode size={17} />
              <span>分享這份測驗（連結／QR Code）</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (stage === 'playing') {
    const q = questions[currentIndex];
    const isAnswered = selectedOption !== null;
    const isCorrect = selectedOption === q.correctAnswer;
    const pct = Math.round(((currentIndex + (isAnswered ? 1 : 0)) / questions.length) * 100);
    const statType = toStatQuestionType(q.kind);
    const publicAccuracy = isAnswered
      ? extractPublicAccuracy(
          getGlobalBookStats?.((q.concept.bookId as ReadyBookId) || bookId),
          q.concept.id,
          statType
        )
      : null;

    return (
      <div className="view-container">
        <div className="quiz-topbar">
          <button className="ghost-btn compact" onClick={handleAbortQuiz}>
            <X size={15} />
            <span>結束</span>
          </button>
          <span className="quiz-counter">
            {currentIndex + 1} / {questions.length}
          </span>
          <span className={`combo-pill ${combo >= 2 ? 'hot' : ''}`}>
            <Flame size={14} />
            <span>{combo} 連斬</span>
          </span>
        </div>

        <div className="progress-track thin">
          <div className="progress-fill" style={{ width: `${pct}%` }} />
        </div>

        <div className="quiz-card">
          <div className="quiz-q-badges">
            <span className="kind-badge">{kindLabel(q.kind)}</span>
            <span className="unit-mini-tag">
              {q.concept.bookId !== bookId ? `${q.concept.book}・` : ''}U
              {String(q.concept.unitNumber).padStart(2, '0')}・{q.concept.category}
            </span>
          </div>

          <div className="quiz-prompt">
            <MathText
              text={q.prompt}
              blankSlot={
                <span className={`cloze-blank ${isAnswered ? 'filled' : ''}`}>
                  {isAnswered ? <MathText text={q.correctAnswer} /> : '（　？　）'}
                </span>
              }
            />
          </div>

          {q.formulaHint && (
            <div className="quiz-formula-hint">
              <MathFormula latex={q.formulaHint} displayMode />
            </div>
          )}

          <div className={`options-list ${q.kind === 'tf' ? 'tf-grid' : ''}`}>
            {q.options.map((opt, i) => {
              const isChosen = selectedOption === opt;
              const isRightOpt = opt === q.correctAnswer;
              let stateClass = '';
              if (isAnswered) {
                if (isRightOpt) stateClass = 'correct';
                else if (isChosen) stateClass = 'wrong';
                else stateClass = 'dimmed';
              }

              return (
                <button
                  key={i}
                  className={`option-btn ${stateClass}`}
                  disabled={isAnswered}
                  onClick={() => handleSelectOption(opt)}
                >
                  <span className="opt-letter">
                    {q.kind === 'tf' ? (i === 0 ? '○' : '×') : String.fromCharCode(65 + i)}
                  </span>
                  <span className="opt-content">
                    <MathText text={opt} />
                  </span>
                  {isAnswered && isRightOpt && <Check size={18} className="opt-status-icon" />}
                  {isAnswered && isChosen && !isRightOpt && (
                    <X size={18} className="opt-status-icon" />
                  )}
                </button>
              );
            })}
          </div>

          {isAnswered && (
            <div className={`feedback-panel ${isCorrect ? 'ok' : 'bad'}`}>
              <div className="feedback-head">
                {isCorrect ? (
                  <>
                    <CheckCircle2 size={18} />
                    <span>斬獲成功！觀念精準</span>
                  </>
                ) : (
                  <>
                    <XCircle size={18} />
                    <span>中陷阱了！已自動加入不熟複習清單</span>
                  </>
                )}
              </div>
              <p className="feedback-exp">
                <MathText text={q.explanation} />
              </p>
              <div className="feedback-pitfall">
                <AlertTriangle size={14} />
                <span>
                  <MathText text={q.concept.pitfall} />
                </span>
              </div>
              {publicAccuracy && (
                <div className="feedback-public-stat">
                  <div className="feedback-stat-head">
                    <span className="feedback-stat-title">
                      <BarChart3 size={14} />
                      <span>
                        {publicAccuracy.scope === 'type'
                          ? `全體${statTypeLabel(statType)}答對率`
                          : '此觀念全體答對率'}
                      </span>
                    </span>
                    <span className="feedback-stat-nums">
                      <strong>{publicAccuracy.rate}%</strong>
                      <small>（共 {publicAccuracy.answered} 人次作答）</small>
                    </span>
                  </div>
                  <div className="progress-track thin">
                    <div
                      className={`progress-fill ${publicAccuracy.rate < 50 ? 'warn-fill' : ''}`}
                      style={{ width: `${publicAccuracy.rate}%` }}
                    />
                  </div>
                </div>
              )}
              <button className="primary-btn full-width" onClick={handleNext}>
                <span>{currentIndex + 1 < questions.length ? '下一題' : '查看測驗成績單'}</span>
                <ArrowRight size={16} />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // 結算畫面
  const correctTotal = answers.filter((a) => a.ok).length;
  const wrongItems = answers.filter((a) => !a.ok);
  const score = questions.length ? Math.round((correctTotal / questions.length) * 100) : 0;

  return (
    <div className="view-container">
      <div className="summary-card">
        <Award size={44} className={score >= 80 ? 'icon-amber' : 'icon-indigo'} />
        <h2>試煉完成！</h2>
        <div className="summary-score">{score} 分</div>
        <p className="section-sub">
          答對 {correctTotal} / {questions.length} 題・最高連斬 {maxCombo} 題
        </p>

        <div className="summary-actions">
          {wrongItems.length > 0 && (
            <button
              className="primary-btn"
              onClick={() => startQuiz(wrongItems.map((w) => w.q.concept))}
            >
              <Flame size={16} />
              <span>只重練這 {wrongItems.length} 題錯題</span>
            </button>
          )}
          <button className="secondary-btn" onClick={() => setStage('setup')}>
            <RotateCcw size={16} />
            <span>重新設定測驗</span>
          </button>
        </div>
      </div>

      <section className="section-block">
        <div className="section-header">
          <h3>逐題檢討</h3>
        </div>
        <div className="review-list">
          {answers.map((item, idx) => (
            <div key={idx} className={`review-item ${item.ok ? 'ok' : 'bad'}`}>
              <div className="review-top">
                <span className="review-name">
                  {idx + 1}. <MathText text={item.q.concept.name} />
                </span>
                <span className={`review-badge ${item.ok ? 'ok' : 'bad'}`}>
                  {item.ok ? '正確' : '錯誤'}
                </span>
              </div>
              <p className="review-exp">
                <MathText text={item.q.explanation} />
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
