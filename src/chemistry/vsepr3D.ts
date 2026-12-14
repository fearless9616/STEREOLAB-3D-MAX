import type { Atom3D, Bond3D, Molecule3D } from '../types/chemistry';
import { analyzeMolecularEffects3D } from './molecularEffects3D';

export interface LonePairLobe3D {
  id: string;
  atomId: number;
  element: string;
  origin: [number, number, number];
  direction: [number, number, number];
  stericNumber: number;
  bondPairs: number;
  lonePairsOnAtom: number;
  isEquatorialTbp: boolean;
  phaseOffset: number;
}

export interface BondDensityCloud3D {
  id: string;
  fromId: number;
  toId: number;
  order: 1 | 2 | 3;
  midpoint: [number, number, number];
  direction: [number, number, number];
  length: number;
  phaseOffset: number;
}

export interface RepulsionVector3D {
  id: string;
  atomId: number;
  kind: 'LP-LP' | 'LP-BP';
  strength: 1 | 2;
  origin: [number, number, number];
  fromDirection: [number, number, number];
  toDirection: [number, number, number];
  pushDirection: [number, number, number];
  arcMidDirection: [number, number, number];
  angleDeg: number;
  label: 'LP–LP' | 'LP–BP';
  phaseOffset: number;
}

export interface AtomVseprSummary3D {
  atomId: number;
  element: string;
  stericNumber: number;
  bondPairs: number;
  lonePairs: number;
  hybridizationLabel: string;
  electronGeometry: string;
  molecularShape: string;
  idealVsActualAngle: string;
  repulsionHierarchy: string;
}

export interface VseprAnalysisReport3D {
  lonePairs: LonePairLobe3D[];
  bondClouds: BondDensityCloud3D[];
  repulsionVectors: RepulsionVector3D[];
  atomSummaries: AtomVseprSummary3D[];
  focalSummary: AtomVseprSummary3D | null;
}

type Vec3 = [number, number, number];

const VALENCE_ELECTRONS: Record<string, number> = {
  H: 1,
  D: 1,
  T: 1,
  Li: 1,
  Na: 1,
  K: 1,
  Be: 2,
  Mg: 2,
  Ca: 2,
  B: 3,
  Al: 3,
  C: 4,
  Si: 4,
  N: 5,
  P: 5,
  As: 5,
  O: 6,
  S: 6,
  Se: 6,
  F: 7,
  Cl: 7,
  Br: 7,
  I: 7,
  He: 2,
  Ne: 8,
  Ar: 8,
  Kr: 8,
  Xe: 8,
};

const TERMINAL_HALOGENS = new Set(['F', 'Cl', 'Br', 'I']);

function normVec(v: Vec3): Vec3 {
  const len = Math.hypot(v[0], v[1], v[2]);
  if (len < 1e-6) return [0, 1, 0];
  return [v[0] / len, v[1] / len, v[2] / len];
}

