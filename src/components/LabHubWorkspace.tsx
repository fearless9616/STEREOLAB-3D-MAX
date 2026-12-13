import React, { useEffect, useMemo, useState } from 'react';
import { Activity, Atom, Hexagon, ScanLine } from 'lucide-react';
import type { AppModule, Molecule3D, SavedScanRecord } from '../types/chemistry';
import { computeNewmanPotentialEnergy } from '../chemistry/engine';
import { LabWorkspace } from './LabWorkspace';
import { ScannerWorkspace } from './ScannerWorkspace';
import { MolecularOrbitalVisualizer } from './MolecularOrbitalVisualizer';
import { CyclohexaneChairWidget } from './CyclohexaneChairWidget';
import { StudioFooter } from './StudioFooter';

export type LabHubTab = 'builder' | 'scan' | 'mo' | 'conformers';

interface LabHubWorkspaceProps {
  initialTab?: LabHubTab | null;
  onConsumeInitialTab?: () => void;
  molecule: Molecule3D;
  onChangeMolecule: (next: Molecule3D, pushHistory?: boolean) => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onSaveMolecule: (mol: Molecule3D) => Promise<void>;
  onSaveScan: (scan: SavedScanRecord) => Promise<void>;
  onOpenInLab: (mol: Molecule3D) => void;
  initialArOpen?: boolean;
  onConsumeInitialAr?: () => void;
  onNavigate: (module: AppModule) => void;
  onOpenSettings: () => void;
  onOpenCommandPalette: () => void;
}

