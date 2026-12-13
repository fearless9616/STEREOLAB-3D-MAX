import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Atom,
  Beaker,
  BookOpen,
  Camera,
  Columns2,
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
import type { StudioThemeId, StudioThemePalette } from '../theme/studioThemes';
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
  { id: 'chiral', label: 'Chiral (R)', note: 'sp³ stereocentre · 4 distinct groups', mol: LACTIC_ACID_R },
  { id: 'cis', label: 'Cis (Z)', note: 'sp² locked C=C π-plane · same side', mol: CIS_2_BUTENE },
  { id: 'trans', label: 'Trans (E)', note: 'sp² locked C=C π-plane · opposite', mol: TRANS_2_BUTENE },
  { id: 'allene', label: 'Allene 90°', note: 'sp axial chirality · orthogonal π-clouds', mol: DIMETHYLALLENE },
  { id: 'meso', label: 'Meso (σ)', note: 'Internal mirror plane · optically inactive', mol: MESO_TARTARIC_ACID },
];

const QUICK_SPECIMENS = ['Ibuprofen', 'Caffeine', 'Cisplatin', 'Tartaric acid'];

type HybridKey = 'sp3' | 'sp2' | 'sp';

const HYBRID_GEOMETRIES: Record<
  HybridKey,
  {
    symbol: string;
    angle: string;
    geometry: string;
    planes: string;
    jeeInsight: string;
    example: string;
    presetMol: Molecule3D;
  }
> = {
  sp3: {
    symbol: 'sp³',
    angle: '109.5°',
    geometry: 'Tetrahedral · 4 σ-bonds',
    planes: 'Two mutually perpendicular bond planes (solid wedge + hashed dash)',
    jeeInsight:
      'Four non-equivalent substituents generate a stereogenic centre with non-superimposable (R)/(S) mirror images.',
    example: 'D-(-)-Lactic Acid',
    presetMol: LACTIC_ACID_R,
  },
  sp2: {
    symbol: 'sp²',
    angle: '120°',
    geometry: 'Trigonal Planar · 3 σ + 1 π',
    planes: 'Coplanar σ-framework with one orthogonal unhybridized p-orbital π-cloud',
    jeeInsight:
      'Breaking the side-by-side π-overlap costs ~260 kJ/mol, locking C=C rotation and creating E/Z geometrical isomers.',
    example: 'cis-2-Butene',
    presetMol: CIS_2_BUTENE,
  },
  sp: {
    symbol: 'sp',
    angle: '180°',
    geometry: 'Linear · 2 σ + 2 orthogonal π',
    planes: 'Two perpendicular π-planes along the molecular axis',
    jeeInsight:
      'In cumulated dienes (allenes, C=C=C), terminal substituents lie in 90° perpendicular planes — causing axial chirality without a chiral carbon.',
    example: '2,3-Pentadiene',
    presetMol: DIMETHYLALLENE,
  },
};

