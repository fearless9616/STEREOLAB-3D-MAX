import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowUpRight,
  CheckCircle2,
  Columns2,
  FlipHorizontal2,
  Layers,
  Link2,
  Link2Off,
  RefreshCw,
  RotateCcw,
  Scale,
  Sparkles,
} from 'lucide-react';
import type { Molecule3D, ViewPlanePreset } from '../types/chemistry';
import {
  COMPARISON_MOLECULE_CATALOG,
  STEREO_COMPARISON_PRESETS,
  classifyStereoisomerPair,
  createMirrorVariant,
  createSingleCenterInvertedVariant,
  type StereoComparisonPreset,
  type StereoisomerRelationKind,
} from '../chemistry/stereoComparison3D';
import {
  MolecularViewport3D,
  type MolecularRenderStyle,
  type SyncedCameraPose,
} from './MolecularViewport3D';
import { triggerSensoryFeedback } from '../services/sensoryFeedback';

interface StereoCompare3DWorkspaceProps {
  activeLabMolecule?: Molecule3D;
  savedMolecules?: Molecule3D[];
  onOpenInLab: (mol: Molecule3D) => void;
}

type CompareViewMode = 'split' | 'overlay';
type CameraSyncMode = 'synced' | 'mirror' | 'independent';

function getRelationTone(kind: StereoisomerRelationKind): {
  text: string;
  border: string;
  bg: string;
} {
  switch (kind) {
    case 'Enantiomers':
      return {
        text: 'text-sky-600 dark:text-[#38BDF8]',
        border: 'border-sky-500/40',
        bg: 'bg-sky-500/10',
      };
    case 'Diastereomers':
    case 'Geometric Diastereomers (E/Z)':
      return {
        text: 'text-amber-600 dark:text-[#FBBF24]',
        border: 'border-amber-500/40',
        bg: 'bg-amber-500/10',
      };
    case 'Identical':
      return {
        text: 'text-emerald-600 dark:text-[#34D399]',
        border: 'border-emerald-500/40',
        bg: 'bg-emerald-500/10',
      };
    case 'Conformational Stereoisomers':
      return {
        text: 'text-violet-600 dark:text-[#A78BFA]',
        border: 'border-violet-500/40',
        bg: 'bg-violet-500/10',
      };
    default:
      return {
        text: 'text-rose-600 dark:text-[#FB7185]',
        border: 'border-rose-500/40',
        bg: 'bg-rose-500/10',
      };
  }
}