export const LabHubWorkspace: React.FC<LabHubWorkspaceProps> = ({
  initialTab,
  onConsumeInitialTab,
  molecule,
  onChangeMolecule,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onSaveMolecule,
  onSaveScan,
  onOpenInLab,
  initialArOpen,
  onConsumeInitialAr,
  onNavigate,
  onOpenSettings,
  onOpenCommandPalette,
}) => {
  const [activeTab, setActiveTab] = useState<LabHubTab>(initialTab ?? 'builder');
  const [conformerView, setConformerView] = useState<'chair' | 'newman'>('chair');
  const [newmanSystem, setNewmanSystem] = useState<'butane' | 'ethane'>('butane');
  const [dihedralDeg, setDihedralDeg] = useState(180);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
      onConsumeInitialTab?.();
    }
  }, [initialTab, onConsumeInitialTab]);

  useEffect(() => {
    if (initialArOpen) {
      setActiveTab('builder');
    }
  }, [initialArOpen]);

  const newmanEnergy = useMemo(
    () => computeNewmanPotentialEnergy(dihedralDeg, newmanSystem),
    [dihedralDeg, newmanSystem],
  );

  const newmanCurvePath = useMemo(() => {
    const pts: string[] = [];
    const maxE = newmanSystem === 'butane' ? 21 : 14;
    for (let deg = 0; deg <= 360; deg += 5) {
      const e = computeNewmanPotentialEnergy(deg, newmanSystem).energyKjMol;
      const x = 32 + (deg / 360) * 336;
      const y = 148 - (e / maxE) * 116;
      pts.push(`${deg === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }, [newmanSystem]);

  const newmanActiveDot = useMemo(() => {
    const maxE = newmanSystem === 'butane' ? 21 : 14;
    return {
      x: 32 + (dihedralDeg / 360) * 336,
      y: 148 - (newmanEnergy.energyKjMol / maxE) * 116,
    };
  }, [dihedralDeg, newmanEnergy.energyKjMol, newmanSystem]);

  const frontLabels = newmanSystem === 'butane' ? ['CH₃', 'H', 'H'] : ['H', 'H', 'H'];
  const rearLabels = newmanSystem === 'butane' ? ['CH₃', 'H', 'H'] : ['H', 'H', 'H'];

  const TABS: Array<{
    id: LabHubTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'builder', label: '3D Builder & AR', icon: Atom },
    { id: 'scan', label: 'AI Photo Scan', icon: ScanLine },
    { id: 'mo', label: 'MO Orbitals (σ/π)', icon: Activity },
    { id: 'conformers', label: 'Chair Flip & Newman', icon: Hexagon },
  ];

  return (
    <div className="flex flex-col h-full min-h-0 bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-hidden">
      {/* Compact Lab Sub-Switcher */}
      <div className="shrink-0 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] px-4 sm:px-6 py-2">
        <div
          role="tablist"
          aria-label="3D Lab modes"
          className="max-w-7xl mx-auto flex items-center gap-1.5 overflow-x-auto no-scrollbar"
        >
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                role="tab"
                aria-selected={active}
                data-testid={`lab-tab-${id}`}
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
                className={`h-8 px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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

      {/* Active 3D Lab Panel */}
      <div className="flex-1 min-h-0 overflow-hidden">
        {activeTab === 'builder' && (
          <LabWorkspace
            molecule={molecule}
            onChangeMolecule={onChangeMolecule}
            onUndo={onUndo}
            onRedo={onRedo}
            canUndo={canUndo}
            canRedo={canRedo}
            onSaveMolecule={onSaveMolecule}
            onOpenSettings={onOpenSettings}
            initialArOpen={initialArOpen}
            onConsumeInitialAr={onConsumeInitialAr}
          />
        )}

        {activeTab === 'scan' && (
          <ScannerWorkspace
            onOpenInLab={(mol) => {
              onOpenInLab(mol);
              setActiveTab('builder');
            }}
            onSaveScan={onSaveScan}
            onOpenSettings={onOpenSettings}
          />
        )}

        {activeTab === 'mo' && (
          <div className="h-full overflow-y-auto px-4 sm:px-6 py-5">
            <div className="max-w-7xl mx-auto space-y-6">
              <MolecularOrbitalVisualizer />
              <StudioFooter
                onNavigate={onNavigate}
                onOpenSettings={onOpenSettings}
                onOpenCommandPalette={onOpenCommandPalette}
              />
            </div>
          </div>
        )}

        {activeTab === 'conformers' && (
          <div className="h-full overflow-y-auto px-4 sm:px-6 py-5">
            <div className="max-w-6xl mx-auto space-y-5">
              <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] w-fit">
                <button
                  type="button"
                  onClick={() => setConformerView('chair')}
                  style={
                    conformerView === 'chair'
                      ? {
                          backgroundColor: 'var(--accent-primary)',
                          color: 'var(--accent-contrast)',
                        }
                      : undefined
                  }
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    conformerView === 'chair'
                      ? ''
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Cyclohexane Chair-Flip (C₆H₁₂)
                </button>
                <button
                  type="button"
                  onClick={() => setConformerView('newman')}
                  style={
                    conformerView === 'newman'
                      ? {
                          backgroundColor: 'var(--accent-primary)',
                          color: 'var(--accent-contrast)',
                        }
                      : undefined
                  }
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    conformerView === 'newman'
                      ? ''
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Newman Projection &amp; Energy Curve
                </button>
              </div>

              {conformerView === 'chair' ? (
                <CyclohexaneChairWidget />
              ) : (
                <div className="space-y-4">
                  <div className="ios-card p-5 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                        Newman Projection &amp; Conformational Energy Lab
                      </h2>
                      <p className="text-xs text-[var(--text-secondary)]">
                        Rotate the rear carbon 0°–360° around the σ-bond to inspect steric vs torsional strain barriers.
                      </p>
                    </div>
                    <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                      {(
                        [
                          ['butane', 'n-Butane (C2–C3)'],
                          ['ethane', 'Ethane (C1–C2)'],
                        ] as const
                      ).map(([sys, lbl]) => (
                        <button
                          key={sys}
                          type="button"
                          onClick={() => setNewmanSystem(sys)}
                          style={
                            newmanSystem === sys
                              ? {
                                  backgroundColor: 'var(--accent-primary)',
                                  color: 'var(--accent-contrast)',
                                }
                              : undefined
                          }
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                            newmanSystem === sys
                              ? ''
                              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                    <div className="lg:col-span-5 ios-card p-5 flex flex-col items-center justify-between gap-4">
                      <div className="w-full flex items-center justify-between">
                        <span className="text-xs font-bold text-[var(--text-secondary)]">
                          Dihedral Angle φ
                        </span>
                        <span className="font-mono-tabular text-lg font-bold text-[var(--accent-primary)]">
                          {dihedralDeg}°
                        </span>
                      </div>

                      <svg
                        viewBox="0 0 240 240"
                        className="w-56 h-56 overflow-visible"
                        role="img"
                        aria-label={`Newman projection of ${newmanSystem} at ${dihedralDeg} degrees`}
                      >
                        <circle
                          cx="120"
                          cy="120"
                          r="44"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          className="text-[var(--text-secondary)]"
                        />
                        {[0, 120, 240].map((offset, idx) => {
                          const rad = ((offset + dihedralDeg - 90) * Math.PI) / 180;
                          const x1 = 120 + Math.cos(rad) * 44;
                          const y1 = 120 + Math.sin(rad) * 44;
                          const x2 = 120 + Math.cos(rad) * 86;
                          const y2 = 120 + Math.sin(rad) * 86;
                          const lx = 120 + Math.cos(rad) * 102;
                          const ly = 120 + Math.sin(rad) * 102;
                          const isMethyl = rearLabels[idx] === 'CH₃';
                          return (
                            <g key={`rear-${idx}`}>
                              <line
                                x1={x1}
                                y1={y1}
                                x2={x2}
                                y2={y2}
                                stroke={isMethyl ? '#38BDF8' : '#94A3B8'}
                                strokeWidth={isMethyl ? 4 : 2.5}
                                strokeLinecap="round"
                              />
                              <text
                                x={lx}
                                y={ly}
                                textAnchor="middle"
                                dominantBaseline="central"
                                fill={isMethyl ? '#38BDF8' : 'currentColor'}
                                className="text-[12px] font-bold font-mono-tabular"
                              >
                                {rearLabels[idx]}
                              </text>
                            </g>
                          );
                        })}
                        {[0, 120, 240].map((offset, idx) => {
                          const rad = ((offset - 90) * Math.PI) / 180;
                          const x2 = 120 + Math.cos(rad) * 74;
                          const y2 = 120 + Math.sin(rad) * 74;
                          const lx = 120 + Math.cos(rad) * 90;
                          const ly = 120 + Math.sin(rad) * 90;
                          const isMethyl = frontLabels[idx] === 'CH₃';
                          return (
                            <g key={`front-${idx}`}>
                              <line
                                x1="120"
                                y1="120"
                                x2={x2}
                                y2={y2}
                                stroke={isMethyl ? '#7C5CFF' : 'currentColor'}
                                strokeWidth={isMethyl ? 4.5 : 3}
                                strokeLinecap="round"
                              />
                              <text
                                x={lx}
                                y={ly}
                                textAnchor="middle"
                                dominantBaseline="central"
                                fill={isMethyl ? '#7C5CFF' : 'currentColor'}
                                className="text-[12px] font-bold font-mono-tabular"
                              >
                                {frontLabels[idx]}
                              </text>
                            </g>
                          );
                        })}
                        <circle cx="120" cy="120" r="6" fill="#7C5CFF" />
                      </svg>

                      <div className="w-full space-y-3">
                        <input
                          type="range"
                          aria-label="Dihedral angle slider"
                          min={0}
                          max={360}
                          step={5}
                          value={dihedralDeg}
                          onChange={(e) => setDihedralDeg(Number(e.target.value))}
                          className="w-full accent-[var(--accent-primary)]"
                        />
                        <div className="flex flex-wrap justify-center gap-1.5">
                          {(
                            [
                              [0, '0° Eclipsed'],
                              [60, '60° Gauche'],
                              [120, '120° Eclipsed'],
                              [180, '180° Anti'],
                            ] as const
                          ).map(([deg, label]) => (
                            <button
                              key={deg}
                              type="button"
                              onClick={() => setDihedralDeg(deg)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                                dihedralDeg === deg
                                  ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                                  : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-secondary)]'
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="lg:col-span-7 ios-card p-5 flex flex-col justify-between gap-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-semibold text-[var(--accent-primary)]">
                            Active Conformation
                          </p>
                          <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
                            {newmanEnergy.conformationName}
                          </h3>
                        </div>
                        <div className="text-right">
                          <p className="text-[11px] text-[var(--text-muted)]">Relative Energy</p>
                          <p className="font-mono-tabular text-2xl font-bold text-sky-600 dark:text-[#38BDF8]">
                            +{newmanEnergy.energyKjMol}{' '}
                            <span className="text-xs font-normal">kJ/mol</span>
                          </p>
                        </div>
                      </div>

                      <div className="rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] p-3">
                        <svg viewBox="0 0 400 175" className="w-full h-44">
                          <defs>
                            <linearGradient id="newmanGrad2" x1="0" x2="1" y1="0" y2="0">
                              <stop offset="0%" stopColor="#FB7185" />
                              <stop offset="50%" stopColor="#34D399" />
                              <stop offset="100%" stopColor="#FB7185" />
                            </linearGradient>
                          </defs>
                          {[40, 80, 120, 148].map((y) => (
                            <line
                              key={y}
                              x1="32"
                              y1={y}
                              x2="368"
                              y2={y}
                              stroke="currentColor"
                              strokeOpacity="0.1"
                              strokeDasharray="3 3"
                            />
                          ))}
                          {[0, 60, 120, 180, 240, 300, 360].map((d) => {
                            const x = 32 + (d / 360) * 336;
                            return (
                              <text
                                key={d}
                                x={x}
                                y="166"
                                textAnchor="middle"
                                fill="currentColor"
                                opacity="0.6"
                                className="text-[9px] font-mono-tabular"
                              >
                                {d}°
                              </text>
                            );
                          })}
                          <path
                            d={newmanCurvePath}
                            fill="none"
                            stroke="url(#newmanGrad2)"
                            strokeWidth="3.2"
                            strokeLinecap="round"
                          />
                          <line
                            x1={newmanActiveDot.x}
                            y1={newmanActiveDot.y}
                            x2={newmanActiveDot.x}
                            y2="148"
                            stroke="#7C5CFF"
                            strokeWidth="1.5"
                            strokeDasharray="3 3"
                          />
                          <circle
                            cx={newmanActiveDot.x}
                            cy={newmanActiveDot.y}
                            r="6"
                            fill="#7C5CFF"
                            stroke="#FFFFFF"
                            strokeWidth="2"
                          />
                        </svg>
                      </div>
                    </div>
                  </div>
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