const HybridGeometrySchematic: React.FC<{ mode: HybridKey }> = ({ mode }) => {
  return (
    <svg
      viewBox="0 0 260 176"
      role="img"
      aria-label={`${HYBRID_GEOMETRIES[mode].symbol} ${HYBRID_GEOMETRIES[mode].geometry} orbital plane schematic`}
      className="w-full h-44 select-none"
    >
      {/* Subtle coordinate crosshairs */}
      <line x1="20" y1="90" x2="240" y2="90" stroke="currentColor" strokeOpacity="0.08" strokeDasharray="3 4" />
      <line x1="130" y1="16" x2="130" y2="162" stroke="currentColor" strokeOpacity="0.08" strokeDasharray="3 4" />

      {mode === 'sp3' && (
        <g>
          {/* Orthogonal reference plane */}
          <polygon
            points="64,126 196,126 218,148 42,148"
            fill="var(--accent-primary)"
            fillOpacity="0.08"
            stroke="var(--accent-primary)"
            strokeOpacity="0.32"
            strokeWidth="1"
          />
          {/* Top vertical bond */}
          <line x1="130" y1="90" x2="130" y2="28" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          {/* Left in-plane bond */}
          <line x1="130" y1="90" x2="66" y2="128" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          {/* Front solid wedge */}
          <polygon points="130,90 190,126 182,138" fill="var(--accent-secondary)" fillOpacity="0.85" />
          {/* Back hashed wedge */}
          {[0, 1, 2, 3, 4].map((i) => {
            const x = 142 + i * 9;
            const y = 96 + i * 3;
            const half = 2.5 + i * 0.9;
            return (
              <line
                key={i}
                x1={x}
                y1={y - half}
                x2={x}
                y2={y + half}
                stroke="currentColor"
                strokeOpacity="0.55"
                strokeWidth="1.8"
              />
            );
          })}
          {/* Angle arc */}
          <path d="M 130 62 A 28 28 0 0 0 106 104" fill="none" stroke="var(--accent-secondary)" strokeWidth="1.5" strokeDasharray="3 2" />
          <text x="92" y="74" fontSize="10" fill="var(--accent-secondary)" className="font-mono-tabular font-semibold">
            109.5°
          </text>
          <circle cx="130" cy="90" r="8" fill="var(--bg-surface)" stroke="var(--accent-primary)" strokeWidth="2.2" />
          <text x="130" y="93.5" textAnchor="middle" fontSize="9.5" fill="currentColor" className="font-mono-tabular font-semibold">
            C*
          </text>
          <text x="130" y="20" textAnchor="middle" fontSize="10" fill="currentColor" className="font-mono-tabular">①</text>
          <text x="54" y="132" textAnchor="middle" fontSize="10" fill="currentColor" className="font-mono-tabular">②</text>
          <text x="200" y="138" textAnchor="middle" fontSize="10" fill="var(--accent-secondary)" className="font-mono-tabular">③</text>
          <text x="192" y="106" textAnchor="middle" fontSize="10" fill="currentColor" opacity="0.65" className="font-mono-tabular">④</text>
        </g>
      )}

      {mode === 'sp2' && (
        <g>
          {/* Coplanar σ plane */}
          <polygon
            points="44,104 94,76 216,76 166,104"
            fill="var(--accent-primary)"
            fillOpacity="0.09"
            stroke="var(--accent-primary)"
            strokeOpacity="0.35"
            strokeWidth="1"
          />
          {/* Orthogonal p-orbital lobes on C1 and C2 */}
          {[100, 160].map((cx) => (
            <g key={cx}>
              <ellipse cx={cx} cy="56" rx="11" ry="26" fill="var(--accent-secondary)" fillOpacity="0.22" stroke="var(--accent-secondary)" strokeWidth="1.4" />
              <ellipse cx={cx} cy="124" rx="11" ry="26" fill="var(--accent-primary)" fillOpacity="0.22" stroke="var(--accent-primary)" strokeWidth="1.4" />
            </g>
          ))}
          {/* π overlap bridge */}
          <path d="M 100 38 Q 130 28 160 38" fill="none" stroke="var(--accent-secondary)" strokeWidth="1.6" strokeDasharray="3 3" />
          <path d="M 100 142 Q 130 152 160 142" fill="none" stroke="var(--accent-primary)" strokeWidth="1.6" strokeDasharray="3 3" />
          {/* C=C σ axis & substituents */}
          <line x1="100" y1="90" x2="160" y2="90" stroke="currentColor" strokeWidth="3" />
          <line x1="100" y1="90" x2="66" y2="78" stroke="currentColor" strokeWidth="2" />
          <line x1="100" y1="90" x2="66" y2="104" stroke="currentColor" strokeWidth="2" />
          <line x1="160" y1="90" x2="194" y2="78" stroke="currentColor" strokeWidth="2" />
          <line x1="160" y1="90" x2="194" y2="104" stroke="currentColor" strokeWidth="2" />
          <circle cx="100" cy="90" r="6.5" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2" />
          <circle cx="160" cy="90" r="6.5" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2" />
          <text x="130" y="23" textAnchor="middle" fontSize="10" fill="var(--accent-secondary)" className="font-mono-tabular font-semibold">
            π-bond locks rotation (120°)
          </text>
        </g>
      )}

      {mode === 'sp' && (
        <g>
          {/* Left vertical π cloud (C1=C2) */}
          <ellipse cx="96" cy="58" rx="22" ry="15" fill="var(--accent-secondary)" fillOpacity="0.2" stroke="var(--accent-secondary)" strokeWidth="1.4" />
          <ellipse cx="96" cy="122" rx="22" ry="15" fill="var(--accent-secondary)" fillOpacity="0.2" stroke="var(--accent-secondary)" strokeWidth="1.4" />
          {/* Right horizontal tilted π cloud (C2=C3, 90° orthogonal) */}
          <ellipse cx="164" cy="90" rx="24" ry="34" fill="var(--highlight-warm)" fillOpacity="0.16" stroke="var(--highlight-warm)" strokeWidth="1.4" strokeDasharray="4 3" />
          {/* Linear C=C=C axis */}
          <line x1="62" y1="90" x2="198" y2="90" stroke="currentColor" strokeWidth="2.8" />
          {/* Left end groups in vertical plane */}
          <line x1="62" y1="90" x2="40" y2="62" stroke="currentColor" strokeWidth="2.2" />
          <line x1="62" y1="90" x2="40" y2="118" stroke="currentColor" strokeWidth="2.2" />
          {/* Right end groups in horizontal wedge/dash plane */}
          <polygon points="198,90 226,76 222,86" fill="var(--highlight-warm)" />
          <line x1="198" y1="90" x2="224" y2="104" stroke="currentColor" strokeOpacity="0.55" strokeWidth="2" strokeDasharray="3 2" />
          {[62, 130, 198].map((cx) => (
            <circle key={cx} cx={cx} cy="90" r="6" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2" />
          ))}
          <text x="130" y="23" textAnchor="middle" fontSize="10" fill="var(--highlight-warm)" className="font-mono-tabular font-semibold">
            90° Orthogonal π-Planes (180° Axis)
          </text>
        </g>
      )}
    </svg>
  );
};

