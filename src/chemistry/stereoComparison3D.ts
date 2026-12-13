import type { Atom3D, Bond3D, LocalStereoSummary, Molecule3D } from '../types/chemistry';
import {
  analyzeLocalStereochemistry,
  centerAtoms,
  invertChiralityAtAtom,
  reflectMoleculeMirror,
} from './engine';
import {
  ALL_PRESET_MAP,
  CHLOROBUTANE_R,
  CHLOROBUTANE_S,
  CIS_2_BUTENE,
  CYCLOHEXANE_BOAT,
  CYCLOHEXANE_CHAIR,
  DIMETHYLALLENE,
  D_TARTARIC_ACID,
  HYDRACRYLIC_ACID,
  LACTIC_ACID_R,
  LACTIC_ACID_S,
  MESO_TARTARIC_ACID,
  TRANS_2_BUTENE,
} from './presets';

function buildDerivedStereoisomer(config: {
  id: string;
  iupacName: string;
  commonName: string;
  description: string;
  opticalActivityHint?: string;
  geometricHint?: string;
  atoms: Array<[number, string, number, number, number]>;
  bonds: Array<[number, number, 1 | 2 | 3, ('NONE' | 'WEDGE' | 'DASH')?]>;
}): Molecule3D {
  const rawAtoms: Atom3D[] = config.atoms.map(([id, element, x, y, z]) => ({
    id,
    element,
    x,
    y,
    z,
    hybridization: element === 'H' ? 'NONE' : 'SP3',
  }));
  const bonds: Bond3D[] = config.bonds.map(([fromId, toId, order, stereo]) => ({
    fromId,
    toId,
    order,
    stereo: stereo ?? 'NONE',
  }));
  const centered = centerAtoms(rawAtoms);
  const { annotatedAtoms, summary } = analyzeLocalStereochemistry(centered, bonds);

  return {
    id: config.id,
    iupacName: config.iupacName,
    commonName: config.commonName,
    formula: summary.formula,
    molecularWeight: summary.molecularWeight,
    atoms: annotatedAtoms,
    bonds,
    opticalActivityHint: config.opticalActivityHint ?? summary.opticalActivity,
    geometricHint: config.geometricHint,
    source: 'ISOMER',
    description: config.description,
  };
}

// Exact mirror-image enantiomer of (2R,3R)-Tartaric Acid -> (2S,3S)-Tartaric Acid
export const L_TARTARIC_ACID_2S3S: Molecule3D = buildDerivedStereoisomer({
  id: 'l-tartaric-acid-2s3s',
  iupacName: '(2S,3S)-2,3-dihydroxybutanedioic acid',
  commonName: 'D-(-)-Tartaric Acid (2S,3S)',
  opticalActivityHint: 'Optically Active',
  description:
    'Exact non-superimposable mirror image of (2R,3R)-tartaric acid. Both stereocenters invert (2R,3R → 2S,3S); identical melting point and solubility, opposite specific rotation.',
  atoms: D_TARTARIC_ACID.atoms.map((a) => [a.id, a.element, -a.x, a.y, a.z]),
  bonds: D_TARTARIC_ACID.bonds.map((b) => [b.fromId, b.toId, b.order, b.stereo]),
});

// Exact mirror-image enantiomer of (aR)-1,3-Dimethylallene -> (aS)-1,3-Dimethylallene
export const DIMETHYLALLENE_AS: Molecule3D = buildDerivedStereoisomer({
  id: '1-3-dimethylallene-as',
  iupacName: '(aS)-penta-2,3-diene',
  commonName: '(aS)-1,3-Dimethylallene',
  opticalActivityHint: 'Optically Active (Axial Chirality)',
  description:
    'Axial enantiomer of (aR)-penta-2,3-diene. Non-superimposable mirror image arising from perpendicular terminal sp² planes without any chiral carbon.',
  atoms: DIMETHYLALLENE.atoms.map((a) => [a.id, a.element, -a.x, a.y, a.z]),
  bonds: DIMETHYLALLENE.bonds.map((b) => [b.fromId, b.toId, b.order, b.stereo]),
});

