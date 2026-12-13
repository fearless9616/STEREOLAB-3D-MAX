import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  FlaskConical,
  GitBranch,
  HelpCircle,
  LayoutGrid,
  Layers,
  ListOrdered,
  Pause,
  Play,
  RotateCcw,
  Search,
  Shuffle,
  Sparkles,
  Target,
  Trophy,
  XCircle,
  Zap,
} from 'lucide-react';
import type { Molecule3D } from '../types/chemistry';
import { ALL_PRESET_MAP } from '../chemistry/presets';
import { triggerSensoryFeedback } from '../services/sensoryFeedback';
import {
  JEE_NAME_REACTION_FLASHCARDS,
  STEREO_OUTCOME_CATEGORIES,
  type NameReactionFlashcard,
  type StereoOutcomeCategory,
} from '../data/jeeNameReactionFlashcards';
import {
  JEE_MECHANISM_BREAKDOWNS,
  MECHANISM_FAMILIES,
  type MechanismFamily,
} from '../data/jeeMechanismBreakdowns';
import {
  computeDeckStats,
  computeMechanismProfilePoints,
  filterAndOrderDeck,
  formatIntervalLabel,
  isCardMastered,
  loadSrsState,
  previewNextIntervalDays,
  rateFlashcard,
  recordPredictAttempt,
  resetSrsState,
  saveSrsState,
  shuffleCards,
  toggleBookmarkProgress,
  type DeckFilterMode,
  type FlashcardProgressMap,
  type SrsRating,
} from '../chemistry/flashcardSrs';
import { MechanismArrowStage } from './MechanismArrowStage';

interface NameReactionFlashcardStudioProps {
  onOpenInLab: (mol: Molecule3D) => void;
}

const OUTCOME_ACCENT: Record<StereoOutcomeCategory, string> = {
  'Walden Inversion': 'text-sky-600 dark:text-[#38BDF8]',
  '100% Retention': 'text-emerald-600 dark:text-[#34D399]',
  'NGP Net Retention': 'text-teal-600 dark:text-teal-300',
  Racemization: 'text-amber-600 dark:text-[#FBBF24]',
  'Syn-Addition': 'text-indigo-600 dark:text-[#A78BFA]',
  'Anti-Addition': 'text-rose-600 dark:text-rose-400',
  'E/Z Stereoselective': 'text-cyan-600 dark:text-cyan-300',
  'Anti-Periplanar Elimination': 'text-orange-600 dark:text-orange-300',
  'Syn-Elimination': 'text-violet-600 dark:text-violet-300',
  Diastereoselective: 'text-fuchsia-600 dark:text-fuchsia-300',
};

