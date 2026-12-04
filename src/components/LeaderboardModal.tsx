import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Calendar,
  CloudOff,
  Crown,
  ExternalLink,
  Flame,
  Globe,
  LogIn,
  RefreshCw,
  Settings2,
  ShieldCheck,
  Skull,
  Target,
  Trophy,
  Users,
  X
} from 'lucide-react';
import {
  LeaderboardMetric,
  LeaderboardProfileDoc,
  LeaderboardScope,
  RosterClassMeta
} from '../types';
import { UseCloudSyncResult } from '../hooks/useCloudSync';
import {
  fetchLeaderboard,
  fetchRosterClasses,
  LeaderboardIndexRequiredError
} from '../firebase/cloudService';
import {
  computeQualifiedAccuracy,
  getIsoWeekKey,
  MIN_ACCURACY_LEADERBOARD_ANSWERS
} from '../firebase/helpers';

interface LeaderboardModalProps {
  open: boolean;
  onClose: () => void;
  cloud: UseCloudSyncResult;
  onOpenAccountSettings: () => void;
}

const METRIC_META: Record<
  LeaderboardMetric,
  {
    label: string;
    shortLabel: string;
    desc: string;
    unit: string;
  }
> = {
  weekly: {
    label: '本週答對',
    shortLabel: '週榜',
    desc: '每週一自動歸零重算，每週都有新機會衝上榜首',
    unit: '題'
  },
  combo: {
    label: '最高連斬',
    shortLabel: '連斬',
    desc: '單場死神測驗歷史最高連續答對紀錄',
    unit: '連斬'
  },
  mastered: {
    label: '總斬獲數',
    shortLabel: '總斬獲',
    desc: '全 10 冊累計已掌握（斬獲）之高中數學觀念總數',
    unit: '則'
  },
  accuracy: {
    label: '精準勝率',
    shortLabel: '勝率',
    desc: `累計測驗作答達 ${MIN_ACCURACY_LEADERBOARD_ANSWERS} 題以上之整體答對率排行`,
    unit: '%'
  }
};

function formatAccuracyTenths(tenths: number): string {
  const pct = Math.max(0, Math.min(1000, tenths)) / 10;
  return Number.isInteger(pct) ? `${pct}%` : `${pct.toFixed(1)}%`;
}

function getEntryMetricValue(entry: LeaderboardProfileDoc, metric: LeaderboardMetric): number {
  if (metric === 'weekly') return entry.weeklyCorrect;
  if (metric === 'combo') return entry.maxCombo;
  if (metric === 'mastered') return entry.masteredCount;
  return entry.qualifiedAccuracy ?? computeQualifiedAccuracy(entry.totalQuizAnswered, entry.totalQuizCorrect);
}

function formatPrimaryMetric(entry: LeaderboardProfileDoc, metric: LeaderboardMetric): string {
  if (metric === 'weekly') return `${entry.weeklyCorrect} 題`;
  if (metric === 'combo') return `${entry.maxCombo} 連斬`;
  if (metric === 'mastered') return `${entry.masteredCount} 則`;
  const val = getEntryMetricValue(entry, 'accuracy');
  return val >= 0 ? formatAccuracyTenths(val) : '未達標';
}

function formatSecondaryMetric(entry: LeaderboardProfileDoc, metric: LeaderboardMetric): string {
  if (metric === 'weekly') {
    if (entry.weeklyAnswered > 0) {
      const rate = Math.round((entry.weeklyCorrect / entry.weeklyAnswered) * 100);
      return `本週 ${entry.weeklyAnswered} 題・${rate}%`;
    }
    return '本週剛起步';
  }
  if (metric === 'combo') {
    return `累計答對 ${entry.totalQuizCorrect} 題`;
  }
  if (metric === 'mastered') {
    return `全 10 冊・最高 ${entry.maxCombo} 連斬`;
  }
  return `累計 ${entry.totalQuizCorrect} / ${entry.totalQuizAnswered} 題`;
}

