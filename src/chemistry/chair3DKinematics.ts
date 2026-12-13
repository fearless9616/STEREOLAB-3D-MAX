/**
 * Pure 3D Cyclohexane Chair-Flip Kinematics & Substituent Geometry Engine.
 *
 * Computes chemically authentic 3D coordinates for C1–C6 and all 12 tetrahedral
 * UP/DOWN substituents along the canonical Chair 1 (0%) → Half-Chair 1 (16%) →
 * Twist-Boat 1 (33%) → Boat (50%) → Twist-Boat 2 (67%) → Half-Chair 2 (84%) →
 * Chair 2 (100%) conformational itinerary.
 *
 * Zero DOM / React / Three.js dependencies — unit-tested via node:test.
 */

import type { ChairGroupId, ChairRingConfig } from './conformerEngine';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export type ChairCameraPresetId = 'chair' | 'top' | 'side' | 'newman' | 'bottom';

export interface ChairCameraPreset {
  id: ChairCameraPresetId;
  label: string;
  shortLabel: string;
  description: string;
  position: Vec3;
  target: Vec3;
}

export const CHAIR_ZOOM_MIN = 3.6;
export const CHAIR_ZOOM_MAX = 18.0;
export const CHAIR_ZOOM_DEFAULT = 9.4;

export const CHAIR_CAMERA_PRESETS: ChairCameraPreset[] = [
  {
    id: 'chair',
    label: 'Chair 3D',
    shortLabel: 'Chair',
    description: 'Classic oblique 3D chair silhouette',
    position: { x: 2.95, y: 3.45, z: 8.20 },
    target: { x: 0, y: 0.12, z: 0 },
  },
  {
    id: 'top',
    label: 'Top (C₃ Axis)',
    shortLabel: 'Top',
    description: 'Look down C₃ axis: axial points toward you, equatorial radiates outward',
    position: { x: 0.01, y: 9.35, z: 0.52 },
    target: { x: 0, y: 0, z: 0 },
  },
  {
    id: 'side',
    label: 'Side Plane',
    shortLabel: 'Side',
    description: 'Edge-on view: axial bonds run vertically, equatorial along ring equator',
    position: { x: 0.55, y: 0.72, z: 9.35 },
    target: { x: 0, y: 0.12, z: 0 },
  },
  {
    id: 'newman',
    label: 'Newman (C2–C3)',
    shortLabel: 'Newman',
    description: 'Sight down parallel C2–C3 and C6–C5 ring bonds',
    position: { x: 8.15, y: 0.92, z: 4.55 },
    target: { x: 0, y: 0.12, z: 0 },
  },
  {
    id: 'bottom',
    label: 'Bottom Face',
    shortLabel: 'Bottom',
    description: 'Inspect lower-face axial substituents from underneath',
    position: { x: 2.15, y: -8.65, z: 3.15 },
    target: { x: 0, y: -0.05, z: 0 },
  },
];

export function getChairCameraPreset(id: ChairCameraPresetId): ChairCameraPreset {
  return CHAIR_CAMERA_PRESETS.find((p) => p.id === id) ?? CHAIR_CAMERA_PRESETS[0];
}

export function clampChairZoomDistance(distance: number): number {
  return Math.max(CHAIR_ZOOM_MIN, Math.min(CHAIR_ZOOM_MAX, distance));
}

export function computeChairZoomPercent(distance: number): number {
  const clamped = clampChairZoomDistance(distance);
  return Math.round((CHAIR_ZOOM_DEFAULT / clamped) * 100);
}

/* ============================================================================
 * VECTOR MATH HELPERS
 * ============================================================================ */