// Classic JEE 2-chiral-center unsymmetrical molecule: (2R,3R)-2-bromo-3-chlorobutane
// C2 (id 0): Br (1) > C3-Cl (2) > CH3 (3) > H (4)
// C3 (id 1): Cl (1) > C2-Br (2) > CH3 (3) > H (4)
export const BROMOCHLOROBUTANE_2R3R: Molecule3D = buildDerivedStereoisomer({
  id: '2-bromo-3-chlorobutane-2r3r',
  iupacName: '(2R,3R)-2-bromo-3-chlorobutane',
  commonName: '(2R,3R)-2-Bromo-3-chlorobutane',
  opticalActivityHint: 'Optically Active',
  description:
    'Unsymmetrical 2-chiral-center alkane (2² = 4 stereoisomers, no meso form). Serves as the classic JEE reference for erythro/threo diastereomeric pairs.',
  atoms: [
    // C2 at (-0.77, 0, 0), C3 at (+0.77, 0, 0)
    [0, 'C', -0.77, 0.0, 0.0],
    [1, 'C', 0.77, 0.0, 0.0],
    // C1 methyl on C2 (+Y), C4 methyl on C3 (+Y)
    [2, 'C', -1.36, 1.42, 0.14],
    [3, 'C', 1.36, 1.42, -0.14],
    // C2: Br (+Z wedge), H (-Z dash) -> Br(1) at +Z, C3(2) at +X, CH3(3) at +Y, H(4) at -Z
    // Verify orientation: looking down C2->H (-Z), Br(+Z) is in front; let's place explicitly for clean R at C2 and R at C3:
    [4, 'Br', -1.35, -0.58, -1.52],
    [5, 'H', -1.16, -0.62, 0.88],
    // C3: Cl and H
    [6, 'Cl', 1.32, -0.58, 1.42],
    [7, 'H', 1.16, -0.62, -0.88],
    // Methyl C1 hydrogens
    [8, 'H', -2.44, 1.4, 0.15],
    [9, 'H', -1.04, 1.98, 1.01],
    [10, 'H', -1.03, 1.94, -0.75],
    // Methyl C4 hydrogens
    [11, 'H', 2.44, 1.4, -0.15],
    [12, 'H', 1.04, 1.98, -1.01],
    [13, 'H', 1.03, 1.94, 0.75],
  ],
  bonds: [
    [0, 1, 1],
    [0, 2, 1],
    [1, 3, 1],
    [0, 4, 1, 'DASH'],
    [0, 5, 1, 'WEDGE'],
    [1, 6, 1, 'WEDGE'],
    [1, 7, 1, 'DASH'],
    [2, 8, 1],
    [2, 9, 1],
    [2, 10, 1],
    [3, 11, 1],
    [3, 12, 1],
    [3, 13, 1],
  ],
});

// Diastereomer formed by inverting C3 while keeping C2 fixed:
export const BROMOCHLOROBUTANE_DIASTEREOMER: Molecule3D = (() => {
  const inverted = invertChiralityAtAtom(BROMOCHLOROBUTANE_2R3R, 1);
  const { summary } = analyzeLocalStereochemistry(inverted.atoms, inverted.bonds);
  const c0 = summary.chiralCenters.find((c) => c.atomId === 0)?.configuration ?? 'R';
  const c1 = summary.chiralCenters.find((c) => c.atomId === 1)?.configuration ?? 'S';
  return {
    ...inverted,
    id: '2-bromo-3-chlorobutane-diastereomer',
    iupacName: `(2${c0},3${c1})-2-bromo-3-chlorobutane`,
    commonName: `(2${c0},3${c1})-2-Bromo-3-chlorobutane`,
    opticalActivityHint: 'Optically Active',
    source: 'ISOMER',
    description:
      'Diastereomer obtained by inverting C3 while retaining C2. Non-mirror stereoisomers with distinct boiling points, dipole moments, and chromatographic Rf values.',
  };
})();

// Normalize exact R/S naming of the first 2-bromo-3-chlorobutane isomer from the live CIP engine
const bcbSummary = analyzeLocalStereochemistry(
  BROMOCHLOROBUTANE_2R3R.atoms,
  BROMOCHLOROBUTANE_2R3R.bonds,
).summary;
const bcbC0 = bcbSummary.chiralCenters.find((c) => c.atomId === 0)?.configuration ?? 'R';
const bcbC1 = bcbSummary.chiralCenters.find((c) => c.atomId === 1)?.configuration ?? 'R';

export const BROMOCHLOROBUTANE_A: Molecule3D = {
  ...BROMOCHLOROBUTANE_2R3R,
  iupacName: `(2${bcbC0},3${bcbC1})-2-bromo-3-chlorobutane`,
  commonName: `(2${bcbC0},3${bcbC1})-2-Bromo-3-chlorobutane`,
};

export interface StereoComparisonPreset {
  id: string;
  shortLabel: string;
  title: string;
  category: 'Enantiomers' | 'Diastereomers' | 'Geometric (E/Z)' | 'Conformers' | 'Axial Chirality';
  left: Molecule3D;
  right: Molecule3D;
  jeeFocus: string;
}

