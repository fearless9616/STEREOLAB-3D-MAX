import type {
  NameReactionFlashcard,
  StereoOutcomeCategory,
} from '../data/jeeNameReactionFlashcards';
import {
  JEE_MECHANISM_BREAKDOWNS,
  type MechanismFamily,
  type MechanismStep,
} from '../data/jeeMechanismBreakdowns';

export type SrsRating = 'again' | 'hard' | 'good' | 'easy';

export interface FlashcardSrsProgress {
  cardId: string;
  box: number; // 0 = learning/lapsed, 1..4 = growing mastery (box >= 2 considered mastered)
  ease: number; // SM-2 ease factor, bounded [1.3, 3.0]
  intervalDays: number; // 0 = due immediately in session
  dueAt: number; // epoch ms
  reps: number;
  lapses: number;
  lastRating?: SrsRating;
  lastReviewedAt?: number;
  bookmarked: boolean;
  predictAttempts: number;
  predictCorrect: number;
}

export type FlashcardProgressMap = Record<string, FlashcardSrsProgress>;

export type DeckFilterMode = 'all' | 'due' | 'bookmarked' | 'traps' | 'unmastered';

export interface FlashcardDeckFilters {
  mode: DeckFilterMode;
  stereoOutcome: 'All' | StereoOutcomeCategory;
  mechanismFamily?: 'All' | MechanismFamily;
  classLevel: 'All' | 'Class 11' | 'Class 12';
  searchQuery: string;
}

export interface MechanismProfileNode {
  stepIndex: number;
  stepNumber: number;
  label: string;
  x: number;
  y: number;
  energyLevel: number;
  isRds: boolean;
}

export interface MechanismProfileGeometry {
  width: number;
  height: number;
  pathD: string;
  areaD: string;
  reactantPoint: { x: number; y: number };
  productPoint: { x: number; y: number };
  nodes: MechanismProfileNode[];
}

export interface DeckStats {
  total: number;
  dueNow: number;
  mastered: number;
  learning: number;
  newCards: number;
  bookmarked: number;
  totalReviews: number;
  predictAttempts: number;
  predictCorrect: number;
  predictAccuracyPct: number;
  byOutcome: Array<{
    outcome: StereoOutcomeCategory;
    total: number;
    mastered: number;
    due: number;
  }>;
}

const DAY_MS = 24 * 60 * 60 * 1000;
export const SRS_STORAGE_KEY = 'stereolab_jee_name_rxn_srs_v1';

export function createDefaultCardProgress(cardId: string): FlashcardSrsProgress {
  return {
    cardId,
    box: 0,
    ease: 2.5,
    intervalDays: 0,
    dueAt: 0,
    reps: 0,
    lapses: 0,
    bookmarked: false,
    predictAttempts: 0,
    predictCorrect: 0,
  };
}

export function isCardMastered(progress: FlashcardSrsProgress | undefined): boolean {
  if (!progress) return false;
  return progress.box >= 2 && progress.intervalDays >= 3;
}

export function isCardDue(
  progress: FlashcardSrsProgress | undefined,
  nowMs: number,
): boolean {
  if (!progress || progress.reps === 0) return true;
  return progress.dueAt <= nowMs;
}

export function previewNextIntervalDays(
  prev: FlashcardSrsProgress | undefined,
  rating: SrsRating,
): number {
  const base = prev ?? createDefaultCardProgress('preview');
  if (rating === 'again') return 0;

  if (rating === 'hard') {
    if (base.intervalDays <= 0) return 1;
    return Math.max(1, Math.round(base.intervalDays * 1.2));
  }

  if (rating === 'good') {
    if (base.reps === 0 || base.intervalDays <= 0) return 3;
    if (base.intervalDays < 3) return 3;
    return Math.max(3, Math.round(base.intervalDays * base.ease));
  }

  // easy
  if (base.reps === 0 || base.intervalDays <= 0) return 7;
  return Math.max(7, Math.round(base.intervalDays * base.ease * 1.35));
}

export function formatIntervalLabel(days: number): string {
  if (days <= 0) return 'Now';
  if (days === 1) return '1d';
  if (days < 30) return `${days}d`;
  const months = Math.round((days / 30) * 10) / 10;
  return `${months}mo`;
}

