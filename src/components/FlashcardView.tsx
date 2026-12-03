import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Flame,
  RotateCcw,
  ShieldAlert,
  Shuffle,
  Star
} from 'lucide-react';
import { BookUnitMeta, ConceptItem, ConceptUserRecord, MasteryLevel } from '../types';
import {
  EXAM_PACKS,
  ExamPackId,
  getAllWeakConcepts,
  getPackConcepts,
  isExamPackId
} from '../data/examPacks';
import { MathFormula, MathText } from './MathText';

interface FlashcardViewProps {
  bookId: string;
  concepts: ConceptItem[];
  units: BookUnitMeta[];
  initialScope: string;
  getRecord: (id: string) => ConceptUserRecord;
  onToggleStar: (id: string) => void;
  onSetMastery: (id: string, mastery: MasteryLevel) => void;
}

export const FlashcardView: React.FC<FlashcardViewProps> = ({
  bookId,
  concepts,
  units,
  initialScope,
  getRecord,
  onToggleStar,
  onSetMastery
}) => {
  const [scope, setScope] = useState<string>(initialScope);
  const [direction, setDirection] = useState<'name-to-def' | 'formula-to-name'>('name-to-def');
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  React.useEffect(() => {
    setScope(initialScope);
    setIndex(0);
    setFlipped(false);
  }, [initialScope]);

  const deck = useMemo(() => {
    let base: ConceptItem[];
    const packId = scope.startsWith('pack-') ? scope.slice(5) : null;
    if (isExamPackId(packId)) {
      base = getPackConcepts(packId as ExamPackId);
    } else if (scope === 'allWeak') {
      base = getAllWeakConcepts(getRecord);
    } else {
      base = concepts.filter((c) => {
        if (scope.startsWith('unit-')) {
          const uNum = Number(scope.replace('unit-', ''));
          return c.unitNumber === uNum;
        }
        if (scope === 'starred') return getRecord(c.id).starred;
        if (scope === 'weak') {
          const rec = getRecord(c.id);
          return rec.mastery !== 'mastered';
        }
        return true;
      });
    }

    if (shuffleSeed === 0) return base;
    const copy = [...base];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [concepts, scope, shuffleSeed]);

  const current = deck[index];

  const handleGrade = (mastery: MasteryLevel) => {
    if (!current) return;
    onSetMastery(current.id, mastery);
    setFlipped(false);
    setIndex((prev) => (prev + 1 < deck.length ? prev + 1 : 0));
  };

  return (
    <div className="view-container flashcard-view">
      <div className="fc-controls">
        <select
          className="unit-select"
          value={scope}
          onChange={(e) => {
            setScope(e.target.value);
            setIndex(0);
            setFlipped(false);
          }}
        >
          <option value="all">全部觀念（{concepts.length}）</option>
          {units.map((u) => (
            <option key={u.unitNumber} value={`unit-${u.unitNumber}`}>
              U{String(u.unitNumber).padStart(2, '0')} {u.title}
            </option>
          ))}
          <option value="weak">尚未斬獲</option>
          <option value="starred">★ 星號收藏</option>
          <optgroup label="跨冊大考範圍">
            {EXAM_PACKS.map((pack) => (
              <option key={pack.id} value={`pack-${pack.id}`}>
                {pack.label}（{pack.desc}）
              </option>
            ))}
            <option value="allWeak">跨冊總錯題本（全 10 冊）</option>
          </optgroup>
        </select>

        <button
          className="ghost-btn"
          onClick={() => {
            setDirection((d) => (d === 'name-to-def' ? 'formula-to-name' : 'name-to-def'));
            setFlipped(false);
          }}
        >
          <RotateCcw size={14} />
          <span>{direction === 'name-to-def' ? '看名想定義' : '看式猜名稱'}</span>
        </button>

        <button
          className="ghost-btn"
          onClick={() => {
            setShuffleSeed((s) => s + 1);
            setIndex(0);
            setFlipped(false);
          }}
        >
          <Shuffle size={14} />
          <span>洗牌</span>
        </button>
      </div>

      {!current ? (
        <div className="empty-state">
          <CheckCircle2 size={40} className="icon-green" />
          <p>這個範圍內目前沒有待複習卡片！</p>
          <button className="secondary-btn" onClick={() => setScope('all')}>
            切換回全部觀念
          </button>
        </div>
      ) : (
        <>
          <div className="fc-progress-row">
            <span>
              第 <strong>{index + 1}</strong> / {deck.length} 張
            </span>
            <button
              className={`star-btn ${getRecord(current.id).starred ? 'starred' : ''}`}
              onClick={() => onToggleStar(current.id)}
            >
              <Star size={18} fill={getRecord(current.id).starred ? 'currentColor' : 'none'} />
            </button>
          </div>

          <div
            className={`flashcard ${flipped ? 'is-flipped' : ''}`}
            onClick={() => setFlipped((f) => !f)}
          >
            {!flipped ? (
              <div className="fc-face fc-front">
                <div className="fc-badges">
                  <span className={`cat-badge cat-${current.category}`}>{current.category}</span>
                  <span className="unit-mini-tag">
                    {current.bookId !== bookId ? `${current.book}・` : ''}U
                    {String(current.unitNumber).padStart(2, '0')} {current.unitTitle}
                  </span>
                </div>

                {direction === 'name-to-def' ? (
                  <div className="fc-prompt-center">
                    <h2 className="fc-big-title">
                      <MathText text={current.name} />
                    </h2>
                    <p className="fc-sub-en">{current.enName}</p>
                    <p className="fc-hint">請在腦中默背定義、公式與適用前提條件</p>
                  </div>
                ) : (
                  <div className="fc-prompt-center">
                    <div className="fc-big-formula">
                      <MathFormula latex={current.symbol} displayMode />
                    </div>
                    <p className="fc-hint">這是哪一個定義、定理或性質？</p>
                  </div>
                )}

                <span className="tap-cue">點擊卡片翻面檢核</span>
              </div>
            ) : (
              <div className="fc-face fc-back">
                <div className="fc-back-head">
                  <h3>
                    <MathText text={current.name} />
                  </h3>
                  <div className="symbol-pill">
                    <MathFormula latex={current.symbol} />
                  </div>
                </div>

                <div className="fc-back-section">
                  <div className="detail-label">嚴謹敘述</div>
                  <p>
                    <MathText text={current.statement} />
                  </p>
                </div>

                <div className="detail-box condition-box compact">
                  <div className="detail-label">
                    <ShieldAlert size={14} />
                    <span>適用前提</span>
                  </div>
                  <p>
                    <MathText text={current.conditions} />
                  </p>
                </div>

                <div className="detail-box pitfall-box compact">
                  <div className="detail-label">
                    <AlertTriangle size={14} />
                    <span>死神陷阱</span>
                  </div>
                  <p>
                    <MathText text={current.pitfall} />
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="fc-grade-bar">
            <button
              className="grade-btn danger"
              onClick={() => handleGrade('learning')}
            >
              <Flame size={17} />
              <span>不熟，再練</span>
            </button>
            <button
              className="grade-btn success"
              onClick={() => handleGrade('mastered')}
            >
              <CheckCircle2 size={17} />
              <span>已斬獲！</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
};
