import React, { useMemo, useState } from 'react';
import {
  Beaker,
  BookOpen,
  Calculator,
  Gauge,
  Scale,
  Search,
  Trophy,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';
import type { AppModule } from '../types/chemistry';
import { parseChemicalFormula } from '../chemistry/engine';
import {
  calculateColligativeProperties,
  calculateGasComparison,
} from '../chemistry/physicalExtras';
import {
  JEE_PHYSICAL_CONSTANTS,
  JEE_PHYSICAL_FORMULAS,
} from '../data/jeePhysicalFormulas';
import { JEE_PHYSICAL_BANK, JEE_PHYSICAL_QUIZ_CHAPTERS } from '../data/jeePhysicalBank';
import { PhysicalChemLab } from './PhysicalChemLab';
import { StudioFooter } from './StudioFooter';

export type PhysicalSubTab = 'solvers' | 'gas-colligative' | 'formulas';

interface PhysicalWorkspaceProps {
  initialSubTab?: PhysicalSubTab | null;
  onConsumeInitialSubTab?: () => void;
  onNavigate: (module: AppModule) => void;
  onJumpToPhysicalQuiz: () => void;
  onOpenSettings: () => void;
  onOpenCommandPalette: () => void;
}

const GAS_PRESETS = [
  { id: 'co2', label: 'CO₂ (a=3.59, b=0.0427)', a: 3.59, b: 0.0427 },
  { id: 'nh3', label: 'NH₃ (a=4.17, b=0.0371)', a: 4.17, b: 0.0371 },
  { id: 'n2', label: 'N₂ (a=1.39, b=0.0391)', a: 1.39, b: 0.0391 },
  { id: 'he', label: 'He (a=0.034, b=0.0237)', a: 0.034, b: 0.0237 },
];

export const PhysicalWorkspace: React.FC<PhysicalWorkspaceProps> = ({
  initialSubTab,
  onConsumeInitialSubTab,
  onNavigate,
  onJumpToPhysicalQuiz,
  onOpenSettings,
  onOpenCommandPalette,
}) => {
  const [subTab, setSubTab] = useState<PhysicalSubTab>(initialSubTab ?? 'solvers');

  React.useEffect(() => {
    if (initialSubTab) {
      setSubTab(initialSubTab);
      onConsumeInitialSubTab?.();
    }
  }, [initialSubTab, onConsumeInitialSubTab]);

  // Gas Law state
  const [gasMoles, setGasMoles] = useState(1.0);
  const [gasTempK, setGasTempK] = useState(300);
  const [gasVolumeL, setGasVolumeL] = useState(1.0);
  const [gasA, setGasA] = useState(3.59);
  const [gasB, setGasB] = useState(0.0427);

  // Colligative & van 't Hoff state
  const [collMode, setCollMode] = useState<'dissociation' | 'association'>('dissociation');
  const [collN, setCollN] = useState(3);
  const [collAlpha, setCollAlpha] = useState(0.8);
  const [collMolality, setCollMolality] = useState(0.5);
  const collTempK = 298.15;

  // Molar Mass & % Composition state
  const [mwFormula, setMwFormula] = useState('CuSO4.5H2O');

  // Formula Vault filter state
  const [formulaQuery, setFormulaQuery] = useState('');
  const [formulaClass, setFormulaClass] = useState<'All' | 'Class 11' | 'Class 12'>('All');

  const gasResult = useMemo(
    () =>
      calculateGasComparison({
        moles: gasMoles,
        tempK: gasTempK,
        volumeL: gasVolumeL,
        a: gasA,
        b: gasB,
      }),
    [gasMoles, gasTempK, gasVolumeL, gasA, gasB],
  );

  const collResult = useMemo(
    () =>
      calculateColligativeProperties({
        mode: collMode,
        particlesN: collN,
        alpha: collAlpha,
        molalityM: collMolality,
        tempK: collTempK,
      }),
    [collMode, collN, collAlpha, collMolality, collTempK],
  );

  const mwParsed = useMemo(() => {
    try {
      return { ok: true as const, data: parseChemicalFormula(mwFormula) };
    } catch (err) {
      return {
        ok: false as const,
        error: err instanceof Error ? err.message : 'Enter a valid chemical formula.',
      };
    }
  }, [mwFormula]);

  const filteredFormulas = useMemo(() => {
    const q = formulaQuery.trim().toLowerCase();
    return JEE_PHYSICAL_FORMULAS.filter((f) => {
      if (formulaClass !== 'All' && f.classLevel !== formulaClass) return false;
      if (!q) return true;
      return (
        f.chapter.toLowerCase().includes(q) ||
        f.title.toLowerCase().includes(q) ||
        f.equation.toLowerCase().includes(q) ||
        f.jeeTrap.toLowerCase().includes(q)
      );
    });
  }, [formulaQuery, formulaClass]);

  const SUB_TABS: Array<{
    id: PhysicalSubTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'solvers', label: 'pH, Nernst, Kinetics & Bohr', icon: Beaker },
    { id: 'gas-colligative', label: 'Gas, Colligative & Molar Mass', icon: Calculator },
    { id: 'formulas', label: 'Formula & Constants Vault', icon: BookOpen },
  ];

  return (
    <div
      data-testid="physical-workspace-scroll"
      className="h-full min-h-0 overflow-y-auto bg-[var(--bg-canvas)] text-[var(--text-primary)]"
    >
      {/* Workspace Header & Segmented Sub-Navigation (scrolls cleanly with content) */}
      <div
        data-testid="physical-header-bar"
        className="bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] px-4 sm:px-6 py-3.5 space-y-3"
      >
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <h1 className="font-editorial text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">
              Physical Chemistry Studio
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Class 11 &amp; 12 interactive numerical solvers, real-gas &amp; colligative calculators, and master JEE formula sheet.
            </p>
          </div>

          <button
            type="button"
            data-testid="physical-open-quiz-btn"
            onClick={onJumpToPhysicalQuiz}
            className="studio-tab-btn h-9 px-3.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/22 border border-emerald-500/40 text-emerald-700 dark:text-[#34D399] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trophy className="w-3.5 h-3.5 shrink-0" />
            <span>
              Physical Quiz ({JEE_PHYSICAL_QUIZ_CHAPTERS.length} Ch · {JEE_PHYSICAL_BANK.length} Qs)
            </span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>

        <div
          role="tablist"
          aria-label="Physical chemistry tools"
          className="max-w-7xl mx-auto flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
        >
          {SUB_TABS.map(({ id, label, icon: Icon }) => {
            const active = subTab === id;
            return (
              <button
                key={id}
                role="tab"
                aria-selected={active}
                data-testid={`physical-tab-${id}`}
                type="button"
                onClick={() => setSubTab(id)}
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
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content with Smooth View Transition */}
      <div key={subTab} className="view-enter px-4 sm:px-6 py-5">
        <div className="max-w-7xl mx-auto space-y-6">
          {subTab === 'solvers' && <PhysicalChemLab />}

          {subTab === 'gas-colligative' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* 1. Ideal vs van der Waals Real Gas Studio */}
                <section className="ios-card p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-medium text-[var(--text-muted)]">
                        Class 11 · States of Matter
                      </p>
                      <h2 className="font-display text-base font-bold text-[var(--text-primary)] mt-0.5 flex items-center gap-1.5">
                        <Gauge className="w-4 h-4 text-sky-500 shrink-0" />
                        <span>Ideal vs van der Waals Real Gas</span>
                      </h2>
                    </div>
                    <span className="font-mono-tabular text-xs font-semibold text-sky-600 dark:text-[#38BDF8]">
                      Z = {gasResult.compressibilityZ}
                    </span>
                  </div>

                  {/* Quick Real Gas Presets */}
                  <div className="flex flex-wrap gap-1.5">
                    {GAS_PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setGasA(p.a);
                          setGasB(p.b);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                          gasA === p.a && gasB === p.b
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <label className="space-y-1 text-xs">
                      <span className="text-[var(--text-secondary)] flex justify-between">
                        <span>Moles (n)</span>
                        <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                          {gasMoles.toFixed(1)} mol
                        </span>
                      </span>
                      <input
                        type="range"
                        min={0.5}
                        max={5}
                        step={0.5}
                        value={gasMoles}
                        onChange={(e) => setGasMoles(Number(e.target.value))}
                        className="w-full accent-[var(--accent-primary)]"
                      />
                    </label>
                    <label className="space-y-1 text-xs">
                      <span className="text-[var(--text-secondary)] flex justify-between">
                        <span>Temp (T)</span>
                        <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                          {gasTempK} K
                        </span>
                      </span>
                      <input
                        type="range"
                        min={150}
                        max={1200}
                        step={10}
                        value={gasTempK}
                        onChange={(e) => setGasTempK(Number(e.target.value))}
                        className="w-full accent-[var(--accent-primary)]"
                      />
                    </label>
                    <label className="space-y-1 text-xs">
                      <span className="text-[var(--text-secondary)] flex justify-between">
                        <span>Volume (V)</span>
                        <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                          {gasVolumeL.toFixed(2)} L
                        </span>
                      </span>
                      <input
                        type="range"
                        min={0.3}
                        max={5}
                        step={0.1}
                        value={gasVolumeL}
                        onChange={(e) => setGasVolumeL(Number(e.target.value))}
                        className="w-full accent-[var(--accent-primary)]"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-[var(--border-hairline)]">
                    <div className="p-3 rounded-xl bg-[var(--bg-surface-muted)]">
                      <p className="text-[11px] text-[var(--text-muted)]">Ideal P</p>
                      <p className="font-mono-tabular text-base font-bold text-[var(--text-primary)] mt-0.5">
                        {gasResult.idealPressureAtm} atm
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-[var(--bg-surface-muted)]">
                      <p className="text-[11px] text-[var(--text-muted)]">Real P (vdW)</p>
                      <p className="font-mono-tabular text-base font-bold text-sky-600 dark:text-[#38BDF8] mt-0.5">
                        {gasResult.realPressureAtm} atm
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-[var(--bg-surface-muted)]">
                      <p className="text-[11px] text-[var(--text-muted)]">Boyle Temp T_B</p>
                      <p className="font-mono-tabular text-base font-bold text-emerald-600 dark:text-[#34D399] mt-0.5">
                        {gasResult.boyleTempK ? `${gasResult.boyleTempK} K` : '—'}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-[var(--text-secondary)]">
                    Regime:{' '}
                    <strong className="text-[var(--text-primary)]">{gasResult.regime}</strong>
                  </p>
                </section>

                {/* 2. Colligative Properties & van 't Hoff Factor Studio */}
                <section className="ios-card p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-medium text-[var(--text-muted)]">
                        Class 12 · Solutions (Aqueous K_b=0.52, K_f=1.86)
                      </p>
                      <h2 className="font-display text-base font-bold text-[var(--text-primary)] mt-0.5">
                        Colligative Properties &amp; van &apos;t Hoff (i)
                      </h2>
                    </div>
                    <span className="font-mono-tabular text-xs font-semibold text-emerald-600 dark:text-[#34D399]">
                      i = {collResult.vanTHoffI}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] w-fit">
                    {(
                      [
                        ['dissociation', 'Dissociation (Electrolyte)'],
                        ['association', 'Association (Dimer/Trimer)'],
                      ] as const
                    ).map(([m, label]) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setCollMode(m)}
                        style={
                          collMode === m
                            ? {
                                backgroundColor: 'var(--accent-primary)',
                                color: 'var(--accent-contrast)',
                              }
                            : undefined
                        }
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          collMode === m
                            ? ''
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <label className="space-y-1 text-xs">
                      <span className="text-[var(--text-secondary)] flex justify-between">
                        <span>{collMode === 'dissociation' ? 'Ions (n)' : 'Mer size (n)'}</span>
                        <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                          {collN}
                        </span>
                      </span>
                      <input
                        type="range"
                        min={2}
                        max={5}
                        step={1}
                        value={collN}
                        onChange={(e) => setCollN(Number(e.target.value))}
                        className="w-full accent-[var(--accent-primary)]"
                      />
                    </label>
                    <label className="space-y-1 text-xs">
                      <span className="text-[var(--text-secondary)] flex justify-between">
                        <span>Degree (α)</span>
                        <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                          {Math.round(collAlpha * 100)}%
                        </span>
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={collAlpha}
                        onChange={(e) => setCollAlpha(Number(e.target.value))}
                        className="w-full accent-[var(--accent-primary)]"
                      />
                    </label>
                    <label className="space-y-1 text-xs">
                      <span className="text-[var(--text-secondary)] flex justify-between">
                        <span>Molality (m)</span>
                        <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                          {collMolality.toFixed(2)} m
                        </span>
                      </span>
                      <input
                        type="range"
                        min={0.1}
                        max={2.5}
                        step={0.1}
                        value={collMolality}
                        onChange={(e) => setCollMolality(Number(e.target.value))}
                        className="w-full accent-[var(--accent-primary)]"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-[var(--border-hairline)]">
                    <div className="p-3 rounded-xl bg-[var(--bg-surface-muted)]">
                      <p className="text-[11px] text-[var(--text-muted)]">ΔT_b (BP)</p>
                      <p className="font-mono-tabular text-sm font-bold text-amber-600 dark:text-[#FBBF24] mt-0.5">
                        +{collResult.deltaTbK} K ({collResult.boilingPointC}°C)
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-[var(--bg-surface-muted)]">
                      <p className="text-[11px] text-[var(--text-muted)]">ΔT_f (FP)</p>
                      <p className="font-mono-tabular text-sm font-bold text-sky-600 dark:text-[#38BDF8] mt-0.5">
                        −{collResult.deltaTfK} K ({collResult.freezingPointC}°C)
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-[var(--bg-surface-muted)]">
                      <p className="text-[11px] text-[var(--text-muted)]">Osmotic π ({collTempK} K)</p>
                      <p className="font-mono-tabular text-sm font-bold text-emerald-600 dark:text-[#34D399] mt-0.5">
                        {collResult.osmoticPressureAtm} atm
                      </p>
                    </div>
                  </div>
                </section>
              </div>

              {/* 3. Molar Mass & % Elemental Composition Calculator */}
              <section className="ios-card p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-base font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                      <Scale className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                      <span>Molar Mass &amp; Elemental % Composition</span>
                    </h2>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Supports hydrates (CuSO4.5H2O), complexes (K4[Fe(CN)6]), and nested brackets (Ca3(PO4)2).
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {['CuSO4.5H2O', 'K2Cr2O7', 'Ca3(PO4)2', 'C6H12O6'].map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setMwFormula(f)}
                        className="px-2.5 py-1 rounded-lg bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] hover:border-[var(--accent-primary)] font-mono-tabular text-xs text-[var(--text-primary)] cursor-pointer"
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                  <div className="md:col-span-5 space-y-2">
                    <label htmlFor="physical-mw-input" className="text-xs font-semibold text-[var(--text-secondary)]">
                      Chemical Formula
                    </label>
                    <input
                      id="physical-mw-input"
                      type="text"
                      value={mwFormula}
                      onChange={(e) => setMwFormula(e.target.value)}
                      placeholder="e.g. CuSO4.5H2O"
                      className="w-full h-11 px-3.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] focus:border-[var(--accent-primary)] focus:outline-none font-mono-tabular text-sm text-[var(--text-primary)]"
                    />
                    {mwParsed.ok ? (
                      <p className="font-mono-tabular text-xl font-bold text-[var(--text-primary)] pt-1">
                        {mwParsed.data.molarMass.toFixed(3)}{' '}
                        <span className="text-xs font-normal text-[var(--text-muted)]">g/mol</span>
                      </p>
                    ) : (
                      <p className="text-xs text-rose-500">{mwParsed.error}</p>
                    )}
                  </div>

                  {mwParsed.ok && (
                    <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {mwParsed.data.composition.map((item) => (
                        <div
                          key={item.element}
                          className="p-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]"
                        >
                          <div className="flex items-baseline justify-between">
                            <span className="font-display text-sm font-bold text-[var(--text-primary)]">
                              {item.element}
                            </span>
                            <span className="font-mono-tabular text-xs text-[var(--text-muted)]">
                              ×{item.count}
                            </span>
                          </div>
                          <p className="font-mono-tabular text-sm font-bold text-emerald-600 dark:text-[#34D399] mt-1">
                            {item.percentage.toFixed(2)}%
                          </p>
                          <p className="font-mono-tabular text-[11px] text-[var(--text-muted)]">
                            {item.massContribution.toFixed(2)} g
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            </div>
          )}

          {subTab === 'formulas' && (
            <div className="space-y-6">
              {/* Universal Constants Quick Strip */}
              <section className="space-y-2.5">
                <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                  Universal JEE Constants &amp; Mental-Math Shortcuts
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {JEE_PHYSICAL_CONSTANTS.map((c) => (
                    <div
                      key={c.symbol}
                      className="ios-card p-4 space-y-1"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-mono-tabular text-sm font-bold text-[var(--accent-primary)]">
                          {c.symbol}
                        </span>
                        <span className="text-xs text-[var(--text-muted)]">{c.name}</span>
                      </div>
                      <p className="font-mono-tabular text-xs font-semibold text-[var(--text-primary)]">
                        {c.value}
                      </p>
                      <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                        {c.jeeShortcut}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Search & Filter Formula Cards */}
              <section className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="relative flex-1 min-w-[220px] max-w-md">
                    <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={formulaQuery}
                      onChange={(e) => setFormulaQuery(e.target.value)}
                      placeholder="Search Nernst, Bohr, van der Waals, Schottky..."
                      className="w-full h-10 pl-10 pr-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] focus:border-[var(--accent-primary)] focus:outline-none text-xs text-[var(--text-primary)]"
                    />
                  </div>
                  <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
                    {(['All', 'Class 11', 'Class 12'] as const).map((cls) => (
                      <button
                        key={cls}
                        type="button"
                        onClick={() => setFormulaClass(cls)}
                        style={
                          formulaClass === cls
                            ? {
                                backgroundColor: 'var(--accent-primary)',
                                color: 'var(--accent-contrast)',
                              }
                            : undefined
                        }
                        className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                          formulaClass === cls
                            ? ''
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {cls}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredFormulas.map((card) => (
                    <article key={card.id} className="ios-card p-4 sm:p-5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                        <span>{card.chapter}</span>
                        <span>{card.classLevel}</span>
                      </div>
                      <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                        {card.title}
                      </h3>
                      <p className="p-2.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] font-mono-tabular text-xs font-semibold text-[var(--text-primary)] overflow-x-auto">
                        {card.equation}
                      </p>
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                        {card.variables}
                      </p>
                      <p className="text-xs text-amber-600 dark:text-[#FBBF24] leading-relaxed flex items-start gap-1.5 pt-1 border-t border-[var(--border-hairline)]">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>{card.jeeTrap}</span>
                      </p>
                    </article>
                  ))}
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
    </div>
  );
};
