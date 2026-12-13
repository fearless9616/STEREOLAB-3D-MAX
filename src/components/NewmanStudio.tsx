import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Thermometer,
  X,
} from 'lucide-react';
import {
  NEWMAN_GROUP_LIBRARY,
  NEWMAN_PRESETS,
  computeCustomNewmanEnergy,
  computeNewmanBoltzmann,
  type NewmanGroupId,
  type NewmanPreset,
  type NewmanTriplet,
} from '../chemistry/conformerEngine';
import { triggerSensoryFeedback } from '../services/sensoryFeedback';

const ALL_NEWMAN_GROUP_IDS = Object.keys(NEWMAN_GROUP_LIBRARY) as NewmanGroupId[];

function groupColor(id: NewmanGroupId, isFront: boolean): string {
  const spec = NEWMAN_GROUP_LIBRARY[id];
  if (spec.kind === 'hydrogen') return isFront ? 'var(--text-secondary)' : '#94A3B8';
  if (spec.kind === 'polar') return '#10B981';
  if (spec.kind === 'halogen') return '#F59E0B';
  return isFront ? '#7C5CFF' : '#38BDF8';
}

export const NewmanStudio: React.FC = () => {
  const [presetId, setPresetId] = useState<string>(NEWMAN_PRESETS[0].id);
  const activePreset: NewmanPreset = useMemo(
    () => NEWMAN_PRESETS.find((p) => p.id === presetId) ?? NEWMAN_PRESETS[0],
    [presetId],
  );

  const [front, setFront] = useState<NewmanTriplet>(activePreset.front);
  const [rear, setRear] = useState<NewmanTriplet>(activePreset.rear);
  const [dihedralDeg, setDihedralDeg] = useState<number>(activePreset.defaultAngle);
  const [tempK, setTempK] = useState<number>(298);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speedMult, setSpeedMult] = useState<0.5 | 1 | 2>(1);
  const [showCustomEditor, setShowCustomEditor] = useState<boolean>(false);
  const [axisFlipped, setAxisFlipped] = useState<boolean>(false);
  const [isDraggingWheel, setIsDraggingWheel] = useState<boolean>(false);
  const [stableNotice, setStableNotice] = useState<string | null>(null);

  const wheelSvgRef = useRef<SVGSVGElement | null>(null);

  // Smooth continuous 360° rotation loop
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastTs = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - lastTs) / 1000, 0.06);
      lastTs = now;
      setDihedralDeg((prev) => (prev + 48 * speedMult * dt) % 360);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, speedMult]);

  const selectPreset = (preset: NewmanPreset) => {
    setPresetId(preset.id);
    setFront([...preset.front] as NewmanTriplet);
    setRear([...preset.rear] as NewmanTriplet);
    setDihedralDeg(preset.defaultAngle);
    setIsPlaying(false);
    setAxisFlipped(false);
    setStableNotice(null);
    triggerSensoryFeedback('stereoFlip');
  };

  const handleFlipAxis = () => {
    const prevFront = front;
    const prevRear = rear;
    setFront(prevRear);
    setRear(prevFront);
    setAxisFlipped((v) => !v);
    setStableNotice(null);
    triggerSensoryFeedback('stereoFlip');
  };

  const setSlot = (carbon: 'front' | 'rear', idx: 0 | 1 | 2, val: NewmanGroupId) => {
    setStableNotice(null);
    if (carbon === 'front') {
      setFront((prev) => {
        const next = [...prev] as NewmanTriplet;
        next[idx] = val;
        return next;
      });
    } else {
      setRear((prev) => {
        const next = [...prev] as NewmanTriplet;
        next[idx] = val;
        return next;
      });
    }
    triggerSensoryFeedback('atomSelect', { element: 'C' });
  };

  const handleSnapMostStable = () => {
    let bestDeg = 180;
    let bestEnergy = Infinity;
    const candidateAngles: number[] = [180, 60, 300];
    for (let d = 0; d < 360; d += 5) {
      if (d !== 180 && d !== 60 && d !== 300) candidateAngles.push(d);
    }
    for (const d of candidateAngles) {
      const e = computeCustomNewmanEnergy(d, front, rear).totalKjMol;
      if (e < bestEnergy - 0.01) {
        bestEnergy = e;
        bestDeg = d;
      }
    }
    const bestState = computeCustomNewmanEnergy(bestDeg, front, rear);
    setIsPlaying(false);
    setDihedralDeg(bestDeg);
    const isGaucheException =
      (bestDeg === 60 || bestDeg === 300) &&
      (bestState.hasHBond || bestState.hasGaucheEffect);
    const reason = isGaucheException
      ? bestState.hasHBond
        ? `JEE Exception: Intramolecular O–H···O/F H-bond locks Gauche (${bestDeg}°) over Anti (${bestState.totalKjMol.toFixed(1)} kJ/mol).`
        : `JEE Exception: σ(C–H) → σ*(C–F) Gauche Effect hyperconjugation stabilizes Gauche (${bestDeg}°, ${bestState.totalKjMol.toFixed(1)} kJ/mol).`
      : `Lowest-energy ${bestState.conformationName} conformer at φ = ${bestDeg}° (${bestState.totalKjMol.toFixed(1)} kJ/mol).`;
    setStableNotice(reason);
    triggerSensoryFeedback('stereoFlip');
  };

  const updateAngleFromPointer = (clientX: number, clientY: number) => {
    const svg = wheelSvgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    // 0° at top (12 o'clock), increasing clockwise
    let deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    if (deg < 0) deg += 360;
    setDihedralDeg(Math.round(deg) % 360);
  };

  const energy = useMemo(
    () => computeCustomNewmanEnergy(dihedralDeg, front, rear),
    [dihedralDeg, front, rear],
  );

  const boltzmann = useMemo(
    () => computeNewmanBoltzmann(front, rear, tempK),
    [front, rear, tempK],
  );

  const maxCurveEnergy = useMemo(
    () => Math.max(15, Math.ceil((boltzmann.maxBarrierKjMol + 3) / 5) * 5),
    [boltzmann.maxBarrierKjMol],
  );

  const curvePath = useMemo(() => {
    const pts: string[] = [];
    for (let d = 0; d <= 360; d += 5) {
      const e = computeCustomNewmanEnergy(d, front, rear).totalKjMol;
      const x = 36 + (d / 360) * 340;
      const y = 148 - (e / maxCurveEnergy) * 116;
      pts.push(`${d === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }, [front, rear, maxCurveEnergy]);

  const activeDot = useMemo(() => {
    const norm = ((dihedralDeg % 360) + 360) % 360;
    return {
      x: 36 + (norm / 360) * 340,
      y: 148 - (energy.totalKjMol / maxCurveEnergy) * 116,
    };
  }, [dihedralDeg, energy.totalKjMol, maxCurveEnergy]);

  const handleGraphClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const svgX = ((e.clientX - rect.left) / rect.width) * 400;
    const frac = Math.max(0, Math.min(1, (svgX - 36) / 340));
    setIsPlaying(false);
    setDihedralDeg(Math.round(frac * 360));
    triggerSensoryFeedback('atomSelect', { element: 'H' });
  };

  const roundedDeg = Math.round(((dihedralDeg % 360) + 360) % 360);

  // Dihedral arc coordinates between Front[0] (top, -90°) and Rear[0] (roundedDeg - 90°)
  const dihedralArcPath = useMemo(() => {
    if (roundedDeg < 4 || roundedDeg > 356) return null;
    const r = 26;
    const startX = 120;
    const startY = 120 - r;
    const endRad = ((roundedDeg - 90) * Math.PI) / 180;
    const endX = 120 + Math.cos(endRad) * r;
    const endY = 120 + Math.sin(endRad) * r;
    const largeArc = roundedDeg > 180 ? 1 : 0;
    return `M ${startX} ${startY} A ${r} ${r} 0 ${largeArc} 1 ${endX.toFixed(1)} ${endY.toFixed(1)}`;
  }, [roundedDeg]);

  return (
    <div
      data-testid="newman-studio"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement) return;
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          setIsPlaying(false);
          setDihedralDeg((d) => (Math.round(d) + 5) % 360);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          setIsPlaying(false);
          setDihedralDeg((d) => (Math.round(d) - 5 + 360) % 360);
        } else if (e.key === ' ') {
          e.preventDefault();
          setIsPlaying((p) => !p);
        }
      }}
      className="space-y-5 outline-none"
    >
      {/* Header + Preset Strip */}
      <div className="ios-card p-5 space-y-3.5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)]">
              Conformational Projection Studio · {activePreset.bondAxis}
              {axisFlipped ? ' (Rear→Front flipped)' : ''}
            </p>
            <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">
              Newman &amp; Sawhorse Projection Lab
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5 max-w-2xl">
              Drag the rear wheel directly or scrub 0°–360° to inspect torsional vs steric strain, intramolecular H-bonding, Gauche Effect hyperconjugation, and Boltzmann populations.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              data-testid="newman-custom-groups-btn"
              onClick={() => setShowCustomEditor((v) => !v)}
              className={`h-8 px-3 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                showCustomEditor
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Custom Groups</span>
            </button>
            <button
              type="button"
              data-testid="newman-flip-axis-btn"
              onClick={handleFlipAxis}
              className="h-8 px-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] hover:border-[var(--border-strong)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>Flip Axis</span>
            </button>
            <button
              type="button"
              onClick={() => selectPreset(activePreset)}
              className="h-8 px-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] hover:border-[var(--border-strong)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1 cursor-pointer"
              aria-label="Reset Newman preset"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* 6 JEE Presets */}
        <div
          role="tablist"
          aria-label="Newman conformational presets"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
        >
          {NEWMAN_PRESETS.map((preset) => {
            const active = preset.id === activePreset.id;
            return (
              <button
                key={preset.id}
                role="tab"
                aria-selected={active}
                data-testid={`newman-preset-${preset.id}`}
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
                className={`h-8 px-3 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? ''
                    : 'bg-[var(--bg-surface-muted)]/75 border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {preset.title}
              </button>
            );
          })}
        </div>

        <p className="text-xs text-[var(--text-secondary)] pt-2 border-t border-[var(--border-hairline)] leading-relaxed">
          <strong className="text-[var(--text-primary)] font-semibold">JEE Note: </strong>
          {activePreset.jeeHighlight}
        </p>

        {/* Expandable Front + Rear Custom Substituent Builder */}
        {showCustomEditor && (
          <div
            data-testid="newman-custom-editor"
            className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[var(--border-hairline)]"
          >
            <div className="p-3 rounded-xl bg-[var(--bg-surface-muted)]/80 border border-[var(--border-hairline)] space-y-2">
              <p className="text-xs font-semibold text-[var(--text-primary)]">
                Front Carbon Bonds (Fixed · 0°, 120°, 240°)
              </p>
              <div className="grid grid-cols-3 gap-2">
                {([0, 1, 2] as const).map((slotIdx) => (
                  <label key={`f-${slotIdx}`} className="block space-y-1">
                    <span className="text-[11px] text-[var(--text-muted)] block">
                      {slotIdx === 0 ? 'Top (0°)' : slotIdx === 1 ? 'Right (120°)' : 'Left (240°)'}
                    </span>
                    <select
                      aria-label={`Front carbon bond ${slotIdx + 1}`}
                      value={front[slotIdx]}
                      onChange={(e) => setSlot('front', slotIdx, e.target.value as NewmanGroupId)}
                      className="w-full h-8 px-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs font-mono-tabular text-[var(--text-primary)]"
                    >
                      {ALL_NEWMAN_GROUP_IDS.map((gid) => (
                        <option key={gid} value={gid}>
                          {NEWMAN_GROUP_LIBRARY[gid].formula} ({NEWMAN_GROUP_LIBRARY[gid].name})
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[var(--bg-surface-muted)]/80 border border-[var(--border-hairline)] space-y-2">
              <p className="text-xs font-semibold text-[var(--text-primary)]">
                Rear Carbon Bonds (Rotatable · φ, φ+120°, φ+240°)
              </p>
              <div className="grid grid-cols-3 gap-2">
                {([0, 1, 2] as const).map((slotIdx) => (
                  <label key={`r-${slotIdx}`} className="block space-y-1">
                    <span className="text-[11px] text-[var(--text-muted)] block">
                      {slotIdx === 0 ? 'Primary (φ)' : slotIdx === 1 ? 'φ + 120°' : 'φ + 240°'}
                    </span>
                    <select
                      aria-label={`Rear carbon bond ${slotIdx + 1}`}
                      value={rear[slotIdx]}
                      onChange={(e) => setSlot('rear', slotIdx, e.target.value as NewmanGroupId)}
                      className="w-full h-8 px-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs font-mono-tabular text-[var(--text-primary)]"
                    >
                      {ALL_NEWMAN_GROUP_IDS.map((gid) => (
                        <option key={gid} value={gid}>
                          {NEWMAN_GROUP_LIBRARY[gid].formula} ({NEWMAN_GROUP_LIBRARY[gid].name})
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Main Two-Column Stage: Newman + Sawhorse Projections | Energy Curve + Boltzmann */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* LEFT (6 cols): Interactive Drag Newman + Synced Sawhorse */}
        <div className="lg:col-span-6 ios-card p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-medium text-[var(--text-muted)]">
                Drag rear bonds to rotate · Keyboard ←/→ &amp; Space
              </span>
              <p className="font-mono-tabular text-lg font-bold" style={{ color: 'var(--accent-primary)' }}>
                Dihedral φ = {roundedDeg}°
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                data-testid="newman-most-stable-btn"
                onClick={handleSnapMostStable}
                className="h-8 px-2.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/50 text-xs font-semibold text-emerald-700 dark:text-[#34D399] flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Most Stable</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setDihedralDeg((d) => (Math.round(d) - 15 + 360) % 360);
                }}
                aria-label="Decrease dihedral angle by 15 degrees"
                className="w-8 h-8 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] flex items-center justify-center text-[var(--text-primary)] hover:border-[var(--accent-primary)] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                data-testid="newman-play-btn"
                onClick={() => setIsPlaying((p) => !p)}
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--accent-contrast)',
                }}
                className="h-8 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isPlaying ? 'Pause' : 'Rotate'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setDihedralDeg((d) => (Math.round(d) + 15) % 360);
                }}
                aria-label="Increase dihedral angle by 15 degrees"
                className="w-8 h-8 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] flex items-center justify-center text-[var(--text-primary)] hover:border-[var(--accent-primary)] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <select
                aria-label="Rotation speed multiplier"
                value={speedMult}
                onChange={(e) => setSpeedMult(Number(e.target.value) as 0.5 | 1 | 2)}
                className="h-8 px-2 rounded-lg bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs font-mono-tabular text-[var(--text-primary)]"
              >
                <option value={0.5}>0.5×</option>
                <option value={1}>1×</option>
                <option value={2}>2×</option>
              </select>
            </div>
          </div>

          {stableNotice && (
            <div
              data-testid="newman-most-stable-banner"
              className="flex items-start justify-between gap-2 px-3 py-2 rounded-lg bg-emerald-500/12 border border-emerald-500/40 text-xs text-emerald-800 dark:text-emerald-200"
            >
              <span className="leading-snug">{stableNotice}</span>
              <button
                type="button"
                onClick={() => setStableNotice(null)}
                aria-label="Dismiss stability notice"
                className="text-emerald-700 dark:text-emerald-300 hover:opacity-80 shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Side-by-side Newman Wheel + Sawhorse 3D-Perspective SVG */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
            {/* Interactive Draggable Newman Projection */}
            <div className="rounded-xl bg-[var(--bg-surface-muted)]/75 border border-[var(--border-hairline)] p-2.5 flex flex-col items-center">
              <span className="text-[11px] font-medium text-[var(--text-muted)] mb-1">
                Newman Projection (Drag Wheel)
              </span>
              <svg
                ref={wheelSvgRef}
                viewBox="0 0 240 240"
                className={`w-52 h-52 overflow-visible touch-none select-none ${
                  isDraggingWheel ? 'cursor-grabbing' : 'cursor-grab'
                }`}
                role="img"
                aria-label={`Interactive Newman projection at dihedral angle ${roundedDeg} degrees, ${energy.conformationName}`}
                onPointerDown={(e) => {
                  setIsPlaying(false);
                  setIsDraggingWheel(true);
                  e.currentTarget.setPointerCapture(e.pointerId);
                  updateAngleFromPointer(e.clientX, e.clientY);
                }}
                onPointerMove={(e) => {
                  if (!isDraggingWheel) return;
                  updateAngleFromPointer(e.clientX, e.clientY);
                }}
                onPointerUp={() => setIsDraggingWheel(false)}
                onPointerCancel={() => setIsDraggingWheel(false)}
              >
                {/* Dihedral Angle Arc */}
                {dihedralArcPath && (
                  <path
                    d={dihedralArcPath}
                    fill="none"
                    stroke="var(--accent-secondary)"
                    strokeWidth="2"
                    strokeDasharray="3 2"
                    strokeOpacity="0.85"
                  />
                )}

                {/* Rear Carbon Circle */}
                <circle
                  cx="120"
                  cy="120"
                  r="42"
                  fill="var(--bg-surface)"
                  fillOpacity="0.45"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  className="text-[var(--text-secondary)]"
                />

                {/* Rear Bonds (Rotatable) */}
                {[0, 120, 240].map((offset, idx) => {
                  const rad = ((offset + roundedDeg - 90) * Math.PI) / 180;
                  const x1 = 120 + Math.cos(rad) * 42;
                  const y1 = 120 + Math.sin(rad) * 42;
                  const x2 = 120 + Math.cos(rad) * 84;
                  const y2 = 120 + Math.sin(rad) * 84;
                  const lx = 120 + Math.cos(rad) * 102;
                  const ly = 120 + Math.sin(rad) * 102;
                  const gid = rear[idx];
                  const col = groupColor(gid, false);
                  return (
                    <g key={`rear-${idx}`}>
                      <line
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke={col}
                        strokeWidth={gid === 'H' ? 2.4 : 4}
                        strokeLinecap="round"
                      />
                      <text
                        x={lx}
                        y={ly}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill={col}
                        className="text-[11.5px] font-bold font-mono-tabular"
                      >
                        {NEWMAN_GROUP_LIBRARY[gid].formula}
                      </text>
                    </g>
                  );
                })}

                {/* Intramolecular H-bond dashed bridge when OH/NH2/COOH are gauche */}
                {energy.hasHBond && (
                  <line
                    x1="120"
                    y1="44"
                    x2={120 + Math.cos(((roundedDeg - 90) * Math.PI) / 180) * 82}
                    y2={120 + Math.sin(((roundedDeg - 90) * Math.PI) / 180) * 82}
                    stroke="#10B981"
                    strokeWidth="2"
                    strokeDasharray="4 3"
                  />
                )}

                {/* Front Bonds (Fixed at 0°, 120°, 240°) */}
                {[0, 120, 240].map((offset, idx) => {
                  const rad = ((offset - 90) * Math.PI) / 180;
                  const x2 = 120 + Math.cos(rad) * 70;
                  const y2 = 120 + Math.sin(rad) * 70;
                  const lx = 120 + Math.cos(rad) * 88;
                  const ly = 120 + Math.sin(rad) * 88;
                  const gid = front[idx];
                  const col = groupColor(gid, true);
                  return (
                    <g key={`front-${idx}`}>
                      <line
                        x1="120"
                        y1="120"
                        x2={x2}
                        y2={y2}
                        stroke={col}
                        strokeWidth={gid === 'H' ? 2.8 : 4.4}
                        strokeLinecap="round"
                      />
                      <text
                        x={lx}
                        y={ly}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill={col}
                        className="text-[11.5px] font-bold font-mono-tabular"
                      >
                        {NEWMAN_GROUP_LIBRARY[gid].formula}
                      </text>
                    </g>
                  );
                })}
                <circle cx="120" cy="120" r="5.5" fill="var(--accent-primary)" />
              </svg>
            </div>

            {/* Synchronized 3D-Perspective Sawhorse Projection */}
            <div className="rounded-xl bg-[var(--bg-surface-muted)]/75 border border-[var(--border-hairline)] p-2.5 flex flex-col items-center">
              <span className="text-[11px] font-medium text-[var(--text-muted)] mb-1">
                Synchronized Sawhorse View
              </span>
              <svg
                viewBox="0 0 240 240"
                className="w-52 h-52 overflow-visible select-none"
                role="img"
                aria-label={`Sawhorse projection synchronized at ${roundedDeg} degrees`}
              >
                {/* Rear Carbon at (154, 90), Front Carbon at (86, 152) */}
                {/* Rear Substituents */}
                {[0, 120, 240].map((offset, idx) => {
                  const rad = ((offset + roundedDeg - 90) * Math.PI) / 180;
                  const rx = 154 + Math.cos(rad) * 44;
                  const ry = 90 + Math.sin(rad) * 44;
                  const lx = 154 + Math.cos(rad) * 60;
                  const ly = 90 + Math.sin(rad) * 60;
                  const gid = rear[idx];
                  const col = groupColor(gid, false);
                  return (
                    <g key={`sh-r-${idx}`}>
                      <line
                        x1="154"
                        y1="90"
                        x2={rx}
                        y2={ry}
                        stroke={col}
                        strokeWidth={gid === 'H' ? 2.2 : 3.6}
                        strokeLinecap="round"
                      />
                      <text
                        x={lx}
                        y={ly}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill={col}
                        className="text-[10.5px] font-bold font-mono-tabular"
                      >
                        {NEWMAN_GROUP_LIBRARY[gid].formula}
                      </text>
                    </g>
                  );
                })}

                {/* Oblique C–C σ-Bond Axis */}
                <line
                  x1="86"
                  y1="152"
                  x2="154"
                  y2="90"
                  stroke="currentColor"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  className="text-[var(--text-primary)]"
                />

                {/* Front Substituents */}
                {[0, 120, 240].map((offset, idx) => {
                  const rad = ((offset - 90) * Math.PI) / 180;
                  const fx = 86 + Math.cos(rad) * 48;
                  const fy = 152 + Math.sin(rad) * 48;
                  const lx = 86 + Math.cos(rad) * 64;
                  const ly = 152 + Math.sin(rad) * 64;
                  const gid = front[idx];
                  const col = groupColor(gid, true);
                  return (
                    <g key={`sh-f-${idx}`}>
                      <line
                        x1="86"
                        y1="152"
                        x2={fx}
                        y2={fy}
                        stroke={col}
                        strokeWidth={gid === 'H' ? 2.6 : 4}
                        strokeLinecap="round"
                      />
                      <text
                        x={lx}
                        y={ly}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill={col}
                        className="text-[11px] font-bold font-mono-tabular"
                      >
                        {NEWMAN_GROUP_LIBRARY[gid].formula}
                      </text>
                    </g>
                  );
                })}

                <circle cx="154" cy="90" r="5" fill="#38BDF8" />
                <circle cx="86" cy="152" r="6" fill="var(--accent-primary)" />
                <text x="14" y="232" fontSize="9.5" fill="var(--accent-primary)" className="font-mono-tabular font-semibold">
                  ● Front C
                </text>
                <text x="226" y="16" textAnchor="end" fontSize="9.5" fill="#38BDF8" className="font-mono-tabular font-semibold">
                  ● Rear C
                </text>
              </svg>
            </div>
          </div>

          {/* Fine Slider + 6 Canonical Snap Angles */}
          <div className="space-y-2.5">
            <input
              type="range"
              aria-label="Newman dihedral angle slider"
              min={0}
              max={360}
              step={1}
              value={roundedDeg}
              onChange={(e) => {
                setIsPlaying(false);
                setDihedralDeg(Number(e.target.value));
              }}
              className="w-full accent-[var(--accent-primary)]"
            />
            <div className="flex flex-wrap justify-center gap-1.5">
              {(
                [
                  [0, '0° Syn'],
                  [60, '60° Gauche+'],
                  [120, '120° Eclipsed'],
                  [180, '180° Anti'],
                  [240, '240° Eclipsed'],
                  [300, '300° Gauche−'],
                ] as const
              ).map(([deg, label]) => (
                <button
                  key={deg}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setDihedralDeg(deg);
                    triggerSensoryFeedback('atomSelect', { element: 'C' });
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                    Math.abs(roundedDeg - deg) <= 3
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                      : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT (6 cols): Clickable Potential Energy Curve + Decomposition + Boltzmann Calculator */}
        <div className="lg:col-span-6 ios-card p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium" style={{ color: 'var(--accent-primary)' }}>
                Active Conformation
              </p>
              <h3
                data-testid="newman-conformation-name"
                className="font-editorial text-xl font-semibold text-[var(--text-primary)]"
              >
                {energy.conformationName}
              </h3>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                {energy.strainSummary}
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-[11px] text-[var(--text-muted)]">Relative Energy</p>
              <p
                data-testid="newman-energy-value"
                className="font-mono-tabular text-2xl font-bold text-sky-600 dark:text-[#38BDF8]"
              >
                +{energy.totalKjMol}{' '}
                <span className="text-xs font-normal text-[var(--text-secondary)]">kJ/mol</span>
              </p>
            </div>
          </div>

          {/* Clickable 0°–360° Potential Energy SVG */}
          <div className="rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] p-3">
            <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] mb-1">
              <span>Potential Energy Profile (click curve to scrub)</span>
              <span className="font-mono-tabular">Barrier: {boltzmann.maxBarrierKjMol} kJ/mol</span>
            </div>
            <svg
              viewBox="0 0 400 175"
              onClick={handleGraphClick}
              className="w-full h-44 cursor-crosshair"
              role="img"
              aria-label="Clickable Newman conformational potential energy curve from 0 to 360 degrees"
            >
              <defs>
                <linearGradient id="newmanStudioGrad" x1="0" x2="1" y1="0" y2="0">
                  <stop offset="0%" stopColor="#FB7185" />
                  <stop offset="17%" stopColor="#10B981" />
                  <stop offset="50%" stopColor="#38BDF8" />
                  <stop offset="83%" stopColor="#10B981" />
                  <stop offset="100%" stopColor="#FB7185" />
                </linearGradient>
              </defs>
              {[0, Math.round(maxCurveEnergy / 3), Math.round((2 * maxCurveEnergy) / 3), maxCurveEnergy].map(
                (val) => {
                  const y = 148 - (val / maxCurveEnergy) * 116;
                  return (
                    <g key={val}>
                      <line
                        x1="36"
                        y1={y}
                        x2="376"
                        y2={y}
                        stroke="currentColor"
                        strokeOpacity="0.1"
                        strokeDasharray="3 3"
                      />
                      <text
                        x="30"
                        y={y + 3}
                        textAnchor="end"
                        fill="currentColor"
                        opacity="0.55"
                        className="text-[9px] font-mono-tabular"
                      >
                        {val}
                      </text>
                    </g>
                  );
                },
              )}
              {[0, 60, 120, 180, 240, 300, 360].map((d) => {
                const x = 36 + (d / 360) * 340;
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
                d={curvePath}
                fill="none"
                stroke="url(#newmanStudioGrad)"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <line
                x1={activeDot.x}
                y1={activeDot.y}
                x2={activeDot.x}
                y2="148"
                stroke="var(--accent-primary)"
                strokeWidth="1.5"
                strokeDasharray="3 3"
              />
              <circle
                cx={activeDot.x}
                cy={activeDot.y}
                r="6"
                fill="var(--accent-primary)"
                stroke="#FFFFFF"
                strokeWidth="2"
              />
            </svg>
          </div>

          {/* Torsional / Steric / Stabilizing Decomposition */}
          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="p-2.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
              <p className="text-[11px] text-[var(--text-muted)]">Torsional</p>
              <p className="font-mono-tabular text-sm font-bold text-[var(--text-primary)]">
                +{energy.torsionalKjMol} kJ/mol
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
              <p className="text-[11px] text-[var(--text-muted)]">Steric Clash</p>
              <p className="font-mono-tabular text-sm font-bold text-rose-600 dark:text-[#FB7185]">
                +{energy.stericKjMol} kJ/mol
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
              <p className="text-[11px] text-[var(--text-muted)]">H-Bond / Gauche</p>
              <p className="font-mono-tabular text-sm font-bold text-emerald-600 dark:text-[#34D399]">
                {energy.stabilizingKjMol > 0 ? `−${energy.stabilizingKjMol}` : '0.0'} kJ/mol
              </p>
            </div>
          </div>

          {/* Temperature-Adjustable Boltzmann Population Calculator */}
          <div className="p-3.5 rounded-xl bg-[var(--bg-surface-muted)]/85 border border-[var(--border-hairline)] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                <Thermometer className="w-3.5 h-3.5" style={{ color: 'var(--accent-secondary)' }} />
                Boltzmann Equilibrium ({boltzmann.preferredConformer})
              </span>
              <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                T = {tempK} K
              </span>
            </div>

            <input
              type="range"
              aria-label="Boltzmann temperature in Kelvin"
              min={150}
              max={600}
              step={10}
              value={tempK}
              onChange={(e) => setTempK(Number(e.target.value))}
              className="w-full accent-[var(--accent-secondary)]"
            />

            <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
              <div
                style={{ width: `${boltzmann.antiPct}%` }}
                className="bg-sky-500 transition-all duration-200"
                title={`Anti (180°): ${boltzmann.antiPct}%`}
              />
              <div
                style={{ width: `${boltzmann.gaucheTotalPct}%` }}
                className="bg-emerald-500 transition-all duration-200"
                title={`Gauche (60° + 300°): ${boltzmann.gaucheTotalPct}%`}
              />
            </div>

            <div className="flex items-center justify-between text-[11px] font-mono-tabular">
              <span className="text-sky-700 dark:text-[#38BDF8] font-semibold">
                Anti (180°): {boltzmann.antiPct}%
              </span>
              <span className="text-emerald-700 dark:text-[#34D399] font-semibold">
                Gauche (60°/300°): {boltzmann.gaucheTotalPct}%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Screen-reader live state summary */}
      <div className="sr-only" role="status" aria-live="polite">
        {`Newman dihedral ${roundedDeg} degrees, ${energy.conformationName}, relative energy ${energy.totalKjMol} kilojoules per mole.`}
      </div>
    </div>
  );
};
