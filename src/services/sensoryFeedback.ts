/**
 * Subtle Web Audio API synthesis & Vibration API haptics engine for StereoLab 3D.
 * Designed for crisp, restrained scientific-instrument tactile feedback—never loud or jarring.
 */

export type SensoryCue =
  | 'atomSelect'
  | 'bondInteract'
  | 'bondCreate'
  | 'bondCycle'
  | 'atomDelete'
  | 'stereoFlip'
  | 'rulerMeasure'
  | 'quizSelect'
  | 'quizCorrect'
  | 'quizPartial'
  | 'quizIncorrect'
  | 'quizComplete'
  | 'polarimeterLock';

export interface SensoryCueOptions {
  element?: string;
  bondOrder?: 1 | 2 | 3;
  bondStereo?: 'NONE' | 'WEDGE' | 'DASH' | string;
}

export interface ToneNote {
  freqHz: number;
  endFreqHz?: number;
  delayMs: number;
  durationMs: number;
  type: 'sine' | 'triangle';
  gainScale: number; // relative amplitude before master subtle volume scaling
}

export interface SensoryRecipe {
  cue: SensoryCue;
  notes: ToneNote[];
  vibrationPattern: number[];
}

export interface SensoryPreferences {
  audioEnabled: boolean;
  hapticsEnabled: boolean;
  /** Subtle normalized volume scalar in [0.15, 0.80] (default 0.40). */
  volume: number;
}

export const SENSORY_PREFS_STORAGE_KEY = 'stereolab_sensory_prefs_v1';

export const DEFAULT_SENSORY_PREFS: SensoryPreferences = {
  audioEnabled: true,
  hapticsEnabled: true,
  volume: 0.4,
};

const ELEMENT_PITCH_MAP: Record<string, number> = {
  H: 860,
  B: 720,
  C: 620,
  N: 680,
  O: 740,
  F: 790,
  P: 540,
  S: 500,
  Cl: 470,
  Br: 410,
  I: 360,
};

/**
 * Pure helper mapping chemical element symbol to a subtle crystalline acoustic pitch (Hz).
 * Lighter atoms sound slightly brighter; heavier halogens/chalcogens sound warmer.
 */
export function getElementAudioPitch(element?: string): number {
  if (!element) return 620;
  const normalized = element.trim();
  if (ELEMENT_PITCH_MAP[normalized]) return ELEMENT_PITCH_MAP[normalized];
  // Fallback deterministic subtle pitch for transition metals / other elements
  const firstCode = normalized.charCodeAt(0) || 67;
  return 440 + ((firstCode * 17) % 180);
}

/**
 * Sanitize and clamp sensory preferences safely.
 */
export function sanitizeSensoryPreferences(
  input: Partial<SensoryPreferences> | null | undefined,
): SensoryPreferences {
  const audioEnabled =
    typeof input?.audioEnabled === 'boolean'
      ? input.audioEnabled
      : DEFAULT_SENSORY_PREFS.audioEnabled;
  const hapticsEnabled =
    typeof input?.hapticsEnabled === 'boolean'
      ? input.hapticsEnabled
      : DEFAULT_SENSORY_PREFS.hapticsEnabled;
  const rawVol =
    typeof input?.volume === 'number' && Number.isFinite(input.volume)
      ? input.volume
      : DEFAULT_SENSORY_PREFS.volume;
  const volume = Math.min(0.8, Math.max(0.15, Math.round(rawVol * 100) / 100));
  return { audioEnabled, hapticsEnabled, volume };
}

/**
 * Pure synthesis + haptic pattern recipe generator for every interactive event in StereoLab 3D.
 */
