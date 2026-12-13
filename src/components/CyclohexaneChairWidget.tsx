import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Hash,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Thermometer,
} from 'lucide-react';
import {
  CHAIR_GROUP_LIBRARY,
  CHAIR_PRESETS,
  computeMultiChairProgressEnergy,
  createEmptyChairRing,
  evaluateMultiChairEquilibrium,
  type ChairGroupId,
  type ChairPreset,
  type ChairRingConfig,
} from '../chemistry/conformerEngine';
import { triggerSensoryFeedback } from '../services/sensoryFeedback';

interface Point2D {
  x: number;
  y: number;
}

const ALL_CHAIR_GROUP_IDS = Object.keys(CHAIR_GROUP_LIBRARY) as ChairGroupId[];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpPts(a: Point2D[], b: Point2D[], t: number): Point2D[] {
  return a.map((pt, i) => ({
    x: lerp(pt.x, b[i].x, t),
    y: lerp(pt.y, b[i].y, t),
  }));
}

/**
 * Canonical 2.5D perspective ring coordinates for C1..C6 (viewBox 0..340 x 0..240)
 */
const RING_CHAIR_1: Point2D[] = [
  { x: 252, y: 92 },  // C1 (right flap UP)
  { x: 204, y: 150 }, // C2 (front-right DOWN)
  { x: 118, y: 132 }, // C3 (front-left UP)
  { x: 84, y: 162 },  // C4 (left flap DOWN)
  { x: 132, y: 102 }, // C5 (back-left UP)
  { x: 218, y: 118 }, // C6 (back-right DOWN)
];

const RING_HALF_CHAIR_1: Point2D[] = [
  { x: 254, y: 98 },
  { x: 206, y: 144 },
  { x: 120, y: 132 },
  { x: 82, y: 126 },
  { x: 132, y: 106 },
  { x: 218, y: 118 },
];

const RING_TWIST_BOAT_1: Point2D[] = [
  { x: 252, y: 96 },
  { x: 202, y: 148 },
  { x: 124, y: 142 },
  { x: 88, y: 104 },
  { x: 136, y: 114 },
  { x: 216, y: 124 },
];

const RING_BOAT: Point2D[] = [
  { x: 250, y: 90 },
  { x: 204, y: 148 },
  { x: 128, y: 148 },
  { x: 86, y: 90 },
  { x: 134, y: 120 },
  { x: 210, y: 120 },
];

const RING_TWIST_BOAT_2: Point2D[] = [
  { x: 252, y: 104 },
  { x: 204, y: 144 },
  { x: 124, y: 148 },
  { x: 86, y: 96 },
  { x: 132, y: 118 },
  { x: 214, y: 112 },
];

const RING_HALF_CHAIR_2: Point2D[] = [
  { x: 254, y: 126 },
  { x: 206, y: 134 },
  { x: 120, y: 144 },
  { x: 84, y: 98 },
  { x: 132, y: 116 },
  { x: 218, y: 106 },
];

const RING_CHAIR_2: Point2D[] = [
  { x: 252, y: 160 },
  { x: 204, y: 124 },
  { x: 118, y: 148 },
  { x: 84, y: 92 },
  { x: 132, y: 116 },
  { x: 218, y: 100 },
];

const KEYFRAMES: Array<{ p: number; pts: Point2D[] }> = [
  { p: 0, pts: RING_CHAIR_1 },
  { p: 16, pts: RING_HALF_CHAIR_1 },
  { p: 33, pts: RING_TWIST_BOAT_1 },
  { p: 50, pts: RING_BOAT },
  { p: 67, pts: RING_TWIST_BOAT_2 },
  { p: 84, pts: RING_HALF_CHAIR_2 },
  { p: 100, pts: RING_CHAIR_2 },
];

const UP_BOND_CHAIR_1: Point2D[] = [
  { x: 0, y: -42 },   // C1 UP = Axial
  { x: 34, y: -14 },  // C2 UP = Equatorial
  { x: 0, y: -42 },   // C3 UP = Axial
  { x: -34, y: -14 }, // C4 UP = Equatorial
  { x: 0, y: -42 },   // C5 UP = Axial
  { x: 34, y: -14 },  // C6 UP = Equatorial
];

const UP_BOND_CHAIR_2: Point2D[] = [
  { x: 36, y: -14 },  // C1 UP = Equatorial
  { x: 0, y: -42 },   // C2 UP = Axial
  { x: -34, y: -14 }, // C3 UP = Equatorial
  { x: 0, y: -42 },   // C4 UP = Axial
  { x: -34, y: -14 }, // C5 UP = Equatorial
  { x: 0, y: -42 },   // C6 UP = Axial
];

const DOWN_BOND_CHAIR_1: Point2D[] = [
  { x: 34, y: 14 },   // C1 DOWN = Equatorial
  { x: 0, y: 42 },    // C2 DOWN = Axial
  { x: -34, y: 14 },  // C3 DOWN = Equatorial
  { x: 0, y: 42 },    // C4 DOWN = Axial
  { x: -34, y: 14 },  // C5 DOWN = Equatorial
  { x: 0, y: 42 },    // C6 DOWN = Axial
];

const DOWN_BOND_CHAIR_2: Point2D[] = [
  { x: 0, y: 42 },    // C1 DOWN = Axial
  { x: 34, y: 14 },   // C2 DOWN = Equatorial
  { x: 0, y: 42 },    // C3 DOWN = Axial
  { x: -34, y: 14 },  // C4 DOWN = Equatorial
  { x: 0, y: 42 },    // C5 DOWN = Axial
  { x: 34, y: 14 },   // C6 DOWN = Equatorial
];

const SNAP_STAGES = [
  { p: 0, label: 'Chair 1' },
  { p: 16, label: 'Half-Chair 1' },
  { p: 33, label: 'Twist-Boat 1' },
  { p: 50, label: 'Boat' },
  { p: 67, label: 'Twist-Boat 2' },
  { p: 84, label: 'Half-Chair 2' },
  { p: 100, label: 'Chair 2' },
];

