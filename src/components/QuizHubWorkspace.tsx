import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Beaker,
  Box,
  CheckCircle2,
  Clock,
  Compass,
  GraduationCap,
  HelpCircle,
  Layers,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import type { AppModule, QuizStats, ViewPlanePreset } from '../types/chemistry';
import type { JeeChapterQuestion, JeeQuizChapterMeta } from '../chemistry/jeeQuizEngine';
import { JEE_ORGANIC_BANK, JEE_ORGANIC_QUIZ_CHAPTERS } from '../data/jeeOrganicBank';
import { JEE_INORGANIC_BANK, JEE_INORGANIC_QUIZ_CHAPTERS } from '../data/jeeInorganicBank';
import { JEE_PHYSICAL_BANK, JEE_PHYSICAL_QUIZ_CHAPTERS } from '../data/jeePhysicalBank';
import { CIP_CHALLENGES, STEREO_QUIZ_QUESTIONS } from '../chemistry/jeeData';
import { JeeChapterQuizStudio } from './JeeChapterQuizStudio';
import { MolecularViewport3D } from './MolecularViewport3D';
import { StudioFooter } from './StudioFooter';
import { triggerSensoryFeedback } from '../services/sensoryFeedback';

export type QuizHubTab = 'organic' | 'inorganic' | 'physical' | 'grand-mock' | 'drills';

interface QuizHubWorkspaceProps {
  initialTab?: QuizHubTab | null;
  initialChapterId?: string | null;
  onConsumeInitialTarget?: () => void;
  quizStats: QuizStats;
  onUpdateQuizStats: (next: QuizStats) => Promise<void>;
  onNavigate: (module: AppModule) => void;
  onOpenSettings: () => void;
  onOpenCommandPalette: () => void;
}