export const STEREO_COMPARISON_PRESETS: StereoComparisonPreset[] = [
  {
    id: 'lactic-enantiomers',
    shortLabel: 'Lactic (R / S)',
    title: 'Lactic Acid Enantiomers (2R vs 2S)',
    category: 'Enantiomers',
    left: LACTIC_ACID_R,
    right: LACTIC_ACID_S,
    jeeFocus:
      'Non-superimposable mirror images with 1 stereocenter: identical boiling point, density, and solubility, but equal and opposite optical rotation [α].',
  },
  {
    id: 'tartaric-active-meso',
    shortLabel: 'Tartaric (Active / Meso)',
    title: 'Tartaric Acid Active vs Meso Diastereomers',
    category: 'Diastereomers',
    left: D_TARTARIC_ACID,
    right: MESO_TARTARIC_ACID,
    jeeFocus:
      'One stereocenter matches while the other inverts: (2R,3R) is optically active whereas (2R,3S) has an internal σ plane (meso) with different melting point and solubility.',
  },
  {
    id: 'tartaric-enantiomers',
    shortLabel: 'Tartaric (2R,3R / 2S,3S)',
    title: 'Tartaric Acid Enantiomeric Pair',
    category: 'Enantiomers',
    left: D_TARTARIC_ACID,
    right: L_TARTARIC_ACID_2S3S,
    jeeFocus:
      'Both stereocenters invert simultaneously (2R,3R ↔ 2S,3S). Neither has a symmetry plane; a 1:1 mixture forms a racemic dl-modification (±) separable only via chiral resolution.',
  },
  {
    id: 'butene-ez',
    shortLabel: '2-Butene (E / Z)',
    title: 'trans-(2E) vs cis-(2Z)-But-2-ene',
    category: 'Geometric (E/Z)',
    left: TRANS_2_BUTENE,
    right: CIS_2_BUTENE,
    jeeFocus:
      'Restricted rotation across the C=C π-bond generates geometric diastereomers: trans (E) has μ = 0 D and higher melting point; cis (Z) has μ = 0.33 D and higher boiling point.',
  },
  {
    id: 'bromochlorobutane-diast',
    shortLabel: '2-Br-3-Cl-Butane (Diast.)',
    title: '2-Bromo-3-chlorobutane Diastereomers',
    category: 'Diastereomers',
    left: BROMOCHLOROBUTANE_A,
    right: BROMOCHLOROBUTANE_DIASTEREOMER,
    jeeFocus:
      'Unsymmetrical 2-chiral-center diastereomers (erythro vs threo): retain configuration at C2 while inverting C3. Differ in dipole moment, boiling point, and chromatographic Rf.',
  },
  {
    id: 'chlorobutane-enantiomers',
    shortLabel: '2-Chlorobutane (R / S)',
    title: '2-Chlorobutane SN2 Walden Pair',
    category: 'Enantiomers',
    left: CHLOROBUTANE_R,
    right: CHLOROBUTANE_S,
    jeeFocus:
      'Model JEE haloalkane for SN2 backside attack (100% Walden inversion R → S) vs SN1 planar carbocation intermediate (racemization).',
  },
  {
    id: 'allene-axial',
    shortLabel: 'Allene (aR / aS)',
    title: '1,3-Dimethylallene Axial Enantiomers',
    category: 'Axial Chirality',
    left: DIMETHYLALLENE,
    right: DIMETHYLALLENE_AS,
    jeeFocus:
      'JEE Advanced favorite: optically active WITHOUT any chiral carbon! Orthogonal sp²/sp π-planes prevent superimposition of the (aR) and (aS) mirror images.',
  },
  {
    id: 'cyclohexane-conformers',
    shortLabel: 'Cyclohexane (Chair / Boat)',
    title: 'Cyclohexane Chair vs Boat Conformers',
    category: 'Conformers',
    left: CYCLOHEXANE_CHAIR,
    right: CYCLOHEXANE_BOAT,
    jeeFocus:
      'Interconvertible by C–C σ-bond rotation without breaking bonds: Chair has 0 kJ/mol torsional strain whereas Boat carries +30 kJ/mol flagpole H–H clash and eclipsed strain.',
  },
];

export const COMPARISON_MOLECULE_CATALOG: Molecule3D[] = (() => {
  const map = new Map<string, Molecule3D>();
  const ordered: Molecule3D[] = [
    LACTIC_ACID_R,
    LACTIC_ACID_S,
    HYDRACRYLIC_ACID,
    D_TARTARIC_ACID,
    L_TARTARIC_ACID_2S3S,
    MESO_TARTARIC_ACID,
    TRANS_2_BUTENE,
    CIS_2_BUTENE,
    BROMOCHLOROBUTANE_A,
    BROMOCHLOROBUTANE_DIASTEREOMER,
    CHLOROBUTANE_R,
    CHLOROBUTANE_S,
    DIMETHYLALLENE,
    DIMETHYLALLENE_AS,
    CYCLOHEXANE_CHAIR,
    CYCLOHEXANE_BOAT,
    ...Object.values(ALL_PRESET_MAP),
  ];
  for (const mol of ordered) {
    if (!map.has(mol.id)) map.set(mol.id, mol);
  }
  return Array.from(map.values());
})();

export type StereoisomerRelationKind =
  | 'Identical'
  | 'Enantiomers'
  | 'Diastereomers'
  | 'Geometric Diastereomers (E/Z)'
  | 'Conformational Stereoisomers'
  | 'Constitutional Isomers'
  | 'Different Compounds';