export const HomeWorkspace: React.FC<HomeWorkspaceProps> = ({
  userName,
  activeMolecule,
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
  const [hybridMode, setHybridMode] = useState<HybridKey>('sp3');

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

  const activePresetMeta =
    SPOTLIGHT_PRESETS.find((p) => p.mol.id === spotlightMol.id) ?? SPOTLIGHT_PRESETS[0];
  const activeHybrid = HYBRID_GEOMETRIES[hybridMode];

  const handleQuickSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickQuery.trim()) return;
    onQuickPubChemSearch(quickQuery.trim());
  };

  return (
    <div className="h-full w-full max-w-full overflow-y-auto overflow-x-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)] ios-ambient-glow">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-9 space-y-10 sm:space-y-12">
        {/* SECTION 1: Above-the-Fold Asymmetric Editorial Hero + Live 3D Specimen Stage */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-9 items-stretch w-full min-w-0">
          {/* Left Editorial Column */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-6 min-w-0 py-1">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-[var(--text-muted)]">
                <span>Class 11 &amp; 12</span>
                <span aria-hidden="true">·</span>
                <span>JEE Main &amp; Advanced</span>
                {userName && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[var(--text-secondary)]">
                      {userName.split(' ')[0]}
                    </span>
                  </>
                )}
              </div>

              <h1 className="font-editorial text-[2.2rem] sm:text-[2.95rem] xl:text-[3.25rem] font-medium leading-[1.06] text-[var(--text-primary)]">
                See chemistry{' '}
                <em
                  className="italic font-medium"
                  style={{ color: 'var(--accent-secondary)' }}
                >
                  in three dimensions.
                </em>
              </h1>

              <p className="text-[14.5px] sm:text-[15px] leading-[1.6] text-[var(--text-secondary)] max-w-md">
                Rotate chiral centres, inspect σ and π orbital planes, compare R/S &amp; D/L optical activity, and drill {totalPdfQuestions} curated JEE problems.
              </p>

              {/* Clean IUPAC 3D Search */}
              <div className="pt-1 space-y-2">
                <form
                  onSubmit={handleQuickSearchSubmit}
                  className="flex items-center gap-2 w-full min-w-0"
                >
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
                      placeholder="Search any molecule in 3D…"
                      className="w-full min-w-0 h-11 pl-10 pr-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={!quickQuery.trim()}
                    className="studio-btn-primary h-11 px-4 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 disabled:opacity-45 cursor-pointer"
                  >
                    Search 3D
                  </button>
                </form>

                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-muted)]">
                  <span>Try:</span>
                  {QUICK_SPECIMENS.map((name, idx) => (
                    <React.Fragment key={name}>
                      <button
                        type="button"
                        onClick={() => onQuickPubChemSearch(name)}
                        className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline underline-offset-4 transition-colors cursor-pointer"
                      >
                        {name}
                      </button>
                      {idx < QUICK_SPECIMENS.length - 1 && (
                        <span aria-hidden="true" className="opacity-50">
                          ·
                        </span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              {/* Single Focal Primary CTA + Quiet Secondary Link */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onOpenInLab(spotlightMol)}
                  className="studio-btn-primary h-10 px-5 rounded-xl text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <span>Open 3D Lab</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onJumpToQuizTab('grand-mock')}
                  className="h-10 px-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] text-xs font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
                >
                  <span>Grand Mock ({totalPdfQuestions} Qs)</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                </button>
              </div>
            </div>

            {/* Quiet Architectural Metric Ledger (Zero Boxes / Zero Pills) */}
            <div className="pt-5 border-t border-[var(--border-hairline)] grid grid-cols-3 gap-4">
              <div>
                <p className="font-mono-tabular text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">
                  {totalPdfChapters}
                </p>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">JEE chapters</p>
              </div>
              <div className="border-l border-[var(--border-hairline)] pl-4">
                <p className="font-mono-tabular text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">
                  {totalPdfQuestions}
                </p>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">Curated PDF Qs</p>
              </div>
              <div className="border-l border-[var(--border-hairline)] pl-4">
                <p className="font-mono-tabular text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">
                  {JEE_NAME_REACTION_FLASHCARDS.length}
                </p>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">Stereo cards</p>
              </div>
            </div>
          </div>

          {/* Right Column: Live Interactive 3D Specimen Stage — Above the Fold */}
          <div className="lg:col-span-7 min-w-0 w-full rounded-[16px] overflow-hidden border border-[var(--border-strong)] ios-hero-glow flex flex-col min-h-[380px] sm:min-h-[455px] shadow-xl">
            <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-white/10">
              <div className="min-w-0">
                <div className="flex items-baseline gap-2.5 flex-wrap">
                  <h2 className="font-editorial text-xl font-medium text-slate-50 leading-tight">
                    {spotlightMol.commonName}
                  </h2>
                  <span className="font-mono-tabular text-xs font-medium text-sky-300/90">
                    {spotlightMol.formula}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">{activePresetMeta.note}</p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  data-testid="home-compare-3d-btn"
                  onClick={() => onJumpToLabTab('compare')}
                  className="text-xs font-medium text-slate-300 hover:text-white inline-flex items-center gap-1 whitespace-nowrap transition-colors cursor-pointer"
                >
                  <Columns2 className="w-3.5 h-3.5" />
                  <span>Compare 3D</span>
                </button>
                <button
                  type="button"
                  onClick={() => onLaunchArDesk(spotlightMol)}
                  className="text-xs font-medium text-slate-300 hover:text-white inline-flex items-center gap-1 whitespace-nowrap transition-colors cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>AR Desk</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenInLab(spotlightMol)}
                  className="text-xs font-semibold text-sky-300 hover:text-sky-200 inline-flex items-center gap-1 whitespace-nowrap transition-colors cursor-pointer"
                >
                  <span>Full Lab</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-[275px] sm:min-h-[330px] relative">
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

            <div className="px-4 py-2.5 border-t border-white/10 flex items-center gap-1 overflow-x-auto no-scrollbar bg-[#070B14]/88">
              <span className="text-[11px] text-slate-400 mr-2 whitespace-nowrap shrink-0">
                Specimen
              </span>
              {SPOTLIGHT_PRESETS.map((item) => {
                const active = spotlightMol.id === item.mol.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSpotlightMol(item.mol)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-white/14 text-white font-semibold'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-white/6'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 2: Asymmetric Editorial Discipline Index */}
        <section aria-label="Chemistry studio showcases" className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3 pb-1 border-b border-[var(--border-hairline)]">
            <div>
              <p className="text-xs font-medium text-[var(--text-muted)]">
                01 · Studio Disciplines
              </p>
              <h2 className="font-editorial text-2xl sm:text-[1.85rem] font-medium text-[var(--text-primary)] mt-1">
                Four workbenches, one unified syllabus.
              </h2>
            </div>
            <button
              type="button"
              onClick={onOpenCommandPalette}
              className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1.5 pb-1 transition-colors cursor-pointer"
            >
              <span>Quick jump across all tools</span>
              <kbd className="font-mono-tabular text-[11px] px-1.5 py-0.5 rounded bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-[var(--text-muted)]">
                Ctrl K
              </kbd>
            </button>
          </div>

          {/* Row 1: Featured Organic Editorial Spread (7 cols) + JEE Quiz Arena Index (5 cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Featured Spread: Organic & Stereochemistry */}
            <article className="lg:col-span-7 ios-card studio-card-hover overflow-hidden grid grid-cols-1 sm:grid-cols-12 group/card">
              <div className="sm:col-span-5 relative min-h-[210px] sm:min-h-full overflow-hidden bg-slate-950">
                <img
                  src={organicStudioImg}
                  alt="Translucent glass benzene ring and chiral tetrahedral carbon lattice on dark obsidian slate"
                  loading="eager"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover/card:scale-[1.04]"
                />
              </div>

              <div className="sm:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-5">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                    <span>Organic Chemistry</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">
                      {masteredTopicIds.length}/{totalTopics} topics ({syllabusPct}%)
                    </span>
                  </div>
                  <h3 className="font-editorial text-2xl font-medium text-[var(--text-primary)]">
                    Organic &amp; Stereochemistry
                  </h3>
                  <p className="text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                    Master CIP R/S &amp; Fischer D/L inversions, polarimeter optical rotation, {JEE_NAME_REACTION_FLASHCARDS.length} JEE Advanced name reactions with mechanism breakdowns, and wet-lab distinguishing tests.
                  </p>
                </div>

                <div className="divide-y divide-[var(--border-hairline)] border-t border-[var(--border-hairline)]">
                  <button
                    type="button"
                    data-testid="home-open-comparator-btn"
                    onClick={() => onJumpToOrganicTab('comparator')}
                    className="w-full py-2.5 flex items-center justify-between gap-3 text-left group cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors">
                      <Compass className="w-3.5 h-3.5 text-[var(--accent-secondary)] shrink-0 transition-transform duration-200 group-hover:scale-110" />
                      <span>R/S &amp; D/L Comparator + Polarimeter</span>
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--text-primary)] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onJumpToOrganicTab('flashcards')}
                    className="w-full py-2.5 flex items-center justify-between gap-3 text-left group cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors">
                      <Sparkles className="w-3.5 h-3.5 text-[var(--accent-secondary)] shrink-0 transition-transform duration-200 group-hover:scale-110" />
                      <span>{JEE_NAME_REACTION_FLASHCARDS.length} Name-Reaction Stereo Flashcards</span>
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--text-primary)] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" />
                  </button>

                  <button
                    type="button"
                    data-testid="home-lab-tests-card"
                    onClick={() => onJumpToOrganicTab('tests')}
                    className="w-full py-2.5 flex items-center justify-between gap-3 text-left group cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors">
                      <FlaskConical className="w-3.5 h-3.5 text-[var(--accent-secondary)] shrink-0 transition-transform duration-200 group-hover:scale-110" />
                      <span>Wet-Lab Distinguishing Matrix</span>
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--text-primary)] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" />
                  </button>

                  <button
                    type="button"
                    data-testid="home-section-organic"
                    onClick={() => onNavigate('organic')}
                    className="w-full pt-3 flex items-center justify-between gap-2 text-left text-xs font-semibold group transition-colors cursor-pointer"
                    style={{ color: 'var(--accent-primary)' }}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <GraduationCap className="w-3.5 h-3.5" />
                      <span>Enter Full Organic Studio (14 Chapters)</span>
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                  </button>
                </div>
              </div>
            </article>

            {/* Paired Card: JEE Exam & Drill Arena */}
            <article className="lg:col-span-5 ios-card studio-card-hover p-5 sm:p-6 flex flex-col justify-between gap-5">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-[var(--text-muted)]">
                    Assessment Bank · {totalPdfChapters} Chapters
                  </span>
                  <Trophy className="w-4 h-4 text-amber-500 shrink-0" />
                </div>
                <button
                  type="button"
                  data-testid="home-section-quiz"
                  onClick={() => onNavigate('quiz')}
                  className="text-left group cursor-pointer"
                >
                  <h3 className="font-editorial text-2xl font-medium text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors">
                    JEE Quiz Arena
                  </h3>
                </button>
                <p className="text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                  {quizStats.totalAnswered > 0
                    ? `${quizAccuracyPct}% live drill accuracy (${quizStats.totalCorrect}/${quizStats.totalAnswered}) · Best streak ${quizStats.bestStreak} · ${flashcardPct}% reagents reviewed.`
                    : `Full-syllabus mock exams, chapterwise JEE Main & Advanced PDF question sets, and interactive 3D CIP drills.`}
                </p>
              </div>

              {/* Clean 2x2 Architectural Hairline Grid */}
              <div className="grid grid-cols-2 border border-[var(--border-hairline)] rounded-xl overflow-hidden divide-x divide-y divide-[var(--border-hairline)]">
                <button
                  type="button"
                  onClick={() => onJumpToQuizTab('grand-mock')}
                  className="p-3.5 text-left hover:bg-[var(--bg-surface-muted)]/60 transition-colors cursor-pointer"
                >
                  <p className="font-mono-tabular text-base font-semibold text-[var(--text-primary)]">
                    {totalPdfQuestions} Qs
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">Grand Mock Exam</p>
                </button>
                <button
                  type="button"
                  onClick={() => onJumpToQuizTab('organic')}
                  className="p-3.5 text-left hover:bg-[var(--bg-surface-muted)]/60 transition-colors cursor-pointer"
                >
                  <p className="font-mono-tabular text-base font-semibold text-[var(--text-primary)]">
                    {JEE_ORGANIC_BANK.length} Qs
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Organic · {JEE_ORGANIC_QUIZ_CHAPTERS.length} Ch
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => onJumpToQuizTab('inorganic')}
                  className="p-3.5 text-left hover:bg-[var(--bg-surface-muted)]/60 transition-colors cursor-pointer"
                >
                  <p className="font-mono-tabular text-base font-semibold text-[var(--text-primary)]">
                    {JEE_INORGANIC_BANK.length} Qs
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Inorganic · {JEE_INORGANIC_QUIZ_CHAPTERS.length} Ch
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => onJumpToQuizTab('physical')}
                  className="p-3.5 text-left hover:bg-[var(--bg-surface-muted)]/60 transition-colors cursor-pointer"
                >
                  <p className="font-mono-tabular text-base font-semibold text-[var(--text-primary)]">
                    {JEE_PHYSICAL_BANK.length} Qs
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Physical · {JEE_PHYSICAL_QUIZ_CHAPTERS.length} Ch
                  </p>
                </button>
              </div>

              <button
                type="button"
                onClick={() => onJumpToQuizTab('drills')}
                className="w-full pt-1 flex items-center justify-between text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
              >
                <span>3D Rotatable Stereo &amp; CIP Priority Drills</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </article>
          </div>

          {/* Row 2: Three Monograph Discipline Cards (Clean Photography, Uncluttered Typography) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Inorganic Studio */}
            <article className="ios-card studio-card-hover overflow-hidden flex flex-col">
              <button
                type="button"
                data-testid="home-section-inorganic"
                onClick={() => onNavigate('inorganic')}
                className="text-left group cursor-pointer flex-1 flex flex-col"
              >
                <div className="aspect-[16/9] w-full overflow-hidden bg-slate-950">
                  <img
                    src={inorganicStudioImg}
                    alt="Faceted cobalt blue, emerald, and amethyst transition-metal coordination crystals on dark basalt"
                    loading="eager"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                      <span>{JEE_INORGANIC_QUIZ_CHAPTERS.length} JEE Chapters</span>
                      <span className="font-mono-tabular">{JEE_INORGANIC_BANK.length} Qs</span>
                    </div>
                    <h3 className="font-editorial text-xl font-medium text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors flex items-center justify-between gap-2">
                      <span>Inorganic Studio</span>
                      <ArrowUpRight className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--accent-primary)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0" />
                    </h3>
                    <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">
                      Periodic trends, VSEPR &amp; CFT crystal-field calculators, qualitative salt analysis, and NCERT exception decks.
                    </p>
                  </div>
                </div>
              </button>
              <div className="px-5 py-3 border-t border-[var(--border-hairline)] flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                <Layers className="w-3.5 h-3.5 text-[var(--accent-secondary)] shrink-0" />
                <button
                  type="button"
                  onClick={() => onNavigate('inorganic')}
                  className="hover:text-[var(--text-primary)] hover:underline underline-offset-4 cursor-pointer"
                >
                  Periodic &amp; CFT Lab
                </button>
                <span aria-hidden="true" className="opacity-40">·</span>
                <button
                  type="button"
                  onClick={() => onJumpToQuizTab('inorganic')}
                  className="hover:text-[var(--text-primary)] hover:underline underline-offset-4 cursor-pointer"
                >
                  Inorganic Bank
                </button>
              </div>
            </article>

            {/* Physical Studio */}
            <article className="ios-card studio-card-hover overflow-hidden flex flex-col">
              <button
                type="button"
                data-testid="home-section-physical"
                onClick={() => onNavigate('physical')}
                className="text-left group cursor-pointer flex-1 flex flex-col"
              >
                <div className="aspect-[16/9] w-full overflow-hidden bg-slate-950">
                  <img
                    src={physicalStudioImg}
                    alt="Borosilicate laboratory glassware and optical glass prism refracting a crisp spectral band"
                    loading="eager"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                      <span>{JEE_PHYSICAL_QUIZ_CHAPTERS.length} Chapters · Formula Vault</span>
                      <span className="font-mono-tabular">{JEE_PHYSICAL_BANK.length} Qs</span>
                    </div>
                    <h3 className="font-editorial text-xl font-medium text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors flex items-center justify-between gap-2">
                      <span>Physical Studio</span>
                      <ArrowUpRight className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--accent-primary)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0" />
                    </h3>
                    <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">
                      Live kinetics plots, Bohr H-spectrum transitions, pH titrations, Nernst electrochemistry, and real-gas Z solvers.
                    </p>
                  </div>
                </div>
              </button>
              <div className="px-5 py-3 border-t border-[var(--border-hairline)] flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                <Beaker className="w-3.5 h-3.5 text-[var(--accent-secondary)] shrink-0" />
                <button
                  type="button"
                  onClick={() => onJumpToPhysicalTab('solvers')}
                  className="hover:text-[var(--text-primary)] hover:underline underline-offset-4 cursor-pointer"
                >
                  Live Solvers
                </button>
                <span aria-hidden="true" className="opacity-40">·</span>
                <button
                  type="button"
                  onClick={() => onJumpToPhysicalTab('formulas')}
                  className="hover:text-[var(--text-primary)] hover:underline underline-offset-4 inline-flex items-center gap-1 cursor-pointer"
                >
                  <BookOpen className="w-3 h-3" />
                  <span>Formula Vault</span>
                </button>
              </div>
            </article>

            {/* 3D Lab, Conformers & AR */}
            <article className="ios-card studio-card-hover overflow-hidden flex flex-col">
              <button
                type="button"
                data-testid="home-section-lab"
                onClick={() => onNavigate('lab')}
                className="text-left group cursor-pointer flex-1 flex flex-col"
              >
                <div className="aspect-[16/9] w-full overflow-hidden bg-slate-950">
                  <img
                    src={arDeskStudioImg}
                    alt="Dark walnut study desk with a glowing translucent 3D molecular lattice hovering above an open chemistry notebook"
                    loading="eager"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                      <span>WebGL · AR · Conformers</span>
                      <span className="font-mono-tabular">
                        {savedMolecules.length} saved · {savedScans.length} scans
                      </span>
                    </div>
                    <h3 className="font-editorial text-xl font-medium text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors flex items-center justify-between gap-2">
                      <span>3D Lab &amp; Conformers</span>
                      <ArrowUpRight className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--accent-primary)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0" />
                    </h3>
                    <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">
                      Interactive cyclohexane chair-flip, custom Newman projections, σ/π MO diagrams, AR desk projection, and AI sketch scanning.
                    </p>
                  </div>
                </div>
              </button>
              <div className="px-5 py-3 border-t border-[var(--border-hairline)] flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                <Columns2 className="w-3.5 h-3.5 text-[var(--accent-secondary)] shrink-0" />
                <button
                  type="button"
                  onClick={() => onJumpToLabTab('compare')}
                  className="hover:text-[var(--text-primary)] hover:underline underline-offset-4 cursor-pointer"
                >
                  Side-by-Side 3D
                </button>
                <span aria-hidden="true" className="opacity-40">·</span>
                <button
                  type="button"
                  onClick={() => onJumpToLabTab('conformers')}
                  className="hover:text-[var(--text-primary)] hover:underline underline-offset-4 cursor-pointer"
                >
                  Chair &amp; Newman
                </button>
                <span aria-hidden="true" className="opacity-40">·</span>
                <button
                  type="button"
                  onClick={() => onJumpToLabTab('scan')}
                  className="hover:text-[var(--text-primary)] hover:underline underline-offset-4 inline-flex items-center gap-1 cursor-pointer"
                >
                  <ScanLine className="w-3 h-3" />
                  <span>AI Photo Scan</span>
                </button>
              </div>
            </article>
          </div>
        </section>

        {/* SECTION 3: Interactive Orbital Geometry Comparator + Syllabus Mastery Monograph */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Interactive Orbital Geometry & Planes Inspector */}
          <div className="lg:col-span-7 ios-card p-5 sm:p-6 flex flex-col justify-between gap-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[var(--text-muted)]">
                  02 · Spatial Geometry Reference
                </p>
                <h2 className="font-editorial text-xl sm:text-2xl font-medium text-[var(--text-primary)] mt-0.5">
                  Orbital Planes &amp; Hybridization
                </h2>
              </div>

              <div
                role="tablist"
                aria-label="Select carbon hybridization geometry"
                className="flex items-center gap-1 p-1 rounded-lg bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]"
              >
                {(['sp3', 'sp2', 'sp'] as const).map((key) => {
                  const selected = hybridMode === key;
                  return (
                    <button
                      key={key}
                      role="tab"
                      aria-selected={selected}
                      type="button"
                      onClick={() => setHybridMode(key)}
                      className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {HYBRID_GEOMETRIES[key].symbol} · {HYBRID_GEOMETRIES[key].angle}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
              <div className="sm:col-span-5 rounded-xl bg-[var(--bg-surface-muted)]/60 border border-[var(--border-hairline)] p-3">
                <HybridGeometrySchematic mode={hybridMode} />
              </div>

              <div className="sm:col-span-7 space-y-3">
                <div>
                  <p className="font-mono-tabular text-xs font-semibold text-[var(--accent-secondary)]">
                    {activeHybrid.geometry}
                  </p>
                  <p className="text-[13.5px] font-medium text-[var(--text-primary)] mt-1">
                    {activeHybrid.planes}
                  </p>
                </div>
                <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
                  {activeHybrid.jeeInsight}
                </p>
                <div className="pt-1 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => setSpotlightMol(activeHybrid.presetMol)}
                    className="text-xs font-semibold hover:underline underline-offset-4 inline-flex items-center gap-1 cursor-pointer"
                    style={{ color: 'var(--accent-primary)' }}
                  >
                    <Atom className="w-3.5 h-3.5" />
                    <span>Preview {activeHybrid.example} in Stage</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onJumpToLabTab('conformers')}
                    className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline underline-offset-4 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>Explore Conformers</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Syllabus & Mastery Monograph Curve */}
          <div className="lg:col-span-5 flex flex-col">
            <StudioMasteryChart
              masteredTopicIds={masteredTopicIds}
              organicQuestionCount={JEE_ORGANIC_BANK.length}
              inorganicQuestionCount={JEE_INORGANIC_BANK.length}
              physicalQuestionCount={JEE_PHYSICAL_BANK.length}
              flashcardCount={JEE_NAME_REACTION_FLASHCARDS.length}
              onOpenOrganic={() => onNavigate('organic')}
            />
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