export const QuizHubWorkspace: React.FC<QuizHubWorkspaceProps> = ({
  initialTab,
  initialChapterId,
  onConsumeInitialTarget,
  quizStats,
  onUpdateQuizStats,
  onNavigate,
  onOpenSettings,
  onOpenCommandPalette,
}) => {
  const [activeTab, setActiveTab] = useState<QuizHubTab>(initialTab ?? 'organic');
  const [pendingChapterId, setPendingChapterId] = useState<string | null>(
    initialChapterId ?? null,
  );
  const [drillMode, setDrillMode] = useState<'stereo3d' | 'cip'>('stereo3d');

  useEffect(() => {
    if (initialTab || initialChapterId) {
      if (initialTab) setActiveTab(initialTab);
      if (initialChapterId) setPendingChapterId(initialChapterId);
      onConsumeInitialTarget?.();
    }
  }, [initialTab, initialChapterId, onConsumeInitialTarget]);

  // Unified Full-Syllabus Grand Mock deck combining all 36 chapters & 226 PDF questions
  const grandMockChapters = useMemo<JeeQuizChapterMeta[]>(() => {
    const org = JEE_ORGANIC_QUIZ_CHAPTERS.map((c, idx) => ({
      ...c,
      order: idx + 1,
      shortTitle: `Org · ${c.shortTitle}`,
    }));
    const inorg = JEE_INORGANIC_QUIZ_CHAPTERS.map((c, idx) => ({
      ...c,
      order: org.length + idx + 1,
      shortTitle: `Inorg · ${c.shortTitle}`,
    }));
    const phys = JEE_PHYSICAL_QUIZ_CHAPTERS.map((c, idx) => ({
      ...c,
      order: org.length + inorg.length + idx + 1,
      shortTitle: `Phys · ${c.shortTitle}`,
    }));
    return [...org, ...inorg, ...phys];
  }, []);

  const grandMockQuestions = useMemo<JeeChapterQuestion[]>(
    () => [
      ...JEE_ORGANIC_BANK,
      ...JEE_INORGANIC_BANK,
      ...JEE_PHYSICAL_BANK,
    ],
    [],
  );

  // 3D Rotatable Stereo Quiz state
  const [stereoIdx, setStereoIdx] = useState(0);
  const [stereoPicked, setStereoPicked] = useState<number | null>(null);
  const [stereoPlane, setStereoPlane] = useState<ViewPlanePreset>('FREE');
  const [mockMode, setMockMode] = useState(false);
  const [mockSecondsLeft, setMockSecondsLeft] = useState(600);
  const [mockAnswered, setMockAnswered] = useState(0);
  const [mockCorrect, setMockCorrect] = useState(0);

  // CIP Trainer state
  const [cipIdx, setCipIdx] = useState(0);
  const [cipPick, setCipPick] = useState<'A' | 'B' | null>(null);
  const [cipScore, setCipScore] = useState({ correct: 0, total: 0 });

  useEffect(() => {
    if (!mockMode || mockSecondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setMockSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [mockMode, mockSecondsLeft]);

  const currentStereoQ = STEREO_QUIZ_QUESTIONS[stereoIdx];
  const cipChallenge = CIP_CHALLENGES[cipIdx];

  const handleStereoAnswer = async (optIdx: number) => {
    if (stereoPicked !== null) return;
    setStereoPicked(optIdx);
    const isCorrect = optIdx === currentStereoQ.correctIndex;
    triggerSensoryFeedback(isCorrect ? 'quizCorrect' : 'quizIncorrect');
    if (mockMode) {
      setMockAnswered((n) => n + 1);
      if (isCorrect) setMockCorrect((n) => n + 1);
    }
    const nextStreak = isCorrect ? quizStats.currentStreak + 1 : 0;
    await onUpdateQuizStats({
      totalAnswered: quizStats.totalAnswered + 1,
      totalCorrect: quizStats.totalCorrect + (isCorrect ? 1 : 0),
      currentStreak: nextStreak,
      bestStreak: Math.max(quizStats.bestStreak, nextStreak),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleCipChoose = (side: 'A' | 'B') => {
    if (cipPick !== null) return;
    setCipPick(side);
    const isCorrect = side === cipChallenge.winner;
    triggerSensoryFeedback(isCorrect ? 'quizCorrect' : 'quizIncorrect');
    setCipScore((prev) => ({
      correct: prev.correct + (isCorrect ? 1 : 0),
      total: prev.total + 1,
    }));
  };

  const totalPdfQuestions = grandMockQuestions.length;
  const totalChapters = grandMockChapters.length;

  const TABS: Array<{
    id: QuizHubTab;
    label: string;
    count: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: 'organic',
      label: 'Organic Quiz',
      count: `${JEE_ORGANIC_BANK.length} Qs`,
      icon: GraduationCap,
    },
    {
      id: 'inorganic',
      label: 'Inorganic Quiz',
      count: `${JEE_INORGANIC_BANK.length} Qs`,
      icon: Layers,
    },
    {
      id: 'physical',
      label: 'Physical Quiz',
      count: `${JEE_PHYSICAL_BANK.length} Qs`,
      icon: Beaker,
    },
    {
      id: 'grand-mock',
      label: 'Grand Mock',
      count: `${totalPdfQuestions} Qs`,
      icon: Sparkles,
    },
    {
      id: 'drills',
      label: '3D Stereo & CIP',
      count: `${STEREO_QUIZ_QUESTIONS.length + CIP_CHALLENGES.length} Drills`,
      icon: Box,
    },
  ];

  return (
    <div
      data-testid="quiz-workspace-scroll"
      className="h-full min-h-0 overflow-y-auto bg-[var(--bg-canvas)] text-[var(--text-primary)]"
    >
      {/* Header & Unified Branch Quiz Bar (scrolls smoothly out of view as user scrolls down) */}
      <div
        data-testid="quiz-header-bar"
        className="bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] px-4 sm:px-6 py-3.5 space-y-3"
      >
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <h1 className="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)] tracking-tight flex items-center gap-2">
              <Trophy
                className="w-5 h-5 shrink-0"
                style={{ color: 'var(--accent-primary)' }}
              />
              <span>JEE Mains &amp; Advanced Quiz Hub</span>
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              {totalPdfQuestions} verified Arjuna XI &amp; Lakshya XII PDF questions across {totalChapters} sorted chapters · Practice with 5-layer learning pellets or Timed CBT Exam.
            </p>
          </div>
          <div className="text-xs font-mono-tabular text-[var(--text-secondary)] flex items-center gap-2">
            <span>3D Drill Streak:</span>
            <strong className="text-amber-600 dark:text-[#FBBF24]">
              {quizStats.bestStreak}
            </strong>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="JEE quiz categories"
          className="max-w-7xl mx-auto flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
        >
          {TABS.map(({ id, label, count, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                role="tab"
                aria-selected={active}
                data-testid={`quiz-tab-${id}`}
                type="button"
                onClick={() => setActiveTab(id)}
                style={
                  active
                    ? {
                        backgroundColor: 'var(--accent-primary)',
                        color: 'var(--accent-contrast)',
                        borderColor: 'var(--accent-primary)',
                      }
                    : undefined
                }
                className={`studio-tab-btn h-9 px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'shadow-xs'
                    : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{label}</span>
                <span className={`font-mono-tabular text-[11px] ${active ? 'opacity-85' : 'text-[var(--text-muted)]'}`}>
                  ({count})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Quiz Body with Smooth View Transition */}
      <div key={activeTab} className="view-enter px-4 sm:px-6 py-5">
        <div className="max-w-7xl mx-auto space-y-6">
          {activeTab === 'organic' && (
            <JeeChapterQuizStudio
              subject="organic"
              title="JEE Organic Chapterwise & Selected-Chapters Quiz"
              subtitle="13 sorted Class 11 & 12 chapters extracted from Arjuna XI & Lakshya XII Topper’s Booklets — Mains/Adv & Trick/Exception tags with 5-layer concept pellets."
              chapters={JEE_ORGANIC_QUIZ_CHAPTERS}
              questions={JEE_ORGANIC_BANK}
              storageKey="stereolab_organic_pdf_quiz_v1"
              initialChapterId={pendingChapterId}
              onConsumeInitialChapterId={() => setPendingChapterId(null)}
            />
          )}

          {activeTab === 'inorganic' && (
            <JeeChapterQuizStudio
              subject="inorganic"
              title="JEE Inorganic Chapterwise & Selected-Chapters Quiz"
              subtitle="12 sorted Class 11 & 12 chapters (including Environmental Chemistry) from Arjuna XI & Lakshya XII PDFs with authentic +3/−1, +4/+1/−2 & Numerical scoring."
              chapters={JEE_INORGANIC_QUIZ_CHAPTERS}
              questions={JEE_INORGANIC_BANK}
              storageKey="stereolab_inorganic_pdf_quiz_v1"
              initialChapterId={pendingChapterId}
              onConsumeInitialChapterId={() => setPendingChapterId(null)}
            />
          )}

          {activeTab === 'physical' && (
            <JeeChapterQuizStudio
              subject="physical"
              title="JEE Physical Chemistry Chapterwise & Selected-Chapters Quiz"
              subtitle="11 sorted Class 11 & 12 chapters from Arjuna XI & Lakshya XII Topper’s Booklets — numerical, single & multi-correct JEE drills with 5-layer concept pellets."
              chapters={JEE_PHYSICAL_QUIZ_CHAPTERS}
              questions={JEE_PHYSICAL_BANK}
              storageKey="stereolab_jee_physical_quiz_v1"
              initialChapterId={pendingChapterId}
              onConsumeInitialChapterId={() => setPendingChapterId(null)}
            />
          )}

          {activeTab === 'grand-mock' && (
            <JeeChapterQuizStudio
              subject="mixed"
              title="Full-Syllabus JEE Chemistry Grand Mock (Organic + Inorganic + Physical)"
              subtitle="Mix any chapters across all 3 branches (36 chapters · 226 PDF questions) — switch to Selected Chapters or Timed Exam mode to simulate a real JEE paper."
              chapters={grandMockChapters}
              questions={grandMockQuestions}
              storageKey="stereolab_grand_mock_quiz_v1"
            />
          )}

          {activeTab === 'drills' && (
            <div className="space-y-5">
              {/* Sub-toggle between 3D Stereo Quiz & CIP Priority Trainer */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
                  <button
                    type="button"
                    onClick={() => setDrillMode('stereo3d')}
                    style={
                      drillMode === 'stereo3d'
                        ? {
                            backgroundColor: 'var(--accent-primary)',
                            color: 'var(--accent-contrast)',
                          }
                        : undefined
                    }
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                      drillMode === 'stereo3d'
                        ? ''
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Box className="w-3.5 h-3.5" />
                    <span>3D Rotatable Stereo Quiz ({STEREO_QUIZ_QUESTIONS.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDrillMode('cip')}
                    style={
                      drillMode === 'cip'
                        ? {
                            backgroundColor: 'var(--accent-primary)',
                            color: 'var(--accent-contrast)',
                          }
                        : undefined
                    }
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                      drillMode === 'cip'
                        ? ''
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Compass className="w-3.5 h-3.5" />
                    <span>CIP Priority Trainer ({CIP_CHALLENGES.length})</span>
                  </button>
                </div>

                {drillMode === 'stereo3d' && (
                  <div className="flex items-center gap-3">
                    {mockMode && (
                      <span className="font-mono-tabular text-xs font-bold text-rose-500 dark:text-[#FB7185] flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {Math.floor(mockSecondsLeft / 60)}:
                        {String(mockSecondsLeft % 60).padStart(2, '0')} · {mockCorrect}/{mockAnswered}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (!mockMode) {
                          setMockMode(true);
                          setMockSecondsLeft(600);
                          setMockAnswered(0);
                          setMockCorrect(0);
                          setStereoIdx(0);
                          setStereoPicked(null);
                        } else {
                          setMockMode(false);
                        }
                      }}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        mockMode
                          ? 'bg-rose-500/15 border-rose-500 text-rose-500 dark:text-[#FB7185]'
                          : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]'
                      }`}
                    >
                      {mockMode ? 'Exit 10-Q Timed Mock' : 'Start 10-Q Timed Mock'}
                    </button>
                  </div>
                )}
              </div>

              {drillMode === 'stereo3d' ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                  <div className="lg:col-span-6 rounded-2xl overflow-hidden border border-[var(--border-hairline)] bg-[#070B14] flex flex-col min-h-[360px]">
                    <div className="shrink-0 bg-[#121424] border-b border-white/10 px-4 py-2.5 flex items-center justify-between">
                      <span className="text-xs text-slate-300">
                        Rotate 3D model before answering
                      </span>
                      <div className="flex items-center gap-1">
                        {(['FREE', 'XY', 'XZ'] as const).map((pl) => (
                          <button
                            key={pl}
                            type="button"
                            onClick={() => setStereoPlane(pl)}
                            className={`px-2.5 py-0.5 rounded-lg text-[11px] font-mono-tabular cursor-pointer ${
                              stereoPlane === pl
                                ? 'bg-[#7C5CFF] text-white font-semibold'
                                : 'bg-white/10 text-slate-300'
                            }`}
                          >
                            {pl}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex-1 min-h-[290px]">
                      <MolecularViewport3D
                        molecule={currentStereoQ.molecule}
                        viewPlane={stereoPlane}
                        showOrbitals={false}
                        showHybridPlanes={stereoPicked !== null}
                        showChiral={stereoPicked !== null}
                        showSymmetry={stereoPicked !== null}
                        showHydrogens
                        compact
                        testId="quiz-3d-viewport"
                      />
                    </div>
                  </div>

                  <div className="lg:col-span-6 ios-card p-5 flex flex-col justify-between gap-4">
                    <div className="space-y-4">
                      <div className="space-y-1.5 pb-3 border-b border-[var(--border-hairline)]">
                        <div className="flex items-center justify-between text-xs font-mono-tabular text-[var(--text-muted)]">
                          <span>
                            {currentStereoQ.difficulty} · {currentStereoQ.topic}
                          </span>
                          <span>
                            Q{stereoIdx + 1} / {STEREO_QUIZ_QUESTIONS.length}
                          </span>
                        </div>
                        <h2 className="font-display text-base sm:text-lg font-bold text-[var(--text-primary)] leading-snug">
                          {currentStereoQ.prompt}
                        </h2>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {currentStereoQ.options.map((opt, idx) => {
                          const answered = stereoPicked !== null;
                          const isCorrect = idx === currentStereoQ.correctIndex;
                          const isPicked = idx === stereoPicked;
                          let cls =
                            'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]';
                          if (answered && isCorrect) {
                            cls =
                              'bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-[#34D399]';
                          } else if (answered && isPicked && !isCorrect) {
                            cls =
                              'bg-rose-500/15 border-rose-500 text-rose-600 dark:text-[#FB7185]';
                          }
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => void handleStereoAnswer(idx)}
                              className={`p-3.5 rounded-xl border text-left text-xs font-semibold transition-all flex items-center justify-between gap-2 cursor-pointer ${cls}`}
                            >
                              <span>{opt}</span>
                              {answered && isCorrect && (
                                <CheckCircle2 className="w-4 h-4 shrink-0" />
                              )}
                              {answered && isPicked && !isCorrect && (
                                <XCircle className="w-4 h-4 shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {stereoPicked !== null && (
                        <div className="p-4 rounded-xl bg-[var(--accent-soft)] border border-[var(--border-strong)] space-y-1.5">
                          <p className="text-xs font-bold text-[var(--accent-primary)] flex items-center gap-1.5">
                            <HelpCircle className="w-3.5 h-3.5" />
                            <span>Stereochemical Proof (CIP &amp; Planes Revealed on 3D Model)</span>
                          </p>
                          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                            {currentStereoQ.explanation}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-[var(--border-hairline)]">
                      <span className="font-mono-tabular text-xs text-[var(--text-secondary)]">
                        Streak:{' '}
                        <strong className="text-amber-600 dark:text-[#FBBF24]">
                          {quizStats.currentStreak}
                        </strong>{' '}
                        · Total: {quizStats.totalCorrect}/{quizStats.totalAnswered}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setStereoPicked(null);
                          setStereoPlane('FREE');
                          setStereoIdx((i) => (i + 1) % STEREO_QUIZ_QUESTIONS.length);
                        }}
                        className="studio-btn-primary px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <span>Next Question</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="max-w-3xl mx-auto ios-card p-5 sm:p-6 space-y-5">
                  <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                    <span>
                      Challenge {cipIdx + 1} of {CIP_CHALLENGES.length}
                    </span>
                    <span className="font-mono-tabular">
                      Score:{' '}
                      <strong className="text-emerald-600 dark:text-[#34D399]">
                        {cipScore.correct}
                      </strong>
                      /{cipScore.total}
                    </span>
                  </div>

                  <div className="text-center space-y-1">
                    <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                      Which substituent receives HIGHER Cahn-Ingold-Prelog (CIP) priority?
                    </h2>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Compare both groups attached to the same stereocenter.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {(
                      [
                        ['A', cipChallenge.groupA, cipChallenge.groupAFormula],
                        ['B', cipChallenge.groupB, cipChallenge.groupBFormula],
                      ] as const
                    ).map(([side, name, formula]) => {
                      const isWinner = cipChallenge.winner === side;
                      const isPicked = cipPick === side;
                      const reveal = cipPick !== null;
                      let cls =
                        'border-[var(--border-hairline)] hover:border-[var(--accent-primary)] bg-[var(--bg-surface-muted)]';
                      if (reveal && isWinner) cls = 'border-emerald-500 bg-emerald-500/12';
                      else if (reveal && isPicked && !isWinner) cls = 'border-rose-500 bg-rose-500/12';

                      return (
                        <button
                          key={side}
                          type="button"
                          onClick={() => handleCipChoose(side)}
                          className={`p-5 rounded-2xl border text-center transition-all space-y-1.5 cursor-pointer ${cls}`}
                        >
                          <p className="font-mono-tabular text-2xl font-bold text-[var(--accent-primary)]">
                            {formula}
                          </p>
                          <p className="text-sm font-semibold text-[var(--text-primary)]">
                            {name}
                          </p>
                          {reveal && isWinner && (
                            <p className="text-xs font-bold text-emerald-600 dark:text-[#34D399]">
                              Higher Priority
                            </p>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {cipPick !== null && (
                    <div className="p-4 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] space-y-2">
                      <p className="text-xs font-bold text-[var(--text-primary)]">
                        Rule Applied: {cipChallenge.ruleApplied}
                      </p>
                      <ul className="space-y-1 text-xs text-[var(--text-secondary)] list-disc pl-4">
                        {cipChallenge.steps.map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ul>
                      <p className="text-xs text-amber-600 dark:text-[#FBBF24] pt-1">
                        JEE Tip: {cipChallenge.jeeTip}
                      </p>
                    </div>
                  )}

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setCipPick(null);
                        setCipIdx((i) => (i + 1) % CIP_CHALLENGES.length);
                      }}
                      className="studio-btn-primary px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>Next CIP Pair</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          <StudioFooter
            onNavigate={onNavigate}
            onOpenSettings={onOpenSettings}
            onOpenCommandPalette={onOpenCommandPalette}
          />
        </div>
      </div>
    </div>
  );
};
