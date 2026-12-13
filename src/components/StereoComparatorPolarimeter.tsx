import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowUpRight,
  CheckCircle2,
  Compass,
  Eye,
  FlipHorizontal2,
  HelpCircle,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Shuffle,
  SlidersHorizontal,
  Target,
  XCircle,
} from 'lucide-react';
import type { Molecule3D } from '../types/chemistry';
import { ALL_PRESET_MAP } from '../chemistry/presets';
import {
  FISCHER_SUBSTITUENT_PALETTE,
  STEREO_PAIR_PRESETS,
  canonicalizeLowestToBottom,
  compareStereoPair,
  computePolarimeterSimulation,
  cyclicRotateThreeGroups,
  evaluateFischerConfig,
  reflectFischerAcrossMirror,
  rotateFischer180,
  rotateFischer90CW,
  setFischerSlotSubstituent,
  swapFischerSlots,
  type FischerCenter,
  type FischerEvaluation,
  type FischerSlot,
  type StereoPairPreset,
} from '../chemistry/stereoComparator';
import { triggerSensoryFeedback } from '../services/sensoryFeedback';

interface StereoComparatorPolarimeterProps {
  onOpenInLab?: (mol: Molecule3D) => void;
}

const PRIORITY_GLYPHS: Record<1 | 2 | 3 | 4, string> = {
  1: '①',
  2: '②',
  3: '③',
  4: '④',
};

function getGroupTextFillClass(kind: FischerCenter[FischerSlot]['kind']): string {
  switch (kind) {
    case 'hetero':
      return 'fill-sky-700 dark:fill-[#38BDF8]';
    case 'carbonyl':
      return 'fill-violet-700 dark:fill-[#A78BFA]';
    case 'thiol':
      return 'fill-amber-700 dark:fill-[#FBBF24]';
    case 'hydrogen':
      return 'fill-[var(--text-muted)]';
    default:
      return 'fill-[var(--text-primary)]';
  }
}

interface FischerDiagramSvgProps {
  center: FischerCenter;
  evaluation: FischerEvaluation;
  projectionMode: 'fischer' | 'wedge';
  showCip: boolean;
  hideAnswers?: boolean;
  isMeso?: boolean;
  sideLabel: string;
}

const FischerDiagramSvg: React.FC<FischerDiagramSvgProps> = ({
  center,
  evaluation,
  projectionMode,
  showCip,
  hideAnswers = false,
  isMeso = false,
  sideLabel,
}) => {
  const cx = 160;
  const cy = 122;

  // Coordinates for substituent label anchors
  const slotPos: Record<FischerSlot, { x: number; y: number; badgeX: number; badgeY: number }> = {
    top: { x: cx, y: 34, badgeX: cx + 52, badgeY: 42 },
    bottom: { x: cx, y: 214, badgeX: cx + 52, badgeY: 204 },
    left: { x: 52, y: cy, badgeX: 52, badgeY: cy - 22 },
    right: { x: 268, y: cy, badgeX: 268, badgeY: cy - 22 },
  };

  // Build circular CIP rotation arc path (clockwise vs counter-clockwise around center)
  const isCw = evaluation.visualDirection === 'clockwise';
  const arcRadius = 36;
  const arcPath = isCw
    ? `M ${cx} ${cy - arcRadius} A ${arcRadius} ${arcRadius} 0 1 1 ${cx - arcRadius * 0.866} ${cy + arcRadius * 0.5}`
    : `M ${cx} ${cy - arcRadius} A ${arcRadius} ${arcRadius} 0 1 0 ${cx + arcRadius * 0.866} ${cy + arcRadius * 0.5}`;

  const arrowTipX = isCw ? cx - arcRadius * 0.866 : cx + arcRadius * 0.866;
  const arrowTipY = cy + arcRadius * 0.5;
  const arrowPoints = isCw
    ? `${arrowTipX},${arrowTipY} ${arrowTipX - 6},${arrowTipY + 8} ${arrowTipX + 6},${arrowTipY + 6}`
    : `${arrowTipX},${arrowTipY} ${arrowTipX + 6},${arrowTipY + 8} ${arrowTipX - 6},${arrowTipY + 6}`;

  const accentStroke = !evaluation.isChiral
    ? '#F59E0B'
    : evaluation.rsConfig === 'R'
      ? 'var(--accent-primary)'
      : 'var(--accent-secondary)';

  const effectiveShowCip = showCip && !hideAnswers && evaluation.isChiral;

  return (
    <svg
      viewBox="0 0 320 246"
      role="img"
      aria-label={`${sideLabel} ${projectionMode === 'fischer' ? 'Fischer' : 'Wedge-Dash'} projection (${evaluation.effectiveConfig}, ${evaluation.dlConfig})`}
      className="w-full h-56 rounded-xl bg-[var(--bg-surface-muted)]/75 border border-[var(--border-hairline)] select-none"
    >
      {/* Subtle blueprint reticle */}
      <line x1={cx} y1="14" x2={cx} y2="232" stroke="currentColor" strokeOpacity="0.06" strokeDasharray="3 4" />
      <line x1="20" y1={cy} x2="300" y2={cy} stroke="currentColor" strokeOpacity="0.06" strokeDasharray="3 4" />

      {/* Internal Meso Mirror Plane σ */}
      {isMeso && (
        <g>
          <line
            x1="34"
            y1={cy - 44}
            x2="286"
            y2={cy - 44}
            className="stroke-emerald-600 dark:stroke-[#34D399]"
            strokeWidth="1.5"
            strokeDasharray="5 4"
            strokeOpacity="0.88"
          />
          <text
            x="286"
            y={cy - 50}
            textAnchor="end"
            fontSize="9.5"
            className="font-mono-tabular font-semibold fill-emerald-700 dark:fill-[#34D399]"
          >
            Internal σ-plane
          </text>
        </g>
      )}

      {/* Bonds: Fischer Bow-Tie (Vertical Dashes + Horizontal Solid Wedges) vs Tetrahedral Wedge-Dash */}
      {projectionMode === 'fischer' ? (
        <g>
          {/* Top vertical dashed bond (going away) */}
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const y = cy - 12 - i * 10;
            const halfW = 2 + i * 0.75;
            return (
              <line
                key={`top-d-${i}`}
                x1={cx - halfW}
                y1={y}
                x2={cx + halfW}
                y2={y}
                stroke="currentColor"
                strokeOpacity="0.62"
                strokeWidth="2"
                strokeLinecap="round"
              />
            );
          })}
          {/* Bottom vertical dashed bond (going away) */}
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const y = cy + 12 + i * 10;
            const halfW = 2 + i * 0.75;
            return (
              <line
                key={`bot-d-${i}`}
                x1={cx - halfW}
                y1={y}
                x2={cx + halfW}
                y2={y}
                stroke="currentColor"
                strokeOpacity="0.62"
                strokeWidth="2"
                strokeLinecap="round"
              />
            );
          })}
          {/* Left horizontal solid wedge (pointing toward viewer) */}
          <polygon
            points={`${cx - 6},${cy} ${90},${cy - 6.5} ${90},${cy + 6.5}`}
            fill="currentColor"
            fillOpacity="0.72"
          />
          {/* Right horizontal solid wedge (pointing toward viewer) */}
          <polygon
            points={`${cx + 6},${cy} ${230},${cy - 6.5} ${230},${cy + 6.5}`}
            fill="currentColor"
            fillOpacity="0.72"
          />
        </g>
      ) : (
        <g>
          {/* In-plane solid top bond */}
          <line
            x1={cx}
            y1={cy}
            x2={cx}
            y2={54}
            stroke="currentColor"
            strokeOpacity="0.82"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          {/* In-plane solid left-angled bond */}
          <line
            x1={cx}
            y1={cy}
            x2={92}
            y2={cy + 8}
            stroke="currentColor"
            strokeOpacity="0.82"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          {/* Solid wedge forward-right */}
          <polygon
            points={`${cx + 4},${cy} ${228},${cy - 10} ${228},${cy + 6}`}
            fill="currentColor"
            fillOpacity="0.82"
          />
          {/* Hashed wedge away-bottom */}
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const y = cy + 12 + i * 10;
            const halfW = 2 + i * 0.85;
            return (
              <line
                key={`w-bot-${i}`}
                x1={cx - halfW}
                y1={y}
                x2={cx + halfW}
                y2={y}
                stroke="currentColor"
                strokeOpacity="0.6"
                strokeWidth="2"
                strokeLinecap="round"
              />
            );
          })}
        </g>
      )}

      {/* CIP 1 -> 2 -> 3 Curved Direction Indicator */}
      {effectiveShowCip && (
        <g>
          <path
            d={arcPath}
            fill="none"
            stroke={accentStroke}
            strokeWidth="2.2"
            strokeDasharray="5 3"
            strokeOpacity="0.9"
          />
          <polygon points={arrowPoints} fill={accentStroke} />
        </g>
      )}

      {/* Central Carbon Node (C* when chiral, C when achiral) */}
      <circle
        cx={cx}
        cy={cy}
        r="12"
        fill="var(--bg-surface)"
        stroke={accentStroke}
        strokeWidth="2.2"
      />
      <text
        x={cx}
        y={cy + 4}
        textAnchor="middle"
        fontSize="11"
        fill="var(--text-primary)"
        className="font-mono-tabular font-bold"
      >
        {evaluation.isChiral ? 'C*' : 'C'}
      </text>

      {/* Four Substituents + Optional CIP Priority Numbers */}
      {(['top', 'bottom', 'left', 'right'] as FischerSlot[]).map((slot) => {
        const sub = center[slot];
        const pos = slotPos[slot];
        const priority = evaluation.prioritiesBySlot[slot];
        const isLowest = priority === 4;
        const isDlRef = Boolean(sub.isDlReference);
        return (
          <g key={slot}>
            <text
              x={pos.x}
              y={pos.y + 4}
              textAnchor="middle"
              fontSize={sub.formula.length > 9 ? '10.5' : '12.5'}
              className={`font-mono-tabular font-bold ${getGroupTextFillClass(sub.kind)}`}
            >
              {sub.formula}
            </text>
            {!hideAnswers && evaluation.isChiral && isDlRef && (slot === 'left' || slot === 'right') && (
              <text
                x={pos.x}
                y={pos.y + 18}
                textAnchor="middle"
                fontSize="8.5"
                className="font-mono-tabular font-semibold fill-sky-700 dark:fill-[#38BDF8]"
              >
                {slot === 'right' ? 'Right → D' : 'Left → L'}
              </text>
            )}
            {effectiveShowCip && (
              <text
                x={pos.badgeX}
                y={pos.badgeY}
                textAnchor="middle"
                fontSize="12"
                fill={isLowest ? undefined : accentStroke}
                className={`font-mono-tabular font-bold ${isLowest ? 'fill-rose-600 dark:fill-[#FB7185]' : ''}`}
              >
                {PRIORITY_GLYPHS[priority]}
              </text>
            )}
          </g>
        );
      })}

      {/* Bottom Legend Footnote inside SVG */}
      <text
        x="12"
        y="236"
        textAnchor="start"
        fontSize="8.5"
        fill="currentColor"
        opacity="0.58"
        className="font-sans font-medium"
      >
        {projectionMode === 'fischer'
          ? 'Horiz: wedge (front) · Vert: dash (back)'
          : 'Solid wedge = front · Dashed = behind plane'}
      </text>
      <text
        x="308"
        y="236"
        textAnchor="end"
        fontSize="9.5"
        fill={accentStroke}
        className="font-mono-tabular font-bold"
      >
        {hideAnswers
          ? 'Self-Test Active'
          : !evaluation.isChiral
            ? `Achiral (${evaluation.duplicateFormula})`
            : isCw
              ? '1→2→3 CW'
              : '1→2→3 CCW'}
      </text>
    </svg>
  );
};