// Regular flat hexagon vertices (C1 at right-top .. C6 clockwise) for synchronized 2D Wedge/Dash reference
const PLANAR_HEX_PTS: Point2D[] = [
  { x: 112, y: 46 },  // C1 (2 o'clock)
  { x: 112, y: 94 },  // C2 (4 o'clock)
  { x: 70, y: 118 },  // C3 (6 o'clock)
  { x: 28, y: 94 },   // C4 (8 o'clock)
  { x: 28, y: 46 },   // C5 (10 o'clock)
  { x: 70, y: 22 },   // C6 (12 o'clock)
];

function cloneRing(ring: ChairRingConfig): ChairRingConfig {
  return ring.map((c) => ({ up: c.up, down: c.down })) as ChairRingConfig;
}

function sampleRingPoints(progress: number): Point2D[] {
  for (let i = 0; i < KEYFRAMES.length - 1; i++) {
    const k0 = KEYFRAMES[i];
    const k1 = KEYFRAMES[i + 1];
    if (progress >= k0.p && progress <= k1.p) {
      const t = (progress - k0.p) / (k1.p - k0.p);
      const ease = 0.5 * (1 - Math.cos(Math.PI * t));
      return lerpPts(k0.pts, k1.pts, ease);
    }
  }
  return RING_CHAIR_2;
}