export interface CenterComparisonRow {
  index: number;
  leftAtomId: number | null;
  rightAtomId: number | null;
  leftConfig: 'R' | 'S' | '—';
  rightConfig: 'R' | 'S' | '—';
  status: 'Inverted (R↔S)' | 'Retained' | 'Unmatched';
  leftPriorities: string;
  rightPriorities: string;
}

export interface PropertyComparisonRow {
  property: string;
  comparison: 'Identical' | 'Equal & Opposite' | 'Different' | 'Not Applicable';
  leftValue: string;
  rightValue: string;
  note: string;
}

export interface StereoPairAnalysis {
  relationship: StereoisomerRelationKind;
  badgeText: string;
  headline: string;
  explanation: string;
  sameFormula: boolean;
  sameConnectivity: boolean;
  isMirrorPair: boolean;
  isSuperimposable: boolean;
  superimpositionRmsd: number | null;
  mirrorRmsd: number | null;
  leftSummary: LocalStereoSummary;
  rightSummary: LocalStereoSummary;
  leftIsMeso: boolean;
  rightIsMeso: boolean;
  leftHasAxialChirality: boolean;
  rightHasAxialChirality: boolean;
  centerRows: CenterComparisonRow[];
  propertyRows: PropertyComparisonRow[];
}

function buildConnectivitySignature(mol: Molecule3D): string {
  const atomById = new Map<number, Atom3D>();
  for (const a of mol.atoms) atomById.set(a.id, a);
  const adj = new Map<number, string[]>();
  for (const a of mol.atoms) adj.set(a.id, []);
  for (const b of mol.bonds) {
    const a1 = atomById.get(b.fromId);
    const a2 = atomById.get(b.toId);
    if (!a1 || !a2) continue;
    adj.get(a1.id)?.push(`${b.order}:${a2.element}`);
    adj.get(a2.id)?.push(`${b.order}:${a1.element}`);
  }
  const nodeTokens = mol.atoms
    .map((a) => {
      const edges = (adj.get(a.id) ?? []).sort().join(',');
      return `${a.element}(${edges})`;
    })
    .sort();
  return nodeTokens.join('|');
}

function detectAxialAllene(mol: Molecule3D): boolean {
  const atomById = new Map<number, Atom3D>();
  for (const a of mol.atoms) atomById.set(a.id, a);
  const doubleAdj = new Map<number, number[]>();
  const allAdj = new Map<number, number[]>();
  for (const a of mol.atoms) {
    doubleAdj.set(a.id, []);
    allAdj.set(a.id, []);
  }
  for (const b of mol.bonds) {
    allAdj.get(b.fromId)?.push(b.toId);
    allAdj.get(b.toId)?.push(b.fromId);
    if (b.order === 2) {
      doubleAdj.get(b.fromId)?.push(b.toId);
      doubleAdj.get(b.toId)?.push(b.fromId);
    }
  }
  for (const c of mol.atoms) {
    if (c.element !== 'C') continue;
    const dblNeighbors = (doubleAdj.get(c.id) ?? []).filter(
      (id) => atomById.get(id)?.element === 'C',
    );
    if (dblNeighbors.length !== 2) continue;
    const [leftEnd, rightEnd] = dblNeighbors;
    const leftSubs = (allAdj.get(leftEnd) ?? [])
      .filter((id) => id !== c.id)
      .map((id) => atomById.get(id)?.element ?? '');
    const rightSubs = (allAdj.get(rightEnd) ?? [])
      .filter((id) => id !== c.id)
      .map((id) => atomById.get(id)?.element ?? '');
    if (
      leftSubs.length === 2 &&
      rightSubs.length === 2 &&
      leftSubs[0] !== leftSubs[1] &&
      rightSubs[0] !== rightSubs[1]
    ) {
      return true;
    }
  }
  return false;
}

type Pt3 = [number, number, number];

function getHeavyAtomCoords(mol: Molecule3D): Array<{ element: string; pt: Pt3 }> {
  const heavy = mol.atoms.filter((a) => a.element !== 'H');
  const source = heavy.length >= 3 ? heavy : mol.atoms;
  if (source.length === 0) return [];
  let cx = 0;
  let cy = 0;
  let cz = 0;
  for (const a of source) {
    cx += a.x;
    cy += a.y;
    cz += a.z;
  }
  cx /= source.length;
  cy /= source.length;
  cz /= source.length;
  return source.map((a) => ({
    element: a.element,
    pt: [a.x - cx, a.y - cy, a.z - cz],
  }));
}

function rotatePoint(p: Pt3, m: readonly number[]): Pt3 {
  return [
    m[0] * p[0] + m[1] * p[1] + m[2] * p[2],
    m[3] * p[0] + m[4] * p[1] + m[5] * p[2],
    m[6] * p[0] + m[7] * p[1] + m[8] * p[2],
  ];
}

