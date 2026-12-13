import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Atom,
  Beaker,
  BookOpen,
  Columns2,
  Compass,
  FlaskConical,
  GraduationCap,
  Layers,
  Palette,
  ScanLine,
  Search,
  Settings,
  Trophy,
  X,
} from 'lucide-react';
import type { AppModule, Molecule3D } from '../types/chemistry';
import type { OrganicHubTab } from './OrganicHubWorkspace';
import type { PhysicalSubTab } from './PhysicalWorkspace';
import type { QuizHubTab } from './QuizHubWorkspace';
import type { LabHubTab } from './LabHubWorkspace';
import { STARTER_PRESETS } from '../chemistry/presets';
import { STUDIO_THEMES, type StudioThemeId } from '../theme/studioThemes';
import { JEE_NAME_REACTION_FLASHCARDS } from '../data/jeeNameReactionFlashcards';
import { JEE_ORGANIC_BANK, JEE_ORGANIC_QUIZ_CHAPTERS } from '../data/jeeOrganicBank';
import { JEE_INORGANIC_BANK, JEE_INORGANIC_QUIZ_CHAPTERS } from '../data/jeeInorganicBank';
import { JEE_PHYSICAL_BANK, JEE_PHYSICAL_QUIZ_CHAPTERS } from '../data/jeePhysicalBank';

interface CommandPaletteModalProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (module: AppModule) => void;
  onJumpToOrganicTab: (tab: OrganicHubTab) => void;
  onJumpToPhysicalTab: (tab: PhysicalSubTab) => void;
  onJumpToQuizTab: (tab: QuizHubTab) => void;
  onJumpToLabTab: (tab: LabHubTab) => void;
  onOpenInLab: (mol: Molecule3D) => void;
  onSelectTheme: (themeId: StudioThemeId) => void;
  onOpenSettings: () => void;
}