export const StereoComparatorPolarimeter: React.FC<StereoComparatorPolarimeterProps> = ({
  onOpenInLab,
}) => {
  const [presetId, setPresetId] = useState<string>(STEREO_PAIR_PRESETS[1].id); // Default to Lactic Acid (D is (−) classic JEE trap!)
  const activePreset: StereoPairPreset = useMemo(
    () => STEREO_PAIR_PRESETS.find((p) => p.id === presetId) ?? STEREO_PAIR_PRESETS[0],
    [presetId],
  );

  const [leftCenter, setLeftCenter] = useState<FischerCenter>(activePreset.leftCenter);
  const [rightCenter, setRightCenter] = useState<FischerCenter>(activePreset.rightCenter);
  const [projectionMode, setProjectionMode] = useState<'fischer' | 'wedge'>('fischer');
  const [showCip, setShowCip] = useState<boolean>(true);
  const [editingSide, setEditingSide] = useState<'left' | 'right' | null>(null);
  const [opNotice, setOpNotice] = useState<string | null>(null);

  // Self-Test Quiz Mode ("Hide R/S & Guess")
  const [selfTestMode, setSelfTestMode] = useState<boolean>(false);
  const [selfTestGuess, setSelfTestGuess] = useState<'R' | 'S' | 'Achiral' | null>(null);
  const [selfTestStreak, setSelfTestStreak] = useState<number>(0);

  // Polarimeter Instrument State
  const [leftFractionPct, setLeftFractionPct] = useState<number>(100);
  const [pathLengthDm, setPathLengthDm] = useState<number>(2.0);
  const [concentrationGPerMl, setConcentrationGPerMl] = useState<number>(0.25);
  const [analyzerAngleDeg, setAnalyzerAngleDeg] = useState<number>(0);

  const selectPreset = (next: StereoPairPreset) => {
    setPresetId(next.id);
    setLeftCenter(next.leftCenter);
    setRightCenter(next.rightCenter);
    setLeftFractionPct(100);
    setAnalyzerAngleDeg(0);
    setSelfTestGuess(null);
    setOpNotice(null);
  };

  const resetPair = () => {
    setLeftCenter(activePreset.leftCenter);
    setRightCenter(activePreset.rightCenter);
    setSelfTestGuess(null);
    setOpNotice('Reset both centres to preset stereoisomers.');
  };

  const generateRandomChiralCenter = (allowAchiral = false) => {
    const pool = [...FISCHER_SUBSTITUENT_PALETTE];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const chosen = pool.slice(0, 4);
    if (allowAchiral && Math.random() < 0.25) {
      chosen[3] = chosen[1];
    }
    const nextLeft: FischerCenter = {
      top: chosen[0],
      right: chosen[1],
      bottom: chosen[2],
      left: chosen[3],
    };
    setLeftCenter(nextLeft);
    setRightCenter(reflectFischerAcrossMirror(nextLeft));
    setSelfTestGuess(null);
    setOpNotice('Generated custom stereocentre on Isomer A and its mirror image on Isomer B.');
    triggerSensoryFeedback('stereoFlip');
  };

  const handleSlotChange = (side: 'left' | 'right', slot: FischerSlot, subId: string) => {
    const sub = FISCHER_SUBSTITUENT_PALETTE.find((s) => s.id === subId);
    if (!sub) return;
    if (side === 'left') {
      setLeftCenter((c) => setFischerSlotSubstituent(c, slot, sub));
      setSelfTestGuess(null);
    } else {
      setRightCenter((c) => setFischerSlotSubstituent(c, slot, sub));
    }
    setOpNotice(`Assigned ${sub.formula} (${sub.label}) to ${side === 'left' ? 'Isomer A' : 'Isomer B'} ${slot} bond.`);
    triggerSensoryFeedback('atomSelect', { element: 'C' });
  };

  const applyFischerOp = (
    side: 'left' | 'right',
    op: 'rot180' | 'rot90' | 'cycle3' | 'canonicalize',
  ) => {
    const setter = side === 'left' ? setLeftCenter : setRightCenter;
    const label = side === 'left' ? 'Isomer A' : 'Isomer B';
    if (op === 'rot180') {
      setter((c) => rotateFischer180(c));
      setOpNotice(`${label}: 180° in-plane rotation (2 even swaps) — absolute (R/S) preserved.`);
    } else if (op === 'rot90') {
      setter((c) => rotateFischer90CW(c));
      setOpNotice(`${label}: 90° rotation (3 odd swaps) — INVERTED R ↔ S! Forbidden Fischer move.`);
    } else if (op === 'cycle3') {
      setter((c) => cyclicRotateThreeGroups(c, 'top'));
      setOpNotice(`${label}: 3-group cyclic permutation holding Top fixed (even) — (R/S) preserved.`);
    } else {
      setter((c) => canonicalizeLowestToBottom(c));
      setOpNotice(`${label}: Moved priority ④ to bottom vertical dash via even moves — read 1→2→3 directly!`);
    }
    if (side === 'left') setSelfTestGuess(null);
    triggerSensoryFeedback('stereoFlip');
  };

  const leftEval = useMemo(() => evaluateFischerConfig(leftCenter), [leftCenter]);
  const rightEval = useMemo(() => evaluateFischerConfig(rightCenter), [rightCenter]);

  const pairComparison = useMemo(
    () => compareStereoPair(activePreset, leftCenter, rightCenter),
    [activePreset, leftCenter, rightCenter],
  );

  const polarimeter = useMemo(
    () =>
      computePolarimeterSimulation({
        leftSpecificRotation: pairComparison.leftEffectiveAlpha,
        rightSpecificRotation: pairComparison.rightEffectiveAlpha,
        leftFractionPct,
        pathLengthDm,
        concentrationGPerMl,
        analyzerAngleDeg,
        isEnantiomericPair:
          activePreset.isEnantiomericPair && pairComparison.relationship === 'enantiomers',
        isMesoInactive:
          (leftFractionPct === 0 && Boolean(activePreset.rightIsMeso)) ||
          (leftFractionPct === 100 && Boolean(activePreset.leftIsMeso)),
      }),
    [
      pairComparison,
      leftFractionPct,
      pathLengthDm,
      concentrationGPerMl,
      analyzerAngleDeg,
      activePreset,
    ],
  );

  const handleAutoAlignAnalyzer = () => {
    const clamped = Math.max(-60, Math.min(60, Number(polarimeter.observedRotationDeg.toFixed(1))));
    setAnalyzerAngleDeg(clamped);
    triggerSensoryFeedback('polarimeterLock');
  };

  const formatSignedDeg = (v: number, decimals = 1) => {
    if (Math.abs(v) < 0.005) return `0.${'0'.repeat(decimals)}°`;
    return `${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(decimals)}°`;
  };

  // Visual polarimeter geometry calculations
  const tubeVisualWidth = Math.round(135 + ((pathLengthDm - 0.5) / 2.5) * 95); // 135..230px
  const tubeStartX = 205;
  const tubeEndX = tubeStartX + tubeVisualWidth;
  const clampedBeamDeg = Math.max(-75, Math.min(75, polarimeter.observedRotationDeg * 2.2));
  const clampedAnalyzerVisualDeg = Math.max(-75, Math.min(75, analyzerAngleDeg * 2.2));

  // Color encoding for optical direction (always paired with explicit text labels)
  const beamColor =
    polarimeter.opticalClass === 'dextrorotatory'
      ? '#34D399'
      : polarimeter.opticalClass === 'levorotatory'
        ? '#38BDF8'
        : '#FBBF24';

  const left3dPreset = activePreset.leftPreset3dId
    ? ALL_PRESET_MAP[activePreset.leftPreset3dId]
    : undefined;
  const right3dPreset = activePreset.rightPreset3dId
    ? ALL_PRESET_MAP[activePreset.rightPreset3dId]
    : undefined;

  return (
    <div
      data-testid="stereo-comparator-polarimeter"
      className="max-w-7xl mx-auto space-y-5 text-[var(--text-primary)]"
    >
      {/* Header & Global Controls */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--text-muted)]">
            <span className="font-semibold" style={{ color: 'var(--accent-secondary)' }}>
              Stereochemistry Lab
            </span>
            <span aria-hidden="true">·</span>
            <span>CIP (R/S) vs Fischer (D/L) vs Polarimetry (+/−)</span>
          </div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[var(--text-primary)] tracking-[-0.02em]">
            R/S &amp; D/L Configuration Comparator
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-3xl">
            Build custom chiral centres, test allowed vs forbidden Fischer rotations, detect achiral duplicates, and measure live sodium-D polarimetry.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
            {(
              [
                ['fischer', 'Fischer Cross'],
                ['wedge', '3D Wedge-Dash'],
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                data-testid={`projection-mode-${mode}`}
                onClick={() => setProjectionMode(mode)}
                style={
                  projectionMode === mode
                    ? {
                        backgroundColor: 'var(--accent-primary)',
                        color: 'var(--accent-contrast)',
                      }
                    : undefined
                }
                className={`h-7 px-2.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  projectionMode === mode
                    ? ''
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            data-testid="toggle-cip-btn"
            onClick={() => setShowCip((v) => !v)}
            className={`h-9 px-3 rounded-xl border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              showCip
                ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
            }`}
          >
            <Eye className="w-3.5 h-3.5 shrink-0" />
            <span>CIP ①②③④: {showCip ? 'On' : 'Off'}</span>
          </button>

          <button
            type="button"
            data-testid="toggle-selftest-btn"
            onClick={() => {
              setSelfTestMode((v) => !v);
              setSelfTestGuess(null);
            }}
            className={`h-9 px-3 rounded-xl border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              selfTestMode
                ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-[#FBBF24]'
                : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5 shrink-0" />
            <span>Self-Test: {selfTestMode ? 'On' : 'Off'}</span>
          </button>

          <button
            type="button"
            data-testid="random-chiral-btn"
            onClick={() => generateRandomChiralCenter(selfTestMode)}
            className="h-9 px-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5 shrink-0" />
            <span>Random Centre</span>
          </button>

          <button
            type="button"
            data-testid="reset-stereo-pair-btn"
            onClick={resetPair}
            className="h-9 px-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span>Reset Pair</span>
          </button>
        </div>
      </section>

      {/* Preset Selector Strip + JEE Trap Callout */}
      <section className="ios-card p-4 space-y-3">
        <div
          role="tablist"
          aria-label="Chiral stereoisomer presets"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
        >
          {STEREO_PAIR_PRESETS.map((preset) => {
            const active = preset.id === activePreset.id;
            return (
              <button
                key={preset.id}
                role="tab"
                aria-selected={active}
                data-testid={`stereo-preset-${preset.id}`}
                type="button"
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
                className={`h-8 px-3 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? ''
                    : 'bg-[var(--bg-surface-muted)]/75 border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                }`}
              >
                {preset.title}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 pt-2.5 border-t border-[var(--border-hairline)] text-xs">
          <p className="text-[var(--text-secondary)] leading-relaxed">
            <strong className="text-[var(--text-primary)] font-semibold">
              {activePreset.formula} · {activePreset.classTag}:{' '}
            </strong>
            {activePreset.jeeTrapNote}
          </p>
          <span className="font-mono-tabular text-[11px] text-[var(--text-muted)] whitespace-nowrap shrink-0">
            {activePreset.solventNote}
          </span>
        </div>
      </section>

      {/* SECTION 1: Side-by-Side Configuration Comparator */}
      <section aria-label="Side-by-side stereoisomer comparison" className="space-y-3">
        {/* Live Pair Relationship Summary Bar */}
        <div
          data-testid="pair-relationship-banner"
          className="ios-card px-4 py-3 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 min-w-0">
            <span className="text-xs font-medium text-[var(--text-muted)]">
              Live Relationship:
            </span>
            <span
              data-testid="pair-relationship-label"
              className={`font-display text-sm font-bold ${
                pairComparison.relationship === 'enantiomers'
                  ? ''
                  : pairComparison.relationship === 'identical'
                    ? 'text-emerald-600 dark:text-[#34D399]'
                    : 'text-amber-600 dark:text-[#FBBF24]'
              }`}
              style={
                pairComparison.relationship === 'enantiomers'
                  ? { color: 'var(--accent-primary)' }
                  : undefined
              }
            >
              {pairComparison.label}
            </span>
            <span aria-hidden="true" className="text-[var(--text-muted)] hidden sm:inline">
              ·
            </span>
            <span className="text-xs text-[var(--text-secondary)]">
              {pairComparison.summary}
            </span>
          </div>

          <button
            type="button"
            data-testid="mirror-left-to-right-btn"
            onClick={() => {
              setRightCenter(reflectFischerAcrossMirror(leftCenter));
              triggerSensoryFeedback('stereoFlip');
            }}
            className="h-8 px-3 rounded-lg bg-[var(--bg-surface-muted)] hover:border-[var(--accent-primary)] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <FlipHorizontal2 className="w-3.5 h-3.5 shrink-0" />
            <span>Mirror A → B</span>
          </button>
        </div>

        {/* Live Operation Rule Banner (announces swap parity / rotation validity) */}
        {opNotice && (
          <div
            role="status"
            aria-live="polite"
            className="px-4 py-2 rounded-xl bg-[var(--accent-soft)]/70 border border-[var(--border-hairline)] text-xs text-[var(--text-primary)] flex items-center justify-between gap-2"
          >
            <span>{opNotice}</span>
            <button
              type="button"
              onClick={() => setOpNotice(null)}
              className="text-[11px] font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Left Isomer A | Mirror Divider | Right Isomer B */}
        <div className="grid grid-cols-1 lg:grid-cols-11 gap-4 items-stretch">
          {/* LEFT ISOMER A */}
          <div
            data-testid="comparator-left-card"
            className="lg:col-span-5 ios-card p-4 sm:p-5 flex flex-col justify-between gap-3.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[var(--text-muted)]">
                  Isomer A · Left Reference
                  {activePreset.leftSecondaryCenterNote
                    ? ` · ${activePreset.leftSecondaryCenterNote}`
                    : ''}
                </p>
                <h2 className="font-editorial text-lg font-semibold text-[var(--text-primary)] truncate">
                  {activePreset.leftName}
                </h2>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  data-testid="edit-left-groups-btn"
                  onClick={() => setEditingSide((s) => (s === 'left' ? null : 'left'))}
                  className={`h-8 px-2.5 rounded-lg border text-xs font-semibold flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors ${
                    editingSide === 'left'
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Edit Groups</span>
                </button>
                {left3dPreset && onOpenInLab && (
                  <button
                    type="button"
                    onClick={() => onOpenInLab(left3dPreset)}
                    className="h-8 px-2.5 rounded-lg bg-[var(--accent-soft)] text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                    style={{ color: 'var(--accent-primary)' }}
                  >
                    <span>3D View</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <FischerDiagramSvg
              center={leftCenter}
              evaluation={leftEval}
              projectionMode={projectionMode}
              showCip={showCip}
              hideAnswers={selfTestMode && selfTestGuess === null}
              isMeso={activePreset.leftIsMeso}
              sideLabel="Left Isomer A"
            />

            {/* Custom Chiral Centre Group Editor (Isomer A) */}
            {editingSide === 'left' && (
              <div
                data-testid="left-group-editor"
                className="p-3 rounded-xl bg-[var(--bg-surface-muted)]/90 border border-[var(--border-hairline)] space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    Assign Custom Substituents (Isomer A)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setLeftCenter((c) => ({ ...c, bottom: c.top }));
                      setOpNotice('Duplicated Top group onto Bottom bond — centre is now Achiral!');
                      triggerSensoryFeedback('stereoFlip');
                    }}
                    className="text-[11px] font-semibold text-amber-600 dark:text-[#FBBF24] hover:underline cursor-pointer"
                  >
                    Make Achiral Demo
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      ['top', 'Top (Dash)'],
                      ['bottom', 'Bottom (Dash)'],
                      ['left', 'Left (Wedge)'],
                      ['right', 'Right (Wedge)'],
                    ] as const
                  ).map(([slot, slotLbl]) => (
                    <label key={slot} className="block space-y-1">
                      <span className="text-[11px] text-[var(--text-muted)] block">{slotLbl}</span>
                      <select
                        aria-label={`Isomer A ${slotLbl} substituent`}
                        value={
                          FISCHER_SUBSTITUENT_PALETTE.find(
                            (p) =>
                              p.id === leftCenter[slot].id ||
                              p.formula.replace(/^[-–—]/, '') ===
                                leftCenter[slot].formula.replace(/^[-–—]/, ''),
                          )?.id ?? ''
                        }
                        onChange={(e) => handleSlotChange('left', slot, e.target.value)}
                        className="w-full h-8 px-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs font-mono-tabular text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
                      >
                        <option value="" disabled>
                          {leftCenter[slot].formula} (Preset)
                        </option>
                        {FISCHER_SUBSTITUENT_PALETTE.map((sub) => (
                          <option key={sub.id} value={sub.id}>
                            {sub.formula} — {sub.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Self-Test Interactive Quiz Box when Self-Test Mode is Active */}
            {selfTestMode ? (
              <div
                data-testid="selftest-box"
                className="p-3.5 rounded-xl bg-[var(--bg-surface-muted)]/85 border border-[var(--border-hairline)] space-y-2.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[var(--text-primary)]">
                    Assign Isomer A configuration:
                  </span>
                  <span className="font-mono-tabular text-[var(--text-muted)]">
                    Streak: <strong className="text-[var(--text-primary)]">{selfTestStreak}</strong>
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(['R', 'S', 'Achiral'] as const).map((choice) => {
                    const isPicked = selfTestGuess === choice;
                    const isCorrect = choice === leftEval.effectiveConfig;
                    const revealed = selfTestGuess !== null;
                    return (
                      <button
                        key={choice}
                        type="button"
                        data-testid={`selftest-guess-${choice}`}
                        onClick={() => {
                          setSelfTestGuess(choice);
                          if (choice === leftEval.effectiveConfig) {
                            setSelfTestStreak((s) => s + 1);
                            triggerSensoryFeedback('quizCorrect');
                          } else {
                            setSelfTestStreak(0);
                            triggerSensoryFeedback('quizIncorrect');
                          }
                        }}
                        className={`h-9 rounded-lg border text-xs font-mono-tabular font-bold transition-colors cursor-pointer ${
                          revealed && isCorrect
                            ? 'bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-[#34D399]'
                            : revealed && isPicked && !isCorrect
                              ? 'bg-rose-500/15 border-rose-500 text-rose-600 dark:text-[#FB7185]'
                              : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]'
                        }`}
                      >
                        {choice === 'Achiral' ? 'Achiral' : `(${choice})`}
                      </button>
                    );
                  })}
                </div>
                {selfTestGuess !== null && (
                  <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                    <span
                      className={`flex items-center gap-1.5 font-semibold ${
                        selfTestGuess === leftEval.effectiveConfig
                          ? 'text-emerald-600 dark:text-[#34D399]'
                          : 'text-rose-600 dark:text-[#FB7185]'
                      }`}
                    >
                      {selfTestGuess === leftEval.effectiveConfig ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 shrink-0" />
                      )}
                      {selfTestGuess === leftEval.effectiveConfig
                        ? `Correct — ${leftEval.effectiveConfig === 'Achiral' ? 'Achiral' : `(${leftEval.effectiveConfig})`}`
                        : `Answer: ${leftEval.effectiveConfig === 'Achiral' ? 'Achiral' : `(${leftEval.effectiveConfig})`}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => generateRandomChiralCenter(true)}
                      className="font-semibold hover:underline cursor-pointer"
                      style={{ color: 'var(--accent-primary)' }}
                    >
                      Next Centre →
                    </button>
                  </div>
                )}
              </div>
            ) : (
              /* 3-System Configuration Readout (CIP R/S | Fischer D/L | Optical [α]) */
              <div className="grid grid-cols-3 divide-x divide-[var(--border-hairline)] rounded-xl bg-[var(--bg-surface-muted)]/75 border border-[var(--border-hairline)]">
                <div className="p-2.5 text-center">
                  <p className="text-[11px] text-[var(--text-muted)]">CIP Absolute</p>
                  <p
                    data-testid="left-rs-value"
                    className={`font-mono-tabular text-lg font-bold ${
                      !leftEval.isChiral ? 'text-amber-600 dark:text-[#FBBF24]' : ''
                    }`}
                    style={leftEval.isChiral ? { color: 'var(--accent-primary)' } : undefined}
                  >
                    {leftEval.isChiral ? `(${leftEval.rsConfig})` : 'Achiral'}
                  </p>
                </div>
                <div className="p-2.5 text-center">
                  <p className="text-[11px] text-[var(--text-muted)]">Fischer D/L</p>
                  <p
                    data-testid="left-dl-value"
                    className="font-mono-tabular text-lg font-bold text-[var(--text-primary)]"
                  >
                    {leftEval.dlConfig}
                  </p>
                </div>
                <div className="p-2.5 text-center">
                  <p className="text-[11px] text-[var(--text-muted)]">Optical [α]</p>
                  <p
                    data-testid="left-alpha-value"
                    className="font-mono-tabular text-sm sm:text-base font-bold text-sky-600 dark:text-[#38BDF8] pt-0.5"
                  >
                    {!leftEval.isChiral
                      ? '0.0° (0)'
                      : `${formatSignedDeg(pairComparison.leftEffectiveAlpha)} ${pairComparison.leftOpticalSign}`}
                  </p>
                </div>
              </div>
            )}

            {(!selfTestMode || selfTestGuess !== null) && (
              <div className="space-y-1 text-xs text-[var(--text-secondary)]">
                <p>{leftEval.cipRuleNote}</p>
                <p className="text-[var(--text-muted)]">{leftEval.dlRuleNote}</p>
              </div>
            )}

            {/* Interactive Swap & Canonical Fischer Operation Controls (Left Isomer) */}
            <div className="space-y-2 pt-2 border-t border-[var(--border-hairline)]">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  data-testid="left-swap-lr-btn"
                  onClick={() => {
                    setLeftCenter((c) => swapFischerSlots(c, 'left', 'right'));
                    setOpNotice('Isomer A: Swapped Left ↔ Right (1 odd swap) — inverted R ↔ S.');
                    triggerSensoryFeedback('stereoFlip');
                  }}
                  className="h-8 px-2.5 rounded-lg bg-[var(--bg-surface-muted)] hover:border-[var(--accent-primary)] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
                  <span>Swap L ↔ R</span>
                </button>
                <button
                  type="button"
                  data-testid="left-swap-tr-btn"
                  onClick={() => {
                    setLeftCenter((c) => swapFischerSlots(c, 'top', 'right'));
                    setOpNotice('Isomer A: Swapped Top ↔ Right (1 odd swap) — inverted R ↔ S.');
                    triggerSensoryFeedback('stereoFlip');
                  }}
                  className="h-8 px-2.5 rounded-lg bg-[var(--bg-surface-muted)] hover:border-[var(--accent-primary)] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Swap Top ↔ Right
                </button>
                <button
                  type="button"
                  onClick={() => setLeftFractionPct(100)}
                  className="ml-auto h-8 px-2.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer hover:underline"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  100% in Tube →
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  data-testid="left-rot-180-btn"
                  onClick={() => applyFischerOp('left', 'rot180')}
                  className="h-7 px-2 rounded-lg bg-transparent hover:bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1 cursor-pointer"
                  title="Allowed 180° in-plane Fischer rotation (2 even swaps — preserves R/S)"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>180° (Valid)</span>
                </button>
                <button
                  type="button"
                  data-testid="left-rot-90-btn"
                  onClick={() => applyFischerOp('left', 'rot90')}
                  className="h-7 px-2 rounded-lg bg-transparent hover:bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-[11px] font-medium text-amber-700 dark:text-[#FBBF24] flex items-center gap-1 cursor-pointer"
                  title="Forbidden 90° rotation (3 odd swaps — inverts R ↔ S!)"
                >
                  <RotateCw className="w-3 h-3" />
                  <span>90° (Inverts!)</span>
                </button>
                <button
                  type="button"
                  data-testid="left-cycle3-btn"
                  onClick={() => applyFischerOp('left', 'cycle3')}
                  className="h-7 px-2 rounded-lg bg-transparent hover:bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  title="Even 3-group cyclic permutation holding Top fixed (preserves R/S)"
                >
                  3-Group Cycle
                </button>
                <button
                  type="button"
                  data-testid="left-canonicalize-btn"
                  onClick={() => applyFischerOp('left', 'canonicalize')}
                  className="h-7 px-2 rounded-lg bg-transparent hover:bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-[11px] font-semibold cursor-pointer"
                  style={{ color: 'var(--accent-primary)' }}
                  title="Move priority ④ to bottom vertical dash via even moves"
                >
                  ④ → Bottom
                </button>
              </div>
            </div>
          </div>

          {/* CENTER MIRROR PLANE σ */}
          <div className="lg:col-span-1 flex lg:flex-col items-center justify-center gap-2 py-1">
            <div className="flex-1 h-px lg:h-auto lg:w-px border-t lg:border-t-0 lg:border-l border-dashed border-[var(--accent-primary)]/50" />
            <div className="px-2.5 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-center shrink-0">
              <p
                className="font-mono-tabular text-xs font-bold"
                style={{ color: 'var(--accent-secondary)' }}
              >
                Mirror σ
              </p>
              <p className="text-[10px] text-[var(--text-muted)]">
                {pairComparison.relationship === 'enantiomers'
                  ? 'Non-superimp.'
                  : pairComparison.relationship === 'identical'
                    ? 'Superimp.'
                    : 'Non-mirror'}
              </p>
            </div>
            <div className="flex-1 h-px lg:h-auto lg:w-px border-t lg:border-t-0 lg:border-l border-dashed border-[var(--accent-primary)]/50" />
          </div>

          {/* RIGHT ISOMER B */}
          <div
            data-testid="comparator-right-card"
            className="lg:col-span-5 ios-card p-4 sm:p-5 flex flex-col justify-between gap-3.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[var(--text-muted)]">
                  Isomer B · Right Counterpart
                  {activePreset.rightSecondaryCenterNote
                    ? ` · ${activePreset.rightSecondaryCenterNote}`
                    : ''}
                </p>
                <h2 className="font-editorial text-lg font-semibold text-[var(--text-primary)] truncate">
                  {activePreset.rightName}
                </h2>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  data-testid="edit-right-groups-btn"
                  onClick={() => setEditingSide((s) => (s === 'right' ? null : 'right'))}
                  className={`h-8 px-2.5 rounded-lg border text-xs font-semibold flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors ${
                    editingSide === 'right'
                      ? 'border-[var(--accent-secondary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Edit Groups</span>
                </button>
                {right3dPreset && onOpenInLab && (
                  <button
                    type="button"
                    onClick={() => onOpenInLab(right3dPreset)}
                    className="h-8 px-2.5 rounded-lg bg-[var(--accent-soft)] text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                    style={{ color: 'var(--accent-secondary)' }}
                  >
                    <span>3D View</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <FischerDiagramSvg
              center={rightCenter}
              evaluation={rightEval}
              projectionMode={projectionMode}
              showCip={showCip}
              isMeso={activePreset.rightIsMeso}
              sideLabel="Right Isomer B"
            />

            {/* Custom Chiral Centre Group Editor (Isomer B) */}
            {editingSide === 'right' && (
              <div
                data-testid="right-group-editor"
                className="p-3 rounded-xl bg-[var(--bg-surface-muted)]/90 border border-[var(--border-hairline)] space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    Assign Custom Substituents (Isomer B)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setRightCenter((c) => ({ ...c, bottom: c.top }));
                      setOpNotice('Duplicated Top group onto Bottom bond — Isomer B is now Achiral!');
                      triggerSensoryFeedback('stereoFlip');
                    }}
                    className="text-[11px] font-semibold text-amber-600 dark:text-[#FBBF24] hover:underline cursor-pointer"
                  >
                    Make Achiral Demo
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      ['top', 'Top (Dash)'],
                      ['bottom', 'Bottom (Dash)'],
                      ['left', 'Left (Wedge)'],
                      ['right', 'Right (Wedge)'],
                    ] as const
                  ).map(([slot, slotLbl]) => (
                    <label key={slot} className="block space-y-1">
                      <span className="text-[11px] text-[var(--text-muted)] block">{slotLbl}</span>
                      <select
                        aria-label={`Isomer B ${slotLbl} substituent`}
                        value={
                          FISCHER_SUBSTITUENT_PALETTE.find(
                            (p) =>
                              p.id === rightCenter[slot].id ||
                              p.formula.replace(/^[-–—]/, '') ===
                                rightCenter[slot].formula.replace(/^[-–—]/, ''),
                          )?.id ?? ''
                        }
                        onChange={(e) => handleSlotChange('right', slot, e.target.value)}
                        className="w-full h-8 px-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs font-mono-tabular text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-secondary)]"
                      >
                        <option value="" disabled>
                          {rightCenter[slot].formula} (Preset)
                        </option>
                        {FISCHER_SUBSTITUENT_PALETTE.map((sub) => (
                          <option key={sub.id} value={sub.id}>
                            {sub.formula} — {sub.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* 3-System Configuration Readout */}
            <div className="grid grid-cols-3 divide-x divide-[var(--border-hairline)] rounded-xl bg-[var(--bg-surface-muted)]/75 border border-[var(--border-hairline)]">
              <div className="p-2.5 text-center">
                <p className="text-[11px] text-[var(--text-muted)]">CIP Absolute</p>
                <p
                  data-testid="right-rs-value"
                  className={`font-mono-tabular text-lg font-bold ${
                    !rightEval.isChiral ? 'text-amber-600 dark:text-[#FBBF24]' : ''
                  }`}
                  style={rightEval.isChiral ? { color: 'var(--accent-secondary)' } : undefined}
                >
                  {rightEval.isChiral ? `(${rightEval.rsConfig})` : 'Achiral'}
                </p>
              </div>
              <div className="p-2.5 text-center">
                <p className="text-[11px] text-[var(--text-muted)]">Fischer D/L</p>
                <p
                  data-testid="right-dl-value"
                  className="font-mono-tabular text-lg font-bold text-[var(--text-primary)]"
                >
                  {rightEval.dlConfig}
                </p>
              </div>
              <div className="p-2.5 text-center">
                <p className="text-[11px] text-[var(--text-muted)]">Optical [α]</p>
                <p
                  data-testid="right-alpha-value"
                  className="font-mono-tabular text-sm sm:text-base font-bold text-emerald-600 dark:text-[#34D399] pt-0.5"
                >
                  {!rightEval.isChiral
                    ? '0.0° (0)'
                    : `${formatSignedDeg(pairComparison.rightEffectiveAlpha)} ${pairComparison.rightOpticalSign}`}
                </p>
              </div>
            </div>

            <div className="space-y-1 text-xs text-[var(--text-secondary)]">
              <p>{rightEval.cipRuleNote}</p>
              <p className="text-[var(--text-muted)]">{rightEval.dlRuleNote}</p>
            </div>

            {/* Interactive Swap & Canonical Fischer Operation Controls (Right Isomer) */}
            <div className="space-y-2 pt-2 border-t border-[var(--border-hairline)]">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  data-testid="right-swap-lr-btn"
                  onClick={() => {
                    setRightCenter((c) => swapFischerSlots(c, 'left', 'right'));
                    setOpNotice('Isomer B: Swapped Left ↔ Right (1 odd swap) — inverted R ↔ S.');
                    triggerSensoryFeedback('stereoFlip');
                  }}
                  className="h-8 px-2.5 rounded-lg bg-[var(--bg-surface-muted)] hover:border-[var(--accent-primary)] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
                  <span>Swap L ↔ R</span>
                </button>
                <button
                  type="button"
                  data-testid="right-swap-tr-btn"
                  onClick={() => {
                    setRightCenter((c) => swapFischerSlots(c, 'top', 'right'));
                    setOpNotice('Isomer B: Swapped Top ↔ Right (1 odd swap) — inverted R ↔ S.');
                    triggerSensoryFeedback('stereoFlip');
                  }}
                  className="h-8 px-2.5 rounded-lg bg-[var(--bg-surface-muted)] hover:border-[var(--accent-primary)] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Swap Top ↔ Right
                </button>
                <button
                  type="button"
                  onClick={() => setLeftFractionPct(0)}
                  className="ml-auto h-8 px-2.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer hover:underline"
                  style={{ color: 'var(--accent-secondary)' }}
                >
                  100% in Tube →
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  data-testid="right-rot-180-btn"
                  onClick={() => applyFischerOp('right', 'rot180')}
                  className="h-7 px-2 rounded-lg bg-transparent hover:bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>180° (Valid)</span>
                </button>
                <button
                  type="button"
                  data-testid="right-rot-90-btn"
                  onClick={() => applyFischerOp('right', 'rot90')}
                  className="h-7 px-2 rounded-lg bg-transparent hover:bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-[11px] font-medium text-amber-700 dark:text-[#FBBF24] flex items-center gap-1 cursor-pointer"
                >
                  <RotateCw className="w-3 h-3" />
                  <span>90° (Inverts!)</span>
                </button>
                <button
                  type="button"
                  data-testid="right-cycle3-btn"
                  onClick={() => applyFischerOp('right', 'cycle3')}
                  className="h-7 px-2 rounded-lg bg-transparent hover:bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  3-Group Cycle
                </button>
                <button
                  type="button"
                  data-testid="right-canonicalize-btn"
                  onClick={() => applyFischerOp('right', 'canonicalize')}
                  className="h-7 px-2 rounded-lg bg-transparent hover:bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-[11px] font-semibold cursor-pointer"
                  style={{ color: 'var(--accent-secondary)' }}
                >
                  ④ → Bottom
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: Interactive Optical Activity Polarimeter Simulation */}
      <section
        aria-label="Optical activity polarimeter simulation"
        data-testid="polarimeter-bench"
        className="ios-card p-4 sm:p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
              <Compass className="w-3.5 h-3.5" style={{ color: 'var(--accent-primary)' }} />
              <span>Biot&apos;s Law α_obs = [α]_mix · l · c · Malus&apos;s Law Analyzer</span>
            </div>
            <h2 className="font-editorial text-xl font-semibold text-[var(--text-primary)] mt-0.5">
              Optical Activity Polarimeter Simulation
            </h2>
          </div>
          <p
            data-testid="polarimeter-optical-label"
            className={`text-xs font-semibold font-mono-tabular ${
              polarimeter.opticalClass === 'dextrorotatory'
                ? 'text-emerald-700 dark:text-[#34D399]'
                : polarimeter.opticalClass === 'levorotatory'
                  ? 'text-sky-700 dark:text-[#38BDF8]'
                  : 'text-amber-700 dark:text-[#FBBF24]'
            }`}
          >
            {polarimeter.opticalLabel}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Left Stage: Live Optical Bench SVG (7 cols) */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-3">
            <div className="rounded-2xl bg-[#070B14] border border-white/10 p-3 sm:p-4 text-slate-100">
              <svg
                viewBox="0 0 680 236"
                role="img"
                aria-label={`Polarimeter optical bench showing observed rotation ${formatSignedDeg(polarimeter.observedRotationDeg, 2)}`}
                className="w-full h-56 sm:h-64 overflow-visible"
              >
                <defs>
                  <radialGradient id="sodiumLampGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#FDE047" stopOpacity="0.95" />
                    <stop offset="55%" stopColor="#F59E0B" stopOpacity="0.45" />
                    <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
                  </radialGradient>
                  <linearGradient id="sampleTubeGlass" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#94A3B8" stopOpacity="0.28" />
                    <stop offset="50%" stopColor={beamColor} stopOpacity={0.08 + concentrationGPerMl * 0.35} />
                    <stop offset="100%" stopColor="#94A3B8" stopOpacity="0.22" />
                  </linearGradient>
                  <clipPath id="eyepieceLeftHalf">
                    <rect x="572" y="84" width="42" height="84" />
                  </clipPath>
                  <clipPath id="eyepieceRightHalf">
                    <rect x="614" y="84" width="42" height="84" />
                  </clipPath>
                </defs>

                {/* Optical Axis Baseline */}
                <line
                  x1="56"
                  y1="126"
                  x2="545"
                  y2="126"
                  stroke="#94A3B8"
                  strokeOpacity="0.24"
                  strokeDasharray="4 4"
                />

                {/* 1. Sodium-D Light Source (589 nm) */}
                <g>
                  <circle cx="48" cy="126" r="34" fill="url(#sodiumLampGlow)" />
                  <circle cx="48" cy="126" r="14" fill="#FDE047" stroke="#F59E0B" strokeWidth="2" />
                  {/* Unpolarized multi-axis vectors */}
                  {[0, 45, 90, 135].map((deg) => {
                    const r = (deg * Math.PI) / 180;
                    return (
                      <line
                        key={deg}
                        x1={92 - Math.cos(r) * 14}
                        y1={126 - Math.sin(r) * 14}
                        x2={92 + Math.cos(r) * 14}
                        y2={126 + Math.sin(r) * 14}
                        stroke="#FBBF24"
                        strokeWidth="1.5"
                        strokeOpacity="0.8"
                      />
                    );
                  })}
                  <text x="48" y="182" textAnchor="middle" fontSize="10" fill="#E2E8F0" className="font-mono-tabular font-semibold">
                    Na-D Lamp
                  </text>
                  <text x="48" y="196" textAnchor="middle" fontSize="9" fill="#94A3B8" className="font-mono-tabular">
                    589 nm
                  </text>
                </g>

                {/* 2. Fixed Polarizer (0° vertical plane) */}
                <g>
                  <rect
                    x="130"
                    y="82"
                    width="14"
                    height="88"
                    rx="4"
                    fill="#1E293B"
                    stroke="#64748B"
                    strokeWidth="1.4"
                  />
                  <line x1="137" y1="90" x2="137" y2="162" stroke="#F8FAFC" strokeWidth="1.4" strokeDasharray="3 3" />
                  {/* Vertically polarized wave before tube */}
                  <line x1="172" y1="98" x2="172" y2="154" stroke="#FDE047" strokeWidth="2.2" />
                  <polygon points="172,94 168,102 176,102" fill="#FDE047" />
                  <polygon points="172,158 168,150 176,150" fill="#FDE047" />
                  <text x="137" y="188" textAnchor="middle" fontSize="10" fill="#E2E8F0" className="font-mono-tabular font-semibold">
                    Polarizer
                  </text>
                  <text x="137" y="202" textAnchor="middle" fontSize="9" fill="#94A3B8" className="font-mono-tabular">
                    0° Vertical
                  </text>
                </g>

                {/* 3. Chiral Sample Tube (length scales visually with l) */}
                <g>
                  <rect
                    x={tubeStartX}
                    y="92"
                    width={tubeVisualWidth}
                    height="68"
                    rx="12"
                    fill="url(#sampleTubeGlass)"
                    stroke="#64748B"
                    strokeWidth="1.5"
                  />
                  {/* Progressive polarization plane twist arrows inside tube */}
                  {[0.18, 0.5, 0.82].map((frac, idx) => {
                    const px = tubeStartX + frac * tubeVisualWidth;
                    const twistDeg = clampedBeamDeg * frac;
                    const rad = ((twistDeg - 90) * Math.PI) / 180;
                    const dx = Math.cos(rad) * 20;
                    const dy = Math.sin(rad) * 20;
                    return (
                      <g key={idx}>
                        <line
                          x1={px - dx}
                          y1={126 - dy}
                          x2={px + dx}
                          y2={126 + dy}
                          stroke={beamColor}
                          strokeWidth="2.2"
                          strokeOpacity={0.55 + frac * 0.45}
                          strokeLinecap="round"
                        />
                        <circle cx={px + dx} cy={126 + dy} r="2.5" fill={beamColor} />
                      </g>
                    );
                  })}
                  <text
                    x={tubeStartX + tubeVisualWidth / 2}
                    y="77"
                    textAnchor="middle"
                    fontSize="11.5"
                    fill="#E2E8F0"
                    className="font-sans font-semibold"
                  >
                    Sample Tube · l = {pathLengthDm.toFixed(1)} dm · c = {concentrationGPerMl.toFixed(2)} g/mL
                  </text>
                  <text
                    x={tubeStartX + tubeVisualWidth / 2}
                    y="184"
                    textAnchor="middle"
                    fontSize="11.5"
                    fill={beamColor}
                    className="font-sans font-bold"
                  >
                    Twist α_obs = {formatSignedDeg(polarimeter.observedRotationDeg, 2)}
                  </text>
                </g>

                {/* Emergent beam bridge to Analyzer Dial */}
                <line
                  x1={tubeEndX + 4}
                  y1="126"
                  x2="466"
                  y2="126"
                  stroke={beamColor}
                  strokeWidth="2.2"
                  strokeOpacity="0.85"
                />

                {/* 4. Rotatable Analyzer Protractor Dial */}
                <g>
                  <circle
                    cx="512"
                    cy="126"
                    r="42"
                    fill="#0F172A"
                    stroke={polarimeter.isAnalyzerMatched ? '#34D399' : '#475569'}
                    strokeWidth={polarimeter.isAnalyzerMatched ? '2.4' : '1.6'}
                  />
                  {/* Degree tick marks */}
                  {[-60, -30, 0, 30, 60].map((deg) => {
                    const rad = ((deg - 90) * Math.PI) / 180;
                    const x1 = 512 + Math.cos(rad) * 35;
                    const y1 = 126 + Math.sin(rad) * 35;
                    const x2 = 512 + Math.cos(rad) * 42;
                    const y2 = 126 + Math.sin(rad) * 42;
                    return (
                      <line
                        key={deg}
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke={deg === 0 ? '#E2E8F0' : '#64748B'}
                        strokeWidth={deg === 0 ? '1.8' : '1.1'}
                      />
                    );
                  })}
                  {/* Reference 0° vertical dashed */}
                  <line x1="512" y1="88" x2="512" y2="164" stroke="#64748B" strokeOpacity="0.4" strokeDasharray="2 3" />

                  {/* True Emergent Beam Vector (α_obs) */}
                  {(() => {
                    const rad = ((clampedBeamDeg - 90) * Math.PI) / 180;
                    const dx = Math.cos(rad) * 32;
                    const dy = Math.sin(rad) * 32;
                    return (
                      <line
                        x1={512 - dx}
                        y1={126 - dy}
                        x2={512 + dx}
                        y2={126 + dy}
                        stroke={beamColor}
                        strokeWidth="2.8"
                        strokeLinecap="round"
                      />
                    );
                  })()}

                  {/* User-Rotated Analyzer Axis (θ) */}
                  {(() => {
                    const rad = ((clampedAnalyzerVisualDeg - 90) * Math.PI) / 180;
                    const dx = Math.cos(rad) * 38;
                    const dy = Math.sin(rad) * 38;
                    return (
                      <g>
                        <line
                          x1={512 - dx}
                          y1={126 - dy}
                          x2={512 + dx}
                          y2={126 + dy}
                          stroke="#F8FAFC"
                          strokeWidth="1.6"
                          strokeDasharray="4 3"
                        />
                        <circle cx={512 + dx} cy={126 + dy} r="3.5" fill="#F8FAFC" />
                      </g>
                    );
                  })()}

                  <text x="512" y="186" textAnchor="middle" fontSize="10" fill="#E2E8F0" className="font-mono-tabular font-semibold">
                    Analyzer Dial
                  </text>
                  <text x="512" y="200" textAnchor="middle" fontSize="9.5" fill="#94A3B8" className="font-mono-tabular">
                    θ = {formatSignedDeg(analyzerAngleDeg, 1)}
                  </text>
                </g>

                {/* 5. Half-Shade Split-Field Eyepiece View (Malus's Law) */}
                <g>
                  <circle
                    cx="614"
                    cy="126"
                    r="36"
                    fill="#F59E0B"
                    fillOpacity={polarimeter.leftHalfShadeBrightness}
                    clipPath="url(#eyepieceLeftHalf)"
                  />
                  <circle
                    cx="614"
                    cy="126"
                    r="36"
                    fill="#F59E0B"
                    fillOpacity={polarimeter.rightHalfShadeBrightness}
                    clipPath="url(#eyepieceRightHalf)"
                  />
                  <line x1="614" y1="90" x2="614" y2="162" stroke="#070B14" strokeWidth="1.2" strokeOpacity="0.65" />
                  <circle
                    cx="614"
                    cy="126"
                    r="36"
                    fill="none"
                    stroke={polarimeter.isAnalyzerMatched ? '#34D399' : '#64748B'}
                    strokeWidth="2.2"
                  />
                  <text x="614" y="186" textAnchor="middle" fontSize="10" fill="#E2E8F0" className="font-mono-tabular font-semibold">
                    Eyepiece
                  </text>
                  <text
                    x="614"
                    y="200"
                    textAnchor="middle"
                    fontSize="9.5"
                    fill={polarimeter.isAnalyzerMatched ? '#34D399' : '#FBBF24'}
                    className="font-mono-tabular font-bold"
                  >
                    {polarimeter.isAnalyzerMatched ? '● Matched' : `Δ ${polarimeter.alignmentErrorDeg.toFixed(1)}°`}
                  </text>
                </g>
              </svg>
            </div>

            {/* 4 Precision Tabular Telemetry Readouts */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="p-3 rounded-xl bg-[var(--bg-surface-muted)]/75 border border-[var(--border-hairline)]">
                <p className="text-[11px] text-[var(--text-muted)]">Observed α_obs</p>
                <p
                  data-testid="polarimeter-observed-alpha"
                  className="font-mono-tabular text-lg font-bold mt-0.5"
                  style={{ color: beamColor }}
                >
                  {formatSignedDeg(polarimeter.observedRotationDeg, 2)}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[var(--bg-surface-muted)]/75 border border-[var(--border-hairline)]">
                <p className="text-[11px] text-[var(--text-muted)]">Mixture [α]_mix</p>
                <p className="font-mono-tabular text-lg font-bold text-[var(--text-primary)] mt-0.5">
                  {formatSignedDeg(polarimeter.mixtureSpecificRotation, 1)}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[var(--bg-surface-muted)]/75 border border-[var(--border-hairline)]">
                <p className="text-[11px] text-[var(--text-muted)]">Enantiomeric % ee</p>
                <p
                  data-testid="polarimeter-ee-value"
                  className="font-mono-tabular text-lg font-bold text-[var(--text-primary)] mt-0.5"
                >
                  {polarimeter.enantiomericExcessPct !== null
                    ? `${polarimeter.enantiomericExcessPct.toFixed(1)}%`
                    : 'N/A'}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[var(--bg-surface-muted)]/75 border border-[var(--border-hairline)]">
                <p className="text-[11px] text-[var(--text-muted)]">Analyzer I / I₀</p>
                <p
                  data-testid="polarimeter-match-status"
                  className="font-mono-tabular text-sm font-bold text-[var(--text-primary)] mt-1"
                >
                  {Math.round(polarimeter.analyzerIntensity * 100)}% ·{' '}
                  <span
                    className={
                      polarimeter.isAnalyzerMatched
                        ? 'text-emerald-500 dark:text-[#34D399]'
                        : 'text-amber-500 dark:text-amber-400'
                    }
                  >
                    {polarimeter.isAnalyzerMatched ? 'Matched' : 'Rotate θ'}
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* Right Deck: Mixture, Path Length, Concentration & Analyzer Controls (5 cols) */}
          <div className="lg:col-span-5 rounded-2xl bg-[var(--bg-surface-muted)]/55 border border-[var(--border-hairline)] p-4 sm:p-5 flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                  <SlidersHorizontal className="w-3.5 h-3.5" style={{ color: 'var(--accent-primary)' }} />
                  <span>Sample &amp; Analyzer Controls</span>
                </div>
                <button
                  type="button"
                  data-testid="auto-align-analyzer-btn"
                  onClick={handleAutoAlignAnalyzer}
                  className="studio-btn-primary h-8 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Target className="w-3.5 h-3.5 shrink-0" />
                  <span>Auto-Align θ</span>
                </button>
              </div>

              {/* 1. Mixture Ratio A vs B Slider */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs gap-2">
                  <label htmlFor="pol-mixture-slider" className="font-medium text-[var(--text-secondary)]">
                    Mixture Composition (A : B)
                  </label>
                  <span className="font-mono-tabular font-bold text-[var(--text-primary)]">
                    {leftFractionPct}% : {100 - leftFractionPct}%
                  </span>
                </div>
                <input
                  id="pol-mixture-slider"
                  data-testid="polarimeter-mixture-slider"
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={leftFractionPct}
                  onChange={(e) => setLeftFractionPct(Number(e.target.value))}
                  className="w-full accent-[var(--accent-primary)]"
                />
                <div className="grid grid-cols-4 gap-1.5">
                  {(
                    [
                      [100, 'Pure A'],
                      [75, '75 : 25'],
                      [50, '50:50 (±)'],
                      [0, 'Pure B'],
                    ] as const
                  ).map(([pct, label]) => (
                    <button
                      key={pct}
                      type="button"
                      data-testid={`mixture-preset-${pct}`}
                      onClick={() => setLeftFractionPct(pct)}
                      className={`h-7 px-2 rounded-lg border text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                        leftFractionPct === pct
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 2. Path Length l (dm) */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="pol-length-slider" className="font-medium text-[var(--text-secondary)]">
                    Tube Path Length l (dm)
                  </label>
                  <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                    {pathLengthDm.toFixed(1)} dm ({Math.round(pathLengthDm * 10)} cm)
                  </span>
                </div>
                <input
                  id="pol-length-slider"
                  data-testid="polarimeter-length-slider"
                  type="range"
                  min={0.5}
                  max={3.0}
                  step={0.1}
                  value={pathLengthDm}
                  onChange={(e) => setPathLengthDm(Number(e.target.value))}
                  className="w-full accent-[var(--accent-primary)]"
                />
              </div>

              {/* 3. Concentration c (g/mL) */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="pol-conc-slider" className="font-medium text-[var(--text-secondary)]">
                    Concentration c (g/mL)
                  </label>
                  <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                    {concentrationGPerMl.toFixed(2)} g/mL
                  </span>
                </div>
                <input
                  id="pol-conc-slider"
                  data-testid="polarimeter-conc-slider"
                  type="range"
                  min={0.05}
                  max={0.5}
                  step={0.01}
                  value={concentrationGPerMl}
                  onChange={(e) => setConcentrationGPerMl(Number(e.target.value))}
                  className="w-full accent-[var(--accent-primary)]"
                />
              </div>

              {/* 4. Manual Analyzer Rotation θ */}
              <div className="space-y-1 pt-2 border-t border-[var(--border-hairline)]">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="pol-analyzer-slider" className="font-medium text-[var(--text-secondary)]">
                    Manual Analyzer Eyepiece θ
                  </label>
                  <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                    {formatSignedDeg(analyzerAngleDeg, 1)}
                  </span>
                </div>
                <input
                  id="pol-analyzer-slider"
                  data-testid="polarimeter-analyzer-slider"
                  type="range"
                  min={-60}
                  max={60}
                  step={0.5}
                  value={analyzerAngleDeg}
                  onChange={(e) => setAnalyzerAngleDeg(Number(e.target.value))}
                  className="w-full accent-[var(--accent-secondary)]"
                />
              </div>
            </div>

            <p className="text-[11px] text-[var(--text-muted)] leading-relaxed pt-2 border-t border-[var(--border-hairline)]">
              Rotate the analyzer dial θ until both halves of the split-field eyepiece match evenly (Malus&apos;s Law maximum), or tap <strong className="text-[var(--text-secondary)]">Auto-Align θ</strong> to lock onto α_obs.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