export function getSensoryRecipe(
  cue: SensoryCue,
  options: SensoryCueOptions = {},
): SensoryRecipe {
  switch (cue) {
    case 'atomSelect': {
      const f = getElementAudioPitch(options.element);
      return {
        cue,
        notes: [
          {
            freqHz: f,
            endFreqHz: f * 1.04,
            delayMs: 0,
            durationMs: 48,
            type: 'sine',
            gainScale: 0.65,
          },
        ],
        vibrationPattern: [10],
      };
    }

    case 'bondInteract': {
      const order = options.bondOrder ?? 1;
      const stereoShift =
        options.bondStereo === 'WEDGE' ? 1.06 : options.bondStereo === 'DASH' ? 0.94 : 1.0;
      const base = 460 * stereoShift;
      if (order === 3) {
        return {
          cue,
          notes: [
            { freqHz: base, delayMs: 0, durationMs: 55, type: 'triangle', gainScale: 0.55 },
            { freqHz: base * 1.25, delayMs: 26, durationMs: 58, type: 'sine', gainScale: 0.5 },
            { freqHz: base * 1.5, delayMs: 52, durationMs: 65, type: 'sine', gainScale: 0.45 },
          ],
          vibrationPattern: [8, 16, 8, 16, 8],
        };
      }
      if (order === 2) {
        return {
          cue,
          notes: [
            { freqHz: base, delayMs: 0, durationMs: 55, type: 'triangle', gainScale: 0.58 },
            { freqHz: base * 1.333, delayMs: 28, durationMs: 62, type: 'sine', gainScale: 0.5 },
          ],
          vibrationPattern: [10, 18, 10],
        };
      }
      return {
        cue,
        notes: [
          {
            freqHz: base,
            endFreqHz: base * 0.92,
            delayMs: 0,
            durationMs: 52,
            type: 'triangle',
            gainScale: 0.58,
          },
        ],
        vibrationPattern: [12],
      };
    }

    case 'bondCreate': {
      const order = options.bondOrder ?? 1;
      const base = order === 3 ? 620 : order === 2 ? 560 : 500;
      return {
        cue,
        notes: [
          { freqHz: base, delayMs: 0, durationMs: 44, type: 'triangle', gainScale: 0.55 },
          { freqHz: base * 1.26, delayMs: 36, durationMs: 68, type: 'sine', gainScale: 0.62 },
        ],
        vibrationPattern: [12, 22, 10],
      };
    }

    case 'bondCycle': {
      const order = options.bondOrder ?? 1;
      const freq = order === 3 ? 740 : order === 2 ? 620 : 520;
      return {
        cue,
        notes: [
          {
            freqHz: freq,
            endFreqHz: freq * 1.08,
            delayMs: 0,
            durationMs: 54,
            type: 'sine',
            gainScale: 0.6,
          },
        ],
        vibrationPattern: [11],
      };
    }

    case 'atomDelete':
      return {
        cue,
        notes: [
          {
            freqHz: 420,
            endFreqHz: 280,
            delayMs: 0,
            durationMs: 78,
            type: 'triangle',
            gainScale: 0.55,
          },
        ],
        vibrationPattern: [16],
      };

    case 'stereoFlip':
      return {
        cue,
        notes: [
          { freqHz: 540, delayMs: 0, durationMs: 54, type: 'sine', gainScale: 0.52 },
          { freqHz: 720, delayMs: 42, durationMs: 74, type: 'sine', gainScale: 0.56 },
        ],
        vibrationPattern: [10, 20, 12],
      };

    case 'rulerMeasure':
      return {
        cue,
        notes: [
          { freqHz: 820, delayMs: 0, durationMs: 36, type: 'sine', gainScale: 0.52 },
          { freqHz: 980, delayMs: 44, durationMs: 46, type: 'sine', gainScale: 0.48 },
        ],
        vibrationPattern: [8, 16, 8],
      };

    case 'polarimeterLock':
      return {
        cue,
        notes: [
          { freqHz: 587.33, delayMs: 0, durationMs: 75, type: 'sine', gainScale: 0.58 },
          { freqHz: 880, delayMs: 55, durationMs: 120, type: 'sine', gainScale: 0.62 },
        ],
        vibrationPattern: [12, 24, 16],
      };

    case 'quizSelect':
      return {
        cue,
        notes: [
          {
            freqHz: 560,
            endFreqHz: 590,
            delayMs: 0,
            durationMs: 30,
            type: 'sine',
            gainScale: 0.42,
          },
        ],
        vibrationPattern: [8],
      };

    case 'quizCorrect':
      // Warm ascending studio fifth + octave shimmer (C5 -> G5)
      return {
        cue,
        notes: [
          { freqHz: 523.25, delayMs: 0, durationMs: 95, type: 'sine', gainScale: 0.72 },
          { freqHz: 783.99, delayMs: 78, durationMs: 165, type: 'sine', gainScale: 0.78 },
        ],
        vibrationPattern: [14, 32, 22],
      };

    case 'quizPartial':
      // Balanced suspended fourth interval (D5 -> G5)
      return {
        cue,
        notes: [
          { freqHz: 587.33, delayMs: 0, durationMs: 80, type: 'sine', gainScale: 0.62 },
          { freqHz: 659.25, delayMs: 75, durationMs: 115, type: 'triangle', gainScale: 0.52 },
        ],
        vibrationPattern: [12, 36, 12],
      };

    case 'quizIncorrect':
      // Muted, gentle downward minor step (never a harsh buzzer)
      return {
        cue,
        notes: [
          {
            freqHz: 280,
            endFreqHz: 255,
            delayMs: 0,
            durationMs: 88,
            type: 'triangle',
            gainScale: 0.65,
          },
          {
            freqHz: 225,
            endFreqHz: 195,
            delayMs: 84,
            durationMs: 125,
            type: 'sine',
            gainScale: 0.68,
          },
        ],
        vibrationPattern: [26, 36, 26],
      };

    case 'quizComplete':
      // Gentle three-note resolution chord (C5 -> E5 -> G5)
      return {
        cue,
        notes: [
          { freqHz: 523.25, delayMs: 0, durationMs: 90, type: 'sine', gainScale: 0.66 },
          { freqHz: 659.25, delayMs: 70, durationMs: 100, type: 'sine', gainScale: 0.7 },
          { freqHz: 783.99, delayMs: 140, durationMs: 190, type: 'sine', gainScale: 0.75 },
        ],
        vibrationPattern: [14, 28, 14, 28, 24],
      };
  }
}

