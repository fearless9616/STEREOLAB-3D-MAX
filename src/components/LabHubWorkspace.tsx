import React, { useEffect, useState } from 'react';
import { Activity, Atom, Columns2, Hexagon, ScanLine } from 'lucide-react';
import type { AppModule, Molecule3D, SavedScanRecord } from '../types/chemistry';
import { LabWorkspace } from './LabWorkspace';
import { ScannerWorkspace } from './ScannerWorkspace';
import { MolecularOrbitalVisualizer } from './MolecularOrbitalVisualizer';
import { CyclohexaneChairWidget } from './CyclohexaneChairWidget';
import { NewmanStudio } from './NewmanStudio';
import { StereoCompare3DWorkspace } from './StereoCompare3DWorkspace';
import { StudioFooter } from './StudioFooter';

export type LabHubTab = 'builder' | 'compare' | 'scan' | 'mo' | 'conformers';

interface LabHubWorkspaceProps {
  initialTab?: LabHubTab | null;
  onConsumeInitialTab?: () => void;
  molecule: Molecule3D;
  savedMolecules?: Molecule3D[];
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
  savedMolecules = [],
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

  const TABS: Array<{
    id: LabHubTab;
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'builder', label: '3D Builder & AR', shortLabel: '3D Builder', icon: Atom },
    { id: 'compare', label: 'Side-by-Side 3D', shortLabel: 'Compare', icon: Columns2 },
    { id: 'scan', label: 'AI Photo Scan', shortLabel: 'AI Scan', icon: ScanLine },
    { id: 'mo', label: 'MO Orbitals (σ/π)', shortLabel: 'Orbitals', icon: Activity },
    { id: 'conformers', label: 'Chair Flip & Newman', shortLabel: 'Chair Flip', icon: Hexagon },
  ];

  const isFullViewportStage = activeTab === 'builder';

  return (
    <div
      className={
        isFullViewportStage
          ? 'flex flex-col h-full min-h-0 bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-hidden'
          : 'h-full min-h-0 overflow-y-auto bg-[var(--bg-canvas)] text-[var(--text-primary)]'
      }
    >
      {/* Compact Lab Sub-Switcher */}
      <div
        className={`${isFullViewportStage ? 'shrink-0' : ''} bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] px-2.5 sm:px-6 py-1.5 sm:py-2`}
      >
        <div
          role="tablist"
          aria-label="3D Lab modes"
          className="max-w-7xl mx-auto flex items-center gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar"
        >
          {TABS.map(({ id, label, shortLabel, icon: Icon }) => {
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
                className={`studio-tab-btn h-7 sm:h-8 px-2.5 sm:px-3 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-semibold flex items-center gap-1.5 border whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'shadow-xs'
                    : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="sm:hidden">{shortLabel}</span>
                <span className="hidden sm:inline">{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active 3D Lab Panel with Smooth View Transition */}
      <div
        key={activeTab}
        className={isFullViewportStage ? 'flex-1 min-h-0 overflow-hidden view-enter' : 'view-enter'}
      >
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

        {activeTab === 'compare' && (
          <div className="space-y-6 pb-8">
            <StereoCompare3DWorkspace
              activeLabMolecule={molecule}
              savedMolecules={savedMolecules}
              onOpenInLab={(mol) => {
                onOpenInLab(mol);
                setActiveTab('builder');
              }}
            />
            <div className="px-4 sm:px-6 max-w-7xl mx-auto">
              <StudioFooter
                onNavigate={onNavigate}
                onOpenSettings={onOpenSettings}
                onOpenCommandPalette={onOpenCommandPalette}
              />
            </div>
          </div>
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
          <div className="px-4 sm:px-6 py-5">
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
          <div className="px-4 sm:px-6 py-5">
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
                <NewmanStudio />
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
