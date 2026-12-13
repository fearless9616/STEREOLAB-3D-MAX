import React, { useId, useMemo, useState } from 'react';
import { Orbit, RotateCcw, Sparkles } from 'lucide-react';
import {
  getMechanismStepVisual,
  type CurvedPushArrow,
  type OrbitalLobeVisual,
  type VisualAtomNode,
  type VisualBond,
} from '../chemistry/mechanismVisuals';
import { triggerSensoryFeedback } from '../services/sensoryFeedback';

export interface MechanismArrowStageProps {
  cardId: string;
  stepIndex: number;
  stepTitle: string;
  isRds?: boolean;
}

type OrbitalSpotlight = 'all' | 'homo' | 'lumo' | 'overlap';
type AnimSpeed = 0.75 | 1 | 1.5;

const SPEED_OPTIONS: AnimSpeed[] = [0.75, 1, 1.5];

const ARROW_TONE_COLOR: Record<CurvedPushArrow['tone'], string> = {
  primary: '#0EA5E9',
  secondary: '#8B5CF6',
  amber: '#F59E0B',
};

const ROLE_STROKE_COLOR: Record<VisualAtomNode['role'], string> = {
  nucleophile: '#0EA5E9',
  electrophile: '#8B5CF6',
  leaving: '#F43F5E',
  catalyst: '#F59E0B',
  product: '#10B981',
  substrate: 'var(--border-strong)',
};

const ROLE_ACCENT_TEXT: Record<VisualAtomNode['role'], string> = {
  nucleophile: '#0284C7',
  electrophile: '#7C3AED',
  leaving: '#E11D48',
  catalyst: '#D97706',
  product: '#059669',
  substrate: 'var(--text-primary)',
};

const PHASE_SYMBOL: Record<OrbitalLobeVisual['phase'], string> = {
  positive: '+',
  negative: '−',
  empty: '∅',
  radical: '•',
};

const PHASE_STROKE: Record<OrbitalLobeVisual['phase'], string> = {
  positive: '#38BDF8',
  negative: '#818CF8',
  empty: '#F59E0B',
  radical: '#FB7185',
};

/**
 * Computes the midpoint (t = 0.5) and subtle normal offset for a quadratic Bezier path
 * of the form `M x0 y0 Q cx cy x1 y1` so arrow captions float cleanly beside the curve.
 */