function formatGapText(
  myVal: number,
  prevVal: number,
  metric: LeaderboardMetric
): string {
  const diff = prevVal - myVal;
  if (diff <= 0) return '與上一名同分，再答對 1 題就能反超！';
  if (metric === 'weekly') return `距離上一名還差 ${diff} 題`;
  if (metric === 'combo') return `距離上一名還差 ${diff} 連斬`;
  if (metric === 'mastered') return `距離上一名還差 ${diff} 則觀念`;
  const pctDiff = (diff / 10).toFixed(1);
  return `距離上一名還差 ${pctDiff}%`;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  open,
  onClose,
  cloud,
  onOpenAccountSettings
}) => {
  const userClassId = cloud.profile?.classId ?? null;
  const [scope, setScope] = useState<LeaderboardScope>(() => (userClassId ? 'class' : 'global'));
  const [metric, setMetric] = useState<LeaderboardMetric>('weekly');
  const [teacherClasses, setTeacherClasses] = useState<RosterClassMeta[]>([]);
  const [selectedTeacherClassId, setSelectedTeacherClassId] = useState<string>('');

  const [entries, setEntries] = useState<LeaderboardProfileDoc[]>([]);
  const [weekKey, setWeekKey] = useState<string>(() => getIsoWeekKey());
  const [fetchedAt, setFetchedAt] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [indexHelpUrl, setIndexHelpUrl] = useState<string | null>(null);
  const [enablingOptIn, setEnablingOptIn] = useState(false);

  // 每次開啟視窗時，若有歸班且先前無班級則自動導向本班，若為老師則順便載入可巡視班級清單
  useEffect(() => {
    if (!open) return;
    if (userClassId) {
      setScope('class');
    } else if (!cloud.isTeacher) {
      setScope('global');
    }
  }, [open, userClassId, cloud.isTeacher]);

  useEffect(() => {
    if (!open || !cloud.isTeacher || !cloud.user) return;
    let active = true;
    fetchRosterClasses()
      .then((list) => {
        if (!active) return;
        setTeacherClasses(list);
        if (list.length > 0 && !selectedTeacherClassId) {
          setSelectedTeacherClassId(userClassId || list[0].classId);
        }
      })
      .catch(() => {
        // 忽略教師班級清單讀取失敗
      });
    return () => {
      active = false;
    };
  }, [open, cloud.isTeacher, cloud.user, userClassId, selectedTeacherClassId]);

  const effectiveClassId = cloud.isTeacher
    ? selectedTeacherClassId || userClassId || null
    : userClassId;

  const loadBoard = useCallback(
    async (forceRefresh = false) => {
      if (!open || !cloud.configured || !cloud.user) return;
      if (scope === 'class' && !effectiveClassId) {
        setEntries([]);
        setErrorMsg(null);
        setIndexHelpUrl(null);
        return;
      }

      setLoading(true);
      setErrorMsg(null);
      setIndexHelpUrl(null);
      try {
        const res = await fetchLeaderboard({
          scope,
          metric,
          classId: effectiveClassId,
          forceRefresh
        });
        setEntries(res.entries);
        setWeekKey(res.weekKey);
        setFetchedAt(res.fetchedAt);
      } catch (err) {
        if (err instanceof LeaderboardIndexRequiredError) {
          setErrorMsg(err.message);
          setIndexHelpUrl(err.indexUrl);
        } else {
          console.error('[LeaderboardModal] 讀取排行榜失敗', err);
          setErrorMsg('讀取排行榜失敗，請確認網路連線正常或稍後再試。');
        }
        setEntries([]);
      } finally {
        setLoading(false);
      }
    },
    [open, cloud.configured, cloud.user, scope, metric, effectiveClassId]
  );

  useEffect(() => {
    void loadBoard(false);
  }, [loadBoard]);

  const myUid = cloud.profile?.uid ?? null;
  const myRankIndex = useMemo(() => {
    if (!myUid) return -1;
    return entries.findIndex((e) => e.uid === myUid);
  }, [entries, myUid]);

  const myCurrentMetricValue = useMemo(() => {
    const p = cloud.profile;
    if (!p) return 0;
    if (metric === 'weekly') {
      return p.stats.weekKey === weekKey ? p.stats.weeklyCorrect : 0;
    }
    if (metric === 'combo') return p.stats.maxCombo;
    if (metric === 'mastered') return p.stats.masteredCount;
    return computeQualifiedAccuracy(p.stats.totalQuizAnswered, p.stats.totalQuizCorrect);
  }, [cloud.profile, metric, weekKey]);

  const handleQuickOptIn = async () => {
    if (!cloud.profile || cloud.profile.moderation.isBannedFromLeaderboard) return;
    setEnablingOptIn(true);
    const ok = await cloud.savePreferences({
      nickname: cloud.profile.nickname,
      avatarEmoji: cloud.profile.avatarEmoji,
      showOnLeaderboard: true
    });
    setEnablingOptIn(false);
    if (ok) {
      void loadBoard(true);
    }
  };

  if (!open) return null;

  const topThree = entries.slice(0, 3);
  const restEntries = entries.slice(3);
  const currentMetricMeta = METRIC_META[metric];

  const formatTime = (ts: number | null) => {
    if (!ts) return '';
    try {
      return new Date(ts).toLocaleTimeString('zh-TW', {
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return '';
    }
  };

  const renderMetricIcon = (m: LeaderboardMetric) => {
    if (m === 'weekly') return <Calendar size={14} />;
    if (m === 'combo') return <Flame size={14} />;
    if (m === 'mastered') return <Skull size={14} />;
    return <Target size={14} />;
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet leaderboard-modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="share-modal-head-title">
            <div className="share-title-row">
              <Trophy size={19} className="icon-amber" />
              <h3>死神排行榜</h3>
              <span className="lb-week-pill">{weekKey}</span>
            </div>
            <p className="modal-sub">
              僅顯示自願上榜之匿名暱稱與指標，絕不公開真實姓名或個人筆記
            </p>
          </div>
          <div className="lb-header-right">
            {cloud.configured && cloud.user && (
              <button
                type="button"
                className="icon-btn"
                onClick={() => void loadBoard(true)}
                disabled={loading}
                title="重新整理排行榜"
                aria-label="重新整理排行榜"
              >
                <RefreshCw size={16} className={loading ? 'spin-icon' : ''} />
              </button>
            )}
            <button type="button" className="icon-btn" onClick={onClose} aria-label="關閉排行榜">
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="modal-body">
          {/* 1. 本機離線模式 */}
          {!cloud.configured && (
            <div className="cloud-info-box">
              <div className="cloud-info-head">
                <CloudOff size={16} />
                <strong>排行榜需啟用雲端服務</strong>
              </div>
              <p>
                目前網站運行於本機離線模式，尚未連線至 Firebase 雲端資料庫。完成雲端設定後即可開啟班級與全站排行榜。
              </p>
            </div>
          )}

          {/* 2. 未登入引導畫面 */}
          {cloud.configured && !cloud.user && (
            <div className="cloud-section-stack">
              {cloud.inAppWarning && (
                <div className="inapp-warning-box">
                  <div className="inapp-warning-head">
                    <AlertTriangle size={16} />
                    <strong>請改用 Chrome / Safari 登入</strong>
                  </div>
                  <p>{cloud.inAppWarning}</p>
                </div>
              )}

              <div className="lb-guest-hero">
                <div className="lb-guest-icon">
                  <Crown size={28} />
                </div>
                <h4>登入解鎖班級與全站排行榜</h4>
                <p>
                  比拼本週刷題斬獲、單場最高連斬、全 10 冊總斬獲與精準勝率！登入後可自行決定是否公開上榜與設定匿名暱稱。
                </p>
              </div>

              <div className="cloud-benefit-list">
                <div className="cloud-benefit-item">
                  <Calendar size={15} className="icon-amber" />
                  <span>每週一自動重置「本週答對榜」，新手與老手都有機會登頂</span>
                </div>
                <div className="cloud-benefit-item">
                  <Users size={15} className="icon-green" />
                  <span>名冊內同學自動切入「本班排行」，全站可角逐 Top 20 殿堂</span>
                </div>
                <div className="cloud-benefit-item">
                  <ShieldCheck size={15} className="icon-indigo" />
                  <span>採用自訂暱稱＋頭像，預設關閉上榜，隨時可自由開關</span>
                </div>
              </div>

              <button
                type="button"
                className="primary-btn full-width large"
                disabled={Boolean(cloud.inAppWarning)}
                onClick={() => cloud.signInWithGoogle()}
              >
                <LogIn size={17} />
                <span>使用 Google 帳號登入看榜</span>
              </button>
            </div>
          )}

          {/* 3. 已登入排行榜主體 */}
          {cloud.configured && cloud.user && (
            <div className="lb-content-stack">
              {/* 範圍切換：本班 vs 全站 */}
              <div className="help-role-tabs" role="tablist" aria-label="排行榜範圍">
                <button
                  type="button"
                  role="tab"
                  aria-selected={scope === 'class'}
                  className={`share-mode-btn ${scope === 'class' ? 'active' : ''}`}
                  onClick={() => setScope('class')}
                >
                  <Users size={14} />
                  <span>
                    {userClassId && !cloud.isTeacher ? `本班排行（${userClassId}）` : '班級排行'}
                  </span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={scope === 'global'}
                  className={`share-mode-btn ${scope === 'global' ? 'active' : ''}`}
                  onClick={() => setScope('global')}
                >
                  <Globe size={14} />
                  <span>全站 Top 20</span>
                </button>
              </div>

              {/* 教師巡視各班下拉選單 */}
              {scope === 'class' && cloud.isTeacher && teacherClasses.length > 0 && (
                <div className="lb-teacher-class-bar">
                  <span className="lb-teacher-label">檢視班級：</span>
                  <select
                    className="select-input compact-input"
                    value={effectiveClassId ?? ''}
                    onChange={(e) => setSelectedTeacherClassId(e.target.value)}
                  >
                    {teacherClasses.map((c) => (
                      <option key={c.classId} value={c.classId}>
                        {c.classId}（名冊 {c.count} 人）
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* 四榜指標切換 */}
              <div className="lb-metric-grid" role="tablist" aria-label="排行指標">
                {(['weekly', 'combo', 'mastered', 'accuracy'] as LeaderboardMetric[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    role="tab"
                    aria-selected={metric === m}
                    className={`lb-metric-btn ${metric === m ? 'active' : ''}`}
                    onClick={() => setMetric(m)}
                  >
                    {renderMetricIcon(m)}
                    <span>{METRIC_META[m].label}</span>
                  </button>
                ))}
              </div>

              <div className="lb-metric-meta-row">
                <span>{currentMetricMeta.desc}</span>
                {fetchedAt && <span className="lb-updated-time">更新 {formatTime(fetchedAt)}</span>}
              </div>

              {/* 本班未歸班提示 */}
              {scope === 'class' && !effectiveClassId && (
                <div className="lb-empty-card">
                  <Users size={26} className="icon-muted" />
                  <strong>
                    {cloud.isTeacher ? '尚未匯入任何班級名冊' : '你的帳號尚未綁定班級名冊'}
                  </strong>
                  <p>
                    {cloud.isTeacher
                      ? '請先於「教師後台 → 名冊管理」匯入班級清單，即可在此檢視各班排行榜。'
                      : '若你是修課同學，請確認使用的是學校 Email；一般使用者可直接切到「全站 Top 20」與大家切磋！'}
                  </p>
                  <button
                    type="button"
                    className="secondary-btn compact"
                    onClick={() => setScope('global')}
                  >
                    <Globe size={14} />
                    <span>切換到全站 Top 20</span>
                  </button>
                </div>
              )}

              {/* 錯誤與缺少索引處理 */}
              {errorMsg && (scope === 'global' || effectiveClassId) && (
                <div className="lb-error-card">
                  <div className="lb-error-head">
                    <AlertTriangle size={16} />
                    <strong>
                      {indexHelpUrl && !cloud.isTeacher
                        ? '排行榜索引建置中'
                        : '暫時無法載入此榜單'}
                    </strong>
                  </div>
                  <p>
                    {indexHelpUrl && !cloud.isTeacher
                      ? '管理員正在啟用此榜單的雲端索引，請稍後再來查看，或先切換其他榜單。'
                      : errorMsg}
                  </p>
                  {indexHelpUrl && cloud.isTeacher && (
                    <div className="lb-teacher-index-box">
                      <p>
                        教師專屬快捷：點擊下方按鈕可直接前往 Firebase Console 建立本榜單對應的
                        Composite Index（建立後約 1–2 分鐘生效）。
                      </p>
                      <a
                        href={indexHelpUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="primary-btn compact"
                      >
                        <ExternalLink size={14} />
                        <span>一鍵前往 Firebase 建立此索引</span>
                      </a>
                    </div>
                  )}
                </div>
              )}

              {/* 載入中骨架 */}
              {loading && (scope === 'global' || effectiveClassId) && (
                <div className="lb-loading-list">
                  {[1, 2, 3, 4].map((n) => (
                    <div key={n} className="lb-skeleton-row" />
                  ))}
                </div>
              )}

              {/* 尚無上榜者空狀態 */}
              {!loading && !errorMsg && (scope === 'global' || effectiveClassId) && entries.length === 0 && (
                <div className="lb-empty-card">
                  <Award size={28} className="icon-amber" />
                  <strong>目前還沒有人登上這個榜單！</strong>
                  <p>
                    {metric === 'accuracy'
                      ? `尚無公開上榜者達到 ${MIN_ACCURACY_LEADERBOARD_ANSWERS} 題勝率門檻，搶先達標就能獨佔榜首！`
                      : metric === 'weekly'
                        ? `本週（${weekKey}）尚未有人完成測驗並公開上榜，快去死神測驗搶下本週頭香！`
                        : '快開啟下方「公開上榜」並完成一場測驗，成為第一位登榜的死神收割者！'}
                  </p>
                </div>
              )}

              {/* 榜單主體：前三名頒獎台 ＋ 第 4 名以下列表 */}
              {!loading && !errorMsg && entries.length > 0 && (
                <>
                  <div className="lb-podium-grid">
                    {topThree.map((entry, idx) => {
                      const rank = idx + 1;
                      const isMe = entry.uid === myUid;
                      const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : '🥉';
                      return (
                        <div
                          key={entry.uid}
                          className={`lb-podium-card rank-${rank} ${isMe ? 'is-me' : ''}`}
                        >
                          <div className="lb-podium-medal">{medal}</div>
                          <div className="lb-podium-avatar">{entry.avatarEmoji || '💀'}</div>
                          <div className="lb-podium-name" title={entry.nickname}>
                            <span>{entry.nickname}</span>
                            {isMe && <span className="lb-me-tag">你</span>}
                          </div>
                          {scope === 'global' && entry.classId && (
                            <span className="lb-class-pill">{entry.classId}</span>
                          )}
                          <div className="lb-podium-score">
                            {formatPrimaryMetric(entry, metric)}
                          </div>
                          <div className="lb-podium-sub">
                            {formatSecondaryMetric(entry, metric)}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {restEntries.length > 0 && (
                    <div className="lb-rows-list">
                      {restEntries.map((entry, idx) => {
                        const rank = idx + 4;
                        const isMe = entry.uid === myUid;
                        return (
                          <div key={entry.uid} className={`lb-row ${isMe ? 'is-me' : ''}`}>
                            <span className="lb-row-rank">#{rank}</span>
                            <span className="lb-row-avatar">{entry.avatarEmoji || '💀'}</span>
                            <div className="lb-row-identity">
                              <div className="lb-row-name-line">
                                <strong>{entry.nickname}</strong>
                                {isMe && <span className="lb-me-tag">你</span>}
                                {scope === 'global' && entry.classId && (
                                  <span className="lb-class-pill">{entry.classId}</span>
                                )}
                              </div>
                              <span className="lb-row-sub">
                                {formatSecondaryMetric(entry, metric)}
                              </span>
                            </div>
                            <strong className="lb-row-score">
                              {formatPrimaryMetric(entry, metric)}
                            </strong>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}

              {/* 底部固定：我的目前排名 / 一鍵開啟上榜引導 */}
              {cloud.profile && (
                <div className="lb-my-footer">
                  {cloud.profile.moderation.isBannedFromLeaderboard ? (
                    <div className="lb-my-notice">
                      <AlertTriangle size={15} className="icon-amber" />
                      <span>此帳號目前暫停公開上榜，個人學習同步功能不受影響。</span>
                    </div>
                  ) : !cloud.profile.showOnLeaderboard ? (
                    <div className="lb-optin-banner">
                      <div className="lb-optin-copy">
                        <strong>目前為匿名隱身狀態（未上榜）</strong>
                        <span>
                          你的代號「{cloud.profile.avatarEmoji} {cloud.profile.nickname}
                          」已準備好，開啟後即可加入排名！
                        </span>
                      </div>
                      <div className="lb-optin-actions">
                        <button
                          type="button"
                          className="primary-btn compact"
                          disabled={enablingOptIn}
                          onClick={() => void handleQuickOptIn()}
                        >
                          <Trophy size={14} />
                          <span>{enablingOptIn ? '開啟中...' : '一鍵加入排行'}</span>
                        </button>
                        <button
                          type="button"
                          className="ghost-btn compact"
                          onClick={() => {
                            onClose();
                            onOpenAccountSettings();
                          }}
                        >
                          <Settings2 size={14} />
                          <span>改暱稱</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="lb-my-rank-bar">
                      <div className="lb-my-left">
                        <span className="lb-my-avatar">{cloud.profile.avatarEmoji || '💀'}</span>
                        <div className="lb-my-text">
                          <div className="lb-my-title">
                            <strong>{cloud.profile.nickname}</strong>
                            {myRankIndex >= 0 ? (
                              <span className="lb-my-rank-badge">目前第 {myRankIndex + 1} 名</span>
                            ) : (
                              <span className="lb-my-rank-badge muted">尚未入榜</span>
                            )}
                          </div>
                          <span className="lb-my-hint">
                            {myRankIndex === 0
                              ? '👑 目前稱霸榜首，繼續保持連勝節奏！'
                              : myRankIndex > 0
                                ? formatGapText(
                                    getEntryMetricValue(entries[myRankIndex], metric),
                                    getEntryMetricValue(entries[myRankIndex - 1], metric),
                                    metric
                                  )
                                : metric === 'accuracy' &&
                                    cloud.profile.stats.totalQuizAnswered <
                                      MIN_ACCURACY_LEADERBOARD_ANSWERS
                                  ? `累計已答 ${cloud.profile.stats.totalQuizAnswered} / ${MIN_ACCURACY_LEADERBOARD_ANSWERS} 題，再答 ${
                                      MIN_ACCURACY_LEADERBOARD_ANSWERS -
                                      cloud.profile.stats.totalQuizAnswered
                                    } 題即可入榜！`
                                  : myCurrentMetricValue <= 0
                                    ? '完成一場死神測驗即可刷新你的排行成績！'
                                    : scope === 'global'
                                      ? '目前尚未擠進全站 Top 20，再衝幾題就能登榜！'
                                      : '資料已同步，點右上角重新整理可查看最新名次。'}
                          </span>
                        </div>
                      </div>
                      <div className="lb-my-right">
                        <strong className="lb-my-score">
                          {metric === 'accuracy'
                            ? myCurrentMetricValue >= 0
                              ? formatAccuracyTenths(myCurrentMetricValue)
                              : `${cloud.profile.stats.totalQuizAnswered}/${MIN_ACCURACY_LEADERBOARD_ANSWERS} 題`
                            : `${myCurrentMetricValue} ${currentMetricMeta.unit}`}
                        </strong>
                        <button
                          type="button"
                          className="text-link-btn"
                          onClick={() => {
                            onClose();
                            onOpenAccountSettings();
                          }}
                        >
                          編輯暱稱／隱私
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