// ============================================================================
// Runtime Preferences Store & Safe Browser Audio/Haptics Bridge
// ============================================================================

type PrefListener = (prefs: SensoryPreferences) => void;

const listeners = new Set<PrefListener>();
let cachedPrefs: SensoryPreferences | null = null;
let sharedAudioCtx: AudioContext | null = null;

export function readSensoryPreferences(): SensoryPreferences {
  if (cachedPrefs) return cachedPrefs;
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(SENSORY_PREFS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SensoryPreferences>;
        cachedPrefs = sanitizeSensoryPreferences(parsed);
        return cachedPrefs;
      }
    }
  } catch {
    // ignore storage errors
  }
  cachedPrefs = { ...DEFAULT_SENSORY_PREFS };
  return cachedPrefs;
}

export function saveSensoryPreferences(
  patch: Partial<SensoryPreferences>,
): SensoryPreferences {
  const current = readSensoryPreferences();
  const next = sanitizeSensoryPreferences({ ...current, ...patch });
  cachedPrefs = next;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(SENSORY_PREFS_STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // ignore storage errors
  }
  listeners.forEach((fn) => fn(next));
  return next;
}

export function subscribeSensoryPreferences(listener: PrefListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function isVibrationSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.vibrate === 'function'
  );
}

export function isWebAudioSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const win = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  return typeof win.AudioContext === 'function' || typeof win.webkitAudioContext === 'function';
}

function getOrCreateAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (sharedAudioCtx && sharedAudioCtx.state !== 'closed') {
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  }
  const win = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  const Ctor = win.AudioContext || win.webkitAudioContext;
  if (!Ctor) return null;
  try {
    const ctx = new Ctor();
    sharedAudioCtx = ctx;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    return ctx;
  } catch {
    return null;
  }
}

export interface TriggerSensoryResult {
  cue: SensoryCue;
  audioPlayed: boolean;
  hapticsTriggered: boolean;
  recipe: SensoryRecipe;
}

/**
 * Pure-dependency injectable executor (used both at runtime and in Node unit tests).
 */
export function executeSensoryRecipe(
  recipe: SensoryRecipe,
  prefs: SensoryPreferences,
  adapters: {
    getAudioContext?: () => Pick<AudioContext, 'currentTime' | 'destination' | 'createOscillator' | 'createGain'> | null;
    vibrate?: (pattern: number[]) => boolean;
  },
): TriggerSensoryResult {
  let audioPlayed = false;
  let hapticsTriggered = false;

  if (prefs.audioEnabled && recipe.notes.length > 0 && adapters.getAudioContext) {
    try {
      const ctx = adapters.getAudioContext();
      if (ctx) {
        const now = ctx.currentTime;
        // Restrained master ceiling: volume 0.40 => ~0.072 peak gain
        const masterGain = prefs.volume * 0.18;

        for (const note of recipe.notes) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();

          const startTime = now + note.delayMs / 1000;
          const durSec = Math.max(0.02, note.durationMs / 1000);
          const attackSec = Math.min(0.008, durSec * 0.2);
          const endTime = startTime + durSec;
          const peak = Math.max(0.004, masterGain * note.gainScale);

          osc.type = note.type;
          osc.frequency.setValueAtTime(note.freqHz, startTime);
          if (note.endFreqHz && note.endFreqHz !== note.freqHz) {
            osc.frequency.exponentialRampToValueAtTime(
              Math.max(40, note.endFreqHz),
              endTime,
            );
          }

          // Smooth anti-click envelope
          gain.gain.setValueAtTime(0.0001, startTime);
          gain.gain.linearRampToValueAtTime(peak, startTime + attackSec);
          gain.gain.exponentialRampToValueAtTime(0.0001, endTime);

          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(startTime);
          osc.stop(endTime + 0.015);
        }
        audioPlayed = true;
      }
    } catch {
      audioPlayed = false;
    }
  }

  if (prefs.hapticsEnabled && recipe.vibrationPattern.length > 0 && adapters.vibrate) {
    try {
      hapticsTriggered = Boolean(adapters.vibrate(recipe.vibrationPattern));
    } catch {
      hapticsTriggered = false;
    }
  }

  return {
    cue: recipe.cue,
    audioPlayed,
    hapticsTriggered,
    recipe,
  };
}

/**
 * Primary app-wide helper: plays subtle audio tone and/or gentle vibration haptics
 * according to the user's saved preferences. Safe in all browsers (never throws).
 */
export function triggerSensoryFeedback(
  cue: SensoryCue,
  options?: SensoryCueOptions,
): TriggerSensoryResult {
  const prefs = readSensoryPreferences();
  const recipe = getSensoryRecipe(cue, options);

  const result = executeSensoryRecipe(recipe, prefs, {
    getAudioContext: getOrCreateAudioContext,
    vibrate:
      typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function'
        ? (pattern) => navigator.vibrate(pattern)
        : undefined,
  });

  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    try {
      window.dispatchEvent(
        new CustomEvent('stereolab:sensory-cue', {
          detail: {
            cue,
            options: options ?? {},
            audioPlayed: result.audioPlayed,
            hapticsTriggered: result.hapticsTriggered,
            vibrationPattern: recipe.vibrationPattern,
          },
        }),
      );
    } catch {
      // ignore event dispatch issues
    }
  }

  return result;
}