// 24 proper cube-group rotations + 45-deg yaw/pitch variations for fast, deterministic SO(3) RMSD check
const PROPER_ROTATIONS_3X3: number[][] = (() => {
  const mats: number[][] = [];
  const axes: Pt3[] = [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ];
  for (const x of axes) {
    for (const y of axes) {
      if (x[0] * y[0] + x[1] * y[1] + x[2] * y[2] !== 0) continue;
      const z: Pt3 = [
        x[1] * y[2] - x[2] * y[1],
        x[2] * y[0] - x[0] * y[2],
        x[0] * y[1] - x[1] * y[0],
      ];
      mats.push([x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]]);
    }
  }
  // Add 180-degree rotations around diagonal axes
  const s = Math.SQRT1_2;
  const diagAxes: Pt3[] = [
    [s, s, 0],
    [s, -s, 0],
    [s, 0, s],
    [s, 0, -s],
    [0, s, s],
    [0, s, -s],
  ];
  for (const [ux, uy, uz] of diagAxes) {
    mats.push([
      2 * ux * ux - 1,
      2 * ux * uy,
      2 * ux * uz,
      2 * uy * ux,
      2 * uy * uy - 1,
      2 * uy * uz,
      2 * uz * ux,
      2 * uz * uy,
      2 * uz * uz - 1,
    ]);
  }
  return mats;
})();

/**
 * Computes minimum element-matched heavy-atom RMSD (Å) between `left` and `right`
 * under proper rigid 3D rotations (det = +1). When `reflectRightX` is true, reflects
 * `right` across the YZ mirror plane before testing proper rotations.
 */
export function computeMinimumHeavyAtomRmsd(
  left: Molecule3D,
  right: Molecule3D,
  reflectRightX = false,
): number | null {
  const aPts = getHeavyAtomCoords(left);
  const bPtsRaw = getHeavyAtomCoords(right);
  if (aPts.length === 0 || aPts.length !== bPtsRaw.length) return null;

  const bPts = reflectRightX
    ? bPtsRaw.map((p) => ({ element: p.element, pt: [-p.pt[0], p.pt[1], p.pt[2]] as Pt3 }))
    : bPtsRaw;

  let bestRmsd = Infinity;

  for (const rot of PROPER_ROTATIONS_3X3) {
    const used = new Uint8Array(bPts.length);
    let sqSum = 0;
    let valid = true;

    for (let i = 0; i < aPts.length; i++) {
      const a = aPts[i];
      let bestDistSq = Infinity;
      let bestJ = -1;
      for (let j = 0; j < bPts.length; j++) {
        if (used[j] || bPts[j].element !== a.element) continue;
        const rPt = rotatePoint(bPts[j].pt, rot);
        const dx = a.pt[0] - rPt[0];
        const dy = a.pt[1] - rPt[1];
        const dz = a.pt[2] - rPt[2];
        const dSq = dx * dx + dy * dy + dz * dz;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestJ = j;
        }
      }
      if (bestJ === -1) {
        valid = false;
        break;
      }
      used[bestJ] = 1;
      sqSum += bestDistSq;
    }

    if (valid) {
      const rmsd = Math.sqrt(sqSum / aPts.length);
      if (rmsd < bestRmsd) bestRmsd = rmsd;
    }
  }

  return Number.isFinite(bestRmsd) ? Number(bestRmsd.toFixed(3)) : null;
}

