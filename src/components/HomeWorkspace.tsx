import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Atom,
  Beaker,
  BookOpen,
  Camera,
  Compass,
  FlaskConical,
  GraduationCap,
  Layers,
  ScanLine,
  Search,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type {
  AppModule,
  Molecule3D,
  QuizStats,
  SavedScanRecord,
} from '../types/chemistry';
import {
  STUDIO_THEMES,
  type StudioThemeId,
  type StudioThemePalette,
} from '../theme/studioThemes';
import { JEE_SYLLABUS_CHAPTERS, REAGENT_FLASHCARDS } from '../data/jeeSyllabus';
import { JEE_NAME_REACTION_FLASHCARDS } from '../data/jeeNameReactionFlashcards';
import { JEE_ORGANIC_BANK, JEE_ORGANIC_QUIZ_CHAPTERS } from '../data/jeeOrganicBank';
import { JEE_INORGANIC_BANK, JEE_INORGANIC_QUIZ_CHAPTERS } from '../data/jeeInorganicBank';
import { JEE_PHYSICAL_BANK, JEE_PHYSICAL_QUIZ_CHAPTERS } from '../data/jeePhysicalBank';
import {
  CIS_2_BUTENE,
  DIMETHYLALLENE,
  LACTIC_ACID_R,
  MESO_TARTARIC_ACID,
  TRANS_2_BUTENE,
} from '../chemistry/presets';
import { MolecularViewport3D } from './MolecularViewport3D';
import { BrandLogo } from './BrandLogo';
import { StudioFooter } from './StudioFooter';
import { StudioMasteryChart } from './StudioMasteryChart';
import type { OrganicHubTab } from './OrganicHubWorkspace';
import type { PhysicalSubTab } from './PhysicalWorkspace';
import type { QuizHubTab } from './QuizHubWorkspace';
import type { LabHubTab } from './LabHubWorkspace';
import organicStudioImg from '../assets/images/studio_organic_molecular_hero_1797082910446.jpg';
import inorganicStudioImg from '../assets/images/studio_inorganic_crystals_1797082911767.jpg';
import physicalStudioImg from '../assets/images/studio_physical_optics_1797082909948.jpg';
import arDeskStudioImg from '../assets/images/studio_ar_molecular_desk_1797082912668.jpg';

interface HomeWorkspaceProps {
  userName?: string | null;
  activeMolecule: Molecule3D;
  activeTheme: StudioThemePalette;
  onSelectTheme: (id: StudioThemeId) => void;
  savedMolecules: Molecule3D[];
  savedScans: SavedScanRecord[];
  quizStats: QuizStats;
  masteredTopicIds: string[];
  masteredFlashcardIds: string[];
  onNavigate: (module: AppModule) => void;
  onOpenInLab: (mol: Molecule3D) => void;
  onQuickPubChemSearch: (query: string) => void;
  onJumpToOrganicTab: (tab: OrganicHubTab) => void;
  onJumpToPhysicalTab: (tab: PhysicalSubTab) => void;
  onJumpToQuizTab: (tab: QuizHubTab) => void;
  onJumpToLabTab: (tab: LabHubTab) => void;
  onLaunchArDesk: (mol: Molecule3D) => void;
  onOpenSettings: () => void;
  onOpenCommandPalette: () => void;
}

const SPOTLIGHT_PRESETS = [
  { id: 'cis', label: 'sp² Cis (Z)', mol: CIS_2_BUTENE },
  { id: 'trans', label: 'sp² Trans (E)', mol: TRANS_2_BUTENE },
  { id: 'chiral', label: 'sp³ Chiral (R)', mol: LACTIC_ACID_R },
  { id: 'allene', label: 'Allene 90°', mol: DIMETHYLALLENE },
  { id: 'meso', label: 'Meso (σ)', mol: MESO_TARTARIC_ACID },
];