function vAdd(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

function vSub(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function vScale(v: Vec3, s: number): Vec3 {
  return { x: v.x * s, y: v.y * s, z: v.z * s };
}

function vDot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

function vCross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

export function vLength(v: Vec3): number {
  return Math.hypot(v.x, v.y, v.z);
}

export function vDistance(a: Vec3, b: Vec3): number {
  return vLength(vSub(a, b));
}

function vNormalize(v: Vec3): Vec3 {
  const len = vLength(v);
  if (len < 1e-8) return { x: 0, y: 1, z: 0 };
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

function vLerp(a: Vec3, b: Vec3, t: number): Vec3 {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    z: a.z + (b.z - a.z) * t,
  };
}

/* ============================================================================
 * CANONICAL 3D CYCLOHEXANE CONFORMER KEYFRAMES (Å)
 *
 * Ideal chair (D3d):
 *   C–C bond length = 1.54 Å
 *   Ring radius in XZ = R = 1.452 Å
 *   Pucker height h = ±0.2565 Å  => C–C = sqrt(R² + (2h)²) = 1.540 Å
 *   C–C–C angle = 109.47° (exact tetrahedral sp³!)
 *
 * Indexing (C1..C6, matching CyclohexaneChairWidget):
 *   idx 0 = C1 (right flap, +X): UP in Chair 1, DOWN in Chair 2
 *   idx 1 = C2 (front-right):    DOWN in Chair 1, UP in Chair 2
 *   idx 2 = C3 (front-left):     UP in Chair 1, DOWN in Chair 2
 *   idx 3 = C4 (left flap, -X):  DOWN in Chair 1, UP in Chair 2
 *   idx 4 = C5 (back-left):      UP in Chair 1, DOWN in Chair 2
 *   idx 5 = C6 (back-right):     DOWN in Chair 1, UP in Chair 2
 * ============================================================================ */

const R_CHAIR = 1.452;
const H_CHAIR = 0.2565;

function makeChairRing(sign: 1 | -1): Vec3[] {
  const pts: Vec3[] = [];
  for (let i = 0; i < 6; i++) {
    const theta = (i * Math.PI) / 3; // C1 at 0 (+X), C2 at 60° (+X,+Z), C3 at 120° (-X,+Z), C4 at 180° (-X)
    const y = (i % 2 === 0 ? 1 : -1) * sign * H_CHAIR;
    pts.push({
      x: R_CHAIR * Math.cos(theta),
      y,
      z: R_CHAIR * Math.sin(theta),
    });
  }
  return pts;
}

const RING_3D_CHAIR_1: Vec3[] = makeChairRing(1);
const RING_3D_CHAIR_2: Vec3[] = makeChairRing(-1);

// Half-Chair 1 (16%): C1 flap remains UP, C4 lifts into the C2-C3-C5-C6 plane
const RING_3D_HALF_CHAIR_1: Vec3[] = [
  { x: 1.42, y: 0.42, z: 0.0 },     // C1 (raised flap)
  { x: 0.74, y: -0.22, z: 1.26 },   // C2
  { x: -0.74, y: 0.02, z: 1.28 },   // C3
  { x: -1.48, y: -0.02, z: 0.0 },   // C4 (coplanar TS)
  { x: -0.74, y: 0.02, z: -1.28 },  // C5
  { x: 0.74, y: -0.22, z: -1.26 },  // C6
];

// Twist-Boat 1 (33%): C4 continues upward while ring twists gently around C2-C5 / C3-C6
const RING_3D_TWIST_BOAT_1: Vec3[] = [
  { x: 1.32, y: 0.56, z: -0.14 },   // C1 (bow)
  { x: 0.75, y: -0.34, z: 1.22 },   // C2 (low)
  { x: -0.75, y: -0.06, z: 1.24 },  // C3 (slightly lifted twist)
  { x: -1.32, y: 0.52, z: 0.14 },   // C4 (stern lifting)
  { x: -0.75, y: -0.34, z: -1.22 }, // C5 (low)
  { x: 0.75, y: -0.06, z: -1.24 },  // C6 (slightly lifted twist)
];

// Canonical Boat (50%): C1 and C4 both point UP as bow & stern flagpoles; C2,C3,C5,C6 coplanar bottom
const RING_3D_BOAT: Vec3[] = [
  { x: 1.28, y: 0.68, z: 0.0 },     // C1 (flagpole bow)
  { x: 0.77, y: -0.34, z: 1.25 },   // C2 (bottom front-right)
  { x: -0.77, y: -0.34, z: 1.25 },  // C3 (bottom front-left)
  { x: -1.28, y: 0.68, z: 0.0 },    // C4 (flagpole stern)
  { x: -0.77, y: -0.34, z: -1.25 }, // C5 (bottom back-left)
  { x: 0.77, y: -0.34, z: -1.25 },  // C6 (bottom back-right)
];

// Twist-Boat 2 (67%): opposite twist descending toward Half-Chair 2
const RING_3D_TWIST_BOAT_2: Vec3[] = [
  { x: 1.32, y: 0.52, z: 0.14 },    // C1
  { x: 0.75, y: -0.06, z: 1.24 },   // C2
  { x: -0.75, y: -0.34, z: 1.22 },  // C3
  { x: -1.32, y: 0.56, z: -0.14 },  // C4
  { x: -0.75, y: -0.06, z: -1.24 }, // C5
  { x: 0.75, y: -0.34, z: -1.22 },  // C6
];

// Half-Chair 2 (84%): C4 flap stays UP while C1 flattens before snapping DOWN into Chair 2
const RING_3D_HALF_CHAIR_2: Vec3[] = [
  { x: 1.48, y: -0.02, z: 0.0 },    // C1 (coplanar TS)
  { x: 0.74, y: 0.02, z: 1.28 },    // C2
  { x: -0.74, y: -0.22, z: 1.26 },  // C3
  { x: -1.42, y: 0.42, z: 0.0 },    // C4 (raised flap)
  { x: -0.74, y: -0.22, z: -1.26 }, // C5
  { x: 0.74, y: 0.02, z: -1.28 },   // C6
];

const KEYFRAMES_3D: Array<{ p: number; pts: Vec3[] }> = [
  { p: 0, pts: RING_3D_CHAIR_1 },
  { p: 16, pts: RING_3D_HALF_CHAIR_1 },
  { p: 33, pts: RING_3D_TWIST_BOAT_1 },
  { p: 50, pts: RING_3D_BOAT },
  { p: 67, pts: RING_3D_TWIST_BOAT_2 },
  { p: 84, pts: RING_3D_HALF_CHAIR_2 },
  { p: 100, pts: RING_3D_CHAIR_2 },
];

export interface Carbon3DSnapshot {
  index: number; // 0..5 (C1..C6)
  position: Vec3;
  upDir: Vec3;
  downDir: Vec3;
  upEnd: Vec3;
  downEnd: Vec3;
  upRole: 'axial' | 'equatorial';
  downRole: 'axial' | 'equatorial';
  upGroup: ChairGroupId;
  downGroup: ChairGroupId;
}

export interface SubAtom3D {
  element: 'C' | 'H' | 'O' | 'F' | 'Cl' | 'Br';
  position: Vec3;
  parentIndex: number; // -1 = bonded to ring carbon; >=0 = index within this subAtoms array
}

export interface Chair3DFrame {
  progress: number;
  carbons: Carbon3DSnapshot[];
  flagpoleDistance: number;
}

const COS_HALF_TET = Math.cos((54.7356 * Math.PI) / 180); // 1 / sqrt(3) ≈ 0.57735
const SIN_HALF_TET = Math.sin((54.7356 * Math.PI) / 180); // sqrt(2/3) ≈ 0.81650

function getPrimaryBondLength(group: ChairGroupId): number {
  switch (group) {
    case 'H':
      return 1.09;
    case 'F':
      return 1.38;
    case 'OH':
      return 1.43;
    case 'Cl':
      return 1.76;
    case 'Br':
      return 1.92;
    default:
      return 1.53; // C–C bonds (CH3, C2H5, iPr, tBu, COOH, Ph)
  }
}

/**
 * Samples smoothly interpolated 3D ring carbon positions and exact local tetrahedral
 * UP & DOWN substituent bond vectors at any flip progress [0..100].
 */
export function sampleChair3DFrame(progress: number, ring: ChairRingConfig): Chair3DFrame {
  const p = Math.max(0, Math.min(100, progress));

  let pts: Vec3[] = RING_3D_CHAIR_2;
  for (let i = 0; i < KEYFRAMES_3D.length - 1; i++) {
    const k0 = KEYFRAMES_3D[i];
    const k1 = KEYFRAMES_3D[i + 1];
    if (p >= k0.p && p <= k1.p) {
      const t = (p - k0.p) / (k1.p - k0.p);
      const ease = 0.5 * (1 - Math.cos(Math.PI * t));
      pts = k0.pts.map((pt, idx) => vLerp(pt, k1.pts[idx], ease));
      break;
    }
  }

  // Re-center vertically so the ring centroid sits right at y = 0 throughout the flip
  const avgY = pts.reduce((acc, pt) => acc + pt.y, 0) / 6;
  const centeredPts = pts.map((pt) => ({ x: pt.x, y: pt.y - avgY, z: pt.z }));

  const inSecondHalf = p >= 50;
  const carbons: Carbon3DSnapshot[] = centeredPts.map((c, idx) => {
    const prev = centeredPts[(idx + 5) % 6];
    const next = centeredPts[(idx + 1) % 6];

    const u1 = vNormalize(vSub(prev, c));
    const u2 = vNormalize(vSub(next, c));

    // Outward ring bisector in the local C(i-1)-C(i)-C(i+1) plane
    const outward = vNormalize(vScale(vAdd(u1, u2), -1));

    // Normal perpendicular to the local C-C-C plane, oriented consistently toward +Y (UP)
    let normal = vNormalize(vCross(u1, u2));
    if (normal.y < 0) {
      normal = vScale(normal, -1);
    }

    // Exact sp³ tetrahedral substituent unit vectors (109.47° between UP and DOWN)
    let upDir = vNormalize(vAdd(vScale(outward, COS_HALF_TET), vScale(normal, SIN_HALF_TET)));
    let downDir = vNormalize(vAdd(vScale(outward, COS_HALF_TET), vScale(normal, -SIN_HALF_TET)));

    // Guard so UP always stays strictly above DOWN even in extreme boat twist
    if (upDir.y < downDir.y) {
      const tmp = upDir;
      upDir = downDir;
      downDir = tmp;
    }

    const upGroup = ring[idx].up;
    const downGroup = ring[idx].down;

    const upLen = getPrimaryBondLength(upGroup);
    const dnLen = getPrimaryBondLength(downGroup);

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
      index: idx,
      position: c,
      upDir,
      downDir,
      upEnd: vAdd(c, vScale(upDir, upLen)),
      downEnd: vAdd(c, vScale(downDir, dnLen)),
      upRole,
      downRole,
      upGroup,
      downGroup,
    };
  });

  const flagpoleDistance = vDistance(carbons[0].upEnd, carbons[3].upEnd);

  return {
    progress: p,
    carbons,
    flagpoleDistance,
  };
}

/**
 * Generates an orthonormal basis { axis, perp1, perp2 } aligned along `dir`.
 */
function makeLocalBasis(dir: Vec3): { axis: Vec3; perp1: Vec3; perp2: Vec3 } {
  const axis = vNormalize(dir);
  const ref: Vec3 = Math.abs(axis.y) < 0.85 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
  const perp1 = vNormalize(vCross(axis, ref));
  const perp2 = vNormalize(vCross(axis, perp1));
  return { axis, perp1, perp2 };
}

/**
 * Expands any ChairGroupId attached at `anchorPos` along `bondDir` into realistic
 * 3D multi-atom geometry (e.g. tetrahedral CH3, branched t-Bu, planar Ph, OH, COOH).
 */
export function buildSubstituent3DAtoms(
  group: ChairGroupId,
  carbonPos: Vec3,
  bondDir: Vec3,
): SubAtom3D[] {
  const dir = vNormalize(bondDir);
  const { axis, perp1, perp2 } = makeLocalBasis(dir);
  const rootLen = getPrimaryBondLength(group);
  const rootPos = vAdd(carbonPos, vScale(axis, rootLen));

  // Single-atom substituents
  if (group === 'H') return [{ element: 'H', position: rootPos, parentIndex: -1 }];
  if (group === 'F') return [{ element: 'F', position: rootPos, parentIndex: -1 }];
  if (group === 'Cl') return [{ element: 'Cl', position: rootPos, parentIndex: -1 }];
  if (group === 'Br') return [{ element: 'Br', position: rootPos, parentIndex: -1 }];

  // Hydroxyl: -O-H (bent 104.5°)
  if (group === 'OH') {
    const ohDir = vNormalize(vAdd(vScale(axis, 0.32), vScale(perp1, 0.94)));
    return [
      { element: 'O', position: rootPos, parentIndex: -1 },
      { element: 'H', position: vAdd(rootPos, vScale(ohDir, 0.96)), parentIndex: 0 },
    ];
  }

  // Helper to attach 3 tetrahedral substituents around a carbon pointing along `axis`
  const makeTripod = (
    center: Vec3,
    tripodAxis: Vec3,
    p1: Vec3,
    p2: Vec3,
    bondLen: number,
    phaseOffset = 0,
  ): Vec3[] => {
    const out: Vec3[] = [];
    const cosT = 1 / 3; // cos(70.53°) forward component along C-C extension
    const sinT = Math.sqrt(8) / 3; // sin(70.53°) radial component
    for (let k = 0; k < 3; k++) {
      const ang = phaseOffset + (k * 2 * Math.PI) / 3;
      const radial = vAdd(vScale(p1, Math.cos(ang)), vScale(p2, Math.sin(ang)));
      const d = vNormalize(vAdd(vScale(tripodAxis, cosT), vScale(radial, sinT)));
      out.push(vAdd(center, vScale(d, bondLen)));
    }
    return out;
  };

  // Methyl: -CH3
  if (group === 'CH3') {
    const hPts = makeTripod(rootPos, axis, perp1, perp2, 1.02, Math.PI / 6);
    return [
      { element: 'C', position: rootPos, parentIndex: -1 },
      ...hPts.map((pos): SubAtom3D => ({ element: 'H', position: pos, parentIndex: 0 })),
    ];
  }

  // Ethyl: -CH2-CH3
  if (group === 'C2H5') {
    const atoms: SubAtom3D[] = [{ element: 'C', position: rootPos, parentIndex: -1 }];
    const slots = makeTripod(rootPos, axis, perp1, perp2, 1.48, 0);
    const c2Pos = slots[0];
    atoms.push({ element: 'C', position: c2Pos, parentIndex: 0 });
    // 2 H's on C1
    const h1 = vAdd(rootPos, vScale(vNormalize(vSub(slots[1], rootPos)), 1.0));
    const h2 = vAdd(rootPos, vScale(vNormalize(vSub(slots[2], rootPos)), 1.0));
    atoms.push({ element: 'H', position: h1, parentIndex: 0 });
    atoms.push({ element: 'H', position: h2, parentIndex: 0 });
    // 3 H's on terminal CH3
    const b2 = makeLocalBasis(vSub(c2Pos, rootPos));
    for (const hp of makeTripod(c2Pos, b2.axis, b2.perp1, b2.perp2, 0.98, Math.PI / 3)) {
      atoms.push({ element: 'H', position: hp, parentIndex: 1 });
    }
    return atoms;
  }

  // Isopropyl: -CH(CH3)2
  if (group === 'iPr') {
    const atoms: SubAtom3D[] = [{ element: 'C', position: rootPos, parentIndex: -1 }];
    const slots = makeTripod(rootPos, axis, perp1, perp2, 1.46, 0);
    // Two methyls + one H
    for (let m = 0; m < 2; m++) {
      const mcPos = slots[m];
      const mcIdx = atoms.length;
      atoms.push({ element: 'C', position: mcPos, parentIndex: 0 });
      const bm = makeLocalBasis(vSub(mcPos, rootPos));
      for (const hp of makeTripod(mcPos, bm.axis, bm.perp1, bm.perp2, 0.96, Math.PI / 6)) {
        atoms.push({ element: 'H', position: hp, parentIndex: mcIdx });
      }
    }
    const hPos = vAdd(rootPos, vScale(vNormalize(vSub(slots[2], rootPos)), 1.0));
    atoms.push({ element: 'H', position: hPos, parentIndex: 0 });
    return atoms;
  }

  // tert-Butyl: -C(CH3)3 (massive steric fan!)
  if (group === 'tBu') {
    const atoms: SubAtom3D[] = [{ element: 'C', position: rootPos, parentIndex: -1 }];
    const slots = makeTripod(rootPos, axis, perp1, perp2, 1.48, Math.PI / 6);
    for (let m = 0; m < 3; m++) {
      const mcPos = slots[m];
      const mcIdx = atoms.length;
      atoms.push({ element: 'C', position: mcPos, parentIndex: 0 });
      const bm = makeLocalBasis(vSub(mcPos, rootPos));
      for (const hp of makeTripod(mcPos, bm.axis, bm.perp1, bm.perp2, 0.94, Math.PI / 3)) {
        atoms.push({ element: 'H', position: hp, parentIndex: mcIdx });
      }
    }
    return atoms;
  }

  // Carboxyl: -C(=O)-OH (trigonal planar sp²)
  if (group === 'COOH') {
    const o1Dir = vNormalize(vAdd(vScale(axis, 0.5), vScale(perp1, 0.866)));
    const o2Dir = vNormalize(vAdd(vScale(axis, 0.5), vScale(perp1, -0.866)));
    const o1Pos = vAdd(rootPos, vScale(o1Dir, 1.24));
    const o2Pos = vAdd(rootPos, vScale(o2Dir, 1.34));
    const hDir = vNormalize(vAdd(vScale(axis, 0.85), vScale(perp1, -0.52)));
    const hPos = vAdd(o2Pos, vScale(hDir, 0.96));
    return [
      { element: 'C', position: rootPos, parentIndex: -1 },
      { element: 'O', position: o1Pos, parentIndex: 0 },
      { element: 'O', position: o2Pos, parentIndex: 0 },
      { element: 'H', position: hPos, parentIndex: 2 },
    ];
  }

  // Phenyl: planar 6-carbon benzene ring attached at ipso carbon (rootPos)
  if (group === 'Ph') {
    const r = 1.36;
    const center = vAdd(rootPos, vScale(axis, r));
    const ringC: Vec3[] = [];
    for (let k = 0; k < 6; k++) {
      // k = 0 is ipso carbon at -axis from center (= rootPos)
      const ang = Math.PI + (k * Math.PI) / 3;
      ringC.push(
        vAdd(
          center,
          vAdd(vScale(axis, r * Math.cos(ang)), vScale(perp1, r * Math.sin(ang))),
        ),
      );
    }
    const atoms: SubAtom3D[] = [
      { element: 'C', position: ringC[0], parentIndex: -1 },
      { element: 'C', position: ringC[1], parentIndex: 0 },
      { element: 'C', position: ringC[2], parentIndex: 1 },
      { element: 'C', position: ringC[3], parentIndex: 2 },
      { element: 'C', position: ringC[4], parentIndex: 3 },
      { element: 'C', position: ringC[5], parentIndex: 4 },
    ];
    // 5 aromatic H's on ortho/meta/para carbons (k = 1..5)
    for (let k = 1; k <= 5; k++) {
      const radial = vNormalize(vSub(ringC[k], center));
      atoms.push({
        element: 'H',
        position: vAdd(ringC[k], vScale(radial, 0.98)),
        parentIndex: k,
      });
    }
    return atoms;
  }

  return [{ element: 'C', position: rootPos, parentIndex: -1 }];
}