export const CyclohexaneChairWidget: React.FC = () => {
  const [presetId, setPresetId] = useState<string>(CHAIR_PRESETS[0].id);
  const [ring, setRing] = useState<ChairRingConfig>(() => cloneRing(CHAIR_PRESETS[0].ring));
  const [selectedCarbonIdx, setSelectedCarbonIdx] = useState<number>(0); // 0 = C1 .. 5 = C6
  const [progress, setProgress] = useState<number>(0);
  const [tempK, setTempK] = useState<number>(298);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speedMult, setSpeedMult] = useState<0.5 | 1 | 2>(1);

  // Explicit visual accessibility toggles
  const [showAxial, setShowAxial] = useState<boolean>(true);
  const [showEquatorial, setShowEquatorial] = useState<boolean>(true);
  const [showDiaxialGuides, setShowDiaxialGuides] = useState<boolean>(true);
  const [showCarbonNumbers, setShowCarbonNumbers] = useState<boolean>(true);
  const [announcement, setAnnouncement] = useState<string>('');

  const directionRef = useRef<1 | -1>(1);
  const targetStopRef = useRef<number | null>(null);

  const activePreset: ChairPreset | null = useMemo(
    () => CHAIR_PRESETS.find((p) => p.id === presetId) ?? null,
    [presetId],
  );

  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - lastTs) / 1000, 0.06);
      lastTs = now;

      setProgress((prev) => {
        const speed = 34 * speedMult;
        let next = prev + directionRef.current * speed * dt;

        if (targetStopRef.current !== null) {
          if (
            (directionRef.current === 1 && next >= targetStopRef.current) ||
            (directionRef.current === -1 && next <= targetStopRef.current)
          ) {
            const finalP = targetStopRef.current;
            targetStopRef.current = null;
            setIsPlaying(false);
            return finalP;
          }
          return next;
        }

        if (next >= 100) {
          next = 100;
          directionRef.current = -1;
        } else if (next <= 0) {
          next = 0;
          directionRef.current = 1;
        }
        return next;
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, speedMult]);

  const equilibrium = useMemo(
    () => evaluateMultiChairEquilibrium(ring, tempK),
    [ring, tempK],
  );

  const progressState = useMemo(
    () => computeMultiChairProgressEnergy(progress, ring),
    [progress, ring],
  );

  const ringPts = useMemo(() => sampleRingPoints(progress), [progress]);
  const frac = progress / 100;
  const inSecondHalf = progress >= 50;

  const maxEnergyAxis = useMemo(() => {
    const peak = Math.max(
      52,
      computeMultiChairProgressEnergy(16, ring).energyKjMol + 8,
      equilibrium.chair1StrainKjMol + 10,
      equilibrium.chair2StrainKjMol + 10,
    );
    return Math.ceil(peak / 10) * 10;
  }, [ring, equilibrium.chair1StrainKjMol, equilibrium.chair2StrainKjMol]);

  const energyCurvePath = useMemo(() => {
    const pts: string[] = [];
    for (let p = 0; p <= 100; p += 1) {
      const e = computeMultiChairProgressEnergy(p, ring).energyKjMol;
      const x = 36 + (p / 100) * 340;
      const y = 152 - (e / maxEnergyAxis) * 124;
      pts.push(`${p === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }, [ring, maxEnergyAxis]);

  const activeDot = useMemo(() => {
    const x = 36 + (progress / 100) * 340;
    const y = 152 - (progressState.energyKjMol / maxEnergyAxis) * 124;
    return { x, y };
  }, [progress, progressState.energyKjMol, maxEnergyAxis]);

  const selectPreset = (preset: ChairPreset) => {
    setPresetId(preset.id);
    setRing(cloneRing(preset.ring));
    setProgress(0);
    setIsPlaying(false);
    targetStopRef.current = null;
    setSelectedCarbonIdx(0);
    setAnnouncement(`Loaded preset ${preset.title}. Favored conformer: ${evaluateMultiChairEquilibrium(preset.ring, tempK).favoredChair}.`);
    triggerSensoryFeedback('stereoFlip');
  };

  const updateCarbonBond = (carbonIdx: number, dir: 'up' | 'down', groupId: ChairGroupId) => {
    setPresetId('custom');
    setRing((prev) => {
      const next = cloneRing(prev);
      next[carbonIdx] = { ...next[carbonIdx], [dir]: groupId };
      return next;
    });
    setAnnouncement(`Set Carbon ${carbonIdx + 1} ${dir.toUpperCase()} bond to ${CHAIR_GROUP_LIBRARY[groupId].name}.`);
    triggerSensoryFeedback('atomSelect', { element: 'C' });
  };

  const swapSelectedCarbonBonds = () => {
    setPresetId('custom');
    setRing((prev) => {
      const next = cloneRing(prev);
      const cur = next[selectedCarbonIdx];
      next[selectedCarbonIdx] = { up: cur.down, down: cur.up };
      return next;
    });
    setAnnouncement(`Inverted UP and DOWN substituents at Carbon ${selectedCarbonIdx + 1}.`);
    triggerSensoryFeedback('stereoFlip');
  };

  const clearRingToUnsubstituted = () => {
    setPresetId('custom');
    setRing(createEmptyChairRing());
    setAnnouncement('Cleared all ring substituents back to unsubstituted cyclohexane.');
    triggerSensoryFeedback('stereoFlip');
  };

  const handleOneClickFlip = () => {
    const dest = progress < 50 ? 100 : 0;
    directionRef.current = dest === 100 ? 1 : -1;
    targetStopRef.current = dest;
    setIsPlaying(true);
    setAnnouncement(`Flipping cyclohexane ring toward ${dest === 100 ? 'Chair 2' : 'Chair 1'}.`);
    triggerSensoryFeedback('stereoFlip');
  };

  const handleTogglePlay = () => {
    targetStopRef.current = null;
    if (!isPlaying && progress >= 99) directionRef.current = -1;
    if (!isPlaying && progress <= 1) directionRef.current = 1;
    setIsPlaying((p) => !p);
  };

  const stepStage = (delta: -1 | 1) => {
    setIsPlaying(false);
    targetStopRef.current = null;
    let closestIdx = 0;
    let bestDist = Infinity;
    SNAP_STAGES.forEach((st, i) => {
      const d = Math.abs(st.p - progress);
      if (d < bestDist) {
        bestDist = d;
        closestIdx = i;
      }
    });
    const nextIdx = Math.max(0, Math.min(SNAP_STAGES.length - 1, closestIdx + delta));
    setProgress(SNAP_STAGES[nextIdx].p);
    setAnnouncement(`Moved to ${SNAP_STAGES[nextIdx].label} (${SNAP_STAGES[nextIdx].p}%).`);
    triggerSensoryFeedback('atomSelect', { element: 'C' });
  };

  const handleGraphClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const svgX = ((e.clientX - rect.left) / rect.width) * 400;
    const pct = Math.max(0, Math.min(100, Math.round(((svgX - 36) / 340) * 100)));
    setIsPlaying(false);
    targetStopRef.current = null;
    setProgress(pct);
    triggerSensoryFeedback('atomSelect', { element: 'H' });
  };

  // Compute live bond endpoints & roles for all 6 carbons
  const bondDescriptors = useMemo(() => {
    return ringPts.map((c, idx) => {
      const upVec = {
        x: lerp(UP_BOND_CHAIR_1[idx].x, UP_BOND_CHAIR_2[idx].x, frac),
        y: lerp(UP_BOND_CHAIR_1[idx].y, UP_BOND_CHAIR_2[idx].y, frac),
      };
      const dnVec = {
        x: lerp(DOWN_BOND_CHAIR_1[idx].x, DOWN_BOND_CHAIR_2[idx].x, frac),
        y: lerp(DOWN_BOND_CHAIR_1[idx].y, DOWN_BOND_CHAIR_2[idx].y, frac),
      };

      const upIsAxialInChair1 = idx % 2 === 0;
      const upRole: 'axial' | 'equatorial' = inSecondHalf
        ? upIsAxialInChair1
          ? 'equatorial'
          : 'axial'
        : upIsAxialInChair1
          ? 'axial'
          : 'equatorial';
      const downRole: 'axial' | 'equatorial' = upRole === 'axial' ? 'equatorial' : 'axial';

      return {
        idx,
        c,
        upEnd: { x: c.x + upVec.x, y: c.y + upVec.y },
        dnEnd: { x: c.x + dnVec.x, y: c.y + dnVec.y },
        upRole,
        downRole,
        upGroup: ring[idx].up,
        dnGroup: ring[idx].down,
      };
    });
  }, [ringPts, frac, inSecondHalf, ring]);

  const selectedDesc = bondDescriptors[selectedCarbonIdx];
  const isNearBoat = progress >= 40 && progress <= 60;
  const isNearChair1 = progress <= 22;
  const isNearChair2 = progress >= 78;

  // Determine C1 primary position label (preserves testid contract)
  const primaryLabel =
    progress < 25
      ? 'Axial'
      : progress > 75
        ? 'Equatorial'
        : 'Transitioning';

  // Find syn-1,3 diaxial OH pairs on upper/lower face for visual H-bond bridge
  const hBondBridgeCoords = useMemo(() => {
    if (!showDiaxialGuides) return null;
    if (isNearChair1 && equilibrium.hasDiaxialHBondChair1) {
      const upDonors = [0, 2, 4].filter((i) => CHAIR_GROUP_LIBRARY[ring[i].up].hBondDonor);
      if (upDonors.length >= 2) {
        return {
          p1: bondDescriptors[upDonors[0]].upEnd,
          p2: bondDescriptors[upDonors[1]].upEnd,
          opacity: Math.max(0, 1 - progress / 22),
        };
      }
      const dnDonors = [1, 3, 5].filter((i) => CHAIR_GROUP_LIBRARY[ring[i].down].hBondDonor);
      if (dnDonors.length >= 2) {
        return {
          p1: bondDescriptors[dnDonors[0]].dnEnd,
          p2: bondDescriptors[dnDonors[1]].dnEnd,
          opacity: Math.max(0, 1 - progress / 22),
        };
      }
    }
    if (isNearChair2 && equilibrium.hasDiaxialHBondChair2) {
      const upDonors = [1, 3, 5].filter((i) => CHAIR_GROUP_LIBRARY[ring[i].up].hBondDonor);
      if (upDonors.length >= 2) {
        return {
          p1: bondDescriptors[upDonors[0]].upEnd,
          p2: bondDescriptors[upDonors[1]].upEnd,
          opacity: Math.max(0, (progress - 78) / 22),
        };
      }
      const dnDonors = [0, 2, 4].filter((i) => CHAIR_GROUP_LIBRARY[ring[i].down].hBondDonor);
      if (dnDonors.length >= 2) {
        return {
          p1: bondDescriptors[dnDonors[0]].dnEnd,
          p2: bondDescriptors[dnDonors[1]].dnEnd,
          opacity: Math.max(0, (progress - 78) / 22),
        };
      }
    }
    return null;
  }, [showDiaxialGuides, isNearChair1, isNearChair2, equilibrium, ring, bondDescriptors, progress]);

  return (
    <div
      data-testid="cyclohexane-chair-widget"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement) return;
        if (e.key === ' ') {
          e.preventDefault();
          handleOneClickFlip();
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          setIsPlaying(false);
          setProgress((p) => Math.min(100, Math.round(p) + 5));
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          setIsPlaying(false);
          setProgress((p) => Math.max(0, Math.round(p) - 5));
        } else if (e.key >= '1' && e.key <= '6') {
          setSelectedCarbonIdx(Number(e.key) - 1);
        } else if (e.key.toLowerCase() === 'a') {
          setShowAxial((v) => !v);
        } else if (e.key.toLowerCase() === 'e') {
          setShowEquatorial((v) => !v);
        }
      }}
      className="max-w-6xl mx-auto space-y-5 outline-none"
    >
      {/* Screen-reader live region */}
      <div className="sr-only" role="status" aria-live="polite">
        {announcement}
      </div>

      {/* Header + 7 JEE Presets */}
      <div className="ios-card p-5 space-y-3.5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)]">
              Multi-Substituent Conformational Workshop · Keyboard: Space flip · ←/→ scrub · 1–6 select carbon
            </p>
            <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">
              Cyclohexane Chair-Flip &amp; Ring-Substituent Lab
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5 max-w-3xl">
              Click any carbon (C1–C6) on the chair or flat wedge-dash hexagon to place substituents UP or DOWN, track axial ↔ equatorial inversion, and test intramolecular H-bonding and A-value locks.
            </p>
          </div>

          <button
            type="button"
            onClick={clearRingToUnsubstituted}
            data-testid="chair-clear-ring-btn"
            className="h-8 px-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] hover:border-[var(--border-strong)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Clear to H</span>
          </button>
        </div>

        {/* Preset Strip */}
        <div
          role="tablist"
          aria-label="Substituted cyclohexane presets"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
        >
          {CHAIR_PRESETS.map((preset) => {
            const active = preset.id === presetId;
            return (
              <button
                key={preset.id}
                role="tab"
                aria-selected={active}
                data-testid={`chair-preset-${preset.id}`}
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
                {preset.shortLabel}
              </button>
            );
          })}
        </div>

        {activePreset && (
          <p className="text-xs text-[var(--text-secondary)] pt-2 border-t border-[var(--border-hairline)] leading-relaxed">
            <strong className="text-[var(--text-primary)] font-semibold">
              {activePreset.title}:{' '}
            </strong>
            {activePreset.jeeNote}
          </p>
        )}
      </div>

      {/* Main Two-Column Grid: Animated Chair + C1–C6 Inspector | Potential Energy + Equilibrium */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* LEFT (6 cols): Animated Chair Stage + Playback + C1–C6 Interactive Editor */}
        <div className="lg:col-span-6 ios-card p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-medium text-[var(--text-muted)]">
                Live Ring Geometry
              </span>
              <p
                data-testid="chair-sub-position"
                className="font-editorial text-base font-semibold text-[var(--text-primary)]"
              >
                C1 UP Orientation:{' '}
                <span
                  className={
                    primaryLabel === 'Equatorial'
                      ? 'text-emerald-600 dark:text-[#34D399]'
                      : primaryLabel === 'Axial'
                        ? 'text-rose-600 dark:text-[#FB7185]'
                        : 'text-amber-600 dark:text-[#FBBF24]'
                  }
                >
                  {primaryLabel}
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handleOneClickFlip}
                data-testid="chair-flip-btn"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--accent-contrast)',
                }}
                className="h-8 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>Flip Chair</span>
              </button>
              <button
                type="button"
                onClick={handleTogglePlay}
                aria-label={isPlaying ? 'Pause chair-flip animation' : 'Play continuous chair-flip animation'}
                className="h-8 px-2.5 rounded-lg bg-[var(--bg-surface-muted)] hover:border-[var(--accent-primary)] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1 cursor-pointer"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isPlaying ? 'Pause' : 'Play'}</span>
              </button>
              <select
                aria-label="Chair-flip animation speed"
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

          {/* Bond & Guide Visibility Toggles */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              aria-pressed={showAxial}
              onClick={() => setShowAxial((v) => !v)}
              data-testid="toggle-axial-bonds"
              className={`h-7 px-2.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 cursor-pointer transition-colors ${
                showAxial
                  ? 'bg-rose-500/15 border-rose-500/60 text-rose-600 dark:text-[#FB7185]'
                  : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-muted)]'
              }`}
            >
              {showAxial ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>Axial (a)</span>
            </button>

            <button
              type="button"
              aria-pressed={showEquatorial}
              onClick={() => setShowEquatorial((v) => !v)}
              data-testid="toggle-equatorial-bonds"
              className={`h-7 px-2.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 cursor-pointer transition-colors ${
                showEquatorial
                  ? 'bg-emerald-500/15 border-emerald-500/60 text-emerald-600 dark:text-[#34D399]'
                  : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-muted)]'
              }`}
            >
              {showEquatorial ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>Equatorial (e)</span>
            </button>

            <button
              type="button"
              aria-pressed={showDiaxialGuides}
              onClick={() => setShowDiaxialGuides((v) => !v)}
              className={`h-7 px-2.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 cursor-pointer transition-colors ${
                showDiaxialGuides
                  ? 'bg-amber-500/15 border-amber-500/60 text-amber-700 dark:text-[#FBBF24]'
                  : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-muted)]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Clashes &amp; H-Bond</span>
            </button>

            <button
              type="button"
              aria-pressed={showCarbonNumbers}
              onClick={() => setShowCarbonNumbers((v) => !v)}
              className={`h-7 px-2.5 rounded-lg text-xs font-semibold border flex items-center gap-1 cursor-pointer transition-colors ${
                showCarbonNumbers
                  ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)]/60 text-[var(--text-primary)]'
                  : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-muted)]'
              }`}
            >
              <Hash className="w-3.5 h-3.5" />
              <span>C1–C6</span>
            </button>
          </div>

          {/* Animated SVG Chair-Flip Stage (clickable carbon nodes!) */}
          <div className="rounded-xl bg-[#090B16] border border-white/10 p-3 relative overflow-hidden">
            <svg
              viewBox="0 0 340 236"
              className="w-full h-56 overflow-visible select-none"
              role="img"
              aria-label={`Animated cyclohexane ring in ${progressState.conformerName} conformation. Click any carbon 1 to 6 to edit substituents.`}
            >
              {/* Subtle reference plane */}
              <ellipse
                cx="168"
                cy="126"
                rx="116"
                ry="32"
                fill="none"
                stroke="#7C5CFF"
                strokeOpacity="0.16"
                strokeDasharray="4 4"
              />

              {/* Intramolecular 1,3-Diaxial O-H···O Hydrogen Bond Bridge */}
              {hBondBridgeCoords && (
                <g opacity={hBondBridgeCoords.opacity}>
                  <line
                    x1={hBondBridgeCoords.p1.x}
                    y1={hBondBridgeCoords.p1.y}
                    x2={hBondBridgeCoords.p2.x}
                    y2={hBondBridgeCoords.p2.y}
                    stroke="#34D399"
                    strokeWidth="2.4"
                    strokeDasharray="4 3"
                  />
                  <text
                    x={(hBondBridgeCoords.p1.x + hBondBridgeCoords.p2.x) / 2}
                    y={Math.min(hBondBridgeCoords.p1.y, hBondBridgeCoords.p2.y) - 10}
                    textAnchor="middle"
                    fill="#34D399"
                    className="text-[10px] font-mono-tabular font-bold"
                  >
                    1,3-Diaxial H-Bond (−13.0 kJ/mol)
                  </text>
                </g>
              )}

              {/* 1,3-Diaxial Steric Clash Lines when axial bulky group present without H-bond */}
              {showDiaxialGuides &&
                showAxial &&
                isNearChair1 &&
                !hBondBridgeCoords &&
                ring[0].up !== 'H' && (
                  <g opacity={Math.max(0, 1 - progress / 22)}>
                    <line
                      x1={bondDescriptors[0].upEnd.x}
                      y1={bondDescriptors[0].upEnd.y}
                      x2={bondDescriptors[2].upEnd.x}
                      y2={bondDescriptors[2].upEnd.y}
                      stroke="#FBBF24"
                      strokeWidth="1.6"
                      strokeDasharray="4 3"
                    />
                    <line
                      x1={bondDescriptors[0].upEnd.x}
                      y1={bondDescriptors[0].upEnd.y}
                      x2={bondDescriptors[4].upEnd.x}
                      y2={bondDescriptors[4].upEnd.y}
                      stroke="#FBBF24"
                      strokeWidth="1.6"
                      strokeDasharray="4 3"
                    />
                    <text
                      x="186"
                      y="32"
                      textAnchor="middle"
                      fill="#FBBF24"
                      className="text-[10px] font-mono-tabular font-bold"
                    >
                      1,3-Diaxial Clash (C1–C3–C5)
                    </text>
                  </g>
                )}

              {/* Flagpole Repulsion in Boat */}
              {showDiaxialGuides && isNearBoat && (
                <g opacity={Math.max(0, 1 - Math.abs(progress - 50) / 12)}>
                  <path
                    d={`M ${ringPts[3].x + 12} ${ringPts[3].y - 16} Q 168 34 ${ringPts[0].x - 12} ${ringPts[0].y - 16}`}
                    fill="none"
                    stroke="#FB7185"
                    strokeWidth="2"
                    strokeDasharray="4 3"
                  />
                  <text
                    x="168"
                    y="36"
                    textAnchor="middle"
                    fill="#FB7185"
                    className="text-[10px] font-mono-tabular font-bold"
                  >
                    Flagpole H···H Repulsion
                  </text>
                </g>
              )}

              {/* Back ring bonds */}
              {[
                [3, 4],
                [4, 5],
                [5, 0],
              ].map(([a, b]) => (
                <line
                  key={`back-${a}-${b}`}
                  x1={ringPts[a].x}
                  y1={ringPts[a].y}
                  x2={ringPts[b].x}
                  y2={ringPts[b].y}
                  stroke="#64748B"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              ))}

              {/* Axial & Equatorial Bonds + Multi-Substituent Badges */}
              {bondDescriptors.map(
                ({ idx, c, upEnd, dnEnd, upRole, downRole, upGroup, dnGroup }) => {
                  const hasUpSub = upGroup !== 'H';
                  const hasDnSub = dnGroup !== 'H';
                  const showUp =
                    hasUpSub || (upRole === 'axial' ? showAxial : showEquatorial);
                  const showDn =
                    hasDnSub || (downRole === 'axial' ? showAxial : showEquatorial);

                  const upColor = upRole === 'axial' ? '#FB7185' : '#34D399';
                  const dnColor = downRole === 'axial' ? '#FB7185' : '#34D399';

                  return (
                    <g key={`bonds-${idx}`}>
                      {showUp && (
                        <>
                          <line
                            x1={c.x}
                            y1={c.y}
                            x2={upEnd.x}
                            y2={upEnd.y}
                            stroke={hasUpSub ? '#A78BFA' : upColor}
                            strokeWidth={hasUpSub ? 3.8 : 2}
                            strokeLinecap="round"
                          />
                          {hasUpSub ? (
                            <g>
                              <circle
                                cx={upEnd.x}
                                cy={upEnd.y}
                                r={upGroup === 'tBu' || upGroup === 'COOH' ? 14 : 11.5}
                                fill={upColor}
                                stroke="#FFFFFF"
                                strokeWidth="1.8"
                              />
                              <text
                                x={upEnd.x}
                                y={upEnd.y}
                                textAnchor="middle"
                                dominantBaseline="central"
                                fill="#090A14"
                                className="text-[8.5px] font-mono-tabular font-extrabold"
                              >
                                {CHAIR_GROUP_LIBRARY[upGroup].formula}
                              </text>
                            </g>
                          ) : (
                            <text
                              x={upEnd.x}
                              y={upEnd.y - 6}
                              textAnchor="middle"
                              fill={upColor}
                              className="text-[8.5px] font-mono-tabular font-bold"
                            >
                              {upRole === 'axial' ? 'a' : 'e'}
                            </text>
                          )}
                        </>
                      )}

                      {showDn && (
                        <>
                          <line
                            x1={c.x}
                            y1={c.y}
                            x2={dnEnd.x}
                            y2={dnEnd.y}
                            stroke={hasDnSub ? '#38BDF8' : dnColor}
                            strokeWidth={hasDnSub ? 3.8 : 1.9}
                            strokeOpacity={hasDnSub ? 1 : 0.8}
                            strokeLinecap="round"
                          />
                          {hasDnSub ? (
                            <g>
                              <circle
                                cx={dnEnd.x}
                                cy={dnEnd.y}
                                r={dnGroup === 'tBu' || dnGroup === 'COOH' ? 14 : 11.5}
                                fill={dnColor}
                                stroke="#FFFFFF"
                                strokeWidth="1.8"
                              />
                              <text
                                x={dnEnd.x}
                                y={dnEnd.y}
                                textAnchor="middle"
                                dominantBaseline="central"
                                fill="#090A14"
                                className="text-[8.5px] font-mono-tabular font-extrabold"
                              >
                                {CHAIR_GROUP_LIBRARY[dnGroup].formula}
                              </text>
                            </g>
                          ) : (
                            <text
                              x={dnEnd.x}
                              y={dnEnd.y + 10}
                              textAnchor="middle"
                              fill={dnColor}
                              opacity="0.82"
                              className="text-[8.5px] font-mono-tabular font-bold"
                            >
                              {downRole === 'axial' ? 'a' : 'e'}
                            </text>
                          )}
                        </>
                      )}
                    </g>
                  );
                },
              )}

              {/* Front bold ring bonds */}
              {[
                [0, 1],
                [1, 2],
                [2, 3],
              ].map(([a, b]) => (
                <line
                  key={`front-${a}-${b}`}
                  x1={ringPts[a].x}
                  y1={ringPts[a].y}
                  x2={ringPts[b].x}
                  y2={ringPts[b].y}
                  stroke="#E2E8F0"
                  strokeWidth="4.8"
                  strokeLinecap="round"
                />
              ))}

              {/* Clickable Carbon Nodes (C1..C6) */}
              {ringPts.map((pt, idx) => {
                const isSelected = idx === selectedCarbonIdx;
                const hasSub = ring[idx].up !== 'H' || ring[idx].down !== 'H';
                return (
                  <g
                    key={`c-${idx}`}
                    onClick={() => {
                      setSelectedCarbonIdx(idx);
                      triggerSensoryFeedback('atomSelect', { element: 'C' });
                    }}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isSelected ? 10 : hasSub ? 8 : 6.5}
                      fill={isSelected ? '#7C5CFF' : hasSub ? '#334155' : '#1E293B'}
                      stroke={isSelected ? '#FFFFFF' : '#94A3B8'}
                      strokeWidth={isSelected ? 2.4 : 1.6}
                    />
                    {showCarbonNumbers && (
                      <text
                        x={pt.x}
                        y={pt.y + 0.5}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill="#FFFFFF"
                        className="text-[8.5px] font-mono-tabular font-bold pointer-events-none"
                      >
                        {idx + 1}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10 text-[11px] font-mono-tabular text-[#CBD5E1]">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#FB7185] inline-block" />
                Axial (a)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#34D399] inline-block" />
                Equatorial (e)
              </span>
              <span className="text-[#A78BFA]">UP stays UP on flip</span>
            </div>
          </div>

          {/* Stage Stepper + Reaction Coordinate Scrubber */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <label htmlFor="chair-flip-slider" className="font-semibold text-[var(--text-secondary)]">
                Ring-Flip Coordinate
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => stepStage(-1)}
                  aria-label="Previous chair-flip stage"
                  className="h-7 px-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] text-[11px] font-semibold text-[var(--text-primary)] flex items-center gap-0.5 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Prev</span>
                </button>
                <span className="font-mono-tabular font-bold w-10 text-center" style={{ color: 'var(--accent-primary)' }}>
                  {Math.round(progress)}%
                </span>
                <button
                  type="button"
                  onClick={() => stepStage(1)}
                  aria-label="Next chair-flip stage"
                  className="h-7 px-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] text-[11px] font-semibold text-[var(--text-primary)] flex items-center gap-0.5 cursor-pointer"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <input
              id="chair-flip-slider"
              type="range"
              aria-label="Cyclohexane chair-flip reaction coordinate"
              min={0}
              max={100}
              step={1}
              value={Math.round(progress)}
              onChange={(e) => {
                setIsPlaying(false);
                targetStopRef.current = null;
                setProgress(Number(e.target.value));
              }}
              className="w-full accent-[var(--accent-primary)]"
            />
            <div className="flex flex-wrap gap-1.5 justify-center">
              {SNAP_STAGES.map((st) => {
                const active = Math.abs(progress - st.p) <= 4;
                return (
                  <button
                    key={st.label}
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      targetStopRef.current = null;
                      setProgress(st.p);
                    }}
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--accent-primary)',
                            color: 'var(--accent-contrast)',
                            borderColor: 'var(--accent-primary)',
                          }
                        : undefined
                    }
                    className={`px-2 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                      active
                        ? ''
                        : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {st.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Multi-Substituent Carbon Inspector + Synced Planar 2D Wedge-Dash Hexagon */}
          <div className="p-3.5 rounded-xl bg-[var(--bg-surface-muted)]/85 border border-[var(--border-hairline)] grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
            {/* Planar 2D Hexagon Reference (4 cols) */}
            <div className="sm:col-span-4 flex flex-col items-center">
              <span className="text-[10px] font-medium text-[var(--text-muted)] mb-1">
                2D Planar Reference
              </span>
              <svg
                viewBox="0 0 140 140"
                className="w-32 h-32 overflow-visible select-none"
                role="img"
                aria-label="Synchronized 2D planar cyclohexane hexagon showing wedge UP and dash DOWN groups"
              >
                <polygon
                  points={PLANAR_HEX_PTS.map((p) => `${p.x},${p.y}`).join(' ')}
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.45"
                  strokeWidth="2.2"
                />
                {PLANAR_HEX_PTS.map((pt, idx) => {
                  const isSel = idx === selectedCarbonIdx;
                  const up = ring[idx].up;
                  const dn = ring[idx].down;
                  const dx = pt.x - 70;
                  const dy = pt.y - 70;
                  const len = Math.hypot(dx, dy) || 1;
                  const ux = dx / len;
                  const uy = dy / len;
                  return (
                    <g
                      key={`hex-${idx}`}
                      onClick={() => setSelectedCarbonIdx(idx)}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isSel ? 9 : 6.5}
                        fill={isSel ? 'var(--accent-primary)' : 'var(--bg-surface)'}
                        stroke={isSel ? 'var(--accent-primary)' : 'var(--border-strong)'}
                        strokeWidth="1.8"
                      />
                      <text
                        x={pt.x}
                        y={pt.y + 0.5}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill={isSel ? 'var(--accent-contrast)' : 'var(--text-primary)'}
                        className="text-[8px] font-mono-tabular font-bold"
                      >
                        {idx + 1}
                      </text>
                      {up !== 'H' && (
                        <text
                          x={pt.x + ux * 18}
                          y={pt.y + uy * 16 - 5}
                          textAnchor="middle"
                          fill="var(--accent-primary)"
                          className="text-[8.5px] font-mono-tabular font-bold"
                        >
                          ▲{CHAIR_GROUP_LIBRARY[up].formula}
                        </text>
                      )}
                      {dn !== 'H' && (
                        <text
                          x={pt.x + ux * 18}
                          y={pt.y + uy * 16 + 7}
                          textAnchor="middle"
                          fill="var(--accent-secondary)"
                          className="text-[8.5px] font-mono-tabular font-bold"
                        >
                          ▽{CHAIR_GROUP_LIBRARY[dn].formula}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Accessible Carbon Selector & UP/DOWN Controls (8 cols) */}
            <div className="sm:col-span-8 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1" role="group" aria-label="Select ring carbon 1 through 6">
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <button
                      key={`csel-${i}`}
                      type="button"
                      data-testid={`chair-select-c${i + 1}`}
                      onClick={() => setSelectedCarbonIdx(i)}
                      style={
                        selectedCarbonIdx === i
                          ? {
                              backgroundColor: 'var(--accent-primary)',
                              color: 'var(--accent-contrast)',
                            }
                          : undefined
                      }
                      className={`w-7 h-7 rounded-lg text-[11px] font-mono-tabular font-bold border cursor-pointer transition-colors ${
                        selectedCarbonIdx === i
                          ? 'border-transparent'
                          : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      C{i + 1}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={swapSelectedCarbonBonds}
                  className="text-[11px] font-semibold hover:underline cursor-pointer"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  Invert C{selectedCarbonIdx + 1}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="block space-y-1">
                  <span className="text-[11px] text-[var(--text-muted)] block">
                    C{selectedCarbonIdx + 1} UP (▲ Wedge ·{' '}
                    <strong className={selectedDesc.upRole === 'axial' ? 'text-rose-500' : 'text-emerald-600'}>
                      {selectedDesc.upRole === 'axial' ? 'Axial' : 'Eq'}
                    </strong>
                    )
                  </span>
                  <select
                    aria-label={`Carbon ${selectedCarbonIdx + 1} UP substituent`}
                    data-testid="chair-up-select"
                    value={ring[selectedCarbonIdx].up}
                    onChange={(e) =>
                      updateCarbonBond(selectedCarbonIdx, 'up', e.target.value as ChairGroupId)
                    }
                    className="w-full h-8 px-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs font-mono-tabular text-[var(--text-primary)]"
                  >
                    {ALL_CHAIR_GROUP_IDS.map((gid) => (
                      <option key={gid} value={gid}>
                        {CHAIR_GROUP_LIBRARY[gid].formula} ({CHAIR_GROUP_LIBRARY[gid].aValueKjMol} kJ)
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] text-[var(--text-muted)] block">
                    C{selectedCarbonIdx + 1} DOWN (▽ Dash ·{' '}
                    <strong className={selectedDesc.downRole === 'axial' ? 'text-rose-500' : 'text-emerald-600'}>
                      {selectedDesc.downRole === 'axial' ? 'Axial' : 'Eq'}
                    </strong>
                    )
                  </span>
                  <select
                    aria-label={`Carbon ${selectedCarbonIdx + 1} DOWN substituent`}
                    data-testid="chair-down-select"
                    value={ring[selectedCarbonIdx].down}
                    onChange={(e) =>
                      updateCarbonBond(selectedCarbonIdx, 'down', e.target.value as ChairGroupId)
                    }
                    className="w-full h-8 px-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs font-mono-tabular text-[var(--text-primary)]"
                  >
                    {ALL_CHAIR_GROUP_IDS.map((gid) => (
                      <option key={gid} value={gid}>
                        {CHAIR_GROUP_LIBRARY[gid].formula} ({CHAIR_GROUP_LIBRARY[gid].aValueKjMol} kJ)
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT (6 cols): Clickable Potential Energy Curve + Live Thermodynamics + Boltzmann */}
        <div className="lg:col-span-6 ios-card p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-xs font-medium" style={{ color: 'var(--accent-primary)' }}>
                Active Conformer
              </p>
              <h3
                data-testid="chair-conformer-name"
                className="font-editorial text-xl font-semibold text-[var(--text-primary)]"
              >
                {progressState.conformerName}
              </h3>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-[var(--text-muted)]">Relative Energy</p>
              <p
                data-testid="chair-energy-readout"
                className="font-mono-tabular text-2xl font-bold text-sky-600 dark:text-[#38BDF8]"
              >
                +{progressState.energyKjMol}{' '}
                <span className="text-xs font-normal text-[var(--text-secondary)]">kJ/mol</span>
              </p>
            </div>
          </div>

          {/* Clickable Potential Energy Diagram */}
          <div className="rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] p-3">
            <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] mb-1">
              <span>Ring-Flip Energy Profile (click curve to jump)</span>
              <span className="font-mono-tabular">Barrier ~45 kJ/mol</span>
            </div>
            <svg
              viewBox="0 0 400 185"
              onClick={handleGraphClick}
              className="w-full h-44 cursor-crosshair"
              role="img"
              aria-label="Clickable cyclohexane chair-flip potential energy diagram"
            >
              <defs>
                <linearGradient id="chairEnergyGrad2" x1="0" x2="1" y1="0" y2="0">
                  <stop offset="0%" stopColor={equilibrium.deltaGKjMol > 0 ? '#34D399' : '#FB7185'} />
                  <stop offset="16%" stopColor="#FB7185" />
                  <stop offset="50%" stopColor="#FBBF24" />
                  <stop offset="84%" stopColor="#FB7185" />
                  <stop offset="100%" stopColor={equilibrium.deltaGKjMol <= 0 ? '#34D399' : '#FB7185'} />
                </linearGradient>
                <linearGradient id="chairAreaFill2" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="var(--accent-primary)" stopOpacity="0.2" />
                  <stop offset="100%" stopColor="var(--accent-primary)" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {[0, 20, 40, 60].filter((v) => v <= maxEnergyAxis).map((eVal) => {
                const y = 152 - (eVal / maxEnergyAxis) * 124;
                return (
                  <g key={eVal}>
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
                      {eVal}
                    </text>
                  </g>
                );
              })}

              <path d={`${energyCurvePath} L 376 152 L 36 152 Z`} fill="url(#chairAreaFill2)" />
              <path
                d={energyCurvePath}
                fill="none"
                stroke="url(#chairEnergyGrad2)"
                strokeWidth="3"
                strokeLinecap="round"
              />

              {[
                { p: 0, label: 'Chair 1' },
                { p: 16, label: 'HC' },
                { p: 33, label: 'TB' },
                { p: 50, label: 'Boat' },
                { p: 67, label: 'TB' },
                { p: 84, label: 'HC' },
                { p: 100, label: 'Chair 2' },
              ].map((m) => {
                const x = 36 + (m.p / 100) * 340;
                return (
                  <text
                    key={`${m.p}-${m.label}`}
                    x={x}
                    y="174"
                    textAnchor="middle"
                    fill="currentColor"
                    opacity="0.65"
                    className="text-[9px] font-mono-tabular"
                  >
                    {m.label}
                  </text>
                );
              })}

              <line
                x1={activeDot.x}
                y1={activeDot.y}
                x2={activeDot.x}
                y2="152"
                stroke="var(--accent-primary)"
                strokeWidth="1.5"
                strokeDasharray="3 3"
              />
              <circle
                cx={activeDot.x}
                cy={activeDot.y}
                r="5.5"
                fill="var(--accent-primary)"
                stroke="#FFFFFF"
                strokeWidth="2"
              />
            </svg>
          </div>

          {/* Thermodynamic Equilibrium Metrics */}
          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="p-2.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
              <p className="text-[11px] text-[var(--text-muted)]">ΔG° (C2 − C1)</p>
              <p className="font-mono-tabular text-sm font-bold text-[var(--text-primary)] mt-0.5">
                {equilibrium.deltaGKjMol > 0 ? `+${equilibrium.deltaGKjMol}` : equilibrium.deltaGKjMol} kJ/mol
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
              <p className="text-[11px] text-[var(--text-muted)]">K_eq (C2 / C1)</p>
              <p className="font-mono-tabular text-sm font-bold text-sky-600 dark:text-[#38BDF8] mt-0.5">
                {equilibrium.keqChair2OverChair1 >= 1000
                  ? equilibrium.keqChair2OverChair1.toExponential(1)
                  : equilibrium.keqChair2OverChair1}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
              <p className="text-[11px] text-[var(--text-muted)]">Favored State</p>
              <p className="font-mono-tabular text-xs font-bold text-emerald-600 dark:text-[#34D399] mt-1">
                {equilibrium.isLocked ? `${equilibrium.favoredChair} (Lock)` : equilibrium.favoredChair}
              </p>
            </div>
          </div>

          {/* Temperature-Adjustable Boltzmann Chair 1 vs Chair 2 Distribution */}
          <div className="p-3.5 rounded-xl bg-[var(--bg-surface-muted)]/85 border border-[var(--border-hairline)] space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                <Thermometer className="w-3.5 h-3.5" style={{ color: 'var(--accent-secondary)' }} />
                Chair Equilibrium Distribution
              </span>
              <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                T = {tempK} K
              </span>
            </div>

            <input
              type="range"
              aria-label="Chair equilibrium temperature in Kelvin"
              min={200}
              max={500}
              step={10}
              value={tempK}
              onChange={(e) => setTempK(Number(e.target.value))}
              className="w-full accent-[var(--accent-secondary)]"
            />

            <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
              <div
                style={{ width: `${equilibrium.chair1Pct}%` }}
                className="bg-amber-500 transition-all duration-200"
                title={`Chair 1: ${equilibrium.chair1Pct}%`}
              />
              <div
                style={{ width: `${equilibrium.chair2Pct}%` }}
                className="bg-emerald-500 transition-all duration-200"
                title={`Chair 2: ${equilibrium.chair2Pct}%`}
              />
            </div>

            <div className="flex items-center justify-between text-[11px] font-mono-tabular">
              <span className="text-amber-700 dark:text-[#FBBF24] font-semibold">
                Chair 1: {equilibrium.chair1Pct}% (E = {equilibrium.chair1StrainKjMol} kJ)
              </span>
              <span className="text-emerald-700 dark:text-[#34D399] font-semibold">
                Chair 2: {equilibrium.chair2Pct}% (E = {equilibrium.chair2StrainKjMol} kJ)
              </span>
            </div>
          </div>

          {/* Axial Penalty Summary for Both Chairs */}
          <div className="p-3.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs text-[var(--text-secondary)] space-y-1.5 leading-relaxed">
            <p>
              <strong className="text-[var(--text-primary)]">Chair 1 Axial Groups: </strong>
              {equilibrium.chair1AxialLabels.length > 0
                ? equilibrium.chair1AxialLabels.join(', ')
                : 'None (all substituents equatorial!)'}
              {equilibrium.hasDiaxialHBondChair1 && (
                <span className="text-emerald-600 dark:text-[#34D399] font-semibold">
                  {' '}
                  · +1,3-Diaxial H-bond stabilized!
                </span>
              )}
            </p>
            <p>
              <strong className="text-[var(--text-primary)]">Chair 2 Axial Groups: </strong>
              {equilibrium.chair2AxialLabels.length > 0
                ? equilibrium.chair2AxialLabels.join(', ')
                : 'None (all substituents equatorial!)'}
              {equilibrium.hasDiaxialHBondChair2 && (
                <span className="text-emerald-600 dark:text-[#34D399] font-semibold">
                  {' '}
                  · +1,3-Diaxial H-bond stabilized!
                </span>
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
