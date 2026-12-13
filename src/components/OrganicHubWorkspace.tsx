import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Calculator,
  CheckCircle2,
  Compass,
  FlaskConical,
  GraduationCap,
  Layers,
  RotateCcw,
  Search,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type {
  AppModule,
  Molecule3D,
  NamedReaction,
  SavedScanRecord,
} from '../types/chemistry';
import { ALL_PRESET_MAP } from '../chemistry/presets';
import { NAMED_REACTIONS } from '../chemistry/jeeData';
import { REAGENT_FLASHCARDS } from '../data/jeeSyllabus';
import { JEE_ORGANIC_BANK, JEE_ORGANIC_QUIZ_CHAPTERS } from '../data/jeeOrganicBank';
import {
  computeDBE,
  computeOpticalRotationMetrics,
  describeDbeInterpretations,
  parseChemicalFormula,
} from '../chemistry/engine';
import { SyllabusWorkspace } from './SyllabusWorkspace';
import { IsomersWorkspace } from './IsomersWorkspace';
import { OrganicLabTestMatrix } from './OrganicLabTestMatrix';
import { NameReactionFlashcardStudio } from './NameReactionFlashcardStudio';
import { StereoComparatorPolarimeter } from './StereoComparatorPolarimeter';
import { StudioFooter } from './StudioFooter';

export type OrganicHubTab =
  | 'syllabus'
  | 'comparator'
  | 'flashcards'
  | 'isomers'
  | 'tests'
  | 'reagents';

interface OrganicHubWorkspaceProps {
  initialTab?: OrganicHubTab | null;
  onConsumeInitialTab?: () => void;
  masteredTopicIds: string[];
  onToggleMasteredTopic: (topicId: string) => void;
  masteredFlashcardIds: string[];
  onToggleFlashcardMastered: (cardId: string) => void;
  savedMolecules: Molecule3D[];
  savedScans: SavedScanRecord[];
  onOpenInLab: (mol: Molecule3D) => void;
  onSaveMolecule: (mol: Molecule3D) => Promise<void>;
  onDeleteMolecule: (id: string) => Promise<void>;
  onDeleteScan: (id: string) => Promise<void>;
  lastExportedAt: string | null;
  initialPubChemQuery?: string | null;
  onConsumeInitialQuery?: () => void;
  onNavigate: (module: AppModule) => void;
  onJumpToOrganicQuiz: (chapterId?: string) => void;
  onOpenSettings: () => void;
  onOpenCommandPalette: () => void;
}