export const NameReactionFlashcardStudio: React.FC<NameReactionFlashcardStudioProps> = ({
  onOpenInLab,
}) => {
  const [progressMap, setProgressMap] = useState<FlashcardProgressMap>(() => loadSrsState());
  const [viewMode, setViewMode] = useState<'review' | 'quiz' | 'matrix'>('review');
  const [filterMode, setFilterMode] = useState<DeckFilterMode>('all');
  const [stereoFilter, setStereoFilter] = useState<'All' | StereoOutcomeCategory>('All');
  const [familyFilter, setFamilyFilter] = useState<'All' | MechanismFamily>('All');
  const [classFilter, setClassFilter] = useState<'All' | 'Class 11' | 'Class 12'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selfTestEnabled, setSelfTestEnabled] = useState(true);

  const [shuffledOrderIds, setShuffledOrderIds] = useState<string[] | null>(null);
  const [activeCardId, setActiveCardId] = useState<string>(() => {
    const initialProgress = loadSrsState();
    const initialOrdered = filterAndOrderDeck(
      JEE_NAME_REACTION_FLASHCARDS,
      initialProgress,
      {
        mode: 'all',
        stereoOutcome: 'All',
        mechanismFamily: 'All',
        classLevel: 'All',
        searchQuery: '',
      },
      Date.now(),
    );
    return initialOrdered[0]?.id ?? JEE_NAME_REACTION_FLASHCARDS[0].id;
  });
  const [isFlipped, setIsFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [selectedChoiceIdx, setSelectedChoiceIdx] = useState<number | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [sessionReviewedCount, setSessionReviewedCount] = useState(0);

  // Interactive step-by-step mechanism explorer state
  const [activeMechStepIdx, setActiveMechStepIdx] = useState(0);
  const [showAllMechSteps, setShowAllMechSteps] = useState(false);
  const [isPlayingMech, setIsPlayingMech] = useState(false);

  // Dedicated Mechanism Recall Quiz mode state
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizSelectedIdx, setQuizSelectedIdx] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizAnsweredCount, setQuizAnsweredCount] = useState(0);
  const [quizStreak, setQuizStreak] = useState(0);

  useEffect(() => {
    saveSrsState(progressMap);
  }, [progressMap]);

  const nowMs = useMemo(() => Date.now(), [progressMap, filterMode]);

  const stats = useMemo(
    () => computeDeckStats(JEE_NAME_REACTION_FLASHCARDS, progressMap, nowMs),
    [progressMap, nowMs],
  );

  const filteredDeck = useMemo(() => {
    const ordered = filterAndOrderDeck(
      JEE_NAME_REACTION_FLASHCARDS,
      progressMap,
      {
        mode: filterMode,
        stereoOutcome: stereoFilter,
        mechanismFamily: familyFilter,
        classLevel: classFilter,
        searchQuery,
      },
      nowMs,
    );
    if (!shuffledOrderIds) return ordered;
    const rankMap = new Map(shuffledOrderIds.map((id, idx) => [id, idx]));
    return [...ordered].sort(
      (a, b) => (rankMap.get(a.id) ?? 999) - (rankMap.get(b.id) ?? 999),
    );
  }, [
    progressMap,
    filterMode,
    stereoFilter,
    familyFilter,
    classFilter,
    searchQuery,
    nowMs,
    shuffledOrderIds,
  ]);

  const activeIndex = useMemo(() => {
    if (filteredDeck.length === 0) return -1;
    const found = filteredDeck.findIndex((c) => c.id === activeCardId);
    return found >= 0 ? found : 0;
  }, [filteredDeck, activeCardId]);

  const activeCard: NameReactionFlashcard | null =
    activeIndex >= 0 ? filteredDeck[activeIndex] : null;
  const activeMechanism = activeCard ? JEE_MECHANISM_BREAKDOWNS[activeCard.id] : undefined;
  const activeProgress = activeCard ? progressMap[activeCard.id] : undefined;
  const activeMastered = isCardMastered(activeProgress);
  const activePreset = activeCard ? ALL_PRESET_MAP[activeCard.relatedPresetId] : undefined;

  const mechProfile = useMemo(() => {
    if (!activeMechanism) return null;
    return computeMechanismProfilePoints(activeMechanism.steps, 460, 128);
  }, [activeMechanism]);

  const safeQuizIdx = filteredDeck.length > 0 ? quizIndex % filteredDeck.length : 0;
  const activeQuizCard = filteredDeck[safeQuizIdx] ?? null;
  const activeQuizMech = activeQuizCard ? JEE_MECHANISM_BREAKDOWNS[activeQuizCard.id] : undefined;

  useEffect(() => {
    if (activeCard && activeCard.id !== activeCardId) {
      setActiveCardId(activeCard.id);
    }
  }, [activeCard, activeCardId]);

  // Reset mechanism stepper whenever card changes or flips closed
  useEffect(() => {
    setActiveMechStepIdx(0);
    setIsPlayingMech(false);
  }, [activeCard?.id, isFlipped]);

  // Timed auto-play for mechanism steps
  useEffect(() => {
    if (!isPlayingMech || !activeMechanism || !isFlipped) return;
    const stepCount = activeMechanism.steps.length;
    if (stepCount <= 1) {
      setIsPlayingMech(false);
      return;
    }
    const timer = window.setInterval(() => {
      setActiveMechStepIdx((prev) => {
        const next = prev + 1;
        if (next >= stepCount) {
          setIsPlayingMech(false);
          return stepCount - 1;
        }
        triggerSensoryFeedback('atomSelect', { element: next === stepCount - 1 ? 'O' : 'C' });
        return next;
      });
    }, 2200);
    return () => window.clearInterval(timer);
  }, [isPlayingMech, activeMechanism, isFlipped]);

  const selectCardById = useCallback((id: string) => {
    setActiveCardId(id);
    setIsFlipped(false);
    setShowHint(false);
    setSelectedChoiceIdx(null);
    setActiveMechStepIdx(0);
    setIsPlayingMech(false);
  }, []);

  const stepCard = useCallback(
    (delta: number) => {
      if (filteredDeck.length === 0) return;
      const nextIdx =
        (Math.max(0, activeIndex) + delta + filteredDeck.length) % filteredDeck.length;
      selectCardById(filteredDeck[nextIdx].id);
    },
    [filteredDeck, activeIndex, selectCardById],
  );

  const handleSelectMechStep = useCallback((idx: number) => {
    setActiveMechStepIdx(idx);
    setIsPlayingMech(false);
    triggerSensoryFeedback('atomSelect', { element: idx === 0 ? 'C' : idx === 1 ? 'N' : 'O' });
  }, []);

  const handleStepMechanism = useCallback(
    (delta: number) => {
      if (!activeMechanism) return;
      const len = activeMechanism.steps.length;
      setActiveMechStepIdx((prev) => {
        const next = (prev + delta + len) % len;
        triggerSensoryFeedback('atomSelect', { element: next === len - 1 ? 'O' : 'C' });
        return next;
      });
      setIsPlayingMech(false);
    },
    [activeMechanism],
  );

  const handlePredictChoice = useCallback(
    (choiceIdx: number) => {
      if (!activeCard || selectedChoiceIdx !== null) return;
      const isCorrect = choiceIdx === activeCard.correctChoiceIndex;
      triggerSensoryFeedback(isCorrect ? 'quizCorrect' : 'quizIncorrect');
      setSelectedChoiceIdx(choiceIdx);
      setProgressMap((prev) => ({
        ...prev,
        [activeCard.id]: recordPredictAttempt(prev[activeCard.id], activeCard.id, isCorrect),
      }));
    },
    [activeCard, selectedChoiceIdx],
  );

  const handleQuizAnswer = useCallback(
    (choiceIdx: number) => {
      if (!activeQuizMech || quizSelectedIdx !== null) return;
      const isCorrect = choiceIdx === activeQuizMech.mechanismQuiz.correctIndex;
      triggerSensoryFeedback(isCorrect ? 'quizCorrect' : 'quizIncorrect');
      setQuizSelectedIdx(choiceIdx);
      setQuizAnsweredCount((n) => n + 1);
      if (isCorrect) {
        setQuizScore((s) => s + 1);
        setQuizStreak((s) => s + 1);
      } else {
        setQuizStreak(0);
      }
    },
    [activeQuizMech, quizSelectedIdx],
  );

  const handleRateCard = useCallback(
    (rating: SrsRating) => {
      if (!activeCard) return;
      if (rating === 'good' || rating === 'easy') {
        triggerSensoryFeedback('quizCorrect');
      } else if (rating === 'hard') {
        triggerSensoryFeedback('quizPartial');
      } else {
        triggerSensoryFeedback('quizIncorrect');
      }
      const currentId = activeCard.id;
      const nextIndexInDeck =
        filteredDeck.length > 1 ? (Math.max(0, activeIndex) + 1) % filteredDeck.length : 0;
      const nextCandidateId = filteredDeck[nextIndexInDeck]?.id;

      setProgressMap((prev) => ({
        ...prev,
        [currentId]: rateFlashcard(prev[currentId], currentId, rating, Date.now()),
      }));
      setSessionReviewedCount((n) => n + 1);
      setIsFlipped(false);
      setShowHint(false);
      setSelectedChoiceIdx(null);
      setActiveMechStepIdx(0);
      setIsPlayingMech(false);

      if (nextCandidateId && nextCandidateId !== currentId) {
        setActiveCardId(nextCandidateId);
      }
    },
    [activeCard, activeIndex, filteredDeck],
  );

  const handleToggleBookmark = useCallback(() => {
    if (!activeCard) return;
    setProgressMap((prev) => ({
      ...prev,
      [activeCard.id]: toggleBookmarkProgress(prev[activeCard.id], activeCard.id),
    }));
  }, [activeCard]);

  const handleShuffle = useCallback(() => {
    const shuffled = shuffleCards(JEE_NAME_REACTION_FLASHCARDS).map((c) => c.id);
    setShuffledOrderIds(shuffled);
    setIsFlipped(false);
    setShowHint(false);
    setSelectedChoiceIdx(null);
    setQuizIndex(0);
    setQuizSelectedIdx(null);
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilterMode('all');
    setStereoFilter('All');
    setFamilyFilter('All');
    setClassFilter('All');
    setSearchQuery('');
    setShuffledOrderIds(null);
    setQuizIndex(0);
    setQuizSelectedIdx(null);
  }, []);

  const handleConfirmResetProgress = useCallback(() => {
    resetSrsState();
    setProgressMap({});
    setSessionReviewedCount(0);
    setIsFlipped(false);
    setShowHint(false);
    setSelectedChoiceIdx(null);
    setConfirmReset(false);
  }, []);

  // Keyboard shortcuts for desktop study flow (Space/Enter flip, 1-4 rate, Arrows step card, M step mechanism, B bookmark)
  useEffect(() => {
    if (viewMode !== 'review') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'SELECT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === ' ' || e.key === 'Enter') {
        if (target?.tagName === 'BUTTON') return;
        e.preventDefault();
        setIsFlipped((v) => !v);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepCard(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepCard(-1);
      } else if (e.key.toLowerCase() === 'b') {
        e.preventDefault();
        handleToggleBookmark();
      } else if (e.key.toLowerCase() === 'm' && isFlipped) {
        e.preventDefault();
        handleStepMechanism(1);
      } else if (isFlipped && activeCard) {
        if (e.key === '1') handleRateCard('again');
        else if (e.key === '2') handleRateCard('hard');
        else if (e.key === '3') handleRateCard('good');
        else if (e.key === '4') handleRateCard('easy');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    viewMode,
    isFlipped,
    activeCard,
    stepCard,
    handleToggleBookmark,
    handleStepMechanism,
    handleRateCard,
  ]);

  const ratingButtons: Array<{
    rating: SrsRating;
    label: string;
    shortcut: string;
    toneClass: string;
  }> = [
    {
      rating: 'again',
      label: 'Again',
      shortcut: '1',
      toneClass:
        'border-rose-500/35 bg-rose-500/10 hover:bg-rose-500/18 text-rose-600 dark:text-rose-300',
    },
    {
      rating: 'hard',
      label: 'Hard',
      shortcut: '2',
      toneClass:
        'border-amber-500/35 bg-amber-500/10 hover:bg-amber-500/18 text-amber-700 dark:text-amber-300',
    },
    {
      rating: 'good',
      label: 'Good',
      shortcut: '3',
      toneClass:
        'border-emerald-500/40 bg-emerald-500/12 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300',
    },
    {
      rating: 'easy',
      label: 'Easy',
      shortcut: '4',
      toneClass:
        'border-sky-500/40 bg-sky-500/12 hover:bg-sky-500/20 text-sky-700 dark:text-sky-300',
    },
  ];

  const hasActiveFilter =
    filterMode !== 'all' ||
    stereoFilter !== 'All' ||
    familyFilter !== 'All' ||
    classFilter !== 'All' ||
    searchQuery.trim().length > 0;

  const activeStep = activeMechanism
    ? activeMechanism.steps[Math.min(activeMechStepIdx, activeMechanism.steps.length - 1)]
    : null;

  return (
    <div
      data-testid="name-rxn-flashcard-studio"
      className="max-w-7xl mx-auto space-y-4"
    >
      {/* Editorial Header & Compact Telemetry Row */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <p className="text-xs font-medium text-[var(--text-muted)]">
            <span className="font-semibold" style={{ color: 'var(--accent-primary)' }}>
              JEE Advanced Organic
            </span>
            <span aria-hidden="true"> · </span>
            <span className="tabular-nums">{stats.total} Name Reactions</span>
            <span aria-hidden="true"> · </span>
            <span>Interactive Mechanism Breakdowns &amp; SM-2 SRS</span>
          </p>
          <h1
            className="font-editorial text-2xl sm:text-[26px] font-semibold text-[var(--text-primary)] leading-tight"
            style={{ textWrap: 'balance' }}
          >
            Name Reactions &amp; Mechanism Breakdowns
          </h1>
          <p className="text-xs sm:text-[13px] text-[var(--text-secondary)] max-w-2xl leading-relaxed">
            Walk through curved-arrow electron flow, reactive intermediates, rate-determining transition states, and stereochemical rules for every high-yield JEE Advanced reaction.
          </p>
        </div>

        {/* Telemetry + 3-Way Mode Switcher */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="flex items-center divide-x divide-[var(--border-hairline)] rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
            <div className="px-3 py-2 text-center">
              <p className="text-[10px] font-medium text-[var(--text-muted)]">Due</p>
              <p
                data-testid="srs-due-count"
                className="font-mono-tabular text-sm font-bold text-[var(--text-primary)]"
              >
                {stats.dueNow}
              </p>
            </div>
            <div className="px-3 py-2 text-center">
              <p className="text-[10px] font-medium text-[var(--text-muted)]">Mastered</p>
              <p
                data-testid="srs-mastered-count"
                className="font-mono-tabular text-sm font-bold text-emerald-600 dark:text-[#34D399]"
              >
                {stats.mastered}/{stats.total}
              </p>
            </div>
            <div className="px-3 py-2 text-center">
              <p className="text-[10px] font-medium text-[var(--text-muted)]">Predict %</p>
              <p
                data-testid="srs-predict-accuracy"
                className="font-mono-tabular text-sm font-bold text-sky-600 dark:text-[#38BDF8]"
              >
                {stats.predictAttempts > 0 ? `${stats.predictAccuracyPct}%` : '—'}
              </p>
            </div>
            <div className="px-3 py-2 text-center">
              <p className="text-[10px] font-medium text-[var(--text-muted)]">Session</p>
              <p
                data-testid="srs-session-count"
                className="font-mono-tabular text-sm font-bold text-[var(--text-primary)]"
              >
                {sessionReviewedCount}
              </p>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Flashcard studio view mode"
            className="flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'review'}
              data-testid="flashcard-mode-review"
              onClick={() => setViewMode('review')}
              style={
                viewMode === 'review'
                  ? {
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--accent-contrast)',
                    }
                  : undefined
              }
              className={`h-9 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                viewMode === 'review'
                  ? ''
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span>Flashcards</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'quiz'}
              data-testid="flashcard-mode-quiz"
              onClick={() => setViewMode('quiz')}
              style={
                viewMode === 'quiz'
                  ? {
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--accent-contrast)',
                    }
                  : undefined
              }
              className={`h-9 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                viewMode === 'quiz'
                  ? ''
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Trophy className="w-3.5 h-3.5 shrink-0" />
              <span>Mechanism Quiz</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'matrix'}
              data-testid="flashcard-mode-matrix"
              onClick={() => setViewMode('matrix')}
              style={
                viewMode === 'matrix'
                  ? {
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--accent-contrast)',
                    }
                  : undefined
              }
              className={`h-9 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                viewMode === 'matrix'
                  ? ''
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
              <span>All {stats.total} Matrix</span>
            </button>
          </div>
        </div>
      </section>

      {/* Filter & Study Controls Bar */}
      <section className="ios-card p-3 space-y-2.5">
        <div className="flex flex-col lg:flex-row lg:items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              data-testid="flashcard-search-input"
              aria-label="Search name reactions, intermediates, reagents, or mechanisms"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Cannizzaro, benzyne, :CCl₂, Criegee, Beckmann, NGP, RDS..."
              className="w-full h-9 pl-9 pr-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 lg:flex items-center gap-2 shrink-0">
            <select
              aria-label="Filter by mechanism family"
              data-testid="flashcard-family-filter"
              value={familyFilter}
              onChange={(e) => {
                setFamilyFilter(e.target.value as 'All' | MechanismFamily);
                setQuizIndex(0);
                setQuizSelectedIdx(null);
              }}
              className="w-full lg:w-auto h-9 px-2.5 sm:px-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
            >
              <option value="All">All Mechanisms ({stats.total})</option>
              {MECHANISM_FAMILIES.map((fam) => {
                const count = JEE_NAME_REACTION_FLASHCARDS.filter(
                  (c) => JEE_MECHANISM_BREAKDOWNS[c.id]?.mechanismFamily === fam,
                ).length;
                return (
                  <option key={fam} value={fam}>
                    {fam} ({count})
                  </option>
                );
              })}
            </select>

            <select
              aria-label="Filter by stereochemical outcome"
              data-testid="flashcard-stereo-filter"
              value={stereoFilter}
              onChange={(e) => {
                setStereoFilter(e.target.value as 'All' | StereoOutcomeCategory);
                setQuizIndex(0);
                setQuizSelectedIdx(null);
              }}
              className="w-full lg:w-auto h-9 px-2.5 sm:px-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
            >
              <option value="All">All Stereo ({stats.total})</option>
              {STEREO_OUTCOME_CATEGORIES.map((cat) => {
                const count = stats.byOutcome.find((o) => o.outcome === cat)?.total ?? 0;
                return (
                  <option key={cat} value={cat}>
                    {cat} ({count})
                  </option>
                );
              })}
            </select>

            <select
              aria-label="Filter by JEE class level"
              value={classFilter}
              onChange={(e) => {
                setClassFilter(e.target.value as 'All' | 'Class 11' | 'Class 12');
                setQuizIndex(0);
                setQuizSelectedIdx(null);
              }}
              className="w-full lg:w-auto h-9 px-2.5 sm:px-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
            >
              <option value="All">Class 11 &amp; 12</option>
              <option value="Class 11">Class 11</option>
              <option value="Class 12">Class 12</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-hairline)]">
          {/* Queue Mode Strip */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {(
              [
                ['all', `All (${stats.total})`],
                ['due', `Due Now (${stats.dueNow})`],
                ['traps', 'Classic Traps'],
                ['bookmarked', `Saved (${stats.bookmarked})`],
                ['unmastered', `Needs Work (${stats.total - stats.mastered})`],
              ] as Array<[DeckFilterMode, string]>
            ).map(([mode, label]) => {
              const active = filterMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  data-testid={`queue-filter-${mode}`}
                  onClick={() => {
                    setFilterMode(mode);
                    setIsFlipped(false);
                    setSelectedChoiceIdx(null);
                    setQuizIndex(0);
                    setQuizSelectedIdx(null);
                  }}
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--accent-soft)',
                          color: 'var(--accent-primary)',
                          borderColor: 'var(--accent-primary)',
                        }
                      : undefined
                  }
                  className={`h-8 px-2.5 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? ''
                      : 'bg-transparent border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {/* Right Utility Controls */}
          <div className="flex flex-wrap items-center gap-1.5">
            {viewMode === 'review' && (
              <button
                type="button"
                data-testid="toggle-selftest-btn"
                aria-pressed={selfTestEnabled}
                onClick={() => {
                  setSelfTestEnabled((v) => !v);
                  setSelectedChoiceIdx(null);
                }}
                className={`h-8 px-2.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  selfTestEnabled
                    ? 'bg-emerald-500/12 border-emerald-500/40 text-emerald-700 dark:text-[#34D399]'
                    : 'bg-transparent border-[var(--border-hairline)] text-[var(--text-secondary)]'
                }`}
              >
                <Target className="w-3.5 h-3.5 shrink-0" />
                <span>Self-Test: {selfTestEnabled ? 'On' : 'Off'}</span>
              </button>
            )}

            <button
              type="button"
              data-testid="shuffle-deck-btn"
              onClick={handleShuffle}
              className="h-8 px-2.5 rounded-lg border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5 shrink-0" />
              <span>Shuffle</span>
            </button>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="h-8 px-2.5 rounded-lg border border-[var(--border-hairline)] hover:border-rose-500/40 text-xs font-semibold text-[var(--text-muted)] hover:text-rose-600 dark:hover:text-rose-400 flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>Reset</span>
              </button>
            ) : (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleConfirmResetProgress}
                  className="h-8 px-2.5 rounded-lg bg-rose-600 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="h-8 px-2 rounded-lg border border-[var(--border-hairline)] text-xs text-[var(--text-secondary)] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Empty Filter / Caught-Up State */}
      {filteredDeck.length === 0 ? (
        <section className="ios-card p-8 sm:p-10 text-center space-y-3">
          <div
            className="w-11 h-11 rounded-2xl mx-auto flex items-center justify-center"
            style={{
              backgroundColor: 'var(--accent-soft)',
              color: 'var(--accent-primary)',
            }}
          >
            <Sparkles className="w-5 h-5" />
          </div>
          <h2 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
            {filterMode === 'due' && !searchQuery && stereoFilter === 'All' && familyFilter === 'All'
              ? 'All due reactions reviewed for today'
              : 'No matching reactions in this filter'}
          </h2>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-md mx-auto">
            {filterMode === 'due' && !searchQuery && stereoFilter === 'All' && familyFilter === 'All'
              ? 'Your spaced-repetition queue is completely clear. Switch to All Reactions to keep drilling or launch the Mechanism Quiz.'
              : 'Clear or broaden your mechanism family, stereochemical outcome, queue, or search filters to continue reviewing.'}
          </p>
          <div className="pt-1 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={handleResetFilters}
              className="studio-btn-primary h-10 px-4 rounded-xl text-xs font-semibold cursor-pointer"
            >
              Show All {stats.total} Reactions
            </button>
          </div>
        </section>
      ) : viewMode === 'review' && activeCard ? (
        /* MODE 1: Two-Zone Interactive Flashcard & Mechanism Breakdown Stage */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left 8 Columns: Interactive Flashcard + Step-by-Step Mechanism Lab */}
          <div className="lg:col-span-8 space-y-3 min-w-0">
            {/* Deck Position & Top Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
              <div className="flex items-center gap-2">
                <span
                  data-testid="active-card-position"
                  className="font-semibold tabular-nums text-[var(--text-primary)]"
                >
                  Card {activeIndex + 1} of {filteredDeck.length}
                </span>
                <span aria-hidden="true">·</span>
                <span
                  className={
                    activeMastered
                      ? 'text-emerald-600 dark:text-[#34D399] font-semibold'
                      : activeProgress?.reps
                        ? 'text-amber-600 dark:text-[#FBBF24] font-semibold'
                        : 'text-[var(--text-muted)]'
                  }
                >
                  {activeMastered
                    ? `● Mastered (next ${formatIntervalLabel(activeProgress?.intervalDays ?? 3)})`
                    : activeProgress?.reps
                      ? `◐ Learning (${activeProgress.reps} rep${activeProgress.reps > 1 ? 's' : ''})`
                      : '○ New Card'}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  data-testid="bookmark-card-btn"
                  aria-label={activeProgress?.bookmarked ? 'Remove bookmark' : 'Bookmark reaction'}
                  aria-pressed={Boolean(activeProgress?.bookmarked)}
                  onClick={handleToggleBookmark}
                  className={`h-9 px-3 rounded-xl border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    activeProgress?.bookmarked
                      ? 'bg-amber-500/12 border-amber-500/45 text-amber-700 dark:text-[#FBBF24]'
                      : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {activeProgress?.bookmarked ? (
                    <BookmarkCheck className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <Bookmark className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{activeProgress?.bookmarked ? 'Saved' : 'Save'}</span>
                </button>

                <button
                  type="button"
                  aria-label="Previous flashcard"
                  data-testid="prev-card-btn"
                  onClick={() => stepCard(-1)}
                  className="h-9 w-9 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] flex items-center justify-center text-[var(--text-primary)] shrink-0 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Next flashcard"
                  data-testid="next-card-btn"
                  onClick={() => stepCard(1)}
                  className="h-9 w-9 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] flex items-center justify-center text-[var(--text-primary)] shrink-0 cursor-pointer"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Thin Deck Progress Track */}
            <div className="h-1.5 rounded-full bg-[var(--bg-surface-muted)] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.round(((activeIndex + 1) / filteredDeck.length) * 100)}%`,
                  backgroundColor: 'var(--accent-primary)',
                }}
              />
            </div>

            {/* Focal Flashcard Container */}
            <article
              data-testid="active-flashcard-surface"
              data-flipped={isFlipped ? 'true' : 'false'}
              className={`rounded-2xl bg-[var(--bg-surface)] border p-4 sm:p-5 space-y-4 transition-colors ${
                isFlipped
                  ? 'border-[var(--accent-primary)]'
                  : 'border-[var(--border-strong)] shadow-md'
              }`}
            >
              {/* Unboxed Editorial Meta Line */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                <p className="font-medium">
                  <span>{activeCard.classLevel}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{activeCard.chapter}</span>
                  {activeMechanism && (
                    <>
                      <span aria-hidden="true"> · </span>
                      <span style={{ color: 'var(--accent-secondary)' }} className="font-semibold">
                        {activeMechanism.mechanismFamily}
                      </span>
                    </>
                  )}
                  <span aria-hidden="true"> · </span>
                  <span
                    className={
                      activeCard.jeeFrequency === 'Classic Trap'
                        ? 'text-amber-600 dark:text-[#FBBF24] font-semibold'
                        : 'text-[var(--text-secondary)] font-semibold'
                    }
                  >
                    {activeCard.jeeFrequency}
                  </span>
                </p>
                <span className="font-mono-tabular text-[11px]">
                  {isFlipped ? 'Mechanism & Outcome Revealed' : 'Prompt Side'}
                </span>
              </div>

              {/* Reaction Title & Structured Reaction Equation */}
              <div className="space-y-3">
                <h2
                  data-testid="active-card-title"
                  className="font-editorial text-xl sm:text-2xl font-semibold text-[var(--text-primary)] leading-snug"
                  style={{ textWrap: 'balance' }}
                >
                  {activeCard.reactionName}
                </h2>

                <div className="rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] p-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="space-y-0.5">
                      <p className="text-[11px] font-medium text-[var(--text-muted)]">Substrate</p>
                      <p className="font-semibold text-[var(--text-primary)] leading-snug">
                        {activeCard.substrate}
                      </p>
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-[11px] font-medium text-[var(--text-muted)]">Reagents</p>
                      <p
                        className="font-mono-tabular font-semibold leading-snug"
                        style={{ color: 'var(--accent-primary)' }}
                      >
                        {activeCard.reagents}
                      </p>
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-[11px] font-medium text-[var(--text-muted)]">
                        {isFlipped ? 'Major Product' : 'Reaction Conditions'}
                      </p>
                      <p
                        className={`font-semibold leading-snug ${
                          isFlipped
                            ? 'text-emerald-600 dark:text-[#34D399]'
                            : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {isFlipped ? activeCard.majorProduct : activeCard.conditions}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* FRONT SIDE: Progressive Hint + Active Stereochemistry Self-Test */}
              {!isFlipped ? (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <button
                      type="button"
                      data-testid="toggle-hint-btn"
                      aria-expanded={showHint}
                      onClick={() => setShowHint((v) => !v)}
                      className="text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1.5 cursor-pointer"
                    >
                      <HelpCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {showHint ? 'Hide Transition-State Clue' : 'Show Transition-State Clue'}
                      </span>
                    </button>
                    {showHint && (
                      <div
                        data-testid="card-hint-callout"
                        className="p-3 rounded-xl bg-[var(--accent-soft)] border border-[var(--border-strong)] text-xs text-[var(--text-primary)] leading-relaxed space-y-1"
                      >
                        <p>
                          <span className="font-semibold" style={{ color: 'var(--accent-primary)' }}>
                            Orbital Clue:{' '}
                          </span>
                          {activeCard.transitionStateHint}
                        </p>
                        {activeMechanism && (
                          <p className="text-[11px] text-[var(--text-secondary)] font-mono-tabular">
                            Key Intermediate: {activeMechanism.keyIntermediate}
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  {selfTestEnabled && (
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-[var(--text-primary)]">
                          Predict the stereochemical &amp; mechanistic outcome before revealing:
                        </p>
                        {selectedChoiceIdx !== null && (
                          <span
                            data-testid="selftest-feedback"
                            className={`text-xs font-semibold flex items-center gap-1 ${
                              selectedChoiceIdx === activeCard.correctChoiceIndex
                                ? 'text-emerald-600 dark:text-[#34D399]'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {selectedChoiceIdx === activeCard.correctChoiceIndex ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                <span>Correct prediction</span>
                              </>
                            ) : (
                              <>
                                <XCircle className="w-3.5 h-3.5 shrink-0" />
                                <span>Incorrect — inspect mechanism</span>
                              </>
                            )}
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {activeCard.quickPredictChoices.map((choice, idx) => {
                          const isPicked = selectedChoiceIdx === idx;
                          const isCorrect = idx === activeCard.correctChoiceIndex;
                          const answered = selectedChoiceIdx !== null;

                          let stateStyle =
                            'bg-[var(--bg-surface-muted)]/60 border-[var(--border-hairline)] hover:border-[var(--accent-primary)] text-[var(--text-primary)]';
                          if (answered) {
                            if (isCorrect) {
                              stateStyle =
                                'bg-emerald-500/12 border-emerald-500/55 text-emerald-700 dark:text-emerald-300';
                            } else if (isPicked) {
                              stateStyle =
                                'bg-rose-500/12 border-rose-500/55 text-rose-700 dark:text-rose-300';
                            } else {
                              stateStyle =
                                'bg-[var(--bg-surface-muted)]/35 border-[var(--border-hairline)] text-[var(--text-muted)] opacity-75';
                            }
                          }

                          return (
                            <button
                              key={choice}
                              type="button"
                              data-testid={`selftest-choice-${idx}`}
                              disabled={answered}
                              onClick={() => handlePredictChoice(idx)}
                              className={`min-h-[48px] p-3 rounded-xl border text-left text-xs font-medium leading-snug flex items-start gap-2.5 transition-colors cursor-pointer disabled:cursor-default ${stateStyle}`}
                            >
                              <span className="font-mono-tabular font-bold shrink-0 opacity-75">
                                {String.fromCharCode(65 + idx)}.
                              </span>
                              <span className="flex-1">{choice}</span>
                              {answered && isCorrect && (
                                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                              )}
                              {answered && isPicked && !isCorrect && (
                                <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Primary Action: Reveal Outcome & Mechanism Breakdown */}
                  <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)]">
                    <span className="text-[11px] text-[var(--text-muted)]">
                      Shortcuts: Space flip · ←/→ cards · M next mechanism step · B save
                    </span>
                    <button
                      type="button"
                      data-testid="reveal-outcome-btn"
                      onClick={() => setIsFlipped(true)}
                      className="studio-btn-primary h-11 px-5 rounded-xl text-xs font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Eye className="w-4 h-4 shrink-0" />
                      <span>Reveal Mechanism &amp; Outcome</span>
                    </button>
                  </div>
                </div>
              ) : (
                /* BACK SIDE: Outcome + Interactive Step-by-Step Mechanism Breakdown + Worked Example + JEE Trap */
                <div data-testid="flashcard-back-details" className="space-y-4">
                  {/* Primary Stereochemical Outcome Banner */}
                  <div className="p-4 rounded-xl bg-[var(--accent-soft)] border border-[var(--border-strong)] space-y-1">
                    <p className="text-[11px] font-semibold text-[var(--text-muted)]">
                      Stereochemical &amp; Regiochemical Verdict
                    </p>
                    <p
                      className={`font-editorial text-lg font-semibold ${OUTCOME_ACCENT[activeCard.stereoOutcome]}`}
                    >
                      {activeCard.stereoOutcome}
                    </p>
                    <p className="text-xs sm:text-sm font-semibold text-[var(--text-primary)]">
                      {activeCard.stereoRuleShort}
                    </p>
                  </div>

                  {/* INTERACTIVE STEP-BY-STEP MECHANISM BREAKDOWN LAB */}
                  {activeMechanism && mechProfile && (
                    <section
                      data-testid="mechanism-breakdown-panel"
                      className="rounded-xl bg-[var(--bg-surface-muted)]/75 border border-[var(--border-strong)] p-4 space-y-3.5"
                    >
                      {/* Panel Header & Interactive Controls */}
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-0.5 min-w-0">
                          <h3 className="font-editorial text-base font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                            <GitBranch
                              className="w-4 h-4 shrink-0"
                              style={{ color: 'var(--accent-primary)' }}
                            />
                            <span>Step-by-Step Mechanism Breakdown</span>
                          </h3>
                          <p className="text-[11px] text-[var(--text-secondary)]">
                            Click any energy node or step below to trace curved-arrow electron flow and the rate-determining transition state.
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            data-testid="mech-autoplay-btn"
                            onClick={() => {
                              if (!isPlayingMech && activeMechStepIdx >= activeMechanism.steps.length - 1) {
                                setActiveMechStepIdx(0);
                              }
                              setShowAllMechSteps(false);
                              setIsPlayingMech((v) => !v);
                            }}
                            className="h-8 px-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--accent-primary)] text-[11px] font-semibold text-[var(--text-primary)] flex items-center gap-1 cursor-pointer"
                          >
                            {isPlayingMech ? (
                              <>
                                <Pause className="w-3.5 h-3.5 shrink-0" />
                                <span>Pause</span>
                              </>
                            ) : (
                              <>
                                <Play className="w-3.5 h-3.5 shrink-0" />
                                <span>Play Steps</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            data-testid="mech-show-all-btn"
                            aria-pressed={showAllMechSteps}
                            onClick={() => {
                              setIsPlayingMech(false);
                              setShowAllMechSteps((v) => !v);
                            }}
                            className={`h-8 px-2.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                              showAllMechSteps
                                ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                                : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            <ListOrdered className="w-3.5 h-3.5 shrink-0" />
                            <span>{showAllMechSteps ? 'Stepper View' : 'All Steps'}</span>
                          </button>
                        </div>
                      </div>

                      {/* Key Intermediate + Rate Law Metadata Strip */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        <div className="p-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
                          <p className="text-[10px] font-medium text-[var(--text-muted)]">
                            Key Reactive Intermediate / TS
                          </p>
                          <p
                            data-testid="mech-key-intermediate"
                            className="font-semibold text-[var(--text-primary)] mt-0.5 leading-snug"
                          >
                            {activeMechanism.keyIntermediate}
                          </p>
                        </div>
                        <div className="p-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
                          <p className="text-[10px] font-medium text-[var(--text-muted)]">
                            Kinetics &amp; Rate Law
                          </p>
                          <p
                            data-testid="mech-rate-law"
                            className="font-mono-tabular text-[11px] font-semibold text-sky-700 dark:text-[#38BDF8] mt-0.5 leading-snug"
                          >
                            {activeMechanism.rateLaw}
                          </p>
                        </div>
                      </div>

                      {/* Interactive Reaction Coordinate Energy Diagram SVG */}
                      <div className="rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-2.5">
                        <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)] mb-1 px-1">
                          <span>Potential Energy Profile (Reaction Coordinate →)</span>
                          <span className="font-mono-tabular">
                            <span className="text-amber-600 dark:text-[#FBBF24] font-semibold">
                              ◆ RDS Peak
                            </span>
                            {' · '}Click node to inspect
                          </span>
                        </div>
                        <svg
                          viewBox={`0 0 ${mechProfile.width} ${mechProfile.height}`}
                          className="w-full h-[118px] overflow-visible"
                          role="img"
                          aria-label={`Reaction energy coordinate diagram for ${activeCard.reactionName}`}
                        >
                          <defs>
                            <linearGradient id="mechEnergyFill" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="var(--accent-primary)" stopOpacity="0.24" />
                              <stop offset="100%" stopColor="var(--accent-primary)" stopOpacity="0.02" />
                            </linearGradient>
                          </defs>

                          {/* Subtle baseline axes */}
                          <line
                            x1={26}
                            y1={mechProfile.height - 26}
                            x2={mechProfile.width - 20}
                            y2={mechProfile.height - 26}
                            stroke="var(--border-strong)"
                            strokeWidth="1"
                            strokeDasharray="3 3"
                          />

                          {/* Energy area & smooth Bezier curve */}
                          <path d={mechProfile.areaD} fill="url(#mechEnergyFill)" />
                          <path
                            d={mechProfile.pathD}
                            fill="none"
                            stroke="var(--accent-primary)"
                            strokeWidth="2.4"
                            strokeLinecap="round"
                          />

                          {/* Reactant & Product anchors */}
                          <circle
                            cx={mechProfile.reactantPoint.x}
                            cy={mechProfile.reactantPoint.y}
                            r="3.5"
                            fill="var(--text-muted)"
                          />
                          <text
                            x={mechProfile.reactantPoint.x}
                            y={mechProfile.height - 8}
                            textAnchor="middle"
                            fontSize="9.5"
                            fill="var(--text-muted)"
                            className="font-mono-tabular"
                          >
                            Substrate
                          </text>

                          <circle
                            cx={mechProfile.productPoint.x}
                            cy={mechProfile.productPoint.y}
                            r="3.5"
                            fill="#10B981"
                          />
                          <text
                            x={mechProfile.productPoint.x}
                            y={mechProfile.height - 8}
                            textAnchor="middle"
                            fontSize="9.5"
                            fill="#10B981"
                            className="font-mono-tabular font-semibold"
                          >
                            Product
                          </text>

                          {/* Interactive clickable mechanistic step nodes */}
                          {mechProfile.nodes.map((node) => {
                            const isSelected = !showAllMechSteps && node.stepIndex === activeMechStepIdx;
                            return (
                              <g
                                key={node.stepNumber}
                                onClick={() => {
                                  setShowAllMechSteps(false);
                                  handleSelectMechStep(node.stepIndex);
                                }}
                                className="cursor-pointer"
                              >
                                {isSelected && (
                                  <circle
                                    cx={node.x}
                                    cy={node.y}
                                    r="11"
                                    fill={node.isRds ? 'rgba(245, 158, 11, 0.22)' : 'var(--accent-soft)'}
                                  />
                                )}
                                <circle
                                  cx={node.x}
                                  cy={node.y}
                                  r={isSelected ? 6.5 : 5}
                                  fill={
                                    node.isRds
                                      ? '#F59E0B'
                                      : isSelected
                                        ? 'var(--accent-primary)'
                                        : 'var(--bg-surface)'
                                  }
                                  stroke={node.isRds ? '#D97706' : 'var(--accent-primary)'}
                                  strokeWidth="2"
                                />
                                {node.isRds && (
                                  <text
                                    x={node.x}
                                    y={Math.max(11, node.y - 11)}
                                    textAnchor="middle"
                                    fontSize="9.5"
                                    fill="#D97706"
                                    className="font-mono-tabular font-bold"
                                  >
                                    RDS
                                  </text>
                                )}
                                <text
                                  x={node.x}
                                  y={mechProfile.height - 8}
                                  textAnchor="middle"
                                  fontSize="10"
                                  fill={isSelected ? 'var(--text-primary)' : 'var(--text-muted)'}
                                  className="font-mono-tabular font-semibold"
                                >
                                  Step {node.stepNumber}
                                </text>
                              </g>
                            );
                          })}
                        </svg>
                      </div>

                      {/* Either Step-by-Step Interactive Inspector OR Full All-Steps Timeline */}
                      {!showAllMechSteps && activeStep ? (
                        <div className="space-y-2.5">
                          {/* Step Selector Strip */}
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {activeMechanism.steps.map((step, idx) => {
                                const current = idx === activeMechStepIdx;
                                return (
                                  <button
                                    key={step.stepNumber}
                                    type="button"
                                    data-testid={`mech-step-btn-${step.stepNumber}`}
                                    onClick={() => handleSelectMechStep(idx)}
                                    style={
                                      current
                                        ? {
                                            backgroundColor: 'var(--accent-primary)',
                                            color: 'var(--accent-contrast)',
                                            borderColor: 'var(--accent-primary)',
                                          }
                                        : undefined
                                    }
                                    className={`h-8 px-2.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                                      current
                                        ? ''
                                        : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                    }`}
                                  >
                                    <span className="font-mono-tabular">Step {step.stepNumber}</span>
                                    {step.isRds && (
                                      <span
                                        className={`text-[10px] font-mono-tabular font-bold ${
                                          current ? 'opacity-95' : 'text-amber-600 dark:text-[#FBBF24]'
                                        }`}
                                      >
                                        · RDS
                                      </span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>

                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                aria-label="Previous mechanism step"
                                data-testid="mech-prev-step-btn"
                                onClick={() => handleStepMechanism(-1)}
                                className="h-8 w-8 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] flex items-center justify-center text-[var(--text-primary)] cursor-pointer"
                              >
                                <ChevronLeft className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                aria-label="Next mechanism step"
                                data-testid="mech-next-step-btn"
                                onClick={() => handleStepMechanism(1)}
                                className="h-8 w-8 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] flex items-center justify-center text-[var(--text-primary)] cursor-pointer"
                              >
                                <ChevronRight className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          {/* Active Step Monograph Card */}
                          <div
                            data-testid="active-mech-step-card"
                            className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] space-y-2.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                                <span
                                  className="font-mono-tabular mr-1.5"
                                  style={{ color: 'var(--accent-primary)' }}
                                >
                                  0{activeStep.stepNumber}.
                                </span>
                                {activeStep.title}
                              </p>
                              {activeStep.isRds && (
                                <span
                                  data-testid="mech-rds-indicator"
                                  className="text-[11px] font-mono-tabular font-bold text-amber-700 dark:text-[#FBBF24] flex items-center gap-1"
                                >
                                  <Zap className="w-3.5 h-3.5 shrink-0" />
                                  <span>Rate-Determining Step (RDS)</span>
                                </span>
                              )}
                            </div>

                            {/* Live Animated Curved Electron-Pushing Arrow & Orbital Overlap Stage */}
                            <MechanismArrowStage
                              cardId={activeCard.id}
                              stepIndex={activeMechStepIdx}
                              stepTitle={activeStep.title}
                              isRds={activeStep.isRds}
                            />

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                              <div className="p-2.5 rounded-lg bg-[var(--bg-surface-muted)]/70 border border-[var(--border-hairline)] space-y-0.5">
                                <p className="text-[10px] font-medium text-[var(--text-muted)]">
                                  Curved-Arrow Electron Flow
                                </p>
                                <p className="font-mono-tabular text-[11.5px] font-medium text-[var(--text-primary)] leading-relaxed">
                                  {activeStep.arrowPush}
                                </p>
                              </div>
                              <div className="p-2.5 rounded-lg bg-[var(--bg-surface-muted)]/70 border border-[var(--border-hairline)] space-y-0.5">
                                <p className="text-[10px] font-medium text-[var(--text-muted)]">
                                  Species / Transition State
                                </p>
                                <p className="font-mono-tabular text-[11.5px] font-semibold text-emerald-700 dark:text-[#34D399] leading-relaxed">
                                  {activeStep.species}
                                </p>
                              </div>
                            </div>

                            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                              <strong className="text-[var(--text-primary)]">
                                Stereoelectronic Insight:{' '}
                              </strong>
                              {activeStep.orbitalNote}
                            </p>
                          </div>
                        </div>
                      ) : (
                        /* Expanded All-Steps Timeline View */
                        <ol
                          data-testid="mech-all-steps-list"
                          className="space-y-2.5"
                        >
                          {activeMechanism.steps.map((step) => (
                            <li
                              key={step.stepNumber}
                              className="p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] space-y-1.5 text-xs"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="font-bold text-[var(--text-primary)]">
                                  <span
                                    className="font-mono-tabular mr-1.5"
                                    style={{ color: 'var(--accent-primary)' }}
                                  >
                                    Step {step.stepNumber}:
                                  </span>
                                  {step.title}
                                </p>
                                {step.isRds && (
                                  <span className="text-[10px] font-mono-tabular font-bold text-amber-700 dark:text-[#FBBF24]">
                                    ◆ RDS
                                  </span>
                                )}
                              </div>
                              <p className="font-mono-tabular text-[11px] text-[var(--text-primary)]">
                                ↳ {step.arrowPush}
                              </p>
                              <p className="font-mono-tabular text-[11px] font-semibold text-emerald-700 dark:text-[#34D399]">
                                Species: {step.species}
                              </p>
                              <p className="text-[var(--text-secondary)] leading-relaxed">
                                {step.orbitalNote}
                              </p>
                            </li>
                          ))}
                        </ol>
                      )}
                    </section>
                  )}

                  {/* Worked Stereochemical Example */}
                  <div className="p-4 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] space-y-2">
                    <p className="text-[11px] font-semibold text-[var(--text-muted)]">
                      Worked JEE Stereochemical Example
                    </p>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-xs leading-snug">
                      <span className="text-[var(--text-primary)] font-semibold">
                        {activeCard.startingStereoExample}
                      </span>
                      <ArrowRight className="w-4 h-4 text-[var(--accent-primary)] shrink-0 rotate-90 sm:rotate-0" />
                      <span className="text-emerald-600 dark:text-[#34D399] font-bold">
                        {activeCard.productStereoExample}
                      </span>
                    </div>
                  </div>

                  {/* JEE Advanced Trap Callout */}
                  <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/35 flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-[#FBBF24] shrink-0 mt-0.5" />
                    <div className="space-y-0.5 text-xs">
                      <p className="font-bold text-amber-700 dark:text-[#FBBF24]">
                        JEE Advanced Exam Trap
                      </p>
                      <p className="text-[var(--text-primary)] leading-relaxed">
                        {activeCard.jeeTrap}
                      </p>
                    </div>
                  </div>

                  {/* Secondary Actions: 3D Lab Inspection + Flip Back */}
                  <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)]">
                    <button
                      type="button"
                      onClick={() => setIsFlipped(false)}
                      className="h-9 px-3.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <EyeOff className="w-3.5 h-3.5 shrink-0" />
                      <span>Hide Answer</span>
                    </button>

                    {activePreset && (
                      <button
                        type="button"
                        data-testid="inspect-3d-preset-btn"
                        onClick={() => onOpenInLab(activePreset)}
                        className="h-9 px-3.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] hover:border-[var(--accent-primary)] text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>Inspect 3D Model ({activePreset.commonName})</span>
                        <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </article>

            {/* Spaced-Repetition Confidence Rating Bar */}
            <section aria-label="Rate recall confidence" className="ios-card p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[var(--text-primary)]">
                  {isFlipped
                    ? 'How confidently did you recall the mechanism & stereochemical outcome?'
                    : 'Reveal the card first, then rate your recall to schedule next review:'}
                </p>
                <span className="text-[11px] font-mono-tabular text-[var(--text-muted)] hidden sm:inline">
                  Keys 1 – 4
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {ratingButtons.map(({ rating, label, shortcut, toneClass }) => {
                  const nextDays = previewNextIntervalDays(activeProgress, rating);
                  return (
                    <button
                      key={rating}
                      type="button"
                      data-testid={`rate-${rating}-btn`}
                      disabled={!isFlipped}
                      onClick={() => handleRateCard(rating)}
                      className={`min-h-[52px] px-3 py-2 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${toneClass}`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className="text-xs font-bold">{label}</span>
                        <span className="font-mono-tabular text-[10px] opacity-75">
                          [{shortcut}]
                        </span>
                      </div>
                      <span className="font-mono-tabular text-[11px] opacity-90">
                        Next: {formatIntervalLabel(nextDays)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Right 4 Columns: Mechanism Family Breakdown, Stereo Mastery & Deck Queue */}
          <aside className="lg:col-span-4 space-y-4 min-w-0">
            {/* Mechanism Family Filter Rail */}
            <section className="ios-card p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-editorial text-base font-semibold text-[var(--text-primary)]">
                    By Mechanism Family
                  </h3>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Drill a single mechanistic class
                  </p>
                </div>
                {hasActiveFilter && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="text-[11px] font-semibold hover:underline cursor-pointer"
                    style={{ color: 'var(--accent-primary)' }}
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="space-y-1.5">
                {MECHANISM_FAMILIES.map((fam) => {
                  const cardsInFam = JEE_NAME_REACTION_FLASHCARDS.filter(
                    (c) => JEE_MECHANISM_BREAKDOWNS[c.id]?.mechanismFamily === fam,
                  );
                  const masteredCount = cardsInFam.filter((c) =>
                    isCardMastered(progressMap[c.id]),
                  ).length;
                  const pct =
                    cardsInFam.length > 0
                      ? Math.round((masteredCount / cardsInFam.length) * 100)
                      : 0;
                  const selected = familyFilter === fam;
                  return (
                    <button
                      key={fam}
                      type="button"
                      onClick={() => setFamilyFilter(selected ? 'All' : fam)}
                      className={`w-full p-2.5 rounded-xl border text-left transition-colors space-y-1.5 cursor-pointer ${
                        selected
                          ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)]'
                          : 'bg-[var(--bg-surface-muted)]/55 border-transparent hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[var(--text-primary)] truncate">
                          {fam}
                        </span>
                        <span className="font-mono-tabular text-[11px] text-[var(--text-secondary)] shrink-0">
                          {masteredCount}/{cardsInFam.length}
                        </span>
                      </div>
                      <div className="h-1 rounded-full bg-[var(--bg-surface)] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: 'var(--accent-primary)',
                          }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Filtered Deck Queue Navigator */}
            <section className="ios-card p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-editorial text-base font-semibold text-[var(--text-primary)]">
                  Active Queue ({filteredDeck.length})
                </h3>
                <span className="text-[11px] text-[var(--text-muted)]">Jump to card</span>
              </div>

              <div className="max-h-[340px] overflow-y-auto space-y-1 pr-1">
                {filteredDeck.map((card, idx) => {
                  const prog = progressMap[card.id];
                  const mastered = isCardMastered(prog);
                  const current = card.id === activeCard.id;
                  const mech = JEE_MECHANISM_BREAKDOWNS[card.id];
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => selectCardById(card.id)}
                      className={`w-full px-2.5 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        current
                          ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)]'
                          : 'bg-transparent border-transparent hover:bg-[var(--bg-surface-muted)]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                          <span className="font-mono-tabular text-[var(--text-muted)] mr-1.5">
                            {idx + 1}.
                          </span>
                          {card.reactionName}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)] truncate">
                          {mech?.mechanismFamily ?? card.stereoOutcome} · {card.stereoOutcome}
                        </p>
                      </div>
                      <span
                        className={`text-[11px] font-mono-tabular shrink-0 ${
                          mastered
                            ? 'text-emerald-600 dark:text-[#34D399]'
                            : prog?.reps
                              ? 'text-amber-600 dark:text-[#FBBF24]'
                              : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {mastered ? '●' : prog?.reps ? '◐' : '○'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          </aside>
        </div>
      ) : viewMode === 'quiz' && activeQuizCard && activeQuizMech ? (
        /* MODE 2: Dedicated JEE Mechanism Recall Quiz */
        <section
          data-testid="mechanism-quiz-stage"
          className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
        >
          <div className="lg:col-span-8 ios-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
              <p className="font-medium">
                <span className="font-mono-tabular font-bold text-[var(--text-primary)]">
                  Question {safeQuizIdx + 1} / {filteredDeck.length}
                </span>
                <span aria-hidden="true"> · </span>
                <span style={{ color: 'var(--accent-primary)' }} className="font-semibold">
                  {activeQuizMech.mechanismFamily}
                </span>
                <span aria-hidden="true"> · </span>
                <span>{activeQuizCard.reactionName}</span>
              </p>

              <span className="font-mono-tabular font-semibold text-emerald-600 dark:text-[#34D399]">
                Score {quizScore}/{quizAnsweredCount} · Streak {quizStreak}
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-[var(--text-primary)]">
                {activeQuizCard.substrate}
              </span>
              <span
                className="font-mono-tabular font-semibold"
                style={{ color: 'var(--accent-primary)' }}
              >
                {activeQuizCard.reagents}
              </span>
            </div>

            <h2
              data-testid="mech-quiz-prompt"
              className="font-editorial text-lg sm:text-xl font-semibold text-[var(--text-primary)] leading-snug"
            >
              {activeQuizMech.mechanismQuiz.prompt}
            </h2>

            <div className="grid grid-cols-1 gap-2.5">
              {activeQuizMech.mechanismQuiz.choices.map((choice, idx) => {
                const answered = quizSelectedIdx !== null;
                const isCorrect = idx === activeQuizMech.mechanismQuiz.correctIndex;
                const isPicked = idx === quizSelectedIdx;

                let style =
                  'bg-[var(--bg-surface-muted)]/60 border-[var(--border-hairline)] hover:border-[var(--accent-primary)] text-[var(--text-primary)]';
                if (answered) {
                  if (isCorrect) {
                    style =
                      'bg-emerald-500/12 border-emerald-500/60 text-emerald-700 dark:text-emerald-300';
                  } else if (isPicked) {
                    style = 'bg-rose-500/12 border-rose-500/60 text-rose-700 dark:text-rose-300';
                  } else {
                    style =
                      'bg-[var(--bg-surface-muted)]/30 border-[var(--border-hairline)] text-[var(--text-muted)] opacity-70';
                  }
                }

                return (
                  <button
                    key={choice}
                    type="button"
                    data-testid={`mech-quiz-choice-${idx}`}
                    disabled={answered}
                    onClick={() => handleQuizAnswer(idx)}
                    className={`w-full p-3.5 rounded-xl border text-left text-xs sm:text-[13px] font-medium flex items-start gap-3 transition-colors cursor-pointer disabled:cursor-default ${style}`}
                  >
                    <span className="font-mono-tabular font-bold shrink-0 opacity-75">
                      {String.fromCharCode(65 + idx)}.
                    </span>
                    <span className="flex-1 leading-snug">{choice}</span>
                    {answered && isCorrect && (
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    )}
                    {answered && isPicked && !isCorrect && (
                      <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    )}
                  </button>
                );
              })}
            </div>

            {quizSelectedIdx !== null && (
              <div
                data-testid="mech-quiz-explanation"
                className="p-4 rounded-xl bg-[var(--accent-soft)] border border-[var(--border-strong)] space-y-2 text-xs"
              >
                <p className="font-bold text-[var(--text-primary)]">
                  {quizSelectedIdx === activeQuizMech.mechanismQuiz.correctIndex
                    ? 'Correct Mechanistic Reasoning'
                    : `Answer: ${String.fromCharCode(65 + activeQuizMech.mechanismQuiz.correctIndex)}`}
                </p>
                <p className="text-[var(--text-primary)] leading-relaxed">
                  {activeQuizMech.mechanismQuiz.explanation}
                </p>
                <p className="font-mono-tabular text-[11px] text-[var(--text-secondary)]">
                  Intermediate: {activeQuizMech.keyIntermediate} · {activeQuizMech.rateLaw}
                </p>
              </div>
            )}

            <div className="pt-2 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  selectCardById(activeQuizCard.id);
                  setIsFlipped(true);
                  setViewMode('review');
                }}
                className="h-9 px-3.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] hover:border-[var(--accent-primary)] text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5 cursor-pointer"
              >
                <FlaskConical className="w-3.5 h-3.5 shrink-0" />
                <span>Inspect Full Step-by-Step Mechanism</span>
              </button>

              <button
                type="button"
                data-testid="mech-quiz-next-btn"
                onClick={() => {
                  setQuizIndex((i) => (i + 1) % filteredDeck.length);
                  setQuizSelectedIdx(null);
                }}
                className="studio-btn-primary h-9 px-4 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <span>Next Mechanism Question</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </button>
            </div>
          </div>

          <aside className="lg:col-span-4 ios-card p-4 space-y-3">
            <h3 className="font-editorial text-base font-semibold text-[var(--text-primary)]">
              Mechanism Drill Telemetry
            </h3>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2.5 rounded-xl bg-[var(--bg-surface-muted)]">
                <p className="text-[10px] text-[var(--text-muted)]">Answered</p>
                <p className="font-mono-tabular text-base font-bold text-[var(--text-primary)]">
                  {quizAnsweredCount}
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--bg-surface-muted)]">
                <p className="text-[10px] text-[var(--text-muted)]">Accuracy</p>
                <p className="font-mono-tabular text-base font-bold text-emerald-600 dark:text-[#34D399]">
                  {quizAnsweredCount > 0 ? `${Math.round((quizScore / quizAnsweredCount) * 100)}%` : '—'}
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--bg-surface-muted)]">
                <p className="text-[10px] text-[var(--text-muted)]">Streak</p>
                <p className="font-mono-tabular text-base font-bold text-amber-600 dark:text-[#FBBF24]">
                  {quizStreak}
                </p>
              </div>
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Every question tests JEE Advanced mechanistic proofs: isotope labeling (¹⁴C, D₂O), rate-determining steps, tight ion-pairs, NGP double inversion, and orbital control.
            </p>
          </aside>
        </section>
      ) : (
        /* MODE 3: Full Scannable Comparative Matrix View */
        <section
          data-testid="flashcard-matrix-grid"
          className="grid grid-cols-1 md:grid-cols-2 gap-4"
        >
          {filteredDeck.map((card) => {
            const prog = progressMap[card.id];
            const mastered = isCardMastered(prog);
            const preset = ALL_PRESET_MAP[card.relatedPresetId];
            const mech = JEE_MECHANISM_BREAKDOWNS[card.id];
            return (
              <article
                key={card.id}
                className="ios-card p-4 sm:p-5 flex flex-col justify-between gap-3.5"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {card.classLevel} · {mech?.mechanismFamily ?? card.chapter} ·{' '}
                        {card.jeeFrequency}
                      </p>
                      <h3 className="font-editorial text-base font-semibold text-[var(--text-primary)] mt-0.5">
                        {card.reactionName}
                      </h3>
                    </div>
                    <span
                      className={`text-[11px] font-mono-tabular font-semibold shrink-0 ${
                        mastered
                          ? 'text-emerald-600 dark:text-[#34D399]'
                          : prog?.reps
                            ? 'text-amber-600 dark:text-[#FBBF24]'
                            : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {mastered ? '● Mastered' : prog?.reps ? '◐ Learning' : '○ New'}
                    </span>
                  </div>

                  <p className="text-xs font-mono-tabular p-2.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-[var(--text-primary)]">
                    <span style={{ color: 'var(--accent-primary)' }} className="font-bold">
                      {card.reagents}
                    </span>{' '}
                    → {card.majorProduct}
                  </p>

                  {mech && (
                    <div className="text-[11.5px] space-y-1 text-[var(--text-secondary)]">
                      <p>
                        <strong className="text-[var(--text-primary)]">Intermediate: </strong>
                        {mech.keyIntermediate}
                      </p>
                      <p className="font-mono-tabular text-[11px] text-sky-700 dark:text-[#38BDF8]">
                        {mech.rateLaw}
                      </p>
                    </div>
                  )}

                  <div className="space-y-0.5">
                    <p className={`text-xs font-bold ${OUTCOME_ACCENT[card.stereoOutcome]}`}>
                      {card.stereoOutcome}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      {card.stereoRuleShort}
                    </p>
                  </div>
                </div>

                <div className="pt-2.5 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    data-testid={`matrix-study-${card.id}`}
                    onClick={() => {
                      selectCardById(card.id);
                      setIsFlipped(true);
                      setViewMode('review');
                    }}
                    className="studio-btn-primary h-8 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Mechanism &amp; Study</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                  </button>

                  {preset && (
                    <button
                      type="button"
                      onClick={() => onOpenInLab(preset)}
                      className="h-8 px-2.5 rounded-lg bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] hover:border-[var(--accent-primary)] text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>3D ({preset.commonName.split(' ')[0]})</span>
                      <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
};