export function classifyStereoisomerPair(
  left: Molecule3D,
  right: Molecule3D,
): StereoPairAnalysis {
  const leftAnalyzed = analyzeLocalStereochemistry(left.atoms, left.bonds);
  const rightAnalyzed = analyzeLocalStereochemistry(right.atoms, right.bonds);
  const leftSummary = leftAnalyzed.summary;
  const rightSummary = rightAnalyzed.summary;

  const sameFormula = leftSummary.formula === rightSummary.formula;
  const sameConnectivity =
    sameFormula && buildConnectivitySignature(left) === buildConnectivitySignature(right);

  const leftIsMeso = leftSummary.opticalActivity === 'Optically Inactive (Meso)';
  const rightIsMeso = rightSummary.opticalActivity === 'Optically Inactive (Meso)';
  const leftHasAxialChirality = detectAxialAllene(left);
  const rightHasAxialChirality = detectAxialAllene(right);

  const superimpositionRmsd = sameConnectivity
    ? computeMinimumHeavyAtomRmsd(left, right, false)
    : null;
  const mirrorRmsd = sameConnectivity ? computeMinimumHeavyAtomRmsd(left, right, true) : null;

  // Build stereocenter comparison rows (aligned by index)
  const maxCenters = Math.max(leftSummary.chiralCenters.length, rightSummary.chiralCenters.length);
  const centerRows: CenterComparisonRow[] = [];
  let invertedCount = 0;
  let retainedCount = 0;

  for (let i = 0; i < maxCenters; i++) {
    const lc = leftSummary.chiralCenters[i];
    const rc = rightSummary.chiralCenters[i];
    const lCfg: 'R' | 'S' | '—' = lc ? lc.configuration : '—';
    const rCfg: 'R' | 'S' | '—' = rc ? rc.configuration : '—';
    let status: CenterComparisonRow['status'] = 'Unmatched';
    if (lc && rc) {
      if (lc.configuration === rc.configuration) {
        status = 'Retained';
        retainedCount += 1;
      } else {
        status = 'Inverted (R↔S)';
        invertedCount += 1;
      }
    }
    centerRows.push({
      index: i + 1,
      leftAtomId: lc?.atomId ?? null,
      rightAtomId: rc?.atomId ?? null,
      leftConfig: lCfg,
      rightConfig: rCfg,
      status,
      leftPriorities: lc ? lc.priorities.map((p) => `${p.rank}:${p.label}`).join(' > ') : '—',
      rightPriorities: rc ? rc.priorities.map((p) => `${p.rank}:${p.label}`).join(' > ') : '—',
    });
  }

  let relationship: StereoisomerRelationKind = 'Different Compounds';
  let badgeText = 'Different Formula';
  let headline = `${leftSummary.formula} vs ${rightSummary.formula}`;
  let explanation =
    'These two structures have different molecular formulas, so they are distinct chemical compounds rather than isomers.';
  let isMirrorPair = false;
  let isSuperimposable = false;

  if (!sameFormula) {
    relationship = 'Different Compounds';
  } else if (!sameConnectivity) {
    relationship = 'Constitutional Isomers';
    badgeText = 'Structural / Constitutional';
    headline = 'Same formula, different atom-to-atom connectivity';
    explanation = `Both molecules share ${leftSummary.formula}, but their covalent bonding skeletons differ (position, chain, or functional group isomerism) rather than 3D spatial arrangement alone.`;
  } else {
    // Same formula + same connectivity -> Stereoisomers or Identical!
    const identicalByRmsd = superimpositionRmsd !== null && superimpositionRmsd < 0.14;
    const mirrorByRmsd = mirrorRmsd !== null && mirrorRmsd < 0.16;

    const bothHaveChiral =
      leftSummary.chiralCenters.length > 0 &&
      leftSummary.chiralCenters.length === rightSummary.chiralCenters.length;

    const ezDifferent =
      leftSummary.geometricConfig !== 'None' &&
      rightSummary.geometricConfig !== 'None' &&
      leftSummary.geometricConfig !== rightSummary.geometricConfig;

    if (bothHaveChiral) {
      const allInverted = invertedCount === leftSummary.chiralCenters.length && retainedCount === 0;
      const someInvertedSomeRetained = invertedCount > 0 && retainedCount > 0;
      const allRetained = retainedCount === leftSummary.chiralCenters.length && invertedCount === 0;

      if (leftIsMeso && rightIsMeso && (identicalByRmsd || mirrorByRmsd)) {
        relationship = 'Identical';
        badgeText = 'Identical Meso Compound';
        headline = 'Superimposable internal-plane meso structures';
        explanation =
          'Even though both structures contain stereocenters, an internal σ mirror plane makes the mirror image superimposable on the original molecule (optically inactive).';
        isMirrorPair = true;
        isSuperimposable = true;
      } else if (allInverted && !(leftIsMeso && rightIsMeso)) {
        relationship = 'Enantiomers';
        badgeText = 'Enantiomers (Mirror Pair)';
        headline = 'Non-superimposable mirror images — all stereocenters invert';
        explanation = `Every stereocenter reverses (${centerRows
          .map((r) => `${r.leftConfig}↔${r.rightConfig}`)
          .join(', ')}). Enantiomers share identical scalar physical properties (BP, MP, solubility) in achiral environments but rotate plane-polarized light equally in opposite directions.`;
        isMirrorPair = true;
        isSuperimposable = false;
      } else if (someInvertedSomeRetained) {
        relationship = 'Diastereomers';
        badgeText = leftIsMeso || rightIsMeso ? 'Diastereomers (Active vs Meso)' : 'Diastereomers';
        headline = 'Non-mirror stereoisomers — partial stereocenter inversion';
        explanation = `${retainedCount} stereocenter(s) remain identical while ${invertedCount} invert (${centerRows
          .map((r) => `${r.leftConfig} vs ${r.rightConfig}`)
          .join(', ')}). Because they are not mirror images, diastereomers have different melting points, boiling points, dipole moments, and solubilities.`;
        isMirrorPair = false;
        isSuperimposable = false;
      } else if (allRetained && identicalByRmsd) {
        relationship = 'Identical';
        badgeText = 'Identical (Homomers)';
        headline = 'Superimposable 3D geometry with identical stereocenters';
        explanation =
          'Both viewports show the same stereoisomer with identical absolute configurations and superimposable 3D coordinates (RMSD ≈ 0 Å).';
        isSuperimposable = true;
      } else if (allRetained) {
        relationship = 'Conformational Stereoisomers';
        badgeText = 'Conformers';
        headline = 'Same configuration, different spatial conformation';
        explanation =
          'All stereocenters retain the same (R)/(S) configuration, while single-bond torsion alters 3D atomic coordinates.';
      }
    } else if (ezDifferent) {
      relationship = 'Geometric Diastereomers (E/Z)';
      badgeText = `Geometric Diastereomers (${leftSummary.geometricConfig} vs ${rightSummary.geometricConfig})`;
      headline = 'Restricted π-bond rotation creates non-mirror E/Z diastereomers';
      explanation = `Left is (${leftSummary.geometricConfig}) while Right is (${rightSummary.geometricConfig}) across the C=C double bond. Geometric isomers are diastereomers: they are not mirror images and exhibit different dipole moments, boiling points, and melting points.`;
      isMirrorPair = false;
      isSuperimposable = false;
    } else if (leftHasAxialChirality && rightHasAxialChirality) {
      if (identicalByRmsd) {
        relationship = 'Identical';
        badgeText = 'Identical Axial Isomer';
        headline = 'Superimposable axial stereoisomers';
        explanation = 'Both structures represent the same axial enantiomer with matching 3D orientation.';
        isSuperimposable = true;
      } else if (mirrorByRmsd) {
        relationship = 'Enantiomers';
        badgeText = 'Axial Enantiomers (aR / aS)';
        headline = 'Non-superimposable mirror images without a chiral carbon';
        explanation =
          'Orthogonal cumulated π-planes lock the terminal substituents at 90°, producing non-superimposable mirror images (axial chirality) that rotate plane-polarized light in opposite directions.';
        isMirrorPair = true;
        isSuperimposable = false;
      } else {
        relationship = 'Conformational Stereoisomers';
        badgeText = 'Conformers';
        headline = 'Same connectivity in distinct 3D orientations';
        explanation = 'Both molecules share identical connectivity with distinct spatial torsion.';
      }
    } else if (identicalByRmsd) {
      relationship = 'Identical';
      badgeText = 'Identical (Superimposable)';
      headline = 'Identical achiral 3D structures';
      explanation =
        'Both viewports contain superimposable 3D coordinates of the same compound (RMSD ≈ 0 Å).';
      isSuperimposable = true;
    } else {
      relationship = 'Conformational Stereoisomers';
      badgeText = 'Conformational Isomers';
      headline = 'Interconvertible 3D conformers via σ-bond rotation';
      explanation =
        'Both structures share identical connectivity and molecular formula but adopt different 3D spatial conformations (e.g. staggered chair vs eclipsed boat) with different torsional and steric strain energies.';
      isSuperimposable = false;
    }
  }

  // Physical & Optical Property Comparison Matrix
  const formatOptical = (sum: LocalStereoSummary, axial: boolean) => {
    if (axial) return 'Optically Active (±)';
    if (sum.opticalActivity === 'Optically Inactive (Meso)') return 'Inactive (0° Meso)';
    if (sum.opticalActivity === 'Optically Active') return 'Optically Active';
    return 'Achiral (0°)';
  };

  const leftOpt = formatOptical(leftSummary, leftHasAxialChirality);
  const rightOpt = formatOptical(rightSummary, rightHasAxialChirality);

  const propertyRows: PropertyComparisonRow[] =
    relationship === 'Enantiomers'
      ? [
          {
            property: 'Boiling & Melting Point',
            comparison: 'Identical',
            leftValue: 'Same value',
            rightValue: 'Same value',
            note: 'Identical intermolecular forces in achiral environments.',
          },
          {
            property: 'Optical Rotation [α]',
            comparison: 'Equal & Opposite',
            leftValue: `${leftOpt} (+θ / −θ)`,
            rightValue: `${rightOpt} (−θ / +θ)`,
            note: 'Equal magnitude, opposite sign; 1:1 mixture is racemic (0°).',
          },
          {
            property: 'Dipole Moment & Solubility',
            comparison: 'Identical',
            leftValue: 'Same |μ| & solubility',
            rightValue: 'Same |μ| & solubility',
            note: 'Differs only when interacting with another chiral reagent/solvent.',
          },
          {
            property: 'Lab Separation Method',
            comparison: 'Not Applicable',
            leftValue: 'Chiral Resolution',
            rightValue: 'Chiral HPLC / Salt',
            note: 'Cannot be separated by ordinary fractional distillation.',
          },
        ]
      : relationship === 'Diastereomers' || relationship === 'Geometric Diastereomers (E/Z)'
        ? [
            {
              property: 'Boiling & Melting Point',
              comparison: 'Different',
              leftValue: 'Distinct BP / MP',
              rightValue: 'Distinct BP / MP',
              note: 'Different crystal packing and intermolecular dipole interactions.',
            },
            {
              property: 'Optical Rotation [α]',
              comparison: 'Different',
              leftValue: leftOpt,
              rightValue: rightOpt,
              note: 'Unrelated magnitudes; meso or E/Z achiral isomers give 0°.',
            },
            {
              property: 'Dipole Moment & Solubility',
              comparison: 'Different',
              leftValue: leftSummary.geometricConfig === 'E' ? 'Lower / μ = 0 D' : 'Distinct μ',
              rightValue: rightSummary.geometricConfig === 'Z' ? 'Higher / Net μ' : 'Distinct μ',
              note: 'Different polarity changes solubility and chromatographic Rf.',
            },
            {
              property: 'Lab Separation Method',
              comparison: 'Different',
              leftValue: 'Fractional Distill.',
              rightValue: 'Crystallization / TLC',
              note: 'Easily separated using standard achiral laboratory methods.',
            },
          ]
        : relationship === 'Conformational Stereoisomers'
          ? [
              {
                property: 'Potential Energy & Strain',
                comparison: 'Different',
                leftValue: 'Distinct torsional strain',
                rightValue: 'Distinct torsional strain',
                note: 'Rapidly interconvert at room temperature via σ-bond rotation.',
              },
              {
                property: 'Optical Rotation [α]',
                comparison: 'Not Applicable',
                leftValue: leftOpt,
                rightValue: rightOpt,
                note: 'Rapid conformational interconversion averages optical activity.',
              },
              {
                property: 'Lab Separation Method',
                comparison: 'Not Applicable',
                leftValue: 'Not isolable at 298 K',
                rightValue: 'Low-T NMR observable',
                note: 'Low rotational barrier prevents room-temperature isolation.',
              },
            ]
          : relationship === 'Identical'
            ? [
                {
                  property: 'All Physical Properties',
                  comparison: 'Identical',
                  leftValue: leftSummary.formula,
                  rightValue: rightSummary.formula,
                  note: 'Superimposable 3D structures represent the exact same compound.',
                },
                {
                  property: 'Optical Rotation [α]',
                  comparison: 'Identical',
                  leftValue: leftOpt,
                  rightValue: rightOpt,
                  note: 'Identical magnitude and direction of rotation.',
                },
              ]
            : [
                {
                  property: 'Boiling Point & Spectra',
                  comparison: 'Different',
                  leftValue: `${leftSummary.formula} (${leftSummary.molecularWeight} g/mol)`,
                  rightValue: `${rightSummary.formula} (${rightSummary.molecularWeight} g/mol)`,
                  note: 'Different bonding skeletons yield distinct IR, NMR, and physical constants.',
                },
              ];

  return {
    relationship,
    badgeText,
    headline,
    explanation,
    sameFormula,
    sameConnectivity,
    isMirrorPair,
    isSuperimposable,
    superimpositionRmsd,
    mirrorRmsd,
    leftSummary,
    rightSummary,
    leftIsMeso,
    rightIsMeso,
    leftHasAxialChirality,
    rightHasAxialChirality,
    centerRows,
    propertyRows,
  };
}