export function rateFlashcard(
  prev: FlashcardSrsProgress | undefined,
  cardId: string,
  rating: SrsRating,
  nowMs: number = Date.now(),
): FlashcardSrsProgress {
  const current = prev ?? createDefaultCardProgress(cardId);
  const nextInterval = previewNextIntervalDays(current, rating);

  let nextEase = current.ease;
  let nextBox = current.box;
  let nextLapses = current.lapses;

  if (rating === 'again') {
    nextEase = Math.max(1.3, Number((current.ease - 0.2).toFixed(2)));
    nextBox = 0;
    nextLapses = current.lapses + 1;
  } else if (rating === 'hard') {
    nextEase = Math.max(1.3, Number((current.ease - 0.1).toFixed(2)));
    nextBox = Math.min(4, Math.max(1, current.box));
  } else if (rating === 'good') {
    nextEase = Math.min(3.0, Number((current.ease + 0.05).toFixed(2)));
    nextBox = Math.min(4, Math.max(2, current.box + 1));
  } else {
    // easy
    nextEase = Math.min(3.0, Number((current.ease + 0.15).toFixed(2)));
    nextBox = Math.min(4, Math.max(3, current.box + 2));
  }

  return {
    ...current,
    cardId,
    box: nextBox,
    ease: nextEase,
    intervalDays: nextInterval,
    dueAt: nextInterval === 0 ? nowMs : nowMs + nextInterval * DAY_MS,
    reps: current.reps + 1,
    lapses: nextLapses,
    lastRating: rating,
    lastReviewedAt: nowMs,
  };
}

export function recordPredictAttempt(
  prev: FlashcardSrsProgress | undefined,
  cardId: string,
  isCorrect: boolean,
): FlashcardSrsProgress {
  const current = prev ?? createDefaultCardProgress(cardId);
  return {
    ...current,
    cardId,
    predictAttempts: current.predictAttempts + 1,
    predictCorrect: current.predictCorrect + (isCorrect ? 1 : 0),
  };
}

export function toggleBookmarkProgress(
  prev: FlashcardSrsProgress | undefined,
  cardId: string,
): FlashcardSrsProgress {
  const current = prev ?? createDefaultCardProgress(cardId);
  return {
    ...current,
    cardId,
    bookmarked: !current.bookmarked,
  };
}

export function filterAndOrderDeck(
  cards: readonly NameReactionFlashcard[],
  progressMap: FlashcardProgressMap,
  filters: FlashcardDeckFilters,
  nowMs: number = Date.now(),
): NameReactionFlashcard[] {
  const q = filters.searchQuery.trim().toLowerCase();

  const matched = cards.filter((card) => {
    const mech = JEE_MECHANISM_BREAKDOWNS[card.id];
    if (filters.stereoOutcome !== 'All' && card.stereoOutcome !== filters.stereoOutcome) {
      return false;
    }
    if (
      filters.mechanismFamily &&
      filters.mechanismFamily !== 'All' &&
      mech?.mechanismFamily !== filters.mechanismFamily
    ) {
      return false;
    }
    if (filters.classLevel !== 'All' && card.classLevel !== filters.classLevel) {
      return false;
    }

    const prog = progressMap[card.id];
    if (filters.mode === 'due' && !isCardDue(prog, nowMs)) {
      return false;
    }
    if (filters.mode === 'bookmarked' && !prog?.bookmarked) {
      return false;
    }
    if (filters.mode === 'traps' && card.jeeFrequency !== 'Classic Trap') {
      return false;
    }
    if (filters.mode === 'unmastered' && isCardMastered(prog)) {
      return false;
    }

    if (!q) return true;
    const mechMatch = mech
      ? mech.keyIntermediate.toLowerCase().includes(q) ||
        mech.mechanismFamily.toLowerCase().includes(q) ||
        mech.rateLaw.toLowerCase().includes(q) ||
        mech.steps.some(
          (s) =>
            s.title.toLowerCase().includes(q) ||
            s.species.toLowerCase().includes(q) ||
            s.arrowPush.toLowerCase().includes(q),
        )
      : false;

    return (
      card.reactionName.toLowerCase().includes(q) ||
      card.reagents.toLowerCase().includes(q) ||
      card.substrate.toLowerCase().includes(q) ||
      card.stereoOutcome.toLowerCase().includes(q) ||
      card.stereoRuleShort.toLowerCase().includes(q) ||
      card.chapter.toLowerCase().includes(q) ||
      card.jeeTrap.toLowerCase().includes(q) ||
      mechMatch
    );
  });

  // Prioritize: 1) lapsed/again cards due now, 2) overdue/new due cards, 3) upcoming cards
  return [...matched].sort((a, b) => {
    const pa = progressMap[a.id];
    const pb = progressMap[b.id];

    const aLapsed = pa?.lastRating === 'again' ? 0 : 1;
    const bLapsed = pb?.lastRating === 'again' ? 0 : 1;
    if (aLapsed !== bLapsed) return aLapsed - bLapsed;

    const aDue = isCardDue(pa, nowMs) ? 0 : 1;
    const bDue = isCardDue(pb, nowMs) ? 0 : 1;
    if (aDue !== bDue) return aDue - bDue;

    const aReps = pa?.reps ?? 0;
    const bReps = pb?.reps ?? 0;
    if (aReps === 0 && bReps > 0) return -1;
    if (bReps === 0 && aReps > 0) return 1;

    return (pa?.dueAt ?? 0) - (pb?.dueAt ?? 0);
  });
}