interface PaletteItem {
  id: string;
  label: string;
  category: string;
  keywords: string;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  run: () => void;
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  open,
  onClose,
  onNavigate,
  onJumpToOrganicTab,
  onJumpToPhysicalTab,
  onJumpToQuizTab,
  onJumpToLabTab,
  onOpenInLab,
  onSelectTheme,
  onOpenSettings,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) return;
    setQuery('');
    window.setTimeout(() => inputRef.current?.focus(), 20);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const items = useMemo<PaletteItem[]>(() => {
    const totalChapters =
      JEE_ORGANIC_QUIZ_CHAPTERS.length +
      JEE_INORGANIC_QUIZ_CHAPTERS.length +
      JEE_PHYSICAL_QUIZ_CHAPTERS.length;
    const totalQuestions =
      JEE_ORGANIC_BANK.length + JEE_INORGANIC_BANK.length + JEE_PHYSICAL_BANK.length;

    const core: PaletteItem[] = [
      {
        id: 'quiz-grand-mock',
        label: `Full-Syllabus JEE Grand Mock (All ${totalChapters} Chapters · ${totalQuestions} Qs)`,
        category: 'Quizzes',
        keywords: 'grand mock full syllabus organic inorganic physical quiz exam cbt',
        icon: Trophy,
        run: () => onJumpToQuizTab('grand-mock'),
      },
      {
        id: 'quiz-organic',
        label: `Organic Chapterwise JEE Quiz (${JEE_ORGANIC_QUIZ_CHAPTERS.length} Chapters · ${JEE_ORGANIC_BANK.length} Qs)`,
        category: 'Quizzes',
        keywords: 'organic quiz goc isomerism haloalkanes aldehydes amines',
        icon: Trophy,
        run: () => onJumpToQuizTab('organic'),
      },
      {
        id: 'quiz-inorganic',
        label: `Inorganic Chapterwise JEE Quiz (${JEE_INORGANIC_QUIZ_CHAPTERS.length} Chapters · ${JEE_INORGANIC_BANK.length} Qs)`,
        category: 'Quizzes',
        keywords: 'inorganic quiz periodic bonding coordination p-block d-block',
        icon: Trophy,
        run: () => onJumpToQuizTab('inorganic'),
      },
      {
        id: 'quiz-physical',
        label: `Physical Chapterwise JEE Quiz (${JEE_PHYSICAL_QUIZ_CHAPTERS.length} Chapters · ${JEE_PHYSICAL_BANK.length} Qs)`,
        category: 'Quizzes',
        keywords: 'physical chemistry quiz mole atomic thermodynamics equilibrium kinetics electrochemistry',
        icon: Trophy,
        run: () => onJumpToQuizTab('physical'),
      },
      {
        id: 'phys-solvers',
        label: 'Physical Chemistry Solvers (pH, Nernst, Kinetics, Bohr)',
        category: 'Physical',
        keywords: 'physical ph buffer nernst emf kinetics half life bohr rydberg class 11 12',
        icon: Beaker,
        run: () => onJumpToPhysicalTab('solvers'),
      },
      {
        id: 'phys-gas',
        label: 'Real Gas (van der Waals), Colligative (i) & Molar Mass',
        category: 'Physical',
        keywords: 'van der waals gas compressibility colligative boiling freezing osmotic molar mass',
        icon: Beaker,
        run: () => onJumpToPhysicalTab('gas-colligative'),
      },
      {
        id: 'phys-formulas',
        label: 'Physical Chemistry Formula & Universal Constants Vault',
        category: 'Physical',
        keywords: 'formula sheet constants r faraday avogadro planck traps',
        icon: BookOpen,
        run: () => onJumpToPhysicalTab('formulas'),
      },
      {
        id: 'org-stereo-comparator',
        label: 'R/S & D/L Stereoisomer Comparator + Optical Polarimeter',
        category: 'Organic',
        keywords:
          'r s d l fischer comparator polarimeter optical rotation biot malus cysteine lactic acid tartaric meso enantiomer',
        icon: Compass,
        run: () => onJumpToOrganicTab('comparator'),
      },
      {
        id: 'org-name-rxn-flashcards',
        label: `JEE Adv Organic Name Reactions & Mechanism Flashcards (${JEE_NAME_REACTION_FLASHCARDS.length} SRS)`,
        category: 'Organic',
        keywords:
          'flashcards name reactions mechanisms breakdown curved arrow rds intermediate cannizzaro benzyne reimer tiemann beckmann ngp srs',
        icon: Layers,
        run: () => onJumpToOrganicTab('flashcards'),
      },
      {
        id: 'org-tests',
        label: 'Organic Functional Group Wet-Lab Test Differentiator',
        category: 'Organic',
        keywords: 'tollens fehling iodoform lucas hinsberg carbylamine fecl3 nahco3 qualitative tests',
        icon: FlaskConical,
        run: () => onJumpToOrganicTab('tests'),
      },
      {
        id: 'org-reagents',
        label: 'Reagent Flashcards, Named Reactions & DBE Calculator',
        category: 'Organic',
        keywords: 'reagents flashcards named reactions dbe optical rotation specific rotation',
        icon: GraduationCap,
        run: () => onJumpToOrganicTab('reagents'),
      },
      {
        id: 'nav-organic',
        label: 'Organic Chemistry Hub (Syllabus, Isomers & PubChem)',
        category: 'Section',
        keywords: 'organic syllabus mechanisms isomers pubchem jee mains advanced',
        icon: GraduationCap,
        run: () => onNavigate('organic'),
      },
      {
        id: 'nav-inorganic',
        label: 'Inorganic Studio (Periodic Table, CFT, VSEPR & Exceptions)',
        category: 'Section',
        keywords: 'inorganic periodic table cft vsepr coordination salt analysis exceptions',
        icon: Layers,
        run: () => onNavigate('inorganic'),
      },
      {
        id: 'lab-builder',
        label: '3D Molecular Builder, Blown-Glass Orbitals & AR Desk',
        category: '3D Lab',
        keywords: '3d lab molecule builder orbitals ar desk bond line',
        icon: Atom,
        run: () => onJumpToLabTab('builder'),
      },
      {
        id: 'lab-compare-3d',
        label: 'Side-by-Side 3D Stereoisomer Comparison (Enantiomers & Diastereomers)',
        category: '3D Lab',
        keywords:
          'side by side 3d compare stereoisomers enantiomers diastereomers meso superimpose mirror rmsd ez',
        icon: Columns2,
        run: () => onJumpToLabTab('compare'),
      },
      {
        id: 'lab-scan',
        label: 'AI Vision Photo & Sketch Structure Scanner',
        category: '3D Lab',
        keywords: 'scan camera photo sketch gemini vision',
        icon: ScanLine,
        run: () => onJumpToLabTab('scan'),
      },
      {
        id: 'lab-mo',
        label: 'MO Orbital Phase Lab (σ / π / π*)',
        category: '3D Lab',
        keywords: 'molecular orbital mo phase nodal plane',
        icon: BookOpen,
        run: () => onJumpToLabTab('mo'),
      },
      {
        id: 'lab-conformers',
        label: 'Cyclohexane Chair-Flip & Newman Energy Curve',
        category: '3D Lab',
        keywords: 'chair flip cyclohexane newman projection dihedral butane',
        icon: Atom,
        run: () => onJumpToLabTab('conformers'),
      },
      {
        id: 'open-settings',
        label: 'Settings, Gemini API Key (BYOK) & Local Backup',
        category: 'Settings',
        keywords: 'settings api key byok gemini backup json google sign in',
        icon: Settings,
        run: onOpenSettings,
      },
    ];

    const presetItems: PaletteItem[] = STARTER_PRESETS.slice(0, 10).map((mol) => ({
      id: `mol-${mol.id}`,
      label: `Inspect 3D: ${mol.commonName} (${mol.formula})`,
      category: '3D Molecule',
      keywords: `${mol.commonName} ${mol.iupacName} ${mol.formula}`.toLowerCase(),
      icon: Atom,
      run: () => onOpenInLab(mol),
    }));

    const themeItems: PaletteItem[] = STUDIO_THEMES.map((t) => ({
      id: `theme-${t.id}`,
      label: `Switch Theme: ${t.name} (${t.mode === 'dark' ? 'Dark' : 'Light'})`,
      category: 'Appearance',
      keywords: `theme color ${t.name} ${t.mode}`.toLowerCase(),
      icon: Palette,
      run: () => onSelectTheme(t.id),
    }));

    return [...core, ...presetItems, ...themeItems];
  }, [
    onNavigate,
    onJumpToOrganicTab,
    onJumpToPhysicalTab,
    onJumpToQuizTab,
    onJumpToLabTab,
    onOpenInLab,
    onSelectTheme,
    onOpenSettings,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 10);
    return items
      .filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.keywords.includes(q),
      )
      .slice(0, 12);
  }, [items, query]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick command search"
      className="fixed inset-0 z-[70] bg-black/65 backdrop-blur-xs flex items-start justify-center pt-[12vh] px-3 sm:px-4 backdrop-enter"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] shadow-2xl overflow-hidden text-[var(--text-primary)] modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[var(--border-hairline)]">
          <Search className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            data-testid="command-palette-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to Nernst, Tollens, Lactic Acid, Quiz, Theme..."
            className="flex-1 min-w-0 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick jump"
            className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[55dvh] overflow-y-auto p-2 space-y-0.5">
          {filtered.length === 0 ? (
            <p className="px-3 py-6 text-center text-xs text-[var(--text-muted)]">
              No matching JEE tools, molecules, or themes found.
            </p>
          ) : (
            filtered.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    item.run();
                    onClose();
                  }}
                  className="w-full px-3 py-2.5 rounded-xl hover:bg-[var(--bg-surface-muted)] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className="w-4 h-4 shrink-0"
                      style={{ color: 'var(--accent-primary)' }}
                    />
                    <span className="text-xs font-medium text-[var(--text-primary)] truncate">
                      {item.label}
                    </span>
                  </div>
                  <span className="text-[11px] text-[var(--text-muted)] shrink-0">
                    {item.category}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