export const StereoCompare3DWorkspace: React.FC<StereoCompare3DWorkspaceProps> = ({
  activeLabMolecule,
  savedMolecules = [],
  onOpenInLab,
}) => {
  const defaultPreset = STEREO_COMPARISON_PRESETS[0];
  const [activePresetId, setActivePresetId] = useState<string | null>(defaultPreset.id);
  const [leftMol, setLeftMol] = useState<Molecule3D>(defaultPreset.left);
  const [rightMol, setRightMol] = useState<Molecule3D>(defaultPreset.right);
  const [customMolecules, setCustomMolecules] = useState<Molecule3D[]>([]);

  const [viewMode, setViewMode] = useState<CompareViewMode>('split');
  const [cameraSyncMode, setCameraSyncMode] = useState<CameraSyncMode>('synced');
  const [renderStyle, setRenderStyle] = useState<MolecularRenderStyle>('ball-and-stick');
  const [viewPlane, setViewPlane] = useState<ViewPlanePreset>('FREE');
  const [resetTrigger, setResetTrigger] = useState(0);

  const [showChiral, setShowChiral] = useState(true);
  const [showSymmetry, setShowSymmetry] = useState(false);
  const [showOrbitals, setShowOrbitals] = useState(false);
  const [showHydrogens, setShowHydrogens] = useState(true);

  // Overlay superimposition controls (0 = 100% superimposed, 1 = separated across mirror plane)
  const [overlaySeparation, setOverlaySeparation] = useState(0.72);
  const [showOverlayMirrorPlane, setShowOverlayMirrorPlane] = useState(true);

  // Synchronized 3D camera pose across Left & Right viewports
  const [cameraPose, setCameraPose] = useState<SyncedCameraPose | null>(null);
  const poseVersionRef = useRef(0);

  const handleViewportCameraChange = useCallback(
    (pose: Omit<SyncedCameraPose, 'version'>) => {
      if (cameraSyncMode === 'independent') return;
      poseVersionRef.current += 1;
      setCameraPose({
        ...pose,
        version: poseVersionRef.current,
      });
    },
    [cameraSyncMode],
  );

  // Combined selectable molecule catalog (curated stereoisomers + active 3D Lab + saved + custom mirror/inverted variants)
  const selectableMolecules = useMemo(() => {
    const map = new Map<string, Molecule3D>();
    for (const m of COMPARISON_MOLECULE_CATALOG) map.set(m.id, m);
    if (activeLabMolecule && !map.has(activeLabMolecule.id)) {
      map.set(activeLabMolecule.id, activeLabMolecule);
    }
    for (const m of savedMolecules) {
      if (!map.has(m.id)) map.set(m.id, m);
    }
    for (const m of customMolecules) {
      map.set(m.id, m);
    }
    if (!map.has(leftMol.id)) map.set(leftMol.id, leftMol);
    if (!map.has(rightMol.id)) map.set(rightMol.id, rightMol);
    return Array.from(map.values());
  }, [activeLabMolecule, savedMolecules, customMolecules, leftMol, rightMol]);

  const analysis = useMemo(
    () => classifyStereoisomerPair(leftMol, rightMol),
    [leftMol, rightMol],
  );

  const activePreset = useMemo(
    () => STEREO_COMPARISON_PRESETS.find((p) => p.id === activePresetId) ?? null,
    [activePresetId],
  );

  const selectPreset = (preset: StereoComparisonPreset) => {
    triggerSensoryFeedback('quizSelect');
    setActivePresetId(preset.id);
    setLeftMol(preset.left);
    setRightMol(preset.right);
    // Smartly highlight relevant stereochemical cues for the chosen pair
    setShowSymmetry(
      Boolean(
        (preset.left.symmetryPlanes && preset.left.symmetryPlanes.length > 0) ||
          (preset.right.symmetryPlanes && preset.right.symmetryPlanes.length > 0),
      ),
    );
    setShowOrbitals(preset.category === 'Axial Chirality' || preset.category === 'Geometric (E/Z)');
    setCameraSyncMode(
      preset.category === 'Enantiomers' || preset.category === 'Axial Chirality'
        ? 'synced'
        : 'synced',
    );
    setResetTrigger((v) => v + 1);
  };

  const handlePickMolecule = (side: 'left' | 'right', id: string) => {
    const found = selectableMolecules.find((m) => m.id === id);
    if (!found) return;
    setActivePresetId(null);
    if (side === 'left') setLeftMol(found);
    else setRightMol(found);
  };

  const handleMirrorLeftToRight = () => {
    triggerSensoryFeedback('atomSelect', { element: 'O' });
    const mirrored = createMirrorVariant(leftMol);
    setCustomMolecules((prev) => [...prev.slice(-6), mirrored]);
    setRightMol(mirrored);
    setActivePresetId(null);
  };

  const handleInvertCenterOnRight = () => {
    triggerSensoryFeedback('atomSelect', { element: 'N' });
    const inverted = createSingleCenterInvertedVariant(rightMol);
    setCustomMolecules((prev) => [...prev.slice(-6), inverted]);
    setRightMol(inverted);
    setActivePresetId(null);
  };

  const handleSwapSides = () => {
    triggerSensoryFeedback('quizSelect');
    setLeftMol(rightMol);
    setRightMol(leftMol);
    setActivePresetId(null);
  };

  const handleLoadActiveLabIntoLeft = () => {
    if (!activeLabMolecule) return;
    triggerSensoryFeedback('quizSelect');
    const mirrorRight = createMirrorVariant(activeLabMolecule);
    setCustomMolecules((prev) => [...prev.slice(-6), mirrorRight]);
    setLeftMol(activeLabMolecule);
    setRightMol(mirrorRight);
    setActivePresetId(null);
    setResetTrigger((v) => v + 1);
  };

  const relationTone = getRelationTone(analysis.relationship);
  const superimposePct = Math.round((1 - overlaySeparation) * 100);

  return (
    <div
      data-testid="stereo-compare-3d-workspace"
      className="px-4 sm:px-6 py-5 space-y-5 max-w-7xl mx-auto"
    >
      {/* Editorial Section Header + Curated Stereoisomer Pairs */}
      <section className="space-y-3.5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--text-muted)]">
              <span>Concurrent 3D Stereochemistry</span>
              <span aria-hidden="true">·</span>
              <span>Enantiomers &amp; Diastereomers</span>
            </div>
            <h1 className="font-editorial text-2xl sm:text-[1.9rem] font-medium text-[var(--text-primary)] leading-tight">
              Side-by-Side 3D Stereoisomer Studio
            </h1>
          </div>

          {activeLabMolecule && (
            <button
              type="button"
              data-testid="compare-load-lab-mol-btn"
              onClick={handleLoadActiveLabIntoLeft}
              className="h-9 px-3.5 rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-xs font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[var(--accent-secondary)] shrink-0" />
              <span>Compare Lab Molecule ({activeLabMolecule.formula})</span>
            </button>
          )}
        </div>

        {/* Curated Stereoisomer Pair Selector */}
        <div
          role="group"
          aria-label="Curated stereoisomer comparison pairs"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
        >
          {STEREO_COMPARISON_PRESETS.map((preset) => {
            const active = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                data-testid={`compare-preset-${preset.id}`}
                aria-pressed={active}
                onClick={() => selectPreset(preset)}
                style={
                  active
                    ? {
                        backgroundColor: 'var(--accent-primary)',
                        color: 'var(--accent-contrast)',
                        borderColor: 'var(--accent-primary)',
                      }
                    : undefined
                }
                className={`studio-tab-btn h-8 px-3 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'shadow-xs'
                    : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                }`}
              >
                {preset.shortLabel}
              </button>
            );
          })}
        </div>
      </section>

      {/* Compact Unified Studio Control Toolbar */}
      <section
        aria-label="Comparison viewer controls"
        className="p-3 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2.5"
      >
        {/* Left Control Group: View Mode & Camera Sync */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Split vs Overlay Mode */}
          <div
            role="group"
            aria-label="Viewport layout mode"
            className="flex items-center p-0.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]"
          >
            <button
              type="button"
              data-testid="compare-mode-split"
              aria-pressed={viewMode === 'split'}
              onClick={() => setViewMode('split')}
              style={
                viewMode === 'split'
                  ? {
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--accent-contrast)',
                    }
                  : undefined
              }
              className={`h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                viewMode === 'split'
                  ? ''
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Columns2 className="w-3.5 h-3.5 shrink-0" />
              <span>Side-by-Side</span>
            </button>
            <button
              type="button"
              data-testid="compare-mode-overlay"
              aria-pressed={viewMode === 'overlay'}
              onClick={() => setViewMode('overlay')}
              style={
                viewMode === 'overlay'
                  ? {
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--accent-contrast)',
                    }
                  : undefined
              }
              className={`h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                viewMode === 'overlay'
                  ? ''
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span>Superimpose Test</span>
            </button>
          </div>

          {/* Camera Sync Selector (active in Side-by-Side) */}
          {viewMode === 'split' && (
            <div
              role="group"
              aria-label="3D camera synchronization"
              className="flex items-center p-0.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]"
            >
              {(
                [
                  ['synced', 'Synced Orbit', 'Sync', Link2],
                  ['mirror', 'Mirror Orbit', 'Mirror', FlipHorizontal2],
                  ['independent', 'Independent', 'Free', Link2Off],
                ] as const
              ).map(([mode, label, shortLabel, Icon]) => {
                const active = cameraSyncMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    data-testid={`compare-sync-${mode}`}
                    aria-pressed={active}
                    aria-label={label}
                    onClick={() => setCameraSyncMode(mode)}
                    className={`h-8 px-2.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] font-semibold shadow-xs'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="sm:hidden">{shortLabel}</span>
                    <span className="hidden sm:inline">{label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Control Group: Render Style, Toggles & Quick Stereochemical Transforms */}
        <div className="flex flex-wrap items-center gap-1.5">
          <select
            aria-label="3D molecular representation style"
            value={renderStyle}
            onChange={(e) => setRenderStyle(e.target.value as MolecularRenderStyle)}
            className="h-8 px-2.5 rounded-lg bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-primary)] cursor-pointer"
          >
            <option value="ball-and-stick">Ball &amp; Stick</option>
            <option value="bond-line">Bond-Line 3D</option>
            <option value="space-filling">Space-Filling</option>
          </select>

          <select
            aria-label="Projection viewing plane"
            value={viewPlane}
            onChange={(e) => {
              setViewPlane(e.target.value as ViewPlanePreset);
              setResetTrigger((v) => v + 1);
            }}
            className="h-8 px-2.5 rounded-lg bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-primary)] cursor-pointer"
          >
            <option value="FREE">3D Free</option>
            <option value="XY">XY Plane</option>
            <option value="XZ">XZ Top</option>
            <option value="YZ">YZ Side</option>
          </select>

          {(
            [
              ['R/S', showChiral, () => setShowChiral((v) => !v), 'Toggle R/S and CIP labels'],
              ['σ Plane', showSymmetry, () => setShowSymmetry((v) => !v), 'Toggle symmetry planes'],
              ['Orbitals', showOrbitals, () => setShowOrbitals((v) => !v), 'Toggle pi orbitals'],
              ['H', showHydrogens, () => setShowHydrogens((v) => !v), 'Toggle hydrogens'],
            ] as const
          ).map(([label, active, onToggle, ariaLabel]) => (
            <button
              key={label}
              type="button"
              aria-pressed={active}
              aria-label={ariaLabel}
              onClick={onToggle}
              className={`h-8 px-2.5 rounded-lg text-xs font-semibold border whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                  : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {label}
            </button>
          ))}

          <span
            aria-hidden="true"
            className="hidden sm:inline-block w-px h-5 bg-[var(--border-hairline)] mx-0.5"
          />

          <button
            type="button"
            data-testid="compare-action-mirror"
            onClick={handleMirrorLeftToRight}
            title="Reflect Isomer A across a vertical mirror plane into Isomer B"
            className="h-8 px-2.5 rounded-lg bg-[var(--bg-surface-muted)] hover:bg-[var(--accent-soft)] border border-[var(--border-hairline)] hover:border-[var(--accent-primary)] text-xs font-semibold text-[var(--text-primary)] inline-flex items-center gap-1 whitespace-nowrap transition-colors cursor-pointer"
          >
            <FlipHorizontal2 className="w-3.5 h-3.5 text-[var(--accent-secondary)] shrink-0" />
            <span>Mirror A→B</span>
          </button>

          <button
            type="button"
            data-testid="compare-action-invert"
            onClick={handleInvertCenterOnRight}
            title="Invert one chiral stereocenter on Isomer B (creates diastereomer on 2+ chiral centers)"
            className="h-8 px-2.5 rounded-lg bg-[var(--bg-surface-muted)] hover:bg-[var(--accent-soft)] border border-[var(--border-hairline)] hover:border-[var(--accent-primary)] text-xs font-semibold text-[var(--text-primary)] inline-flex items-center gap-1 whitespace-nowrap transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span>Invert C* (B)</span>
          </button>

          <button
            type="button"
            data-testid="compare-action-swap"
            onClick={handleSwapSides}
            aria-label="Swap Isomer A and Isomer B"
            title="Swap Isomer A and Isomer B"
            className="h-8 w-8 rounded-lg bg-[var(--bg-surface-muted)] hover:bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            data-testid="compare-action-reset"
            onClick={() => {
              setViewPlane('FREE');
              setResetTrigger((v) => v + 1);
            }}
            aria-label="Reset 3D camera angles"
            title="Reset 3D camera angles"
            className="h-8 w-8 rounded-lg bg-[var(--bg-surface-muted)] hover:bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* PRIMARY FOCAL ANCHOR: Dual Side-by-Side 3D Chambers OR Live Superimposition Stage */}
      {viewMode === 'split' ? (
        <section
          aria-label="Concurrent dual 3D molecular viewports"
          className="relative grid grid-cols-1 lg:grid-cols-2 gap-4"
        >
          {/* Optical Mirror Seam Divider on Desktop when Enantiomers or Mirror Orbit */}
          {(analysis.isMirrorPair || cameraSyncMode === 'mirror') && (
            <div
              aria-hidden="true"
              className="hidden lg:flex flex-col items-center justify-center pointer-events-none absolute left-1/2 top-14 bottom-12 -translate-x-1/2 z-20"
            >
              <div className="w-px flex-1 bg-gradient-to-b from-transparent via-sky-400/70 to-transparent" />
              <div className="px-2 py-1 rounded-md bg-[#050814] border border-sky-400/60 font-mono-tabular text-[10px] font-bold text-sky-300 shadow-lg my-1">
                σ Mirror
              </div>
              <div className="w-px flex-1 bg-gradient-to-b from-transparent via-sky-400/70 to-transparent" />
            </div>
          )}

          {/* Chamber A (Left) */}
          <article className="rounded-2xl overflow-hidden border border-[var(--border-strong)] bg-[#050814] flex flex-col">
            <div className="px-4 py-3 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <span className="font-mono-tabular text-xs font-bold text-sky-600 dark:text-[#38BDF8] shrink-0">
                  Isomer A
                </span>
                <select
                  aria-label="Select Isomer A molecule"
                  data-testid="compare-select-left"
                  value={leftMol.id}
                  onChange={(e) => handlePickMolecule('left', e.target.value)}
                  className="min-w-0 flex-1 h-8 px-2.5 rounded-lg bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] truncate cursor-pointer"
                >
                  {selectableMolecules.map((mol) => (
                    <option key={mol.id} value={mol.id}>
                      {mol.commonName} ({mol.formula})
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={() => onOpenInLab(leftMol)}
                className="text-xs font-semibold text-[var(--accent-primary)] hover:underline underline-offset-4 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Open in Lab</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="h-[320px] sm:h-[380px] lg:h-[430px] relative">
              <MolecularViewport3D
                molecule={leftMol}
                renderStyle={renderStyle}
                viewPlane={viewPlane}
                resetTrigger={resetTrigger}
                showChiral={showChiral}
                showSymmetry={showSymmetry}
                showOrbitals={showOrbitals}
                orbitalMode={showOrbitals ? 'pi' : 'off'}
                showHydrogens={showHydrogens}
                cameraSync={cameraSyncMode === 'independent' ? null : cameraPose}
                cameraSyncId="left"
                mirrorCameraX={false}
                onCameraChange={handleViewportCameraChange}
                compact
                testId="compare-viewport-left"
              />
            </div>

            <div className="px-4 py-2.5 bg-[var(--bg-surface)] border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[var(--text-secondary)]">
                <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                  {analysis.leftSummary.formula}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">{analysis.leftSummary.molecularWeight} g/mol</span>
                <span aria-hidden="true">·</span>
                <span>
                  {analysis.leftSummary.chiralCenters.length > 0
                    ? analysis.leftSummary.chiralCenters
                        .map((c, idx) => `C*${idx + 1}: (${c.configuration})`)
                        .join(', ')
                    : analysis.leftSummary.geometricConfig !== 'None'
                      ? `Alkene: (${analysis.leftSummary.geometricConfig})`
                      : analysis.leftHasAxialChirality
                        ? 'Axial Chiral (Allene)'
                        : '0 chiral carbons'}
                </span>
              </div>
              <span className="font-medium text-[var(--text-primary)]">
                {analysis.leftHasAxialChirality
                  ? 'Optically Active (Axial)'
                  : analysis.leftSummary.opticalActivity}
              </span>
            </div>
          </article>

          {/* Chamber B (Right) */}
          <article className="rounded-2xl overflow-hidden border border-[var(--border-strong)] bg-[#050814] flex flex-col">
            <div className="px-4 py-3 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <span className="font-mono-tabular text-xs font-bold text-amber-600 dark:text-[#FBBF24] shrink-0">
                  Isomer B
                </span>
                <select
                  aria-label="Select Isomer B molecule"
                  data-testid="compare-select-right"
                  value={rightMol.id}
                  onChange={(e) => handlePickMolecule('right', e.target.value)}
                  className="min-w-0 flex-1 h-8 px-2.5 rounded-lg bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] truncate cursor-pointer"
                >
                  {selectableMolecules.map((mol) => (
                    <option key={mol.id} value={mol.id}>
                      {mol.commonName} ({mol.formula})
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={() => onOpenInLab(rightMol)}
                className="text-xs font-semibold text-[var(--accent-primary)] hover:underline underline-offset-4 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Open in Lab</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="h-[320px] sm:h-[380px] lg:h-[430px] relative">
              <MolecularViewport3D
                molecule={rightMol}
                renderStyle={renderStyle}
                viewPlane={viewPlane}
                resetTrigger={resetTrigger}
                showChiral={showChiral}
                showSymmetry={showSymmetry}
                showOrbitals={showOrbitals}
                orbitalMode={showOrbitals ? 'pi' : 'off'}
                showHydrogens={showHydrogens}
                cameraSync={cameraSyncMode === 'independent' ? null : cameraPose}
                cameraSyncId="right"
                mirrorCameraX={cameraSyncMode === 'mirror'}
                onCameraChange={handleViewportCameraChange}
                compact
                testId="compare-viewport-right"
              />
            </div>

            <div className="px-4 py-2.5 bg-[var(--bg-surface)] border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[var(--text-secondary)]">
                <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                  {analysis.rightSummary.formula}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">
                  {analysis.rightSummary.molecularWeight} g/mol
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {analysis.rightSummary.chiralCenters.length > 0
                    ? analysis.rightSummary.chiralCenters
                        .map((c, idx) => `C*${idx + 1}: (${c.configuration})`)
                        .join(', ')
                    : analysis.rightSummary.geometricConfig !== 'None'
                      ? `Alkene: (${analysis.rightSummary.geometricConfig})`
                      : analysis.rightHasAxialChirality
                        ? 'Axial Chiral (Allene)'
                        : '0 chiral carbons'}
                </span>
              </div>
              <span className="font-medium text-[var(--text-primary)]">
                {analysis.rightHasAxialChirality
                  ? 'Optically Active (Axial)'
                  : analysis.rightSummary.opticalActivity}
              </span>
            </div>
          </article>
        </section>
      ) : (
        /* Live 3D Superimposition Overlay Chamber */
        <section
          aria-label="3D Superimposition overlay test"
          className="rounded-2xl overflow-hidden border border-[var(--border-strong)] bg-[#050814]"
        >
          <div className="px-4 sm:px-5 py-3 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-[var(--text-secondary)] flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-semibold text-sky-600 dark:text-[#38BDF8]">
                Solid: {leftMol.commonName}
              </span>
              <span aria-hidden="true">vs</span>
              <span className="font-semibold text-amber-600 dark:text-[#FBBF24]">
                Translucent Ghost: {rightMol.commonName}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setOverlaySeparation(1)}
                className="h-7 px-2.5 rounded-lg bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-primary)] cursor-pointer"
              >
                Split Across Mirror
              </button>
              <button
                type="button"
                onClick={() => setOverlaySeparation(0)}
                className="h-7 px-2.5 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent-primary)] text-xs font-semibold text-[var(--accent-primary)] cursor-pointer"
              >
                Superimpose 100%
              </button>
              <button
                type="button"
                aria-pressed={showOverlayMirrorPlane}
                onClick={() => setShowOverlayMirrorPlane((v) => !v)}
                className={`h-7 px-2.5 rounded-lg border text-xs font-medium cursor-pointer ${
                  showOverlayMirrorPlane
                    ? 'bg-[var(--bg-surface-muted)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                    : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-secondary)]'
                }`}
              >
                σ Mirror Plane
              </button>
            </div>
          </div>

          <div className="h-[380px] sm:h-[450px] relative">
            <MolecularViewport3D
              molecule={leftMol}
              renderStyle={renderStyle}
              viewPlane={viewPlane}
              resetTrigger={resetTrigger}
              showChiral={showChiral}
              showHydrogens={showHydrogens}
              ghostOverlay={{
                molecule: rightMol,
                separationFactor: overlaySeparation,
                showMirrorPlane: showOverlayMirrorPlane,
              }}
              testId="compare-viewport-overlay"
            />
          </div>

          <div className="px-4 sm:px-5 py-3.5 bg-[var(--bg-surface)] border-t border-[var(--border-hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <label className="flex-1 flex items-center gap-3 text-xs">
              <span className="font-semibold text-[var(--text-primary)] whitespace-nowrap">
                Superimposition Overlap
              </span>
              <input
                type="range"
                data-testid="compare-superimpose-slider"
                min={0}
                max={100}
                value={superimposePct}
                onChange={(e) => setOverlaySeparation(1 - Number(e.target.value) / 100)}
                className="flex-1 accent-[var(--accent-primary)] cursor-pointer"
              />
              <span className="font-mono-tabular font-semibold text-[var(--accent-primary)] w-10 text-right">
                {superimposePct}%
              </span>
            </label>
            <div className="flex items-center gap-4 text-xs font-mono-tabular text-[var(--text-secondary)] shrink-0">
              <span>
                Direct RMSD:{' '}
                <strong className="text-[var(--text-primary)]">
                  {analysis.superimpositionRmsd !== null
                    ? `${analysis.superimpositionRmsd.toFixed(2)} Å`
                    : 'N/A'}
                </strong>
              </span>
              <span>
                Mirror RMSD:{' '}
                <strong className="text-[var(--text-primary)]">
                  {analysis.mirrorRmsd !== null ? `${analysis.mirrorRmsd.toFixed(2)} Å` : 'N/A'}
                </strong>
              </span>
            </div>
          </div>
        </section>
      )}

      {/* CONCURRENT STEREOCHEMICAL VERDICT BANNER */}
      <section
        data-testid="compare-relationship-verdict"
        className={`p-5 rounded-2xl border ${relationTone.border} ${relationTone.bg} space-y-2.5`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Scale className={`w-4 h-4 shrink-0 ${relationTone.text}`} />
            <span className={`text-xs font-bold ${relationTone.text}`}>
              {analysis.badgeText}
            </span>
            <span aria-hidden="true" className="text-[var(--text-muted)]">
              ·
            </span>
            <span className="text-xs font-mono-tabular text-[var(--text-secondary)]">
              {analysis.sameFormula
                ? `Same Formula (${analysis.leftSummary.formula})`
                : `${analysis.leftSummary.formula} ≠ ${analysis.rightSummary.formula}`}
              {analysis.sameFormula &&
                ` · ${analysis.sameConnectivity ? 'Same Connectivity' : 'Different Connectivity'}`}
            </span>
          </div>

          {analysis.superimpositionRmsd !== null && (
            <div className="flex items-center gap-3 font-mono-tabular text-xs text-[var(--text-secondary)]">
              <span>
                3D Overlap RMSD:{' '}
                <strong className="text-[var(--text-primary)]">
                  {analysis.superimpositionRmsd.toFixed(2)} Å
                </strong>
              </span>
              {analysis.mirrorRmsd !== null && (
                <span>
                  Mirror Match:{' '}
                  <strong className="text-[var(--text-primary)]">
                    {analysis.mirrorRmsd.toFixed(2)} Å
                  </strong>
                </span>
              )}
            </div>
          )}
        </div>

        <h2 className="font-editorial text-xl font-medium text-[var(--text-primary)]">
          {analysis.headline}
        </h2>
        <p className="text-[13.5px] leading-relaxed text-[var(--text-secondary)] max-w-4xl">
          {analysis.explanation}
        </p>
        {activePreset && (
          <p className="text-xs text-[var(--text-primary)] pt-1 border-t border-[var(--border-hairline)]/70">
            <span className="font-semibold">JEE Key Point: </span>
            {activePreset.jeeFocus}
          </p>
        )}
      </section>

      {/* CONCURRENT ANALYSIS LEDGER: Stereocenter Matrix + Physical/Optical Properties */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Left Table: Stereocenter-by-Stereocenter (R/S, E/Z, Axial, Conformer) Comparison */}
        <div className="ios-card p-5 space-y-4">
          <div className="flex items-baseline justify-between gap-2 pb-2.5 border-b border-[var(--border-hairline)]">
            <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
              Stereocenter &amp; Configuration Matrix
            </h3>
            <span className="font-mono-tabular text-xs text-[var(--text-muted)]">
              {analysis.centerRows.length > 0
                ? `${analysis.centerRows.length} tetrahedral C*`
                : analysis.leftSummary.geometricConfig !== 'None' ||
                    analysis.rightSummary.geometricConfig !== 'None'
                  ? 'C=C Geometric Axis'
                  : analysis.leftHasAxialChirality
                    ? 'Axial C=C=C Plane'
                    : 'Conformational Geometry'}
            </span>
          </div>

          {analysis.centerRows.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-hairline)] text-[var(--text-muted)]">
                    <th className="py-2 pr-3 font-medium">Center</th>
                    <th className="py-2 px-2 font-medium text-sky-600 dark:text-[#38BDF8]">
                      Isomer A
                    </th>
                    <th className="py-2 px-2 font-medium text-amber-600 dark:text-[#FBBF24]">
                      Isomer B
                    </th>
                    <th className="py-2 pl-2 font-medium">Comparison</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {analysis.centerRows.map((row) => (
                    <tr key={row.index} className="align-top">
                      <td className="py-2.5 pr-3 font-mono-tabular font-semibold text-[var(--text-primary)] whitespace-nowrap">
                        C*{row.index}
                      </td>
                      <td className="py-2.5 px-2">
                        <span className="font-mono-tabular font-bold text-[var(--text-primary)]">
                          ({row.leftConfig})
                        </span>
                        <p className="text-[11px] text-[var(--text-muted)] font-mono-tabular mt-0.5">
                          {row.leftPriorities}
                        </p>
                      </td>
                      <td className="py-2.5 px-2">
                        <span className="font-mono-tabular font-bold text-[var(--text-primary)]">
                          ({row.rightConfig})
                        </span>
                        <p className="text-[11px] text-[var(--text-muted)] font-mono-tabular mt-0.5">
                          {row.rightPriorities}
                        </p>
                      </td>
                      <td className="py-2.5 pl-2 whitespace-nowrap font-semibold">
                        <span
                          className={
                            row.status === 'Inverted (R↔S)'
                              ? 'text-sky-600 dark:text-[#38BDF8]'
                              : row.status === 'Retained'
                                ? 'text-emerald-600 dark:text-[#34D399]'
                                : 'text-[var(--text-muted)]'
                          }
                        >
                          {row.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="space-y-3 text-xs text-[var(--text-secondary)]">
              <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                <div>
                  <p className="text-[11px] font-semibold text-sky-600 dark:text-[#38BDF8]">
                    Isomer A Geometry
                  </p>
                  <p className="font-mono-tabular text-sm font-bold text-[var(--text-primary)] mt-0.5">
                    {analysis.leftSummary.geometricConfig !== 'None'
                      ? `(${analysis.leftSummary.geometricConfig}) Alkene`
                      : analysis.leftHasAxialChirality
                        ? 'Axial (aR / aS)'
                        : `${analysis.leftSummary.hybridizationCounts.SP3} sp³ · ${analysis.leftSummary.hybridizationCounts.SP2} sp²`}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                    DBE = {analysis.leftSummary.dbe} ·{' '}
                    {leftMol.symmetryPlanes?.length
                      ? leftMol.symmetryPlanes[0].label
                      : 'No σ plane preset'}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-amber-600 dark:text-[#FBBF24]">
                    Isomer B Geometry
                  </p>
                  <p className="font-mono-tabular text-sm font-bold text-[var(--text-primary)] mt-0.5">
                    {analysis.rightSummary.geometricConfig !== 'None'
                      ? `(${analysis.rightSummary.geometricConfig}) Alkene`
                      : analysis.rightHasAxialChirality
                        ? 'Axial (aS / aR)'
                        : `${analysis.rightSummary.hybridizationCounts.SP3} sp³ · ${analysis.rightSummary.hybridizationCounts.SP2} sp²`}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                    DBE = {analysis.rightSummary.dbe} ·{' '}
                    {rightMol.symmetryPlanes?.length
                      ? rightMol.symmetryPlanes[0].label
                      : 'No σ plane preset'}
                  </p>
                </div>
              </div>
              <p className="leading-relaxed">
                {analysis.relationship === 'Geometric Diastereomers (E/Z)'
                  ? 'Because rotation around the C=C π-bond is locked (~260 kJ/mol barrier), swapping two substituents on one sp² carbon creates a non-mirror E/Z diastereomer.'
                  : analysis.leftHasAxialChirality
                    ? 'Cumulated allenes (C=C=C) orient terminal groups in perpendicular 90° planes, generating non-superimposable mirror enantiomers with zero chiral carbons.'
                    : 'Single-bond conformational isomers share identical bonding connectivity and chiral descriptors while differing in 3D torsional angles.'}
              </p>
            </div>
          )}

          {/* Symmetry / Meso Quick Check Row */}
          <div className="pt-2.5 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-secondary)] shrink-0" />
              <span>
                Mirror Image Pair:{' '}
                <strong className="text-[var(--text-primary)]">
                  {analysis.isMirrorPair ? 'Yes' : 'No'}
                </strong>
              </span>
            </span>
            <span>
              Superimposable:{' '}
              <strong className="text-[var(--text-primary)]">
                {analysis.isSuperimposable ? 'Yes (Identical)' : 'No'}
              </strong>
            </span>
          </div>
        </div>

        {/* Right Table: Physical & Optical Property Comparison */}
        <div className="ios-card p-5 space-y-4">
          <div className="flex items-baseline justify-between gap-2 pb-2.5 border-b border-[var(--border-hairline)]">
            <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
              Physical &amp; Optical Property Comparison
            </h3>
            <span className="text-xs text-[var(--text-muted)]">Achiral laboratory conditions</span>
          </div>

          <div className="divide-y divide-[var(--border-hairline)]">
            {analysis.propertyRows.map((row) => (
              <div key={row.property} className="py-2.5 first:pt-0 last:pb-0 space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[var(--text-primary)]">{row.property}</span>
                  <span
                    className={`font-semibold whitespace-nowrap ${
                      row.comparison === 'Identical'
                        ? 'text-emerald-600 dark:text-[#34D399]'
                        : row.comparison === 'Equal & Opposite'
                          ? 'text-sky-600 dark:text-[#38BDF8]'
                          : row.comparison === 'Different'
                            ? 'text-amber-600 dark:text-[#FBBF24]'
                            : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {row.comparison}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-[var(--text-secondary)]">
                  <span>A: {row.leftValue}</span>
                  <span aria-hidden="true">·</span>
                  <span>B: {row.rightValue}</span>
                </div>
                <p className="text-[11.5px] text-[var(--text-muted)] leading-snug">{row.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