function computeBezierLabelPoint(pathD: string): { x: number; y: number } | null {
  const match = pathD.match(
    /M\s*(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+Q\s*(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/i
  );
  if (!match) return null;
  const x0 = Number(match[1]);
  const y0 = Number(match[2]);
  const cx = Number(match[3]);
  const cy = Number(match[4]);
  const x1 = Number(match[5]);
  const y1 = Number(match[6]);

  const mx = 0.25 * x0 + 0.5 * cx + 0.25 * x1;
  const my = 0.25 * y0 + 0.5 * cy + 0.25 * y1;

  // Nudge slightly toward the control point so label sits outside the chord
  const dx = cx - (x0 + x1) / 2;
  const dy = cy - (y0 + y1) / 2;
  const dist = Math.hypot(dx, dy) || 1;
  const offset = 11;

  const lx = Math.max(46, Math.min(474, mx + (dx / dist) * offset));
  const ly = Math.max(16, Math.min(212, my + (dy / dist) * offset));
  return { x: lx, y: ly };
}

/**
 * Renders single, double, or triple bonds with clean parallel offsets and state styling.
 */
function renderBondSegments(bond: VisualBond, idx: number) {
  const dx = bond.toX - bond.fromX;
  const dy = bond.toY - bond.fromY;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  const offsets =
    bond.order === 3 ? [-4.2, 0, 4.2] : bond.order === 2 ? [-2.7, 2.7] : [0];

  const stroke =
    bond.state === 'forming'
      ? '#10B981'
      : bond.state === 'breaking'
        ? '#F43F5E'
        : bond.state === 'partial'
          ? '#6366F1'
          : 'var(--text-secondary)';

  const dashArray =
    bond.state === 'forming'
      ? '5 4'
      : bond.state === 'breaking'
        ? '4 4'
        : bond.state === 'partial'
          ? '2.5 3.5'
          : undefined;

  const strokeWidth = bond.state === 'solid' ? 2.1 : 2.2;
  const opacity = bond.state === 'solid' ? 0.8 : 0.92;

  return (
    <g key={`bond-${idx}`}>
      {offsets.map((off, lineIdx) => (
        <line
          key={lineIdx}
          x1={bond.fromX + nx * off}
          y1={bond.fromY + ny * off}
          x2={bond.toX + nx * off}
          y2={bond.toY + ny * off}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeDasharray={dashArray}
          strokeLinecap="round"
          opacity={opacity}
          className={bond.state === 'forming' ? 'mech-bond-forming' : undefined}
        />
      ))}
    </g>
  );
}

export const MechanismArrowStage: React.FC<MechanismArrowStageProps> = ({
  cardId,
  stepIndex,
  stepTitle,
  isRds = false,
}) => {
  const uid = useId().replace(/:/g, '');
  const [showOrbitals, setShowOrbitals] = useState(true);
  const [spotlight, setSpotlight] = useState<OrbitalSpotlight>('all');
  const [speed, setSpeed] = useState<AnimSpeed>(1);
  const [replayTick, setReplayTick] = useState(0);

  const visual = useMemo(
    () => getMechanismStepVisual(cardId, stepIndex),
    [cardId, stepIndex]
  );

  const animKey = `${cardId}-${stepIndex}-${replayTick}-${speed}`;
  const isRadicalMode = visual.electronMode.startsWith('1e');

  const handleReplay = () => {
    setReplayTick((t) => t + 1);
    triggerSensoryFeedback('stereoFlip');
  };

  const handleToggleOrbitals = () => {
    setShowOrbitals((prev) => {
      const next = !prev;
      if (!next) setSpotlight('all');
      return next;
    });
    triggerSensoryFeedback('quizSelect');
  };

  const handleToggleSpotlight = (target: Exclude<OrbitalSpotlight, 'all'>) => {
    setShowOrbitals(true);
    setSpotlight((prev) => (prev === target ? 'all' : target));
    triggerSensoryFeedback('quizSelect');
  };

  const drawDurationSec = Number((0.92 / speed).toFixed(2));
  const pulseDurationSec = Number((1.75 / speed).toFixed(2));

  return (
    <div
      data-testid="mechanism-arrow-stage"
      data-electron-mode={isRadicalMode ? 'radical' : 'heterolytic'}
      className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface-muted)]/60 overflow-hidden"
    >
      {/* Compact Stage Header Bar */}
      <div className="px-3 py-2 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/85 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0 text-[11px]">
          <span
            data-testid="mech-electron-mode-badge"
            className={`font-mono-tabular font-semibold inline-flex items-center gap-1 ${
              isRadicalMode
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-sky-700 dark:text-[#38BDF8]'
            }`}
          >
            <Sparkles className="w-3 h-3 shrink-0" />
            <span>{visual.electronMode}</span>
          </span>
          <span className="text-[var(--text-muted)]" aria-hidden="true">
            ·
          </span>
          <span
            data-testid="mech-geometry-badge"
            className="font-medium text-[var(--text-secondary)] truncate"
          >
            {visual.geometryBadge}
          </span>
        </div>

        {/* Interactive Stage Controls */}
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          <button
            type="button"
            data-testid="mech-orbitals-toggle"
            aria-pressed={showOrbitals}
            onClick={handleToggleOrbitals}
            className={`h-7 px-2 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer ${
              showOrbitals
                ? 'bg-sky-500/12 border-sky-500/45 text-sky-700 dark:text-[#38BDF8]'
                : 'bg-transparent border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Orbit className="w-3 h-3 shrink-0" />
            <span>Orbitals: {showOrbitals ? 'On' : 'Off'}</span>
          </button>

          <div
            className="inline-flex items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] p-0.5 shrink-0"
            role="group"
            aria-label="Animation speed"
          >
            {SPEED_OPTIONS.map((opt) => {
              const active = speed === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  data-testid={`mech-speed-${opt}`}
                  onClick={() => setSpeed(opt)}
                  className={`h-6 px-1.5 rounded-md font-mono-tabular text-[10px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {opt}×
                </button>
              );
            })}
          </div>

          <button
            type="button"
            data-testid="mech-replay-arrows-btn"
            onClick={handleReplay}
            className="h-7 px-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--accent-primary)] text-[11px] font-semibold text-[var(--text-primary)] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3 h-3 shrink-0" />
            <span>Replay</span>
          </button>
        </div>
      </div>

      {/* Main Interactive Curved-Arrow & Orbital Overlap SVG Viewport */}
      <div className="relative px-2 py-2 bg-[var(--bg-surface)]">
        <svg
          data-testid="mech-arrow-svg"
          viewBox={`0 0 ${visual.viewBoxWidth} ${visual.viewBoxHeight}`}
          className="w-full h-auto max-h-[250px] block select-none"
          role="img"
          aria-label={`Animated curved electron-pushing arrows and orbital overlap diagram for ${stepTitle}`}
        >
          <defs>
            {/* Subtle architectural drafting grid */}
            <pattern
              id={`${uid}-grid`}
              width="26"
              height="26"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 26 0 L 0 0 0 26"
                fill="none"
                stroke="var(--border-hairline)"
                strokeWidth="0.65"
                opacity="0.55"
              />
            </pattern>

            {/* Orbital lobe phase gradients */}
            <radialGradient id={`${uid}-lobe-positive`} cx="45%" cy="40%" r="65%">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.46" />
              <stop offset="70%" stopColor="#0EA5E9" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#0284C7" stopOpacity="0.06" />
            </radialGradient>

            <radialGradient id={`${uid}-lobe-negative`} cx="45%" cy="40%" r="65%">
              <stop offset="0%" stopColor="#818CF8" stopOpacity="0.46" />
              <stop offset="70%" stopColor="#6366F1" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#4F46E5" stopOpacity="0.06" />
            </radialGradient>

            <radialGradient id={`${uid}-lobe-empty`} cx="50%" cy="50%" r="65%">
              <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.24" />
              <stop offset="75%" stopColor="#F59E0B" stopOpacity="0.1" />
              <stop offset="100%" stopColor="#D97706" stopOpacity="0.03" />
            </radialGradient>

            <radialGradient id={`${uid}-lobe-radical`} cx="50%" cy="50%" r="65%">
              <stop offset="0%" stopColor="#FB7185" stopOpacity="0.46" />
              <stop offset="70%" stopColor="#F43F5E" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#E11D48" stopOpacity="0.05" />
            </radialGradient>

            {/* Constructive overlap zone halo */}
            <radialGradient id={`${uid}-overlap-halo`} cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#10B981" stopOpacity="0.42" />
              <stop offset="58%" stopColor="#10B981" stopOpacity="0.15" />
              <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
            </radialGradient>

            {/* Arrowhead markers: full 2e- double-barb & single-barb 1e- fishhook */}
            {(['primary', 'secondary', 'amber'] as const).map((tone) => {
              const fill = ARROW_TONE_COLOR[tone];
              return (
                <React.Fragment key={tone}>
                  <marker
                    id={`${uid}-full-${tone}`}
                    viewBox="0 0 12 12"
                    refX="9.5"
                    refY="6"
                    markerWidth="7.5"
                    markerHeight="7.5"
                    orient="auto"
                  >
                    <path d="M 1 1.5 L 10.5 6 L 1 10.5 L 3.4 6 Z" fill={fill} />
                  </marker>
                  <marker
                    id={`${uid}-fishhook-${tone}`}
                    viewBox="0 0 12 12"
                    refX="9.5"
                    refY="6"
                    markerWidth="8.5"
                    markerHeight="8.5"
                    orient="auto"
                  >
                    <path
                      d="M 1 6 L 10.5 6 L 3.8 1.4"
                      fill="none"
                      stroke={fill}
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </marker>
                </React.Fragment>
              );
            })}
          </defs>

          {/* Subtle blueprint background */}
          <rect
            x="0"
            y="0"
            width={visual.viewBoxWidth}
            height={visual.viewBoxHeight}
            rx="10"
            fill={`url(#${uid}-grid)`}
          />

          {/* Subtle RDS corner stamp inside canvas when step is rate-determining */}
          {isRds && (
            <g transform="translate(10, 10)">
              <rect
                x="0"
                y="0"
                width="96"
                height="20"
                rx="6"
                fill="rgba(245, 158, 11, 0.14)"
                stroke="rgba(217, 119, 6, 0.45)"
                strokeWidth="1"
              />
              <text
                x="48"
                y="13.5"
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="700"
                fill="#D97706"
                className="font-mono-tabular"
              >
                ◆ RDS Transition
              </text>
            </g>
          )}

          {/* LAYER 1: Orbital Lobes & Constructive HOMO-LUMO Overlap Highlights */}
          {showOrbitals && (
            <g data-testid="mech-orbital-layer">
              {/* Orbital Lobes */}
              {visual.orbitals.map((orb) => {
                const isEmphasized =
                  spotlight === 'all' ||
                  spotlight === orb.kind ||
                  (spotlight === 'overlap' && orb.kind === 'overlap');
                const lobeOpacity = isEmphasized ? 1 : 0.22;
                const strokeColor = PHASE_STROKE[orb.phase];
                const isEmpty = orb.phase === 'empty';

                return (
                  <g
                    key={orb.id}
                    opacity={lobeOpacity}
                    style={{ transition: 'opacity 200ms ease' }}
                  >
                    <g transform={`translate(${orb.cx}, ${orb.cy}) rotate(${orb.angleDeg})`}>
                      <ellipse
                        cx="0"
                        cy="0"
                        rx={orb.rx}
                        ry={orb.ry}
                        fill={`url(#${uid}-lobe-${orb.phase})`}
                        stroke={strokeColor}
                        strokeWidth={isEmpty ? 1.4 : 1.25}
                        strokeDasharray={isEmpty ? '4 3' : undefined}
                        opacity={0.95}
                      />
                      <text
                        x="0"
                        y="3.5"
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="700"
                        fill={strokeColor}
                        opacity="0.88"
                        className="font-mono-tabular"
                      >
                        {PHASE_SYMBOL[orb.phase]}
                      </text>
                    </g>
                  </g>
                );
              })}

              {/* Constructive Overlap Highlight Zones */}
              {visual.overlapZones.map((zone, zIdx) => {
                const isEmphasized = spotlight === 'all' || spotlight === 'overlap';
                const labelY = zone.cy + zone.r + 12 > visual.viewBoxHeight - 6
                  ? zone.cy - zone.r - 6
                  : zone.cy + zone.r + 12;

                return (
                  <g
                    key={`zone-${zIdx}`}
                    data-testid="mech-overlap-zone"
                    opacity={isEmphasized ? 1 : 0.25}
                    style={{ transition: 'opacity 200ms ease' }}
                  >
                    <circle
                      cx={zone.cx}
                      cy={zone.cy}
                      r={zone.r + 8}
                      fill={`url(#${uid}-overlap-halo)`}
                      className="mech-overlap-pulse"
                    />
                    <circle
                      cx={zone.cx}
                      cy={zone.cy}
                      r={zone.r}
                      fill="none"
                      stroke="#10B981"
                      strokeWidth="1.5"
                      strokeDasharray="3.5 3"
                      opacity="0.88"
                    />
                    <rect
                      x={Math.max(8, Math.min(visual.viewBoxWidth - 132, zone.cx - 62))}
                      y={labelY - 10}
                      width="124"
                      height="15"
                      rx="4"
                      fill="var(--bg-surface)"
                      stroke="rgba(16, 185, 129, 0.45)"
                      strokeWidth="0.9"
                      opacity="0.94"
                    />
                    <text
                      x={Math.max(70, Math.min(visual.viewBoxWidth - 70, zone.cx))}
                      y={labelY + 0.5}
                      textAnchor="middle"
                      fontSize="8.5"
                      fontWeight="600"
                      fill="#10B981"
                      className="font-mono-tabular"
                    >
                      {zone.label}
                    </text>
                  </g>
                );
              })}
            </g>
          )}

          {/* LAYER 2: Bonds (solid, forming, breaking, partial TS) */}
          <g data-testid="mech-bonds-layer">
            {visual.bonds.map((bond, idx) => renderBondSegments(bond, idx))}
          </g>

          {/* LAYER 3: Atoms & Functional Groups */}
          <g data-testid="mech-atoms-layer">
            {visual.atoms.map((atom) => {
              const charWidth = 7.1;
              const boxWidth = Math.max(40, Math.min(116, atom.label.length * charWidth + 18));
              const boxHeight = atom.sublabel ? 34 : 28;
              const rx = atom.x - boxWidth / 2;
              const ry = atom.y - boxHeight / 2;
              const borderColor = ROLE_STROKE_COLOR[atom.role];
              const textColor = ROLE_ACCENT_TEXT[atom.role];

              return (
                <g key={atom.id}>
                  <rect
                    x={rx}
                    y={ry}
                    width={boxWidth}
                    height={boxHeight}
                    rx="8"
                    fill="var(--bg-surface)"
                    stroke={borderColor}
                    strokeWidth={atom.role === 'substrate' ? 1.35 : 1.7}
                  />
                  <text
                    x={atom.x}
                    y={atom.sublabel ? atom.y - 1.5 : atom.y + 4}
                    textAnchor="middle"
                    fontSize={atom.label.length > 9 ? '10' : '11.5'}
                    fontWeight="700"
                    fill={textColor}
                    className="font-mono-tabular"
                  >
                    {atom.label}
                  </text>
                  {atom.sublabel && (
                    <text
                      x={atom.x}
                      y={atom.y + 10.5}
                      textAnchor="middle"
                      fontSize="8.5"
                      fontWeight="500"
                      fill="var(--text-muted)"
                    >
                      {atom.sublabel}
                    </text>
                  )}
                  {atom.charge && (
                    <g transform={`translate(${rx + boxWidth - 2}, ${ry - 2})`}>
                      <rect
                        x="-10"
                        y="-7"
                        width="20"
                        height="14"
                        rx="5"
                        fill="var(--bg-surface)"
                        stroke={borderColor}
                        strokeWidth="1"
                      />
                      <text
                        x="0"
                        y="3"
                        textAnchor="middle"
                        fontSize="8.5"
                        fontWeight="700"
                        fill={borderColor}
                        className="font-mono-tabular"
                      >
                        {atom.charge}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </g>

          {/* LAYER 4: Animated Curved Electron-Pushing Arrows + Traveling Electron Pulses */}
          <g key={animKey} data-testid="mech-arrows-layer">
            {visual.arrows.map((arrow) => {
              const color = ARROW_TONE_COLOR[arrow.tone];
              const delaySec = Number(((arrow.delayMs / 1000) / speed).toFixed(2));
              const labelPos = computeBezierLabelPoint(arrow.pathD);
              const markerUrl = `url(#${uid}-${arrow.style}-${arrow.tone})`;

              return (
                <g
                  key={arrow.id}
                  data-testid={`mech-curved-arrow-${arrow.id}`}
                  data-arrow-style={arrow.style}
                >
                  {/* Soft luminous halo beneath the curved arrow */}
                  <path
                    d={arrow.pathD}
                    fill="none"
                    stroke={color}
                    strokeWidth="6"
                    strokeLinecap="round"
                    opacity="0.14"
                    pathLength={100}
                    className="mech-arrow-draw"
                    style={{
                      animationDuration: `${drawDurationSec}s`,
                      animationDelay: `${delaySec}s`,
                    }}
                  />

                  {/* Primary crisp animated curved arrow with 2e- full or 1e- fishhook tip */}
                  <path
                    d={arrow.pathD}
                    fill="none"
                    stroke={color}
                    strokeWidth="2.35"
                    strokeLinecap="round"
                    markerEnd={markerUrl}
                    pathLength={100}
                    className="mech-arrow-draw"
                    style={{
                      animationDuration: `${drawDurationSec}s`,
                      animationDelay: `${delaySec}s`,
                    }}
                  />

                  {/* Animated electron pulse(s) traveling along the curved trajectory */}
                  <circle r="3.4" fill={color} opacity="0.95">
                    <animateMotion
                      dur={`${pulseDurationSec}s`}
                      begin={`${delaySec + 0.15}s`}
                      repeatCount="indefinite"
                      path={arrow.pathD}
                    />
                  </circle>
                  {arrow.style === 'full' && (
                    <circle r="2.7" fill="#FFFFFF" stroke={color} strokeWidth="1.2" opacity="0.95">
                      <animateMotion
                        dur={`${pulseDurationSec}s`}
                        begin={`${Number((delaySec + 0.28 / speed).toFixed(2))}s`}
                        repeatCount="indefinite"
                        path={arrow.pathD}
                      />
                    </circle>
                  )}

                  {/* Concise curve caption pill */}
                  {labelPos && arrow.label && (
                    <g transform={`translate(${labelPos.x}, ${labelPos.y})`}>
                      <rect
                        x={-(Math.min(72, arrow.label.length * 3.1 + 10))}
                        y="-8"
                        width={Math.min(144, arrow.label.length * 6.2 + 20)}
                        height="15"
                        rx="4"
                        fill="var(--bg-surface)"
                        stroke={color}
                        strokeWidth="0.85"
                        opacity="0.94"
                      />
                      <text
                        x="0"
                        y="2.5"
                        textAnchor="middle"
                        fontSize="8.5"
                        fontWeight="700"
                        fill={color}
                        className="font-mono-tabular"
                      >
                        {arrow.label}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      {/* Bottom Interactive Orbital Overlap Legend & Summary */}
      <div className="px-3 py-2.5 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]/85 space-y-2">
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <button
            type="button"
            data-testid="mech-spotlight-homo"
            aria-pressed={showOrbitals && spotlight === 'homo'}
            onClick={() => handleToggleSpotlight('homo')}
            className={`px-2 py-1 rounded-md border inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              showOrbitals && spotlight === 'homo'
                ? 'bg-sky-500/15 border-sky-500/55 text-sky-700 dark:text-[#38BDF8]'
                : 'bg-[var(--bg-surface-muted)]/60 border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-[#38BDF8] shrink-0" />
            <span className="font-semibold">HOMO:</span>
            <span className="font-mono-tabular">{visual.homoLabel}</span>
          </button>

          <button
            type="button"
            data-testid="mech-spotlight-lumo"
            aria-pressed={showOrbitals && spotlight === 'lumo'}
            onClick={() => handleToggleSpotlight('lumo')}
            className={`px-2 py-1 rounded-md border inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              showOrbitals && spotlight === 'lumo'
                ? 'bg-amber-500/15 border-amber-500/55 text-amber-700 dark:text-[#FBBF24]'
                : 'bg-[var(--bg-surface-muted)]/60 border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-[#F59E0B] shrink-0" />
            <span className="font-semibold">LUMO:</span>
            <span className="font-mono-tabular">{visual.lumoLabel}</span>
          </button>

          <button
            type="button"
            data-testid="mech-spotlight-overlap"
            aria-pressed={showOrbitals && spotlight === 'overlap'}
            onClick={() => handleToggleSpotlight('overlap')}
            className={`px-2 py-1 rounded-md border inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              showOrbitals && spotlight === 'overlap'
                ? 'bg-emerald-500/15 border-emerald-500/55 text-emerald-700 dark:text-[#34D399]'
                : 'bg-[var(--bg-surface-muted)]/60 border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-[#10B981] shrink-0" />
            <span className="font-semibold">Constructive Overlap</span>
          </button>
        </div>

        <p
          data-testid="mech-overlap-summary"
          className="text-[11px] text-[var(--text-secondary)] leading-relaxed"
        >
          <strong className="text-[var(--text-primary)]">Orbital Interaction: </strong>
          {visual.overlapSummary}
        </p>
      </div>
    </div>
  );
};