/**
 * Generates an exact mirror-image stereoisomer of `mol` with clean stereochemical naming.
 */
export function createMirrorVariant(mol: Molecule3D): Molecule3D {
  const mirrored = reflectMoleculeMirror(mol);
  const { summary } = analyzeLocalStereochemistry(mirrored.atoms, mirrored.bonds);
  const cfgTag =
    summary.chiralCenters.length > 0
      ? `(${summary.chiralCenters.map((c) => c.configuration).join(',')})`
      : '';
  return {
    ...mirrored,
    id: `${mol.id}-mirror-${Date.now().toString(36)}`,
    commonName: cfgTag ? `Mirror ${cfgTag} of ${mol.commonName}` : `Mirror of ${mol.commonName}`,
  };
}

/**
 * Inverts a single stereocenter (defaulting to the last chiral center so 2-center molecules
 * cleanly yield a diastereomer while 1-center molecules yield an enantiomer).
 */
export function createSingleCenterInvertedVariant(
  mol: Molecule3D,
  centerIndex?: number,
): Molecule3D {
  const { summary } = analyzeLocalStereochemistry(mol.atoms, mol.bonds);
  if (summary.chiralCenters.length === 0) {
    return createMirrorVariant(mol);
  }
  const targetIdx =
    centerIndex !== undefined
      ? Math.max(0, Math.min(summary.chiralCenters.length - 1, centerIndex))
      : summary.chiralCenters.length - 1;
  const targetAtomId = summary.chiralCenters[targetIdx].atomId;
  const inverted = invertChiralityAtAtom(mol, targetAtomId);
  const nextSummary = analyzeLocalStereochemistry(inverted.atoms, inverted.bonds).summary;
  const cfgTag = nextSummary.chiralCenters.map((c) => c.configuration).join(',');
  return {
    ...inverted,
    id: `${mol.id}-inv-${targetAtomId}-${Date.now().toString(36)}`,
    commonName: `${mol.commonName.replace(/\s*\([RS,]+\)$/, '')} (${cfgTag})`,
  };
}