export function computeMechanismProfilePoints(
  steps: readonly MechanismStep[],
  width = 460,
  height = 128,
): MechanismProfileGeometry {
  const padLeft = 36;
  const padRight = 36;
  const padTop = 22;
  const padBottom = 26;
  const usableW = Math.max(120, width - padLeft - padRight);
  const usableH = Math.max(48, height - padTop - padBottom);

  const energyToY = (energy: number) => {
    const clamped = Math.max(0, Math.min(100, energy));
    return Number((padTop + (1 - clamped / 100) * usableH).toFixed(1));
  };

  const reactantPoint = { x: padLeft, y: energyToY(28) };
  const productPoint = { x: width - padRight, y: energyToY(16) };

  const count = steps.length;
  const nodes: MechanismProfileNode[] = steps.map((step, idx) => {
    const t = count > 0 ? (idx + 1) / (count + 1) : 0.5;
    return {
      stepIndex: idx,
      stepNumber: step.stepNumber,
      label: `S${step.stepNumber}`,
      x: Number((padLeft + t * usableW).toFixed(1)),
      y: energyToY(step.energyLevel),
      energyLevel: step.energyLevel,
      isRds: Boolean(step.isRds),
    };
  });

  const allPts = [reactantPoint, ...nodes.map((n) => ({ x: n.x, y: n.y })), productPoint];

  // Smooth horizontal-tangent cubic Bezier spline connecting reactants → step nodes → products
  let pathD = `M ${allPts[0].x} ${allPts[0].y}`;
  for (let i = 0; i < allPts.length - 1; i++) {
    const p0 = allPts[i];
    const p1 = allPts[i + 1];
    const midX = Number(((p0.x + p1.x) / 2).toFixed(1));
    pathD += ` C ${midX} ${p0.y}, ${midX} ${p1.y}, ${p1.x} ${p1.y}`;
  }

  const baseY = Number((height - padBottom).toFixed(1));
  const areaD = `${pathD} L ${productPoint.x} ${baseY} L ${reactantPoint.x} ${baseY} Z`;

  return {
    width,
    height,
    pathD,
    areaD,
    reactantPoint,
    productPoint,
    nodes,
  };
}

export function shuffleCards<T>(cards: readonly T[], rng: () => number = Math.random): T[] {
  const copy = [...cards];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function computeDeckStats(
  cards: readonly NameReactionFlashcard[],
  progressMap: FlashcardProgressMap,
  nowMs: number = Date.now(),
): DeckStats {
  let dueNow = 0;
  let mastered = 0;
  let learning = 0;
  let newCards = 0;
  let bookmarked = 0;
  let totalReviews = 0;
  let predictAttempts = 0;
  let predictCorrect = 0;

  const outcomeMap = new Map<
    StereoOutcomeCategory,
    { total: number; mastered: number; due: number }
  >();

  for (const card of cards) {
    const prog = progressMap[card.id];
    const isDue = isCardDue(prog, nowMs);
    const isMast = isCardMastered(prog);

    if (isDue) dueNow++;
    if (isMast) {
      mastered++;
    } else if (prog && prog.reps > 0) {
      learning++;
    } else {
      newCards++;
    }

    if (prog?.bookmarked) bookmarked++;
    totalReviews += prog?.reps ?? 0;
    predictAttempts += prog?.predictAttempts ?? 0;
    predictCorrect += prog?.predictCorrect ?? 0;

    const entry = outcomeMap.get(card.stereoOutcome) ?? { total: 0, mastered: 0, due: 0 };
    entry.total++;
    if (isMast) entry.mastered++;
    if (isDue) entry.due++;
    outcomeMap.set(card.stereoOutcome, entry);
  }

  const byOutcome = Array.from(outcomeMap.entries())
    .map(([outcome, counts]) => ({ outcome, ...counts }))
    .sort((a, b) => b.total - a.total);

  return {
    total: cards.length,
    dueNow,
    mastered,
    learning,
    newCards,
    bookmarked,
    totalReviews,
    predictAttempts,
    predictCorrect,
    predictAccuracyPct:
      predictAttempts > 0 ? Math.round((predictCorrect / predictAttempts) * 100) : 0,
    byOutcome,
  };
}

export function loadSrsState(): FlashcardProgressMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(SRS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed as FlashcardProgressMap;
  } catch {
    return {};
  }
}

export function saveSrsState(state: FlashcardProgressMap): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SRS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues cleanly
  }
}

export function resetSrsState(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(SRS_STORAGE_KEY);
  } catch {
    // Ignore storage issues
  }
}