function addVec(a: Vec3, b: Vec3): Vec3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function subVec(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function scaleVec(v: Vec3, s: number): Vec3 {
  return [v[0] * s, v[1] * s, v[2] * s];
}

function dotVec(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function crossVec(a: Vec3, b: Vec3): Vec3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function angleDegBetween(a: Vec3, b: Vec3): number {
  const c = Math.max(-1, Math.min(1, dotVec(normVec(a), normVec(b))));
  return (Math.acos(c) * 180) / Math.PI;
}

function anyPerp(u: Vec3, hint?: Vec3): Vec3 {
  if (hint) {
    const c = crossVec(u, hint);
    if (Math.hypot(c[0], c[1], c[2]) > 1e-3) return normVec(c);
  }
  const fallback: Vec3 = Math.abs(u[2]) < 0.82 ? [0, 0, 1] : [0, 1, 0];
  const c = crossVec(u, fallback);
  if (Math.hypot(c[0], c[1], c[2]) > 1e-4) return normVec(c);
  return normVec(crossVec(u, [1, 0, 0]));
}

function classifyVseprGeometry(
  stericNumber: number,
  bondPairs: number,
  lonePairs: number,
  element: string,
): {
  hybridizationLabel: string;
  electronGeometry: string;
  molecularShape: string;
  idealVsActualAngle: string;
} {
  const key = `${stericNumber}-${bondPairs}-${lonePairs}`;
  switch (key) {
    case '2-2-0':
      return {
        hybridizationLabel: 'sp',
        electronGeometry: 'Linear',
        molecularShape: 'Linear',
        idealVsActualAngle: '180°',
      };
    case '3-3-0':
      return {
        hybridizationLabel: 'sp²',
        electronGeometry: 'Trigonal Planar',
        molecularShape: 'Trigonal Planar',
        idealVsActualAngle: '120°',
      };
    case '3-2-1':
      return {
        hybridizationLabel: 'sp²',
        electronGeometry: 'Trigonal Planar',
        molecularShape: 'Bent (V-Shape)',
        idealVsActualAngle: '~119° (< 120°)',
      };
    case '3-1-2':
      return {
        hybridizationLabel: 'sp²',
        electronGeometry: 'Trigonal Planar',
        molecularShape: 'Terminal sp² (=O)',
        idealVsActualAngle: '~120° (LP–LP)',
      };
    case '4-4-0':
      return {
        hybridizationLabel: 'sp³',
        electronGeometry: 'Tetrahedral',
        molecularShape: 'Tetrahedral',
        idealVsActualAngle: '109.5°',
      };
    case '4-3-1':
      return {
        hybridizationLabel: 'sp³',
        electronGeometry: 'Tetrahedral',
        molecularShape: 'Trigonal Pyramidal',
        idealVsActualAngle: element === 'N' ? '107° (< 109.5°)' : '~106° (< 109.5°)',
      };
    case '4-2-2':
      return {
        hybridizationLabel: 'sp³',
        electronGeometry: 'Tetrahedral',
        molecularShape: 'Bent (V-Shape)',
        idealVsActualAngle: element === 'O' ? '104.5° (< 109.5°)' : '~102° (< 109.5°)',
      };
    case '4-1-3':
      return {
        hybridizationLabel: 'sp³',
        electronGeometry: 'Tetrahedral',
        molecularShape: 'Terminal Cone (3 LP)',
        idealVsActualAngle: '109.5°',
      };
    case '5-5-0':
      return {
        hybridizationLabel: 'sp³d',
        electronGeometry: 'Trigonal Bipyramidal',
        molecularShape: 'Trigonal Bipyramidal',
        idealVsActualAngle: '90° ax / 120° eq',
      };
    case '5-4-1':
      return {
        hybridizationLabel: 'sp³d',
        electronGeometry: 'Trigonal Bipyramidal',
        molecularShape: 'Seesaw',
        idealVsActualAngle: '102° eq / 173° ax',
      };
    case '5-3-2':
      return {
        hybridizationLabel: 'sp³d',
        electronGeometry: 'Trigonal Bipyramidal',
        molecularShape: 'Bent T-Shape',
        idealVsActualAngle: '~87.5° (< 90°)',
      };
    case '5-2-3':
      return {
        hybridizationLabel: 'sp³d',
        electronGeometry: 'Trigonal Bipyramidal',
        molecularShape: 'Linear',
        idealVsActualAngle: '180° (3 eq LPs)',
      };
    case '6-6-0':
      return {
        hybridizationLabel: 'sp³d²',
        electronGeometry: 'Octahedral',
        molecularShape: 'Octahedral',
        idealVsActualAngle: '90°',
      };
    case '6-5-1':
      return {
        hybridizationLabel: 'sp³d²',
        electronGeometry: 'Octahedral',
        molecularShape: 'Square Pyramidal',
        idealVsActualAngle: '~84.8° (< 90°)',
      };
    case '6-4-2':
      return {
        hybridizationLabel: 'sp³d²',
        electronGeometry: 'Octahedral',
        molecularShape: 'Square Planar',
        idealVsActualAngle: '90° (trans LPs)',
      };
    default:
      return {
        hybridizationLabel: stericNumber >= 6 ? 'sp³d²' : stericNumber === 5 ? 'sp³d' : 'sp³',
        electronGeometry: stericNumber >= 6 ? 'Octahedral' : stericNumber === 5 ? 'TBP' : 'Tetrahedral',
        molecularShape: lonePairs > 0 ? `${bondPairs} BP · ${lonePairs} LP` : `${bondPairs}-Coord`,
        idealVsActualAngle: stericNumber >= 5 ? '90° / 120°' : '109.5°',
      };
  }
}

function solveLonePairDirections(
  atom: Atom3D,
  neighbors: Array<{ neighbor: Atom3D; bond: Bond3D }>,
  lonePairs: number,
  adj: Map<number, Array<{ neighbor: Atom3D; bond: Bond3D }>>,
): { directions: Vec3[]; isEquatorialTbp: boolean } {
  if (lonePairs <= 0 || neighbors.length === 0) {
    return { directions: [], isEquatorialTbp: false };
  }

  const dirs: Vec3[] = neighbors.map(({ neighbor }) =>
    normVec([neighbor.x - atom.x, neighbor.y - atom.y, neighbor.z - atom.z]),
  );

  let sum: Vec3 = [0, 0, 0];
  for (const u of dirs) sum = addVec(sum, u);
  const sumLen = Math.hypot(sum[0], sum[1], sum[2]);
  const stericNumber = neighbors.length + lonePairs;

  // 1 Lone Pair (NH3, SF4 seesaw, BrF5 square pyramidal, SO2/carbene)
  if (lonePairs === 1) {
    if (sumLen > 1e-3) {
      return {
        directions: [normVec(scaleVec(sum, -1))],
        isEquatorialTbp: stericNumber === 5,
      };
    }
    // Fallback if ligands sit symmetrically in a plane
    if (dirs.length >= 2) {
      return { directions: [anyPerp(dirs[0], dirs[1])], isEquatorialTbp: false };
    }
    return { directions: [anyPerp(dirs[0])], isEquatorialTbp: false };
  }

  // 2 Lone Pairs (H2O/-OH/-O-, ClF3 T-shape, XeF4 square planar, carbonyl =O)
  if (lonePairs === 2) {
    // Degree 1 double-bonded (e.g., carbonyl =O, sp2 planar LPs at ±120° from bond)
    if (dirs.length === 1) {
      const nb = neighbors[0].neighbor;
      const nbNeighbors = (adj.get(nb.id) ?? []).filter((e) => e.neighbor.id !== atom.id);
      let planeNormal: Vec3 = [0, 0, 1];
      if (nbNeighbors.length >= 1) {
        const refDir = normVec([
          nbNeighbors[0].neighbor.x - nb.x,
          nbNeighbors[0].neighbor.y - nb.y,
          nbNeighbors[0].neighbor.z - nb.z,
        ]);
        const c = crossVec(dirs[0], refDir);
        if (Math.hypot(c[0], c[1], c[2]) > 1e-3) {
          planeNormal = normVec(c);
        }
      }
      const inPlanePerp = anyPerp(dirs[0], planeNormal);
      // 120° from bond vector dirs[0] -> cos(120°) = -0.5 along dirs[0] ->Wait: -dirs[0] points AWAY from C=O!
      // At 120° from C->O bond (dirs[0] points from O to C), angle from O->C is 120°, so component along dirs[0] is -0.5!
      const c120 = -0.5;
      const s120 = Math.sqrt(3) / 2;
      return {
        directions: [
          normVec(addVec(scaleVec(dirs[0], c120), scaleVec(inPlanePerp, s120))),
          normVec(addVec(scaleVec(dirs[0], c120), scaleVec(inPlanePerp, -s120))),
        ],
        isEquatorialTbp: false,
      };
    }

    // SN = 6, BP = 4, LP = 2 (Square Planar, e.g. XeF4 -> trans ±normal)
    if (dirs.length >= 4 && sumLen < 0.35) {
      let bestNormal: Vec3 = [0, 1, 0];
      let bestArea = 0;
      for (let i = 0; i < dirs.length; i++) {
        for (let j = i + 1; j < dirs.length; j++) {
          const c = crossVec(dirs[i], dirs[j]);
          const area = Math.hypot(c[0], c[1], c[2]);
          if (area > bestArea) {
            bestArea = area;
            bestNormal = normVec(c);
          }
        }
      }
      return {
        directions: [bestNormal, scaleVec(bestNormal, -1)],
        isEquatorialTbp: false,
      };
    }

    // SN = 5, BP = 3, LP = 2 (Bent T-Shape, e.g. ClF3 -> 2 equatorial LPs at 120°)
    if (dirs.length === 3) {
      // Find the two most opposite axial bonds; the third is the equatorial bond
      let minDot = 1;
      let axI = 0;
      let axJ = 1;
      for (let i = 0; i < 3; i++) {
        for (let j = i + 1; j < 3; j++) {
          const d = dotVec(dirs[i], dirs[j]);
          if (d < minDot) {
            minDot = d;
            axI = i;
            axJ = j;
          }
        }
      }
      const eqIdx = [0, 1, 2].find((idx) => idx !== axI && idx !== axJ) ?? 0;
      const eqDir = dirs[eqIdx];
      const axAxis = normVec(subVec(dirs[axI], dirs[axJ]));
      const eqNormal = normVec(crossVec(axAxis, eqDir));
      // Two equatorial LPs sit at ±120° from eqDir in the equatorial plane {eqDir, eqNormal}
      const c60 = 0.5;
      const s60 = Math.sqrt(3) / 2;
      const awayEq = scaleVec(eqDir, -1);
      return {
        directions: [
          normVec(addVec(scaleVec(awayEq, c60), scaleVec(eqNormal, s60))),
          normVec(addVec(scaleVec(awayEq, c60), scaleVec(eqNormal, -s60))),
        ],
        isEquatorialTbp: true,
      };
    }

    // SN = 4, BP = 2, LP = 2 (Bent / V-shape: H2O, -OH, ethers)
    const bisector =
      sumLen > 1e-3 ? normVec(scaleVec(sum, -1)) : anyPerp(dirs[0]);
    const bondCross = crossVec(dirs[0], dirs[1]);
    const planeNormal =
      Math.hypot(bondCross[0], bondCross[1], bondCross[2]) > 1e-3
        ? normVec(bondCross)
        : anyPerp(dirs[0], bisector);
    // LP-LP > LP-BP repulsion opens LP-LP angle slightly beyond 109.5° (~114° -> ±57° half-angle)
    const halfRad = (57 * Math.PI) / 180;
    const c = Math.cos(halfRad);
    const s = Math.sin(halfRad);
    return {
      directions: [
        normVec(addVec(scaleVec(bisector, c), scaleVec(planeNormal, s))),
        normVec(addVec(scaleVec(bisector, c), scaleVec(planeNormal, -s))),
      ],
      isEquatorialTbp: false,
    };
  }

  // 3 Lone Pairs (Linear XeF2 / I3- with 3 equatorial LPs at 120°, or terminal -O cone)
  if (dirs.length === 2 && dotVec(dirs[0], dirs[1]) < -0.75) {
    const axis = dirs[0];
    const e1 = anyPerp(axis);
    const e2 = normVec(crossVec(axis, e1));
    return {
      directions: [0, 1, 2].map((k) => {
        const theta = (k * 2 * Math.PI) / 3;
        return normVec(addVec(scaleVec(e1, Math.cos(theta)), scaleVec(e2, Math.sin(theta))));
      }),
      isEquatorialTbp: true,
    };
  }

  // Terminal 3-LP cone (e.g., N->O-)
  const mainAxis = normVec(scaleVec(dirs[0], -1));
  const e1 = anyPerp(mainAxis);
  const e2 = normVec(crossVec(mainAxis, e1));
  const cosCone = Math.cos((70.5 * Math.PI) / 180);
  const sinCone = Math.sin((70.5 * Math.PI) / 180);
  return {
    directions: [0, 1, 2].map((k) => {
      const theta = (k * 2 * Math.PI) / 3;
      const radial = addVec(scaleVec(e1, Math.cos(theta)), scaleVec(e2, Math.sin(theta)));
      return normVec(addVec(scaleVec(mainAxis, cosCone), scaleVec(radial, sinCone)));
    }),
    isEquatorialTbp: false,
  };
}

/**
 * Deterministic 3D VSEPR electron-density and lone-pair repulsion analyzer.
 * Computes lone-pair orbital directions, bonding electron density clouds,
 * LP–LP vs LP–BP repulsion vectors, and per-atom VSEPR geometry summaries.
 */
export function analyzeMoleculeVsepr3D(
  molecule: Molecule3D,
  selectedAtomId?: number | null,
): VseprAnalysisReport3D {
  const { atoms, bonds } = molecule;
  const atomById = new Map<number, Atom3D>();
  for (const a of atoms) atomById.set(a.id, a);

  const adj = new Map<number, Array<{ neighbor: Atom3D; bond: Bond3D }>>();
  for (const a of atoms) adj.set(a.id, []);
  for (const b of bonds) {
    const a = atomById.get(b.fromId);
    const c = atomById.get(b.toId);
    if (!a || !c) continue;
    adj.get(a.id)?.push({ neighbor: c, bond: b });
    adj.get(c.id)?.push({ neighbor: a, bond: b });
  }

  const effects = analyzeMolecularEffects3D(molecule);
  const coordByPair = new Map<string, { donorId: number; acceptorId: number }>();
  for (const cb of effects.coordinateBonds) {
    const key = `${Math.min(cb.donorId, cb.acceptorId)}-${Math.max(cb.donorId, cb.acceptorId)}`;
    coordByPair.set(key, { donorId: cb.donorId, acceptorId: cb.acceptorId });
  }

  const atomSummaries: AtomVseprSummary3D[] = [];
  const summaryByAtomId = new Map<number, AtomVseprSummary3D>();
  const rawLpByAtom = new Map<number, LonePairLobe3D[]>();

  for (const atom of atoms) {
    const valence = VALENCE_ELECTRONS[atom.element];
    if (valence === undefined || atom.element === 'H' || atom.element === 'D' || atom.element === 'T') {
      continue;
    }

    const neighbors = adj.get(atom.id) ?? [];
    const degree = neighbors.length;
    if (degree === 0) continue;

    // Suppress terminal degree-1 halogens unless user explicitly tapped that halogen
    if (TERMINAL_HALOGENS.has(atom.element) && degree === 1 && atom.id !== selectedAtomId) {
      continue;
    }

    let electronsUsed = 0;
    for (const { neighbor, bond } of neighbors) {
      const pairKey = `${Math.min(atom.id, neighbor.id)}-${Math.max(atom.id, neighbor.id)}`;
      const coord = coordByPair.get(pairKey);
      if (coord) {
        electronsUsed += coord.donorId === atom.id ? 2 : 0;
      } else if (
        bond.kind === 'banana' ||
        (atom.element === 'B' &&
          neighbor.element === 'H' &&
          (adj.get(neighbor.id)?.length ?? 0) === 2)
      ) {
        electronsUsed += 0.5;
      } else {
        electronsUsed += bond.order;
      }
    }

    const remaining = Math.max(0, valence - Math.round(electronsUsed));
    const lonePairCount = Math.floor(remaining / 2);

    // Suppress 3-LP peripheral terminal O (e.g. N->O-) on multi-atom organics unless selected
    if (
      lonePairCount >= 3 &&
      degree === 1 &&
      atoms.length > 6 &&
      atom.id !== selectedAtomId
    ) {
      continue;
    }

    const bondPairs = degree;
    const stericNumber = bondPairs + lonePairCount;
    const geom = classifyVseprGeometry(stericNumber, bondPairs, lonePairCount, atom.element);
    const repulsionHierarchy =
      lonePairCount >= 2
        ? 'LP–LP > LP–BP > BP–BP'
        : lonePairCount === 1
          ? 'LP–BP > BP–BP'
          : 'BP–BP only (symmetric)';

    const summary: AtomVseprSummary3D = {
      atomId: atom.id,
      element: atom.element,
      stericNumber,
      bondPairs,
      lonePairs: lonePairCount,
      hybridizationLabel: geom.hybridizationLabel,
      electronGeometry: geom.electronGeometry,
      molecularShape: geom.molecularShape,
      idealVsActualAngle: geom.idealVsActualAngle,
      repulsionHierarchy,
    };

    atomSummaries.push(summary);
    summaryByAtomId.set(atom.id, summary);

    if (lonePairCount > 0) {
      const solved = solveLonePairDirections(atom, neighbors, lonePairCount, adj);
      const atomLps: LonePairLobe3D[] = solved.directions.map((dir, idx) => ({
        id: `lp-${atom.id}-${idx}`,
        atomId: atom.id,
        element: atom.element,
        origin: [atom.x, atom.y, atom.z],
        direction: dir,
        stericNumber,
        bondPairs,
        lonePairsOnAtom: lonePairCount,
        isEquatorialTbp: solved.isEquatorialTbp,
        phaseOffset: (atom.id * 0.85 + idx * 1.35) % (Math.PI * 2),
      }));
      rawLpByAtom.set(atom.id, atomLps);
    }
  }

  // Pick focal atom: explicit selection first, otherwise dominant lone-pair/steric center
  let focalSummary: AtomVseprSummary3D | null = null;
  if (selectedAtomId != null && summaryByAtomId.has(selectedAtomId)) {
    focalSummary = summaryByAtomId.get(selectedAtomId) ?? null;
  } else if (atomSummaries.length > 0) {
    focalSummary = [...atomSummaries].sort((a, b) => {
      const scoreA =
        (a.lonePairs > 0 ? 1000 : 0) +
        (a.stericNumber >= 5 ? 250 : 0) +
        a.bondPairs * 25 +
        a.lonePairs * 40;
      const scoreB =
        (b.lonePairs > 0 ? 1000 : 0) +
        (b.stericNumber >= 5 ? 250 : 0) +
        b.bondPairs * 25 +
        b.lonePairs * 40;
      if (scoreB !== scoreA) return scoreB - scoreA;
      return a.atomId - b.atomId;
    })[0];
  }

  // Flatten lone pairs (focal atom first, capped cleanly at 10 total lobes)
  const sortedAtomIds = [...rawLpByAtom.keys()].sort((a, b) => {
    if (focalSummary) {
      if (a === focalSummary.atomId) return -1;
      if (b === focalSummary.atomId) return 1;
    }
    return a - b;
  });

  const focusSingleAtom = atoms.length > 6 && focalSummary !== null;
  const targetAtomIds = focusSingleAtom
    ? [focalSummary!.atomId]
    : sortedAtomIds.slice(0, 3);

  const lonePairs: LonePairLobe3D[] = [];
  for (const id of targetAtomIds) {
    if (lonePairs.length >= 10) break;
    const items = rawLpByAtom.get(id) ?? [];
    for (const lp of items) {
      if (lonePairs.length >= 10) break;
      lonePairs.push(lp);
    }
  }

  // Bonding electron-density clouds along sigma bonds around focal / LP atoms
  const bondClouds: BondDensityCloud3D[] = [];
  const relevantAtomIds = new Set<number>();
  if (focalSummary) relevantAtomIds.add(focalSummary.atomId);
  for (const id of targetAtomIds) relevantAtomIds.add(id);

  for (let i = 0; i < bonds.length; i++) {
    const bond = bonds[i];
    if (atoms.length > 6 && !relevantAtomIds.has(bond.fromId) && !relevantAtomIds.has(bond.toId)) {
      continue;
    }
    const a = atomById.get(bond.fromId);
    const b = atomById.get(bond.toId);
    if (!a || !b) continue;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dy, dz);
    if (len < 0.1) continue;
    bondClouds.push({
      id: `bcloud-${bond.fromId}-${bond.toId}`,
      fromId: bond.fromId,
      toId: bond.toId,
      order: bond.order,
      midpoint: [(a.x + b.x) * 0.5, (a.y + b.y) * 0.5, (a.z + b.z) * 0.5],
      direction: [dx / len, dy / len, dz / len],
      length: len,
      phaseOffset: (i * 0.72) % (Math.PI * 2),
    });
  }

  // Repulsion vectors (LP-LP and LP-BP) prioritizing focal atom then up to 2 secondary LP centers
  const repulsionVectors: RepulsionVector3D[] = [];
  let lpLpCount = 0;
  let lpBpCount = 0;

  for (const atomId of targetAtomIds) {
    const atom = atomById.get(atomId);
    const atomLps = rawLpByAtom.get(atomId) ?? [];
    if (!atom || atomLps.length === 0) continue;

    // 1. LP-LP repulsion pairs (excluding symmetric 180° trans pairs like XeF4)
    for (let i = 0; i < atomLps.length; i++) {
      for (let j = i + 1; j < atomLps.length; j++) {
        if (lpLpCount >= 4) break;
        const dirA = atomLps[i].direction;
        const dirB = atomLps[j].direction;
        const ang = angleDegBetween(dirA, dirB);
        if (ang >= 164) continue;
        const midSum = addVec(dirA, dirB);
        const arcMid = Math.hypot(midSum[0], midSum[1], midSum[2]) > 1e-3
          ? normVec(midSum)
          : anyPerp(dirA);
        const pushAway = normVec(subVec(dirA, dirB));
        repulsionVectors.push({
          id: `rep-lplp-${atomId}-${i}-${j}`,
          atomId,
          kind: 'LP-LP',
          strength: 2,
          origin: [atom.x, atom.y, atom.z],
          fromDirection: dirA,
          toDirection: dirB,
          pushDirection: pushAway,
          arcMidDirection: arcMid,
          angleDeg: Math.round(ang * 10) / 10,
          label: 'LP–LP',
          phaseOffset: (atomId * 0.5 + i * 0.9) % (Math.PI * 2),
        });
        lpLpCount++;
      }
    }

    // 2. LP-BP repulsion pairs (lone pair pushing neighboring covalent bonds closer together)
    const neighbors = adj.get(atomId) ?? [];
    for (let li = 0; li < atomLps.length; li++) {
      const lpDir = atomLps[li].direction;
      for (const { neighbor } of neighbors) {
        if (lpBpCount >= 8) break;
        const bpDir = normVec([neighbor.x - atom.x, neighbor.y - atom.y, neighbor.z - atom.z]);
        const ang = angleDegBetween(lpDir, bpDir);
        // Only highlight adjacent compressing repulsions (< 132°; skips 180° opposite bonds)
        if (ang > 132 || ang < 35) continue;

        // Tangential push on the bond away from the lone pair: bpDir - (bpDir · lpDir) * lpDir
        const proj = dotVec(bpDir, lpDir);
        const rawPush = subVec(bpDir, scaleVec(lpDir, proj));
        const pushDirection =
          Math.hypot(rawPush[0], rawPush[1], rawPush[2]) > 1e-3
            ? normVec(rawPush)
            : anyPerp(lpDir);
        const arcMidSum = addVec(lpDir, bpDir);
        const arcMidDirection =
          Math.hypot(arcMidSum[0], arcMidSum[1], arcMidSum[2]) > 1e-3
            ? normVec(arcMidSum)
            : pushDirection;

        repulsionVectors.push({
          id: `rep-lpbp-${atomId}-${li}-${neighbor.id}`,
          atomId,
          kind: 'LP-BP',
          strength: 1,
          origin: [atom.x, atom.y, atom.z],
          fromDirection: lpDir,
          toDirection: bpDir,
          pushDirection,
          arcMidDirection,
          angleDeg: Math.round(ang * 10) / 10,
          label: 'LP–BP',
          phaseOffset: (neighbor.id * 0.65 + li * 1.1) % (Math.PI * 2),
        });
        lpBpCount++;
      }
    }
  }

  return {
    lonePairs,
    bondClouds,
    repulsionVectors,
    atomSummaries,
    focalSummary,
  };
}
