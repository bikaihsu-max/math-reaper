/**
 * F04：純 Web Audio API 合成音效與行動裝置微震動引擎
 * - 零外部音檔、離線可用、自動處理 iOS / Chrome 首次互動解鎖
 * - 靜音狀態持久化存於 localStorage（靜音時同步關閉震動避免課堂干擾）
 */

const SOUND_MUTE_STORAGE_KEY = 'math_reaper_sound_muted_v1';

let sharedAudioCtx: AudioContext | null = null;
let cachedMuted: boolean | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedAudioCtx) {
    try {
      sharedAudioCtx = new AudioCtx();
    } catch {
      return null;
    }
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {
      // 忽略尚未經使用者手勢觸發前的暫停狀態
    });
  }
  return sharedAudioCtx;
}

export function isSoundMuted(): boolean {
  if (cachedMuted !== null) return cachedMuted;
  try {
    cachedMuted = window.localStorage.getItem(SOUND_MUTE_STORAGE_KEY) === '1';
  } catch {
    cachedMuted = false;
  }
  return cachedMuted;
}

export function setSoundMuted(muted: boolean): boolean {
  cachedMuted = muted;
  try {
    window.localStorage.setItem(SOUND_MUTE_STORAGE_KEY, muted ? '1' : '0');
  } catch {
    // 忽略隱私模式儲存例外
  }
  if (!muted) {
    playToggleOnSound();
  }
  return muted;
}

function triggerVibrate(pattern: number | number[]): void {
  if (isSoundMuted()) return;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // 忽略不支援或被權限限制之裝置
  }
}

interface ToneStep {
  freq: number;
  endFreq?: number;
  startOffset: number;
  duration: number;
  type?: OscillatorType;
  gain?: number;
}

function playSequence(steps: ToneStep[]): void {
  if (isSoundMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + 0.005;
  for (const step of steps) {
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    osc.type = step.type ?? 'triangle';

    const t0 = now + step.startOffset;
    const t1 = t0 + step.duration;
    const peakGain = step.gain ?? 0.14;

    osc.frequency.setValueAtTime(step.freq, t0);
    if (step.endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, step.endFreq), t1);
    }

    gainNode.gain.setValueAtTime(0.0001, t0);
    gainNode.gain.linearRampToValueAtTime(peakGain, t0 + 0.014);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, t1);

    osc.connect(gainNode);
    gainNode.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t1 + 0.02);
  }
}

/** 開啟音效時的輕脆提示音 */
export function playToggleOnSound(): void {
  playSequence([
    { freq: 660, startOffset: 0, duration: 0.08, type: 'sine', gain: 0.1 },
    { freq: 880, startOffset: 0.06, duration: 0.1, type: 'sine', gain: 0.1 }
  ]);
}

/** 答對與連斬回饋音效（連斬越高音高漸升，5 連斬以上加高音星耀尾音） */
export function playCorrectFeedback(combo: number): void {
  const safeCombo = Math.max(1, combo);
  // 每多一斬上升約一個全音，最高封頂不刺耳
  const semitoneShift = Math.min(safeCombo - 1, 7);
  const ratio = Math.pow(2, semitoneShift / 12);

  if (safeCombo >= 5) {
    playSequence([
      { freq: 523.25 * ratio, startOffset: 0, duration: 0.08, type: 'triangle', gain: 0.13 },
      { freq: 659.25 * ratio, startOffset: 0.065, duration: 0.09, type: 'triangle', gain: 0.14 },
      { freq: 783.99 * ratio, startOffset: 0.13, duration: 0.12, type: 'sine', gain: 0.14 },
      { freq: 1046.5 * ratio, startOffset: 0.19, duration: 0.18, type: 'sine', gain: 0.12 }
    ]);
    triggerVibrate([16, 28, 28]);
    return;
  }

  if (safeCombo >= 2) {
    playSequence([
      { freq: 523.25 * ratio, startOffset: 0, duration: 0.08, type: 'triangle', gain: 0.13 },
      { freq: 659.25 * ratio, startOffset: 0.065, duration: 0.11, type: 'triangle', gain: 0.14 },
      { freq: 783.99 * ratio, startOffset: 0.13, duration: 0.14, type: 'sine', gain: 0.13 }
    ]);
    triggerVibrate([16, 24, 22]);
    return;
  }

  playSequence([
    { freq: 523.25, startOffset: 0, duration: 0.08, type: 'triangle', gain: 0.12 },
    { freq: 659.25, startOffset: 0.07, duration: 0.14, type: 'triangle', gain: 0.13 }
  ]);
  triggerVibrate(18);
}