export const HomeWorkspace: React.FC<HomeWorkspaceProps> = ({
  userName,
  activeMolecule,
  activeTheme,
  onSelectTheme,
  savedMolecules,
  savedScans,
  quizStats,
  masteredTopicIds,
  masteredFlashcardIds,
  onNavigate,
  onOpenInLab,
  onQuickPubChemSearch,
  onJumpToOrganicTab,
  onJumpToPhysicalTab,
  onJumpToQuizTab,
  onJumpToLabTab,
  onLaunchArDesk,
  onOpenSettings,
  onOpenCommandPalette,
}) => {
  const [quickQuery, setQuickQuery] = useState('');
  const [spotlightMol, setSpotlightMol] = useState<Molecule3D>(activeMolecule);

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good Morning';
    if (h < 17) return 'Good Afternoon';
    return 'Good Evening';
  }, []);

  const totalTopics = useMemo(
    () => JEE_SYLLABUS_CHAPTERS.reduce((acc, ch) => acc + ch.topics.length, 0),
    [],
  );

  const totalPdfQuestions =
    JEE_ORGANIC_BANK.length + JEE_INORGANIC_BANK.length + JEE_PHYSICAL_BANK.length;
  const totalPdfChapters =
    JEE_ORGANIC_QUIZ_CHAPTERS.length +
    JEE_INORGANIC_QUIZ_CHAPTERS.length +
    JEE_PHYSICAL_QUIZ_CHAPTERS.length;

  const syllabusPct =
    totalTopics > 0 ? Math.round((masteredTopicIds.length / totalTopics) * 100) : 0;
  const flashcardPct = Math.round(
    (masteredFlashcardIds.length / REAGENT_FLASHCARDS.length) * 100,
  );
  const quizAccuracyPct =
    quizStats.totalAnswered > 0
      ? Math.round((quizStats.totalCorrect / quizStats.totalAnswered) * 100)
      : 0;

  const handleQuickSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickQuery.trim()) return;
    onQuickPubChemSearch(quickQuery.trim());
  };

  const studioShowcaseCards: Array<{
    id: AppModule;
    title: string;
    subtitle: string;
    metricLabel: string;
    metricValue: string;
    imageSrc: string;
    imageAlt: string;
    fallbackGradient: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: 'organic',
      title: 'Organic Studio',
      subtitle: `14 Ch · R/S & D/L Polarimeter · ${JEE_NAME_REACTION_FLASHCARDS.length} Stereo Cards`,
      metricLabel: `${masteredTopicIds.length}/${totalTopics} mechanisms`,
      metricValue: `${syllabusPct}%`,
      imageSrc: organicStudioImg,
      imageAlt: 'Translucent glass benzene ring and chiral tetrahedral carbon lattice on dark obsidian slate',
      fallbackGradient: 'from-slate-900 via-indigo-950 to-slate-950',
      icon: GraduationCap,
    },
    {
      id: 'inorganic',
      title: 'Inorganic Studio',
      subtitle: 'Periodic Lab · CFT Splits · NCERT Exceptions',
      metricLabel: `${JEE_INORGANIC_QUIZ_CHAPTERS.length} JEE chapters`,
      metricValue: `${JEE_INORGANIC_BANK.length} Qs`,
      imageSrc: inorganicStudioImg,
      imageAlt: 'Faceted cobalt blue, emerald, and amethyst transition-metal coordination crystals on dark basalt',
      fallbackGradient: 'from-slate-900 via-cyan-950 to-slate-950',
      icon: Layers,
    },
    {
      id: 'physical',
      title: 'Physical Studio',
      subtitle: 'Kinetics · Bohr Spectrum · pH · Nernst · Gas',
      metricLabel: `${JEE_PHYSICAL_QUIZ_CHAPTERS.length} chapters · Vault`,
      metricValue: `${JEE_PHYSICAL_BANK.length} Qs`,
      imageSrc: physicalStudioImg,
      imageAlt: 'Borosilicate laboratory glassware and optical glass prism refracting a crisp spectral band',
      fallbackGradient: 'from-slate-900 via-emerald-950 to-slate-950',
      icon: Beaker,
    },
    {
      id: 'lab',
      title: '3D Lab & AR',
      subtitle: 'Glass Orbitals · AR Desk · AI Sketch Scan',
      metricLabel: `${savedScans.length} scanned`,
      metricValue: `${savedMolecules.length} saved`,
      imageSrc: arDeskStudioImg,
      imageAlt: 'Dark walnut study desk with a glowing translucent 3D molecular lattice hovering above an open chemistry notebook',
      fallbackGradient: 'from-slate-900 via-sky-950 to-slate-950',
      icon: Atom,
    },
  ];

  const quickTools = [
    {
      title: 'R/S & D/L Polarimeter',
      subtitle: 'Fischer comparator · Optical [α] lab',
      icon: Compass,
      accent: 'text-sky-600 dark:text-[#38BDF8] bg-sky-500/12',
      onClick: () => onJumpToOrganicTab('comparator'),
    },
    {
      title: 'Name Rxn Stereo Cards',
      subtitle: `${JEE_NAME_REACTION_FLASHCARDS.length} JEE Adv SRS flashcards`,
      icon: Sparkles,
      accent: 'text-indigo-600 dark:text-indigo-400 bg-indigo-500/12',
      onClick: () => onJumpToOrganicTab('flashcards'),
    },
    {
      title: 'Grand Mock Exam',
      subtitle: `All ${totalPdfChapters} chapters · ${totalPdfQuestions} PDF Qs`,
      icon: Trophy,
      accent: 'text-amber-600 dark:text-amber-400 bg-amber-500/12',
      onClick: () => onJumpToQuizTab('grand-mock'),
    },
    {
      title: 'AR Desk Projector',
      subtitle: 'Project 3D & orbitals on desk',
      icon: Camera,
      accent: 'text-sky-600 dark:text-[#38BDF8] bg-sky-500/12',
      onClick: () => onLaunchArDesk(spotlightMol),
    },
    {
      title: 'Organic JEE Quiz',
      subtitle: `${JEE_ORGANIC_QUIZ_CHAPTERS.length} chapters · ${JEE_ORGANIC_BANK.length} PDF Qs`,
      icon: GraduationCap,
      accent: 'text-indigo-600 dark:text-indigo-400 bg-indigo-500/12',
      onClick: () => onJumpToQuizTab('organic'),
    },
    {
      title: 'Inorganic JEE Quiz',
      subtitle: `${JEE_INORGANIC_QUIZ_CHAPTERS.length} chapters · ${JEE_INORGANIC_BANK.length} PDF Qs`,
      icon: Layers,
      accent: 'text-cyan-600 dark:text-cyan-400 bg-cyan-500/12',
      onClick: () => onJumpToQuizTab('inorganic'),
    },
    {
      title: 'Physical JEE Quiz',
      subtitle: `${JEE_PHYSICAL_QUIZ_CHAPTERS.length} chapters · ${JEE_PHYSICAL_BANK.length} PDF Qs`,
      icon: Beaker,
      accent: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/12',
      onClick: () => onJumpToQuizTab('physical'),
    },
    {
      title: 'AI Photo & Sketch Scan',
      subtitle: 'Notebook sketch → 3D model',
      icon: ScanLine,
      accent: 'text-amber-600 dark:text-amber-400 bg-amber-500/12',
      onClick: () => onJumpToLabTab('scan'),
    },
    {
      title: 'Physical Formula Vault',
      subtitle: '11 chapters · Constants & traps',
      icon: BookOpen,
      accent: 'text-teal-600 dark:text-teal-400 bg-teal-500/12',
      onClick: () => onJumpToPhysicalTab('formulas'),
    },
  ];

  return (
    <div className="h-full w-full max-w-full overflow-y-auto overflow-x-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)] ios-ambient-glow">
      <div className="w-full max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-5 sm:space-y-6">
        {/* Hero Band: Brand Emblem + Greeting + Online 3D Search + 6-Theme Strip */}
        <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-5 pb-1 w-full min-w-0">
          <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0 w-full lg:w-auto">
            <BrandLogo
              size="lg"
              className="shadow-lg ring-1 ring-white/15 shrink-0"
            />
            <div className="space-y-1 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--text-muted)]">
                <span
                  className="font-semibold"
                  style={{ color: 'var(--accent-secondary)' }}
                >
                  StereoLab 3D
                </span>
                <span aria-hidden="true">·</span>
                <span>JEE Chemistry Visual Studio</span>
                <span aria-hidden="true">·</span>
                <span>{activeTheme.name}</span>
              </div>
              <h1 className="font-display text-2xl sm:text-4xl font-bold text-[var(--text-primary)]">
                {greeting}, {userName ? userName.split(' ')[0] : 'Scholar'}
              </h1>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-2xl">
                Interactive 3D stereochemistry, curated JEE problem banks, and live numerical labs across Organic, Inorganic, and Physical chemistry.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 w-full min-w-0 lg:w-[496px] lg:shrink-0">
            <form onSubmit={handleQuickSearchSubmit} className="flex items-center gap-2 w-full min-w-0">
              <label htmlFor="home-pubchem-search" className="sr-only">
                Search any IUPAC or common compound name online
              </label>
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="home-pubchem-search"
                  type="text"
                  value={quickQuery}
                  onChange={(e) => setQuickQuery(e.target.value)}
                  placeholder="Search IUPAC or compound (e.g., Ibuprofen)..."
                  className="w-full min-w-0 h-11 pl-10 pr-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
                />
              </div>
              <button
                type="submit"
                disabled={!quickQuery.trim()}
                className="studio-btn-primary h-11 px-4 sm:px-5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 disabled:opacity-45 cursor-pointer"
              >
                Search 3D
              </button>
            </form>

            {/* Quick Inline 6-Theme Palette Strip */}
            <div className="flex flex-wrap items-center justify-start lg:justify-end gap-1 w-full min-w-0">
              {STUDIO_THEMES.map((t) => {
                const selected = t.id === activeTheme.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onSelectTheme(t.id)}
                    title={`${t.name} (${t.mode === 'dark' ? 'Dark' : 'Light'})`}
                    className={`h-7 px-2 rounded-lg border text-[11px] font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                      selected
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0 ring-1 ring-black/15"
                      style={{ backgroundColor: t.swatches[2] }}
                      aria-hidden="true"
                    />
                    <span>{t.shortName}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4 Editorial Photography Studio Showcase Cards */}
        <section
          aria-label="Chemistry studio showcases"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          {studioShowcaseCards.map(
            ({
              id,
              title,
              subtitle,
              metricLabel,
              metricValue,
              imageSrc,
              imageAlt,
              fallbackGradient,
              icon: Icon,
            }) => (
              <button
                key={id}
                type="button"
                data-testid={`home-section-${id}`}
                onClick={() => onNavigate(id)}
                className="ios-card overflow-hidden text-left hover:border-[var(--accent-primary)] transition-all flex flex-col group cursor-pointer"
              >
                <div
                  className={`relative aspect-[16/10] w-full overflow-hidden bg-gradient-to-br ${fallbackGradient}`}
                >
                  <img
                    src={imageSrc}
                    alt={imageAlt}
                    loading="eager"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-[#060911]/92 via-[#060911]/35 to-transparent"
                    aria-hidden="true"
                  />
                  <div className="absolute inset-x-3.5 bottom-3 flex items-end justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-7 h-7 rounded-lg bg-white/14 backdrop-blur-md text-white flex items-center justify-center shrink-0">
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                      <span className="font-display text-base font-bold text-white truncate">
                        {title}
                      </span>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-white/80 group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0" />
                  </div>
                </div>

                <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
                  <p className="text-xs text-[var(--text-secondary)] leading-snug line-clamp-2">
                    {subtitle}
                  </p>
                  <div className="flex items-baseline justify-between gap-2 pt-2 border-t border-[var(--border-hairline)]">
                    <span className="text-[11px] text-[var(--text-muted)] truncate">
                      {metricLabel}
                    </span>
                    <span className="font-mono-tabular text-xs font-bold text-[var(--text-primary)] whitespace-nowrap shrink-0">
                      {metricValue}
                    </span>
                  </div>
                </div>
              </button>
            ),
          )}
        </section>

        {/* Unified JEE Quiz Arena & Study Shortcuts Command Strip */}
        <section
          aria-label="JEE Quiz Arena and quick drills"
          className="ios-card p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
        >
          <button
            type="button"
            data-testid="home-section-quiz"
            onClick={() => onNavigate('quiz')}
            className="flex items-center gap-3.5 text-left group cursor-pointer min-w-0 flex-1"
          >
            <div className="w-11 h-11 rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
              <Trophy className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                <h2 className="font-display text-base sm:text-lg font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors">
                  JEE Quiz Arena
                </h2>
                <span className="font-mono-tabular text-xs font-semibold text-[var(--accent-secondary)]">
                  {totalPdfQuestions} PDF Qs · {totalPdfChapters} Chapters
                </span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                {quizStats.totalAnswered > 0
                  ? `${quizAccuracyPct}% drill accuracy (${quizStats.totalCorrect}/${quizStats.totalAnswered}) · Best streak ${quizStats.bestStreak}`
                  : `Grand Mock Exam, chapterwise JEE Main/Adv sets, and 3D stereo drills · ${flashcardPct}% reagents reviewed`}
              </p>
            </div>
          </button>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="home-open-comparator-btn"
              onClick={() => onJumpToOrganicTab('comparator')}
              className="h-9 px-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)]/75 hover:border-[var(--accent-primary)] text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5 text-sky-500 dark:text-[#38BDF8]" />
              <span>R/S &amp; D/L Polarimeter</span>
            </button>
            <button
              type="button"
              onClick={() => onJumpToOrganicTab('flashcards')}
              className="h-9 px-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)]/75 hover:border-[var(--accent-primary)] text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" />
              <span>{JEE_NAME_REACTION_FLASHCARDS.length} Stereo Cards</span>
            </button>
            <button
              type="button"
              data-testid="home-lab-tests-card"
              onClick={() => onJumpToOrganicTab('tests')}
              className="h-9 px-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)]/75 hover:border-[var(--accent-primary)] text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <FlaskConical className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
              <span>Wet-Lab Tests</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('quiz')}
              className="studio-btn-primary h-9 px-4 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Open Quiz Arena</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>

        {/* Main Bento Row: Dominant 3D Spotlight Stage + Mastery Curve Graph & Quick Launchpad */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch w-full min-w-0">
          {/* Interactive 3D Spotlight Stage (Focal Anchor) */}
          <div className="lg:col-span-7 min-w-0 w-full rounded-[20px] overflow-hidden border border-[var(--border-strong)] ios-hero-glow flex flex-col min-h-[390px] sm:min-h-[440px] shadow-xl">
            <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-2 border-b border-white/10">
              <div>
                <p className="text-xs font-medium text-slate-400">
                  Interactive 3D Planes &amp; Orbital Spotlight
                </p>
                <h2 className="font-display text-lg font-bold text-slate-50 flex items-baseline gap-2">
                  <span>{spotlightMol.commonName}</span>
                  <span className="font-mono-tabular text-sm text-sky-400">
                    {spotlightMol.formula}
                  </span>
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onOpenInLab(spotlightMol)}
                className="studio-btn-primary px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <span>Open Full 3D Lab</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex-1 min-h-[300px] relative">
              <MolecularViewport3D
                molecule={spotlightMol}
                showOrbitals
                orbitalMode="pi"
                showHybridPlanes
                showChiral
                showSymmetry={Boolean(
                  spotlightMol.symmetryPlanes && spotlightMol.symmetryPlanes.length > 0,
                )}
                showHydrogens
                compact
                testId="home-spotlight-3d"
              />
            </div>

            <div className="px-4 py-3 border-t border-white/10 flex items-center gap-1.5 overflow-x-auto no-scrollbar bg-[#070B14]/90">
              <span className="text-[11px] text-slate-400 mr-1 whitespace-nowrap shrink-0">
                Preset:
              </span>
              {SPOTLIGHT_PRESETS.map((item) => {
                const active = spotlightMol.id === item.mol.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSpotlightMol(item.mol)}
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--accent-primary)',
                            color: 'var(--accent-contrast)',
                          }
                        : undefined
                    }
                    className={`px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? ''
                        : 'bg-white/8 text-slate-300 hover:bg-white/15 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Interactive SVG Mastery Curve + Compact 2-Col Quick Launchpad */}
          <div className="lg:col-span-5 min-w-0 w-full flex flex-col gap-5">
            <StudioMasteryChart
              masteredTopicIds={masteredTopicIds}
              organicQuestionCount={JEE_ORGANIC_BANK.length}
              inorganicQuestionCount={JEE_INORGANIC_BANK.length}
              physicalQuestionCount={JEE_PHYSICAL_BANK.length}
              flashcardCount={JEE_NAME_REACTION_FLASHCARDS.length}
              onOpenOrganic={() => onNavigate('organic')}
            />

            {/* Compact 2-Column Studio Launchpad */}
            <div className="ios-card p-5 flex-1 flex flex-col justify-between space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                  Studio Launchpad
                </h2>
                <button
                  type="button"
                  onClick={() => onJumpToOrganicTab('isomers')}
                  className="text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1 whitespace-nowrap cursor-pointer"
                >
                  <FlaskConical className="w-3.5 h-3.5" />
                  <span>PubChem Library</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {quickTools.map((tool) => {
                  const Icon = tool.icon;
                  return (
                    <button
                      key={tool.title}
                      type="button"
                      onClick={tool.onClick}
                      className="p-3 rounded-xl bg-[var(--bg-surface-muted)]/75 hover:bg-[var(--bg-surface-muted)] hover:border-[var(--accent-primary)] border border-[var(--border-hairline)] flex items-center gap-2.5 transition-all text-left cursor-pointer group"
                    >
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${tool.accent}`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-display text-xs font-bold text-[var(--text-primary)] truncate">
                          {tool.title}
                        </p>
                        <p className="text-[11px] text-[var(--text-secondary)] truncate">
                          {tool.subtitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Concise Hybridization & Spatial Geometry Reference Strip */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4 pb-1">
          <div className="ios-card p-4 space-y-1.5">
            <p className="font-mono-tabular text-xs font-bold text-sky-600 dark:text-[#38BDF8]">
              sp³ · 109.5° Tetrahedral
            </p>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Four σ-bonds split across two mutually perpendicular planes. Four distinct groups create non-superimposable R/S mirror images.
            </p>
          </div>
          <div className="ios-card p-4 space-y-1.5">
            <p
              className="font-mono-tabular text-xs font-bold"
              style={{ color: 'var(--accent-primary)' }}
            >
              sp² · 120° Trigonal Planar
            </p>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Three coplanar σ-bonds plus an orthogonal π-bond lock C=C rotation (~260 kJ/mol), giving rise to Cis/Trans (E/Z) stereoisomers.
            </p>
          </div>
          <div className="ios-card p-4 space-y-1.5">
            <p className="font-mono-tabular text-xs font-bold text-amber-600 dark:text-amber-400">
              sp · 180° Linear &amp; Allenes
            </p>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Two orthogonal π-clouds along a straight axis. In allenes (C=C=C), end groups lie in 90° perpendicular planes — causing axial chirality.
            </p>
          </div>
        </section>

        {/* Minimal Architectural Footer */}
        <StudioFooter
          onNavigate={onNavigate}
          onJumpToOrganicTab={onJumpToOrganicTab}
          onJumpToPhysicalTab={onJumpToPhysicalTab}
          onJumpToQuizTab={onJumpToQuizTab}
          onJumpToLabTab={onJumpToLabTab}
          onOpenSettings={onOpenSettings}
          onOpenCommandPalette={onOpenCommandPalette}
        />
      </div>
    </div>
  );
};