export const OrganicHubWorkspace: React.FC<OrganicHubWorkspaceProps> = ({
  initialTab,
  onConsumeInitialTab,
  masteredTopicIds,
  onToggleMasteredTopic,
  masteredFlashcardIds,
  onToggleFlashcardMastered,
  savedMolecules,
  savedScans,
  onOpenInLab,
  onSaveMolecule,
  onDeleteMolecule,
  onDeleteScan,
  lastExportedAt,
  initialPubChemQuery,
  onConsumeInitialQuery,
  onNavigate,
  onJumpToOrganicQuiz,
  onOpenSettings,
  onOpenCommandPalette,
}) => {
  const [activeTab, setActiveTab] = useState<OrganicHubTab>(initialTab ?? 'syllabus');

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
      onConsumeInitialTab?.();
    }
  }, [initialTab, onConsumeInitialTab]);

  useEffect(() => {
    if (initialPubChemQuery) {
      setActiveTab('isomers');
    }
  }, [initialPubChemQuery]);

  // Reagents, Named Reactions & DBE sub-panel state
  const [reagentSubView, setReagentSubView] = useState<'flashcards' | 'reactions' | 'dbe'>(
    'flashcards',
  );
  const [flashcardIdx, setFlashcardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const [rxnSearch, setRxnSearch] = useState('');
  const [rxnClass, setRxnClass] = useState<'All' | 'Class 11' | 'Class 12'>('All');
  const [rxnCategory, setRxnCategory] = useState<'All' | NamedReaction['category']>('All');

  const [dbeCounts, setDbeCounts] = useState({ C: 6, H: 6, N: 0, O: 0, X: 0 });
  const [dbeFormulaInput, setDbeFormulaInput] = useState('C6H6');
  const [optObsAlpha, setOptObsAlpha] = useState(6.0);
  const [optLengthDm, setOptLengthDm] = useState(1.0);
  const [optConc, setOptConc] = useState(0.2);
  const [optPureAlpha, setOptPureAlpha] = useState(50.0);

  const activeCard = REAGENT_FLASHCARDS[flashcardIdx] ?? REAGENT_FLASHCARDS[0];
  const isCardMastered = masteredFlashcardIds.includes(activeCard.id);

  const filteredReactions = useMemo(() => {
    const q = rxnSearch.trim().toLowerCase();
    return NAMED_REACTIONS.filter((r) => {
      if (rxnClass !== 'All' && r.classLevel !== rxnClass) return false;
      if (rxnCategory !== 'All' && r.category !== rxnCategory) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.reagents.toLowerCase().includes(q) ||
        r.product.toLowerCase().includes(q) ||
        r.stereoRule.toLowerCase().includes(q)
      );
    });
  }, [rxnSearch, rxnClass, rxnCategory]);

  const dbeValue = useMemo(
    () =>
      computeDBE({
        C: dbeCounts.C,
        H: dbeCounts.H,
        N: dbeCounts.N,
        O: dbeCounts.O,
        Cl: dbeCounts.X,
      }),
    [dbeCounts],
  );
  const dbeNotes = useMemo(() => describeDbeInterpretations(dbeValue), [dbeValue]);
  const optMetrics = useMemo(
    () =>
      computeOpticalRotationMetrics({
        observedRotationDeg: optObsAlpha,
        pathLengthDm: optLengthDm,
        concentrationGPerMl: optConc,
        pureSpecificRotationDeg: optPureAlpha,
      }),
    [optObsAlpha, optLengthDm, optConc, optPureAlpha],
  );

  const applyDbeFormula = (formula: string) => {
    setDbeFormulaInput(formula);
    try {
      const parsed = parseChemicalFormula(formula);
      setDbeCounts({
        C: parsed.counts.C || 0,
        H: parsed.counts.H || 0,
        N: parsed.counts.N || 0,
        O: parsed.counts.O || 0,
        X:
          (parsed.counts.F || 0) +
          (parsed.counts.Cl || 0) +
          (parsed.counts.Br || 0) +
          (parsed.counts.I || 0),
      });
    } catch {
      // let user keep typing
    }
  };

  const TABS: Array<{
    id: OrganicHubTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'syllabus', label: 'Syllabus & Mechanisms', icon: GraduationCap },
    { id: 'comparator', label: 'R/S & D/L Polarimeter', icon: Compass },
    { id: 'flashcards', label: 'Name Rxn Flashcards', icon: Layers },
    { id: 'isomers', label: 'Isomers & PubChem', icon: FlaskConical },
    { id: 'tests', label: 'Wet-Lab Tests', icon: BookOpen },
    { id: 'reagents', label: 'Reagents, Rxns & DBE', icon: Sparkles },
  ];

  return (
    <div
      data-testid="organic-workspace-scroll"
      className="h-full min-h-0 overflow-y-auto bg-[var(--bg-canvas)] text-[var(--text-primary)]"
    >
      {/* Compact Unified Organic Section Switcher (scrolls away naturally as user reads down) */}
      <div
        data-testid="organic-subtabs-bar"
        className="bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] px-4 sm:px-6 py-2.5"
      >
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div
            role="tablist"
            aria-label="Organic chemistry modules"
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar"
          >
            {TABS.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  role="tab"
                  aria-selected={active}
                  data-testid={`organic-tab-${id}`}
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
                  className={`studio-tab-btn h-9 px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 border whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'shadow-xs'
                      : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            data-testid="organic-open-quiz-btn"
            onClick={() => onJumpToOrganicQuiz()}
            className="studio-tab-btn hidden sm:flex h-9 px-3 rounded-xl bg-indigo-500/12 hover:bg-indigo-500/20 border border-indigo-500/35 text-indigo-600 dark:text-[#A78BFA] text-xs font-semibold items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trophy className="w-3.5 h-3.5 shrink-0" />
            <span>
              Organic Quiz ({JEE_ORGANIC_QUIZ_CHAPTERS.length} Ch · {JEE_ORGANIC_BANK.length} Qs)
            </span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>
      </div>

      {/* Active Sub-Workspace with Smooth View Transition */}
      <div key={activeTab} className="view-enter">
        {activeTab === 'syllabus' && (
          <SyllabusWorkspace
            masteredTopicIds={masteredTopicIds}
            onToggleMastered={onToggleMasteredTopic}
            onOpenInLab={onOpenInLab}
            onOpenSettings={onOpenSettings}
          />
        )}

        {activeTab === 'comparator' && (
          <div className="px-4 sm:px-6 py-5">
            <div className="space-y-6">
              <StereoComparatorPolarimeter onOpenInLab={onOpenInLab} />
              <div className="max-w-7xl mx-auto">
                <StudioFooter
                  onNavigate={onNavigate}
                  onOpenSettings={onOpenSettings}
                  onOpenCommandPalette={onOpenCommandPalette}
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'flashcards' && (
          <div className="px-4 sm:px-6 py-5">
            <div className="space-y-6">
              <NameReactionFlashcardStudio onOpenInLab={onOpenInLab} />
              <div className="max-w-7xl mx-auto">
                <StudioFooter
                  onNavigate={onNavigate}
                  onOpenSettings={onOpenSettings}
                  onOpenCommandPalette={onOpenCommandPalette}
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'isomers' && (
          <IsomersWorkspace
            savedMolecules={savedMolecules}
            savedScans={savedScans}
            onOpenInLab={onOpenInLab}
            onSaveMolecule={onSaveMolecule}
            onDeleteMolecule={onDeleteMolecule}
            onDeleteScan={onDeleteScan}
            onOpenSettings={onOpenSettings}
            lastExportedAt={lastExportedAt}
            initialPubChemQuery={initialPubChemQuery}
            onConsumeInitialQuery={onConsumeInitialQuery}
          />
        )}

        {activeTab === 'tests' && (
          <div className="px-4 sm:px-6 py-5">
            <div className="max-w-7xl mx-auto space-y-6">
              <OrganicLabTestMatrix />
              <StudioFooter
                onNavigate={onNavigate}
                onOpenSettings={onOpenSettings}
                onOpenCommandPalette={onOpenCommandPalette}
              />
            </div>
          </div>
        )}

        {activeTab === 'reagents' && (
          <div className="px-4 sm:px-6 py-5">
            <div className="max-w-6xl mx-auto space-y-5">
              {/* Sub-view Selector */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
                  {(
                    [
                      ['flashcards', `Reagent Cards (${REAGENT_FLASHCARDS.length})`, Sparkles],
                      ['reactions', `Named Reactions (${NAMED_REACTIONS.length})`, BookOpen],
                      ['dbe', 'DBE & Optical [α]', Calculator],
                    ] as const
                  ).map(([id, label, Icon]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setReagentSubView(id)}
                      style={
                        reagentSubView === id
                          ? {
                              backgroundColor: 'var(--accent-primary)',
                              color: 'var(--accent-contrast)',
                            }
                          : undefined
                      }
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                        reagentSubView === id
                          ? ''
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* 1. Reagent Flashcards */}
              {reagentSubView === 'flashcards' && (
                <div className="max-w-3xl mx-auto space-y-4">
                  <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] font-mono-tabular">
                    <span>
                      Card {flashcardIdx + 1} of {REAGENT_FLASHCARDS.length}
                    </span>
                    <span>
                      Mastered:{' '}
                      <strong className="text-emerald-600 dark:text-[#34D399]">
                        {masteredFlashcardIds.length}/{REAGENT_FLASHCARDS.length}
                      </strong>
                    </span>
                  </div>

                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setFlipped((v) => !v)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setFlipped((v) => !v);
                      }
                    }}
                    className={`cursor-pointer rounded-3xl p-6 sm:p-8 min-h-[260px] flex flex-col justify-between transition-all border ${
                      flipped
                        ? 'bg-[var(--bg-surface)] border-[var(--accent-primary)]'
                        : 'bg-[var(--bg-surface)] border-[var(--border-strong)] shadow-md'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                      <span>{activeCard.category}</span>
                      <span>{flipped ? 'Tap to show reagent' : 'Tap to reveal transformation & WHY'}</span>
                    </div>

                    {!flipped ? (
                      <div className="py-8 text-center space-y-2.5">
                        <p
                          className="font-mono-tabular text-2xl sm:text-3xl font-bold"
                          style={{ color: 'var(--accent-primary)' }}
                        >
                          {activeCard.reagent}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          Predict the product, stereochemistry (Syn / Anti / Inversion), and mechanism rule.
                        </p>
                      </div>
                    ) : (
                      <div className="py-4 space-y-3">
                        <div>
                          <p className="text-[11px] font-semibold text-[var(--text-muted)]">
                            Transformation
                          </p>
                          <p className="font-display text-lg font-bold text-[var(--text-primary)]">
                            {activeCard.transformation}
                          </p>
                        </div>
                        <div className="p-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                          <p className="text-[11px] font-bold text-emerald-600 dark:text-[#34D399]">
                            Stereochemistry Rule
                          </p>
                          <p className="text-xs text-[var(--text-primary)] mt-0.5">
                            {activeCard.stereochemistry}
                          </p>
                        </div>
                        <div className="p-3 rounded-xl bg-[var(--accent-soft)] border border-[var(--border-strong)]">
                          <p className="text-[11px] font-bold text-[var(--accent-primary)]">
                            Why It Works
                          </p>
                          <p className="text-xs text-[var(--text-primary)] mt-0.5 leading-relaxed">
                            {activeCard.whyRule}
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                      <span>{isCardMastered ? 'Mastered ✓' : 'In Review'}</span>
                      <span className="flex items-center gap-1">
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Flip</span>
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onToggleFlashcardMastered(activeCard.id)}
                        className={`h-9 px-3.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 cursor-pointer ${
                          isCardMastered
                            ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-600 dark:text-[#34D399]'
                            : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-primary)]'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{isCardMastered ? 'Mastered' : 'Mark Mastered'}</span>
                      </button>
                      {activeCard.relatedPresetId && ALL_PRESET_MAP[activeCard.relatedPresetId] && (
                        <button
                          type="button"
                          onClick={() => onOpenInLab(ALL_PRESET_MAP[activeCard.relatedPresetId!])}
                          className="h-9 px-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--accent-primary)] text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1 cursor-pointer"
                        >
                          <span>View 3D Model</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setFlipped(false);
                          setFlashcardIdx(
                            (i) => (i - 1 + REAGENT_FLASHCARDS.length) % REAGENT_FLASHCARDS.length,
                          );
                        }}
                        className="h-9 px-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                      >
                        Previous
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setFlipped(false);
                          setFlashcardIdx((i) => (i + 1) % REAGENT_FLASHCARDS.length);
                        }}
                        className="studio-btn-primary h-9 px-4 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <span>Next Card</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* 2. Named Reactions */}
              {reagentSubView === 'reactions' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="relative flex-1 min-w-[200px]">
                      <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={rxnSearch}
                        onChange={(e) => setRxnSearch(e.target.value)}
                        placeholder="Search Aldol, Cannizzaro, SN2, Grignard..."
                        className="w-full h-10 pl-9 pr-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
                      />
                    </div>
                    <select
                      aria-label="Filter reactions by class"
                      value={rxnClass}
                      onChange={(e) => setRxnClass(e.target.value as 'All' | 'Class 11' | 'Class 12')}
                      className="h-10 px-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs text-[var(--text-primary)]"
                    >
                      <option value="All">All Classes</option>
                      <option value="Class 11">Class 11</option>
                      <option value="Class 12">Class 12</option>
                    </select>
                    <select
                      aria-label="Filter reactions by category"
                      value={rxnCategory}
                      onChange={(e) =>
                        setRxnCategory(e.target.value as 'All' | NamedReaction['category'])
                      }
                      className="h-10 px-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs text-[var(--text-primary)]"
                    >
                      <option value="All">All Categories</option>
                      {['Stereochemistry', 'Alkenes', 'Alkynes', 'Carbonyls', 'Aromatics', 'Phenols', 'Amines', 'Elimination'].map(
                        (cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ),
                      )}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredReactions.map((rxn) => {
                      const preset = ALL_PRESET_MAP[rxn.relatedPresetId];
                      return (
                        <div key={rxn.id} className="ios-card studio-card-hover p-4 sm:p-5 flex flex-col justify-between gap-3">
                          <div className="space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                                {rxn.name}
                              </h3>
                              <span className="text-[11px] font-mono-tabular text-[var(--text-muted)] shrink-0">
                                {rxn.classLevel} · {rxn.category}
                              </span>
                            </div>
                            <p className="text-xs font-mono-tabular text-[var(--text-primary)] bg-[var(--bg-surface-muted)] p-2.5 rounded-xl border border-[var(--border-hairline)]">
                              {rxn.substrate} +{' '}
                              <span style={{ color: 'var(--accent-primary)' }} className="font-semibold">
                                {rxn.reagents}
                              </span>{' '}
                              →{' '}
                              <span className="text-emerald-600 dark:text-[#34D399] font-semibold">
                                {rxn.product}
                              </span>
                            </p>
                            <p className="text-xs font-semibold text-amber-600 dark:text-[#FBBF24]">
                              Stereochemistry: {rxn.stereoRule}
                            </p>
                            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                              {rxn.mechanismNote}
                            </p>
                          </div>
                          {preset && (
                            <button
                              type="button"
                              onClick={() => onOpenInLab(preset)}
                              className="self-start h-8 px-3 rounded-lg bg-[var(--accent-soft)] hover:opacity-90 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                              style={{ color: 'var(--accent-primary)' }}
                            >
                              <span>Inspect 3D ({preset.commonName})</span>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 3. DBE & Optical Activity [α] Calculator */}
              {reagentSubView === 'dbe' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  <section className="ios-card p-5 space-y-4">
                    <div>
                      <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                        Degree of Unsaturation (DBE / IHD)
                      </h2>
                      <p className="text-xs text-[var(--text-secondary)]">
                        DBE = C + 1 − (H + X − N) / 2
                      </p>
                    </div>
                    <input
                      type="text"
                      value={dbeFormulaInput}
                      onChange={(e) => applyDbeFormula(e.target.value)}
                      placeholder="Formula e.g. C6H6, C4H8O2"
                      className="w-full h-10 px-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] font-mono-tabular text-sm text-[var(--text-primary)]"
                    />
                    <div className="grid grid-cols-5 gap-2">
                      {(['C', 'H', 'N', 'O', 'X'] as const).map((el) => (
                        <label key={el} className="space-y-1 text-center">
                          <span className="text-[11px] font-mono-tabular text-[var(--text-muted)]">
                            {el}
                          </span>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={dbeCounts[el]}
                            onChange={(e) =>
                              setDbeCounts((prev) => ({
                                ...prev,
                                [el]: Math.max(0, Number(e.target.value) || 0),
                              }))
                            }
                            className="w-full h-9 text-center rounded-lg bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] font-mono-tabular text-xs font-bold text-[var(--text-primary)]"
                          />
                        </label>
                      ))}
                    </div>
                    <div className="p-4 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] space-y-1.5">
                      <p className="font-mono-tabular text-xl font-bold text-[var(--accent-primary)]">
                        DBE = {dbeValue}
                      </p>
                      <ul className="text-xs text-[var(--text-secondary)] space-y-1 list-disc pl-4">
                        {dbeNotes.map((n, i) => (
                          <li key={i}>{n}</li>
                        ))}
                      </ul>
                    </div>
                  </section>

                  <section className="ios-card p-5 space-y-4">
                    <div>
                      <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                        Specific Rotation [α] &amp; Enantiomeric Excess (%ee)
                      </h2>
                      <p className="text-xs text-[var(--text-secondary)]">
                        [α] = α_obs / (l · c) · %ee = ([α]_mix / [α]_pure) × 100
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <label className="space-y-1">
                        <span className="text-[var(--text-secondary)]">Observed α (°)</span>
                        <input
                          type="number"
                          step={0.5}
                          value={optObsAlpha}
                          onChange={(e) => {
                            const v = parseFloat(e.target.value);
                            setOptObsAlpha(Number.isFinite(v) ? v : 0);
                          }}
                          className="w-full h-9 px-3 rounded-lg bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] font-mono-tabular text-[var(--text-primary)]"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[var(--text-secondary)]">Path length l (dm)</span>
                        <input
                          type="number"
                          step={0.1}
                          min={0.1}
                          value={optLengthDm}
                          onChange={(e) => {
                            const v = parseFloat(e.target.value);
                            setOptLengthDm(Number.isFinite(v) ? Math.max(0.1, v) : 0.1);
                          }}
                          className="w-full h-9 px-3 rounded-lg bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] font-mono-tabular text-[var(--text-primary)]"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[var(--text-secondary)]">Conc. c (g/mL)</span>
                        <input
                          type="number"
                          step={0.05}
                          min={0.01}
                          value={optConc}
                          onChange={(e) => {
                            const v = parseFloat(e.target.value);
                            setOptConc(Number.isFinite(v) ? Math.max(0.01, v) : 0.01);
                          }}
                          className="w-full h-9 px-3 rounded-lg bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] font-mono-tabular text-[var(--text-primary)]"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[var(--text-secondary)]">Pure [α] (°)</span>
                        <input
                          type="number"
                          step={1}
                          value={optPureAlpha}
                          onChange={(e) => {
                            const v = parseFloat(e.target.value);
                            setOptPureAlpha(Number.isFinite(v) ? v : 0);
                          }}
                          className="w-full h-9 px-3 rounded-lg bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] font-mono-tabular text-[var(--text-primary)]"
                        />
                      </label>
                    </div>
                    <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-[var(--border-hairline)]">
                      <div className="p-3 rounded-xl bg-[var(--bg-surface-muted)]">
                        <p className="text-[11px] text-[var(--text-muted)]">[α]_mix</p>
                        <p className="font-mono-tabular text-base font-bold text-[var(--text-primary)]">
                          {optMetrics.specificRotation.toFixed(1)}°
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-[var(--bg-surface-muted)]">
                        <p className="text-[11px] text-[var(--text-muted)]">% ee</p>
                        <p className="font-mono-tabular text-base font-bold text-emerald-600 dark:text-[#34D399]">
                          {optMetrics.enantiomericExcessPct.toFixed(1)}%
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-[var(--bg-surface-muted)]">
                        <p className="text-[11px] text-[var(--text-muted)]">Major : Minor</p>
                        <p className="font-mono-tabular text-sm font-bold text-sky-600 dark:text-[#38BDF8]">
                          {optMetrics.majorEnantiomerPct.toFixed(0)} : {optMetrics.minorEnantiomerPct.toFixed(0)}
                        </p>
                      </div>
                    </div>
                  </section>
                </div>
              )}

              <StudioFooter
                onNavigate={onNavigate}
                onOpenSettings={onOpenSettings}
                onOpenCommandPalette={onOpenCommandPalette}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