/** 踩雷答錯回饋音效（溫和低沉雙拍，不刺耳） */
export function playWrongFeedback(): void {
  playSequence([
    { freq: 220, endFreq: 175, startOffset: 0, duration: 0.13, type: 'sawtooth', gain: 0.09 },
    { freq: 170, endFreq: 125, startOffset: 0.12, duration: 0.18, type: 'triangle', gain: 0.12 }
  ]);
  triggerVibrate([40, 30, 50]);
}

/** 限時模式倒數最後 5 秒滴答聲 */
export function playCountdownTick(urgent: boolean): void {
  playSequence([
    {
      freq: urgent ? 960 : 740,
      startOffset: 0,
      duration: 0.055,
      type: 'sine',
      gain: urgent ? 0.09 : 0.06
    }
  ]);
}

/** 限時超時判錯音效 */
export function playTimeoutFeedback(): void {
  playSequence([
    { freq: 340, endFreq: 210, startOffset: 0, duration: 0.15, type: 'sawtooth', gain: 0.09 },
    { freq: 210, endFreq: 110, startOffset: 0.14, duration: 0.26, type: 'triangle', gain: 0.13 }
  ]);
  triggerVibrate([65, 35, 65]);
}

/** 測驗完成過關凱旋音效 */
export function playVictoryFeedback(): void {
  playSequence([
    { freq: 523.25, startOffset: 0, duration: 0.1, type: 'triangle', gain: 0.12 },
    { freq: 659.25, startOffset: 0.09, duration: 0.1, type: 'triangle', gain: 0.13 },
    { freq: 783.99, startOffset: 0.18, duration: 0.12, type: 'triangle', gain: 0.13 },
    { freq: 1046.5, startOffset: 0.28, duration: 0.28, type: 'sine', gain: 0.14 }
  ]);
  triggerVibrate([20, 30, 20, 30, 45]);
}

/** 三命生存戰生命歸零陣亡音效 */
export function playDefeatFeedback(): void {
  playSequence([
    { freq: 329.63, startOffset: 0, duration: 0.15, type: 'triangle', gain: 0.12 },
    { freq: 293.66, startOffset: 0.14, duration: 0.15, type: 'triangle', gain: 0.12 },
    { freq: 261.63, startOffset: 0.28, duration: 0.16, type: 'triangle', gain: 0.12 },
    { freq: 196.0, endFreq: 155, startOffset: 0.43, duration: 0.34, type: 'sawtooth', gain: 0.09 }
  ]);
  triggerVibrate([80, 45, 110]);
}

/** F05：閃卡翻面輕觸回饋 */
export function playCardFlipFeedback(): void {
  playSequence([
    { freq: 420, endFreq: 560, startOffset: 0, duration: 0.055, type: 'sine', gain: 0.06 }
  ]);
  triggerVibrate(10);
}

/** F05：閃卡星號收藏切換輕提示 */
export function playStarToggleFeedback(starred: boolean): void {
  playSequence(
    starred
      ? [
          { freq: 660, startOffset: 0, duration: 0.06, type: 'sine', gain: 0.08 },
          { freq: 990, startOffset: 0.05, duration: 0.09, type: 'sine', gain: 0.09 }
        ]
      : [{ freq: 520, endFreq: 390, startOffset: 0, duration: 0.07, type: 'sine', gain: 0.07 }]
  );
  triggerVibrate(12);
}
