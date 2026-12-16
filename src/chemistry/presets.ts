import type {
  Atom3D,
  Bond3D,
  BondKind,
  IsomerFamily,
  Molecule3D,
  SymmetryPlane3D,
} from '../types/chemistry';
import { analyzeLocalStereochemistry, centerAtoms } from './engine';

function makeMolecule(config: {
  id: string;
  iupacName: string;
  commonName: string;
  source: Molecule3D['source'];
  description?: string;
  opticalActivityHint?: string;
  geometricHint?: string;
  symmetryPlanes?: SymmetryPlane3D[];
  atoms: Array<[number, string, number, number, number]>;
  bonds: Array<[number, number, 1 | 2 | 3, ('NONE' | 'WEDGE' | 'DASH')?, BondKind?]>;
}): Molecule3D {
  const rawAtoms: Atom3D[] = config.atoms.map(([id, element, x, y, z]) => ({
    id,
    element,
    x,
    y,
    z,
    hybridization: element === 'H' ? 'NONE' : 'SP3',
  }));
  const bonds: Bond3D[] = config.bonds.map(([fromId, toId, order, stereo, kind]) => ({
    fromId,
    toId,
    order,
    stereo: stereo ?? 'NONE',
    ...(kind ? { kind } : {}),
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
    symmetryPlanes: config.symmetryPlanes,
    opticalActivityHint: config.opticalActivityHint ?? summary.opticalActivity,
    geometricHint: config.geometricHint,
    source: config.source,
    description: config.description,
  };
}

// 0. Clean Methane Core (Clear / New Carbon Core)
export const METHANE_CORE: Molecule3D = makeMolecule({
  id: 'methane-core',
  iupacName: 'Methane',
  commonName: 'Methane (Carbon Core)',
  source: 'BUILDER',
  description: 'Tetrahedral sp³ carbon core (109.5°). Select any atom and snap groups from the puzzle dock.',
  atoms: [
    [0, 'C', 0, 0, 0],
    [1, 'H', 0.63, 0.63, 0.63],
    [2, 'H', -0.63, -0.63, 0.63],
    [3, 'H', -0.63, 0.63, -0.63],
    [4, 'H', 0.63, -0.63, -0.63],
  ],
  bonds: [
    [0, 1, 1, 'WEDGE'],
    [0, 2, 1, 'NONE'],
    [0, 3, 1, 'DASH'],
    [0, 4, 1, 'NONE'],
  ],
});

// 1. (2R)-2-Hydroxypropanoic acid (D-(-)-Lactic Acid)
// Chiral center C2 (id 0):
// Priority 1: -OH (id 1) at +Y (12 o'clock)
// Priority 2: -COOH (id 2) at +X (3 o'clock)
// Priority 3: -CH3 (id 3) at -X (9 o'clock)
// Priority 4: -H (id 4) at -Z (back) -> 1->2->3 clockwise => (R)!
export const LACTIC_ACID_R: Molecule3D = makeMolecule({
  id: 'lactic-acid-r',
  iupacName: '(2R)-2-hydroxypropanoic acid',
  commonName: 'D-(-)-Lactic Acid',
  source: 'PRESET',
  opticalActivityHint: 'Optically Active',
  description: 'Classic JEE chiral molecule with 1 stereocenter at C2. Priority order: -OH (1) > -COOH (2) > -CH3 (3) > -H (4).',
  atoms: [
    [0, 'C', 0.0, 0.0, 0.15],
    [1, 'O', 0.0, 1.38, 0.42],
    [2, 'C', 1.38, -0.45, 0.45],
    [3, 'C', -1.26, -0.56, 0.68],
    [4, 'H', 0.0, 0.0, -0.94],
    [5, 'H', -0.78, 1.78, 0.72],
    [6, 'O', 2.28, 0.36, 0.62],
    [7, 'O', 1.56, -1.78, 0.55],
    [8, 'H', 2.48, -2.02, 0.75],
    [9, 'H', -2.14, -0.18, 0.18],
    [10, 'H', -1.28, -1.64, 0.6],
    [11, 'H', -1.32, -0.27, 1.73],
  ],
  bonds: [
    [0, 1, 1, 'WEDGE'],
    [0, 2, 1, 'NONE'],
    [0, 3, 1, 'NONE'],
    [0, 4, 1, 'DASH'],
    [1, 5, 1],
    [2, 6, 2],
    [2, 7, 1],
    [7, 8, 1],
    [3, 9, 1],
    [3, 10, 1],
    [3, 11, 1],
  ],
});

// 1b. (2S)-2-Hydroxypropanoic acid (L-(+)-Lactic Acid) - exact mirror image of R
export const LACTIC_ACID_S: Molecule3D = makeMolecule({
  id: 'lactic-acid-s',
  iupacName: '(2S)-2-hydroxypropanoic acid',
  commonName: 'L-(+)-Lactic Acid',
  source: 'ISOMER',
  opticalActivityHint: 'Optically Active',
  description: 'Non-superimposable mirror image (enantiomer) of D-(-)-Lactic acid. Biological isomer produced in muscle metabolism.',
  atoms: LACTIC_ACID_R.atoms.map((a) => [a.id, a.element, -a.x, a.y, a.z]),
  bonds: LACTIC_ACID_R.bonds.map((b) => [b.fromId, b.toId, b.order, b.stereo]),
});

// 1c. 3-Hydroxypropanoic acid (Hydracrylic Acid - Position Isomer)
export const HYDRACRYLIC_ACID: Molecule3D = makeMolecule({
  id: 'hydracrylic-acid',
  iupacName: '3-hydroxypropanoic acid',
  commonName: 'Hydracrylic Acid',
  source: 'ISOMER',
  opticalActivityHint: 'Achiral',
  description: 'Position isomer of lactic acid with -OH moved to C3; possesses no chiral center and is optically inactive.',
  atoms: [
    [0, 'C', -1.25, 0.0, 0.0],
    [1, 'C', 0.15, 0.58, 0.0],
    [2, 'C', 1.25, -0.45, 0.0],
    [3, 'O', -2.2, 1.06, 0.0],
    [4, 'H', -3.08, 0.65, 0.0],
    [5, 'O', 1.04, -1.66, 0.0],
    [6, 'O', 2.48, 0.12, 0.0],
    [7, 'H', 3.12, -0.6, 0.0],
    [8, 'H', -1.42, -0.63, 0.88],
    [9, 'H', -1.42, -0.63, -0.88],
    [10, 'H', 0.25, 1.22, 0.88],
    [11, 'H', 0.25, 1.22, -0.88],
  ],
  bonds: [
    [0, 1, 1],
    [1, 2, 1],
    [0, 3, 1],
    [3, 4, 1],
    [2, 5, 2],
    [2, 6, 1],
    [6, 7, 1],
    [0, 8, 1],
    [0, 9, 1],
    [1, 10, 1],
    [1, 11, 1],
  ],
});

// 2a. (2E)-But-2-ene (trans-2-Butene)
export const TRANS_2_BUTENE: Molecule3D = makeMolecule({
  id: 'trans-2-butene',
  iupacName: '(2E)-but-2-ene',
  commonName: 'trans-2-Butene',
  source: 'PRESET',
  opticalActivityHint: 'Achiral',
  geometricHint: 'E (trans)',
  description: 'Zero dipole moment (μ = 0 D) due to inversion center i and molecular σ_h plane. Higher melting point and thermodynamically more stable than cis.',
  symmetryPlanes: [
    { center: [0, 0, 0], normal: [0, 0, 1], label: 'σ_h (Molecular Plane)' },
  ],
  atoms: [
    [0, 'C', -0.67, 0.0, 0.0],
    [1, 'C', 0.67, 0.0, 0.0],
    [2, 'C', -1.44, 1.29, 0.0],
    [3, 'C', 1.44, -1.29, 0.0],
    [4, 'H', -1.22, -0.94, 0.0],
    [5, 'H', 1.22, 0.94, 0.0],
    [6, 'H', -2.51, 1.11, 0.0],
    [7, 'H', -1.17, 1.87, 0.89],
    [8, 'H', -1.17, 1.87, -0.89],
    [9, 'H', 2.51, -1.11, 0.0],
    [10, 'H', 1.17, -1.87, 0.89],
    [11, 'H', 1.17, -1.87, -0.89],
  ],
  bonds: [
    [0, 1, 2],
    [0, 2, 1],
    [1, 3, 1],
    [0, 4, 1],
    [1, 5, 1],
    [2, 6, 1],
    [2, 7, 1],
    [2, 8, 1],
    [3, 9, 1],
    [3, 10, 1],
    [3, 11, 1],
  ],
});

// 2b. (2Z)-But-2-ene (cis-2-Butene)
export const CIS_2_BUTENE: Molecule3D = makeMolecule({
  id: 'cis-2-butene',
  iupacName: '(2Z)-but-2-ene',
  commonName: 'cis-2-Butene',
  source: 'PRESET',
  opticalActivityHint: 'Achiral',
  geometricHint: 'Z (cis)',
  description: 'Net dipole moment (μ = 0.33 D) and higher boiling point than trans. Contains a perpendicular σ_v plane bisecting C2=C3.',
  symmetryPlanes: [
    { center: [0, 0, 0], normal: [1, 0, 0], label: 'σ_v (Bisecting Plane)' },
  ],
  atoms: [
    [0, 'C', -0.67, 0.0, 0.0],
    [1, 'C', 0.67, 0.0, 0.0],
    [2, 'C', -1.44, 1.29, 0.0],
    [3, 'C', 1.44, 1.29, 0.0],
    [4, 'H', -1.22, -0.94, 0.0],
    [5, 'H', 1.22, -0.94, 0.0],
    [6, 'H', -2.51, 1.11, 0.0],
    [7, 'H', -1.17, 1.87, 0.89],
    [8, 'H', -1.17, 1.87, -0.89],
    [9, 'H', 2.51, 1.11, 0.0],
    [10, 'H', 1.17, 1.87, 0.89],
    [11, 'H', 1.17, 1.87, -0.89],
  ],
  bonds: [
    [0, 1, 2],
    [0, 2, 1],
    [1, 3, 1],
    [0, 4, 1],
    [1, 5, 1],
    [2, 6, 1],
    [2, 7, 1],
    [2, 8, 1],
    [3, 9, 1],
    [3, 10, 1],
    [3, 11, 1],
  ],
});

// 2c. But-1-ene
export const BUT_1_ENE: Molecule3D = makeMolecule({
  id: 'but-1-ene',
  iupacName: 'but-1-ene',
  commonName: 'α-Butylene',
  source: 'ISOMER',
  opticalActivityHint: 'Achiral',
  geometricHint: 'None (terminal alkene)',
  description: 'Position isomer of 2-butene. Because C1 bears two identical hydrogens, it cannot show E/Z geometrical isomerism.',
  atoms: [
    [0, 'C', -1.8, 0.25, 0.0],
    [1, 'C', -0.58, -0.32, 0.0],
    [2, 'C', 0.65, 0.54, 0.0],
    [3, 'C', 1.92, -0.31, 0.0],
    [4, 'H', -2.68, -0.38, 0.0],
    [5, 'H', -1.94, 1.33, 0.0],
    [6, 'H', -0.46, -1.4, 0.0],
    [7, 'H', 0.63, 1.19, 0.88],
    [8, 'H', 0.63, 1.19, -0.88],
    [9, 'H', 2.8, 0.33, 0.0],
    [10, 'H', 1.97, -0.95, 0.88],
    [11, 'H', 1.97, -0.95, -0.88],
  ],
  bonds: [
    [0, 1, 2],
    [1, 2, 1],
    [2, 3, 1],
    [0, 4, 1],
    [0, 5, 1],
    [1, 6, 1],
    [2, 7, 1],
    [2, 8, 1],
    [3, 9, 1],
    [3, 10, 1],
    [3, 11, 1],
  ],
});

// 2d. 2-Methylprop-1-ene (Isobutylene)
export const ISOBUTYLENE: Molecule3D = makeMolecule({
  id: 'isobutylene',
  iupacName: '2-methylprop-1-ene',
  commonName: 'Isobutylene',
  source: 'ISOMER',
  opticalActivityHint: 'Achiral',
  geometricHint: 'None',
  description: 'Branched chain isomer of C4H8. Has 6 hyperconjugable α-hydrogens, making it highly stable upon protonation to tert-butyl carbocation.',
  atoms: [
    [0, 'C', 0.0, -1.25, 0.0],
    [1, 'C', 0.0, 0.09, 0.0],
    [2, 'C', -1.28, 0.86, 0.0],
    [3, 'C', 1.28, 0.86, 0.0],
    [4, 'H', -0.93, -1.8, 0.0],
    [5, 'H', 0.93, -1.8, 0.0],
    [6, 'H', -2.14, 0.19, 0.0],
    [7, 'H', -1.34, 1.49, 0.89],
    [8, 'H', -1.34, 1.49, -0.89],
    [9, 'H', 2.14, 0.19, 0.0],
    [10, 'H', 1.34, 1.49, 0.89],
    [11, 'H', 1.34, 1.49, -0.89],
  ],
  bonds: [
    [0, 1, 2],
    [1, 2, 1],
    [1, 3, 1],
    [0, 4, 1],
    [0, 5, 1],
    [2, 6, 1],
    [2, 7, 1],
    [2, 8, 1],
    [3, 9, 1],
    [3, 10, 1],
    [3, 11, 1],
  ],
});

// 3a. meso-Tartaric Acid (2R,3S)-2,3-dihydroxybutanedioic acid
// Built in eclipsed mirror-symmetric conformation across XZ/YZ plane (x = 0) so C2 and C3 are exact mirror reflections!
export const MESO_TARTARIC_ACID: Molecule3D = makeMolecule({
  id: 'meso-tartaric-acid',
  iupacName: '(2R,3S)-2,3-dihydroxybutanedioic acid',
  commonName: 'meso-Tartaric Acid',
  source: 'PRESET',
  opticalActivityHint: 'Optically Inactive (Meso)',
  description: 'Possesses 2 chiral centers (2R, 3S) yet is optically inactive due to internal compensation across the σ plane bisecting C2-C3.',
  symmetryPlanes: [
    { center: [0, 0, 0], normal: [1, 0, 0], label: 'Internal σ Plane (Meso)' },
  ],
  atoms: [
    // C2 at x = -0.77, C3 at x = +0.77
    [0, 'C', -0.77, 0.0, 0.0],
    [1, 'C', 0.77, 0.0, 0.0],
    // C1 (-COOH on C2) and C4 (-COOH on C3) symmetric in +Y
    [2, 'C', -1.32, 1.41, 0.12],
    [3, 'C', 1.32, 1.41, 0.12],
    // -OH on both C2 and C3 pointing to +Z (same side -> internal mirror plane at x=0!)
    [4, 'O', -1.24, -0.52, 1.24],
    [5, 'O', 1.24, -0.52, 1.24],
    // -H on both C2 and C3 pointing to -Z
    [6, 'H', -1.16, -0.62, -0.82],
    [7, 'H', 1.16, -0.62, -0.82],
    // -OH hydrogens
    [8, 'H', -2.18, -0.3, 1.32],
    [9, 'H', 2.18, -0.3, 1.32],
    // C1 carbonyl O & hydroxyl O-H
    [10, 'O', -0.65, 2.38, 0.42],
    [11, 'O', -2.62, 1.5, -0.1],
    [12, 'H', -2.92, 2.41, -0.02],
    // C4 carbonyl O & hydroxyl O-H
    [13, 'O', 0.65, 2.38, 0.42],
    [14, 'O', 2.62, 1.5, -0.1],
    [15, 'H', 2.92, 2.41, -0.02],
  ],
  bonds: [
    [0, 1, 1],
    [0, 2, 1],
    [1, 3, 1],
    [0, 4, 1, 'WEDGE'],
    [1, 5, 1, 'WEDGE'],
    [0, 6, 1, 'DASH'],
    [1, 7, 1, 'DASH'],
    [4, 8, 1],
    [5, 9, 1],
    [2, 10, 2],
    [2, 11, 1],
    [11, 12, 1],
    [3, 13, 2],
    [3, 14, 1],
    [14, 15, 1],
  ],
});

// 3b. D-Tartaric Acid (2R,3R)-2,3-dihydroxybutanedioic acid (Diastereomer of Meso)
export const D_TARTARIC_ACID: Molecule3D = makeMolecule({
  id: 'd-tartaric-acid',
  iupacName: '(2R,3R)-2,3-dihydroxybutanedioic acid',
  commonName: 'L-(+)-Tartaric Acid (2R,3R)',
  source: 'ISOMER',
  opticalActivityHint: 'Optically Active',
  description: 'Diastereomer of meso-tartaric acid. Swap of -OH and -H on C3 eliminates the internal mirror plane, restoring optical activity.',
  atoms: [
    [0, 'C', -0.77, 0.0, 0.0],
    [1, 'C', 0.77, 0.0, 0.0],
    [2, 'C', -1.32, 1.41, 0.12],
    [3, 'C', 1.32, 1.41, -0.12],
    [4, 'O', -1.24, -0.52, 1.24],
    [5, 'O', 1.24, -0.52, -1.24],
    [6, 'H', -1.16, -0.62, -0.82],
    [7, 'H', 1.16, -0.62, 0.82],
    [8, 'H', -2.18, -0.3, 1.32],
    [9, 'H', 2.18, -0.3, -1.32],
    [10, 'O', -0.65, 2.38, 0.42],
    [11, 'O', -2.62, 1.5, -0.1],
    [12, 'H', -2.92, 2.41, -0.02],
    [13, 'O', 0.65, 2.38, -0.42],
    [14, 'O', 2.62, 1.5, 0.1],
    [15, 'H', 2.92, 2.41, 0.02],
  ],
  bonds: [
    [0, 1, 1],
    [0, 2, 1],
    [1, 3, 1],
    [0, 4, 1, 'WEDGE'],
    [1, 5, 1, 'DASH'],
    [0, 6, 1, 'DASH'],
    [1, 7, 1, 'WEDGE'],
    [4, 8, 1],
    [5, 9, 1],
    [2, 10, 2],
    [2, 11, 1],
    [11, 12, 1],
    [3, 13, 2],
    [3, 14, 1],
    [14, 15, 1],
  ],
});

// 4a. (2R)-2-Chlorobutane
// C2 (0): Cl (1) at +Y, Ethyl C3 (2) at +X, Methyl C1 (3) at -X, H (4) at -Z => 1->2->3 clockwise => (R)
export const CHLOROBUTANE_R: Molecule3D = makeMolecule({
  id: '2-chlorobutane-r',
  iupacName: '(2R)-2-chlorobutane',
  commonName: '(R)-sec-Butyl Chloride',
  source: 'PRESET',
  opticalActivityHint: 'Optically Active',
  description: 'Model JEE substrate for SN2 Walden inversion (with OH- -> (2S)-butan-2-ol) and SN1 racemization.',
  atoms: [
    [0, 'C', 0.0, 0.0, 0.15],
    [1, 'Cl', 0.0, 1.72, 0.42],
    [2, 'C', 1.38, -0.5, 0.45],
    [3, 'C', -1.28, -0.55, 0.66],
    [4, 'H', 0.0, 0.0, -0.94],
    [5, 'C', 2.48, 0.48, 0.05],
    [6, 'H', 1.48, -1.44, -0.1],
    [7, 'H', 1.5, -0.71, 1.52],
    [8, 'H', -2.14, -0.15, 0.13],
    [9, 'H', -1.32, -1.64, 0.57],
    [10, 'H', -1.35, -0.27, 1.71],
    [11, 'H', 3.45, 0.06, 0.3],
    [12, 'H', 2.46, 0.68, -1.02],
    [13, 'H', 2.36, 1.43, 0.58],
  ],
  bonds: [
    [0, 1, 1, 'WEDGE'],
    [0, 2, 1],
    [0, 3, 1],
    [0, 4, 1, 'DASH'],
    [2, 5, 1],
    [2, 6, 1],
    [2, 7, 1],
    [3, 8, 1],
    [3, 9, 1],
    [3, 10, 1],
    [5, 11, 1],
    [5, 12, 1],
    [5, 13, 1],
  ],
});

// 4b. (2S)-2-Chlorobutane
export const CHLOROBUTANE_S: Molecule3D = makeMolecule({
  id: '2-chlorobutane-s',
  iupacName: '(2S)-2-chlorobutane',
  commonName: '(S)-sec-Butyl Chloride',
  source: 'ISOMER',
  opticalActivityHint: 'Optically Active',
  description: 'Mirror-image enantiomer of (2R)-2-chlorobutane. Rotates plane-polarized light by equal magnitude in the opposite direction.',
  atoms: CHLOROBUTANE_R.atoms.map((a) => [a.id, a.element, -a.x, a.y, a.z]),
  bonds: CHLOROBUTANE_R.bonds.map((b) => [b.fromId, b.toId, b.order, b.stereo]),
});

// 5a. Propan-2-one (Acetone - Keto form)
export const ACETONE_KETO: Molecule3D = makeMolecule({
  id: 'acetone-keto',
  iupacName: 'propan-2-one',
  commonName: 'Acetone (Keto Form)',
  source: 'ISOMER',
  opticalActivityHint: 'Achiral',
  description: 'Thermodynamically favored keto tautomer (>99.99% at equilibrium) due to strong C=O bond enthalpy.',
  symmetryPlanes: [
    { center: [0, 0, 0], normal: [1, 0, 0], label: 'σ_v Plane' },
  ],
  atoms: [
    [0, 'C', 0.0, 0.12, 0.0],
    [1, 'O', 0.0, 1.34, 0.0],
    [2, 'C', -1.29, -0.68, 0.0],
    [3, 'C', 1.29, -0.68, 0.0],
    [4, 'H', -2.14, -0.0, 0.0],
    [5, 'H', -1.35, -1.32, 0.88],
    [6, 'H', -1.35, -1.32, -0.88],
    [7, 'H', 2.14, -0.0, 0.0],
    [8, 'H', 1.35, -1.32, 0.88],
    [9, 'H', 1.35, -1.32, -0.88],
  ],
  bonds: [
    [0, 1, 2],
    [0, 2, 1],
    [0, 3, 1],
    [2, 4, 1],
    [2, 5, 1],
    [2, 6, 1],
    [3, 7, 1],
    [3, 8, 1],
    [3, 9, 1],
  ],
});

// 5b. Prop-1-en-2-ol (Acetone Enol Tautomer)
export const ACETONE_ENOL: Molecule3D = makeMolecule({
  id: 'acetone-enol',
  iupacName: 'prop-1-en-2-ol',
  commonName: 'Acetone Enol Tautomer',
  source: 'ISOMER',
  opticalActivityHint: 'Achiral',
  description: 'Keto-enol tautomer formed by 1,3-proton shift from α-carbon to carbonyl oxygen; nucleophilic at the α-carbon.',
  atoms: [
    [0, 'C', 0.0, 0.1, 0.0],
    [1, 'O', 0.0, 1.46, 0.0],
    [2, 'H', 0.92, 1.76, 0.0],
    [3, 'C', -1.18, -0.55, 0.0],
    [4, 'C', 1.32, -0.62, 0.0],
    [5, 'H', -2.11, 0.01, 0.0],
    [6, 'H', -1.24, -1.63, 0.0],
    [7, 'H', 2.15, 0.09, 0.0],
    [8, 'H', 1.4, -1.25, 0.88],
    [9, 'H', 1.4, -1.25, -0.88],
  ],
  bonds: [
    [0, 1, 1],
    [1, 2, 1],
    [0, 3, 2],
    [0, 4, 1],
    [3, 5, 1],
    [3, 6, 1],
    [4, 7, 1],
    [4, 8, 1],
    [4, 9, 1],
  ],
});

// 5c. Propanal (Propionaldehyde - Functional Isomer)
export const PROPANAL: Molecule3D = makeMolecule({
  id: 'propanal',
  iupacName: 'propanal',
  commonName: 'Propionaldehyde',
  source: 'ISOMER',
  opticalActivityHint: 'Achiral',
  description: 'Functional isomer of acetone (aldehyde vs ketone, C3H6O). Gives positive Tollens & Fehling tests.',
  atoms: [
    [0, 'C', -1.52, -0.25, 0.0],
    [1, 'C', -0.2, 0.51, 0.0],
    [2, 'C', 0.98, -0.43, 0.0],
    [3, 'O', 2.14, -0.07, 0.0],
    [4, 'H', 0.76, -1.51, 0.0],
    [5, 'H', -2.36, 0.44, 0.0],
    [6, 'H', -1.61, -0.88, 0.88],
    [7, 'H', -1.61, -0.88, -0.88],
    [8, 'H', -0.14, 1.15, 0.88],
    [9, 'H', -0.14, 1.15, -0.88],
  ],
  bonds: [
    [0, 1, 1],
    [1, 2, 1],
    [2, 3, 2],
    [2, 4, 1],
    [0, 5, 1],
    [0, 6, 1],
    [0, 7, 1],
    [1, 8, 1],
    [1, 9, 1],
  ],
});

// 6a. Benzene (6π Planar Aromatic Ring)
export const BENZENE: Molecule3D = makeMolecule({
  id: 'benzene',
  iupacName: 'benzene',
  commonName: 'Benzene (6π Aromatic)',
  source: 'PRESET',
  opticalActivityHint: 'Achiral',
  description: 'Planar sp² ring obeying Hückel 4n+2 rule (6π delocalized electrons). Toggle Orbitals & XZ Plane to inspect continuous π clouds.',
  symmetryPlanes: [
    { center: [0, 0, 0], normal: [0, 0, 1], label: 'σ_h (Aromatic Ring Plane)' },
  ],
  atoms: [
    ...Array.from({ length: 6 }, (_, i): [number, string, number, number, number] => {
      const a = (i * Math.PI) / 3;
      return [i, 'C', Number((1.4 * Math.cos(a)).toFixed(3)), Number((1.4 * Math.sin(a)).toFixed(3)), 0];
    }),
    ...Array.from({ length: 6 }, (_, i): [number, string, number, number, number] => {
      const a = (i * Math.PI) / 3;
      return [i + 6, 'H', Number((2.48 * Math.cos(a)).toFixed(3)), Number((2.48 * Math.sin(a)).toFixed(3)), 0];
    }),
  ],
  bonds: [
    [0, 1, 2],
    [1, 2, 1],
    [2, 3, 2],
    [3, 4, 1],
    [4, 5, 2],
    [5, 0, 1],
    [0, 6, 1],
    [1, 7, 1],
    [2, 8, 1],
    [3, 9, 1],
    [4, 10, 1],
    [5, 11, 1],
  ],
});

// 6b. Cyclohexane (Chair Conformer)
export const CYCLOHEXANE_CHAIR: Molecule3D = makeMolecule({
  id: 'cyclohexane-chair',
  iupacName: 'cyclohexane (chair)',
  commonName: 'Cyclohexane — Chair Conformer',
  source: 'PRESET',
  opticalActivityHint: 'Achiral',
  description: 'Lowest energy conformer (0 kJ/mol angle & torsional strain). Features 6 axial and 6 equatorial C-H bonds staggered at 60°.',
  atoms: [
    // Ring carbons alternating up/down along Y
    [0, 'C', 1.45, 0.26, 0.0],
    [1, 'C', 0.725, -0.26, 1.256],
    [2, 'C', -0.725, 0.26, 1.256],
    [3, 'C', -1.45, -0.26, 0.0],
    [4, 'C', -0.725, 0.26, -1.256],
    [5, 'C', 0.725, -0.26, -1.256],
    // Axial H (alternating +Y / -Y)
    [6, 'H', 1.45, 1.35, 0.0],
    [7, 'H', 0.725, -1.35, 1.256],
    [8, 'H', -0.725, 1.35, 1.256],
    [9, 'H', -1.45, -1.35, 0.0],
    [10, 'H', -0.725, 1.35, -1.256],
    [11, 'H', 0.725, -1.35, -1.256],
    // Equatorial H
    [12, 'H', 2.48, -0.08, 0.0],
    [13, 'H', 1.24, 0.08, 2.15],
    [14, 'H', -1.24, -0.08, 2.15],
    [15, 'H', -2.48, 0.08, 0.0],
    [16, 'H', -1.24, -0.08, -2.15],
    [17, 'H', 1.24, 0.08, -2.15],
  ],
  bonds: [
    [0, 1, 1],
    [1, 2, 1],
    [2, 3, 1],
    [3, 4, 1],
    [4, 5, 1],
    [5, 0, 1],
    [0, 6, 1],
    [1, 7, 1],
    [2, 8, 1],
    [3, 9, 1],
    [4, 10, 1],
    [5, 11, 1],
    [0, 12, 1],
    [1, 13, 1],
    [2, 14, 1],
    [3, 15, 1],
    [4, 16, 1],
    [5, 17, 1],
  ],
});

// 6c. Cyclohexane (Boat Conformer)
export const CYCLOHEXANE_BOAT: Molecule3D = makeMolecule({
  id: 'cyclohexane-boat',
  iupacName: 'cyclohexane (boat)',
  commonName: 'Cyclohexane — Boat Conformer',
  source: 'ISOMER',
  opticalActivityHint: 'Achiral',
  description: 'Higher energy conformer (+30 kJ/mol vs Chair) due to flagpole H-H steric repulsion across C1-C4 and eclipsed C-C bonds.',
  symmetryPlanes: [
    { center: [0, 0, 0], normal: [1, 0, 0], label: 'σ_v Plane' },
  ],
  atoms: [
    [0, 'C', 1.38, 0.56, 0.0],
    [1, 'C', 0.72, -0.32, 1.22],
    [2, 'C', -0.72, -0.32, 1.22],
    [3, 'C', -1.38, 0.56, 0.0],
    [4, 'C', -0.72, -0.32, -1.22],
    [5, 'C', 0.72, -0.32, -1.22],
    // Flagpole H pointing inward at C1 & C4
    [6, 'H', 0.78, 1.46, 0.0],
    [7, 'H', -0.78, 1.46, 0.0],
    // Bowsprit H
    [8, 'H', 2.42, 0.78, 0.0],
    [9, 'H', -2.42, 0.78, 0.0],
    // Base hydrogens
    [10, 'H', 0.78, -1.38, 1.35],
    [11, 'H', 1.26, 0.04, 2.08],
    [12, 'H', -0.78, -1.38, 1.35],
    [13, 'H', -1.26, 0.04, 2.08],
    [14, 'H', -0.78, -1.38, -1.35],
    [15, 'H', -1.26, 0.04, -2.08],
    [16, 'H', 0.78, -1.38, -1.35],
    [17, 'H', 1.26, 0.04, -2.08],
  ],
  bonds: [
    [0, 1, 1],
    [1, 2, 1],
    [2, 3, 1],
    [3, 4, 1],
    [4, 5, 1],
    [5, 0, 1],
    [0, 6, 1],
    [3, 7, 1],
    [0, 8, 1],
    [3, 9, 1],
    [1, 10, 1],
    [1, 11, 1],
    [2, 12, 1],
    [2, 13, 1],
    [4, 14, 1],
    [4, 15, 1],
    [5, 16, 1],
    [5, 17, 1],
  ],
});

// 7. Ethyne (Acetylene - sp linear triple bond with dual orthogonal pi-lobes)
export const ETHYNE: Molecule3D = makeMolecule({
  id: 'ethyne',
  iupacName: 'ethyne',
  commonName: 'Acetylene (sp Linear)',
  source: 'PRESET',
  opticalActivityHint: 'Achiral',
  description: 'Linear sp-hybridized alkyne (180°). Toggle Orbitals to view both orthogonal π_y and π_z electron clouds simultaneously.',
  atoms: [
    [0, 'C', -0.6, 0, 0],
    [1, 'C', 0.6, 0, 0],
    [2, 'H', -1.67, 0, 0],
    [3, 'H', 1.67, 0, 0],
  ],
  bonds: [
    [0, 1, 3],
    [0, 2, 1],
    [1, 3, 1],
  ],
});

// 8. 1,3-Dimethylallene (Bonus JEE Adv Axial Chirality)
export const DIMETHYLALLENE: Molecule3D = makeMolecule({
  id: '1-3-dimethylallene',
  iupacName: '(aR)-penta-2,3-diene',
  commonName: '1,3-Dimethylallene (Axial Chiral)',
  source: 'PRESET',
  opticalActivityHint: 'Optically Active (Axial Chirality)',
  description: 'JEE Advanced classic: Optically active WITHOUT any chiral carbon! Orthogonal π-bonds lock C2 and C4 substituents into perpendicular planes.',
  atoms: [
    [0, 'C', 0.0, 0.0, 0.0], // sp central carbon
    [1, 'C', -1.31, 0.0, 0.0], // sp2 left (substituents in XY plane)
    [2, 'C', 1.31, 0.0, 0.0], // sp2 right (substituents in XZ plane!)
    [3, 'C', -2.06, 1.3, 0.0],
    [4, 'H', -1.86, -0.94, 0.0],
    [5, 'C', 2.06, 0.0, 1.3],
    [6, 'H', 1.86, 0.0, -0.94],
    [7, 'H', -3.13, 1.12, 0.0],
    [8, 'H', -1.8, 1.88, 0.88],
    [9, 'H', -1.8, 1.88, -0.88],
    [10, 'H', 3.13, 0.0, 1.12],
    [11, 'H', 1.8, 0.88, 1.88],
    [12, 'H', 1.8, -0.88, 1.88],
  ],
  bonds: [
    [0, 1, 2],
    [0, 2, 2],
    [1, 3, 1],
    [1, 4, 1],
    [2, 5, 1, 'WEDGE'],
    [2, 6, 1, 'DASH'],
    [3, 7, 1],
    [3, 8, 1],
    [3, 9, 1],
    [5, 10, 1],
    [5, 11, 1],
    [5, 12, 1],
  ],
});

// 9. o-Nitrophenol (Intramolecular 6-Membered H-Bond Chelate + N->O Coordinate Bond)
export const O_NITROPHENOL: Molecule3D = makeMolecule({
  id: 'o-nitrophenol',
  iupacName: '2-nitrophenol',
  commonName: 'o-Nitrophenol (H-Bond + N→O)',
  source: 'PRESET',
  opticalActivityHint: 'Achiral',
  description:
    'JEE Exception: Intramolecular O–H···O 6-membered chelate H-bond + N→O coordinate bond makes o-nitrophenol steam-volatile with lower BP than p-nitrophenol.',
  symmetryPlanes: [
    { center: [0, 0, 0], normal: [0, 0, 1], label: 'σ_h (Planar Chelate)' },
  ],
  atoms: [
    [0, 'C', 1.4, 0.0, 0.0],
    [1, 'C', 0.7, 1.212, 0.0],
    [2, 'C', -0.7, 1.212, 0.0],
    [3, 'C', -1.4, 0.0, 0.0],
    [4, 'C', -0.7, -1.212, 0.0],
    [5, 'C', 0.7, -1.212, 0.0],
    [6, 'O', 2.76, 0.0, 0.0],
    [7, 'H', 3.04, 0.94, 0.0],
    [8, 'N', 1.42, 2.48, 0.0],
    [9, 'O', 2.64, 2.52, 0.0],
    [10, 'O', 0.78, 3.53, 0.0],
    [11, 'H', -1.24, 2.15, 0.0],
    [12, 'H', -2.48, 0.0, 0.0],
    [13, 'H', -1.24, -2.15, 0.0],
    [14, 'H', 1.24, -2.15, 0.0],
  ],
  bonds: [
    [0, 1, 2],
    [1, 2, 1],
    [2, 3, 2],
    [3, 4, 1],
    [4, 5, 2],
    [5, 0, 1],
    [0, 6, 1],
    [6, 7, 1],
    [1, 8, 1],
    [8, 9, 1, 'NONE', 'coordinate'],
    [8, 10, 2],
    [2, 11, 1],
    [3, 12, 1],
    [4, 13, 1],
    [5, 14, 1],
  ],
});

// 10. NH3 -> BF3 Lewis Acid-Base Adduct (Classic Coordinate Bond)
export const NH3_BF3_ADDUCT: Molecule3D = makeMolecule({
  id: 'nh3-bf3',
  iupacName: 'ammonia—trifluoroborane (1/1)',
  commonName: 'NH₃→BF₃ (Coordinate Bond)',
  source: 'PRESET',
  opticalActivityHint: 'Achiral',
  description:
    'JEE Classic Coordinate Bond: N lone pair donates into vacant 2p orbital of B (N→B), switching BF₃ from planar sp² (120°) to tetrahedral sp³ (109.5°).',
  atoms: [
    [0, 'N', -0.82, 0.0, 0.0],
    [1, 'B', 0.82, 0.0, 0.0],
    [2, 'F', 1.28, 1.3, 0.0],
    [3, 'F', 1.28, -0.65, 1.13],
    [4, 'F', 1.28, -0.65, -1.13],
    [5, 'H', -1.16, -0.95, 0.0],
    [6, 'H', -1.16, 0.48, 0.82],
    [7, 'H', -1.16, 0.48, -0.82],
  ],
  bonds: [
    [0, 1, 1, 'NONE', 'coordinate'],
    [1, 2, 1],
    [1, 3, 1, 'WEDGE'],
    [1, 4, 1, 'DASH'],
    [0, 5, 1],
    [0, 6, 1, 'WEDGE'],
    [0, 7, 1, 'DASH'],
  ],
});

// 11. Cisplatin cis-[Pt(NH3)2Cl2] (Square-Planar dsp2 Coordination Complex)
export const CISPLATIN: Molecule3D = makeMolecule({
  id: 'cisplatin',
  iupacName: 'cis-diamminedichloroplatinum(II)',
  commonName: 'Cisplatin [Pt(NH₃)₂Cl₂]',
  source: 'PRESET',
  opticalActivityHint: 'Achiral',
  geometricHint: 'cis (Square Planar dsp²)',
  description:
    'JEE Coordination Complex: Pt²⁺ (5d⁸) forms 4 square-planar L→Pt coordinate bonds (dsp²). Only the cis isomer binds DNA.',
  symmetryPlanes: [
    { center: [0, 0, 0], normal: [0, 0, 1], label: 'σ_h (Square-Planar dsp²)' },
  ],
  atoms: [
    [0, 'Pt', 0.0, 0.0, 0.0],
    [1, 'Cl', 1.64, 1.64, 0.0],
    [2, 'Cl', 1.64, -1.64, 0.0],
    [3, 'N', -1.45, 1.45, 0.0],
    [4, 'N', -1.45, -1.45, 0.0],
    [5, 'H', -2.35, 1.15, 0.35],
    [6, 'H', -1.25, 2.32, 0.45],
    [7, 'H', -1.55, 1.65, -0.96],
    [8, 'H', -2.35, -1.15, -0.35],
    [9, 'H', -1.25, -2.32, -0.45],
    [10, 'H', -1.55, -1.65, 0.96],
  ],
  bonds: [
    [1, 0, 1, 'NONE', 'coordinate'],
    [2, 0, 1, 'NONE', 'coordinate'],
    [3, 0, 1, 'NONE', 'coordinate'],
    [4, 0, 1, 'NONE', 'coordinate'],
    [3, 5, 1],
    [3, 6, 1],
    [3, 7, 1],
    [4, 8, 1],
    [4, 9, 1],
    [4, 10, 1],
  ],
});

// 12. Diborane B2H6 (3-Center 2-Electron Banana Bonds)
export const DIBORANE: Molecule3D = makeMolecule({
  id: 'diborane',
  iupacName: 'diborane(6)',
  commonName: 'Diborane B₂H₆ (3c–2e Banana)',
  source: 'PRESET',
  opticalActivityHint: 'Achiral',
  description:
    'JEE High-Yield Exception: Two electron-deficient 3c–2e B–H–B banana bonds sit perpendicular to the plane of the 4 terminal B–H bonds.',
  symmetryPlanes: [
    { center: [0, 0, 0], normal: [0, 0, 1], label: 'σ_h (4 Terminal H Plane)' },
  ],
  atoms: [
    [0, 'B', -0.88, 0.0, 0.0],
    [1, 'B', 0.88, 0.0, 0.0],
    [2, 'H', -1.5, 1.02, 0.0],
    [3, 'H', -1.5, -1.02, 0.0],
    [4, 'H', 1.5, 1.02, 0.0],
    [5, 'H', 1.5, -1.02, 0.0],
    [6, 'H', 0.0, 0.0, 1.0],
    [7, 'H', 0.0, 0.0, -1.0],
  ],
  bonds: [
    [0, 2, 1],
    [0, 3, 1],
    [1, 4, 1],
    [1, 5, 1],
    [0, 6, 1, 'WEDGE', 'banana'],
    [1, 6, 1, 'WEDGE', 'banana'],
    [0, 7, 1, 'DASH', 'banana'],
    [1, 7, 1, 'DASH', 'banana'],
  ],
});

// 13a. Ethylene Glycol (Gauche 60° — H-Bond Stabilized JEE Exception)
export const ETHYLENE_GLYCOL_GAUCHE: Molecule3D = makeMolecule({
  id: 'ethylene-glycol-gauche',
  iupacName: 'ethane-1,2-diol (gauche)',
  commonName: 'Ethylene Glycol (Gauche H-Bond)',
  source: 'PRESET',
  opticalActivityHint: 'Achiral',
  description:
    'JEE Exception: Intramolecular O–H···O hydrogen bonding makes the Gauche (60°) conformer more stable than Anti (180°).',
  atoms: [
    [0, 'C', -0.76, 0.0, 0.0],
    [1, 'C', 0.76, 0.0, 0.0],
    [2, 'O', -1.24, 1.33, 0.15],
    [3, 'O', 1.24, 0.92, 0.98],
    [4, 'H', -0.56, 1.88, 0.56],
    [5, 'H', 1.98, 1.4, 0.62],
    [6, 'H', -1.14, -0.58, 0.84],
    [7, 'H', -1.14, -0.46, -0.92],
    [8, 'H', 1.14, 0.24, -0.99],
    [9, 'H', 1.14, -1.01, 0.22],
  ],
  bonds: [
    [0, 1, 1],
    [0, 2, 1],
    [1, 3, 1, 'WEDGE'],
    [2, 4, 1],
    [3, 5, 1],
    [0, 6, 1],
    [0, 7, 1, 'DASH'],
    [1, 8, 1, 'DASH'],
    [1, 9, 1],
  ],
});

// 13b. Ethylene Glycol (Anti 180° — Tap Most Stable to flip to Gauche H-Bond!)
export const ETHYLENE_GLYCOL_ANTI: Molecule3D = makeMolecule({
  id: 'ethylene-glycol-anti',
  iupacName: 'ethane-1,2-diol (anti)',
  commonName: 'Ethylene Glycol (Anti 180°)',
  source: 'PRESET',
  opticalActivityHint: 'Achiral',
  description:
    '180° Anti conformer lacks intramolecular H-bonding. Tap Most Stable to switch to the H-bonded Gauche (60°) exception!',
  atoms: [
    [0, 'C', -0.76, 0.0, 0.0],
    [1, 'C', 0.76, 0.0, 0.0],
    [2, 'O', -1.24, 1.33, 0.0],
    [3, 'O', 1.24, -1.33, 0.0],
    [4, 'H', -2.2, 1.3, 0.0],
    [5, 'H', 2.2, -1.3, 0.0],
    [6, 'H', -1.14, -0.52, 0.88],
    [7, 'H', -1.14, -0.52, -0.88],
    [8, 'H', 1.14, 0.52, 0.88],
    [9, 'H', 1.14, 0.52, -0.88],
  ],
  bonds: [
    [0, 1, 1],
    [0, 2, 1],
    [1, 3, 1],
    [2, 4, 1],
    [3, 5, 1],
    [0, 6, 1, 'WEDGE'],
    [0, 7, 1, 'DASH'],
    [1, 8, 1, 'WEDGE'],
    [1, 9, 1, 'DASH'],
  ],
});

// 14a. Acetylacetone Enol Chelate (80% Enol Exception!)
export const ACETYLACETONE_ENOL: Molecule3D = makeMolecule({
  id: 'acetylacetone-enol',
  iupacName: '(3Z)-4-hydroxypent-3-en-2-one',
  commonName: 'Acetylacetone (Enol Chelate ~80%)',
  source: 'PRESET',
  opticalActivityHint: 'Achiral',
  description:
    'JEE Tautomerism Exception: Conjugated C=C–C=O resonance + 6-membered intramolecular O–H···O H-bond makes Enol (~80%) dominate over Keto.',
  atoms: [
    [0, 'C', 0.0, -0.68, 0.0],
    [1, 'C', -1.21, 0.0, 0.0],
    [2, 'C', 1.24, 0.02, 0.0],
    [3, 'O', -1.28, 1.35, 0.0],
    [4, 'O', 1.26, 1.27, 0.0],
    [5, 'H', -0.32, 1.56, 0.0],
    [6, 'H', 0.0, -1.76, 0.0],
    [7, 'C', -2.52, -0.74, 0.0],
    [8, 'H', -3.36, -0.05, 0.0],
    [9, 'H', -2.58, -1.37, 0.88],
    [10, 'H', -2.58, -1.37, -0.88],
    [11, 'C', 2.55, -0.73, 0.0],
    [12, 'H', 3.38, -0.03, 0.0],
    [13, 'H', 2.62, -1.36, 0.88],
    [14, 'H', 2.62, -1.36, -0.88],
  ],
  bonds: [
    [0, 1, 2],
    [0, 2, 1],
    [1, 3, 1],
    [2, 4, 2],
    [3, 5, 1],
    [0, 6, 1],
    [1, 7, 1],
    [7, 8, 1],
    [7, 9, 1],
    [7, 10, 1],
    [2, 11, 1],
    [11, 12, 1],
    [11, 13, 1],
    [11, 14, 1],
  ],
});

// 14b. Acetylacetone Keto Form (Tap Most Stable to convert to Enol Chelate!)
export const ACETYLACETONE_KETO: Molecule3D = makeMolecule({
  id: 'acetylacetone-keto',
  iupacName: 'pentane-2,4-dione',
  commonName: 'Acetylacetone (Keto Form)',
  source: 'PRESET',
  opticalActivityHint: 'Achiral',
  description:
    'Minor diketone tautomer (~20%). Tap Most Stable to tautomerize into the H-bonded 6-membered Enol chelate exception!',
  atoms: [
    [0, 'C', 0.0, -0.68, 0.0],
    [1, 'C', -1.26, 0.14, 0.12],
    [2, 'C', 1.26, 0.14, -0.12],
    [3, 'O', -1.32, 1.35, 0.34],
    [4, 'O', 1.32, 1.35, -0.34],
    [5, 'H', 0.0, -1.32, 0.88],
    [6, 'H', 0.0, -1.32, -0.88],
    [7, 'C', -2.5, -0.7, 0.0],
    [8, 'H', -3.36, -0.03, 0.05],
    [9, 'H', -2.55, -1.33, 0.88],
    [10, 'H', -2.54, -1.33, -0.88],
    [11, 'C', 2.5, -0.7, 0.0],
    [12, 'H', 3.36, -0.03, -0.05],
    [13, 'H', 2.55, -1.33, 0.88],
    [14, 'H', 2.54, -1.33, -0.88],
  ],
  bonds: [
    [0, 1, 1],
    [0, 2, 1],
    [1, 3, 2],
    [2, 4, 2],
    [0, 5, 1, 'WEDGE'],
    [0, 6, 1, 'DASH'],
    [1, 7, 1],
    [7, 8, 1],
    [7, 9, 1],
    [7, 10, 1],
    [2, 11, 1],
    [11, 12, 1],
    [11, 13, 1],
    [11, 14, 1],
  ],
});

// 15. VSEPR Geometry Showcase Presets (NH3, H2O, SF4, ClF3, XeF4, BrF5)
export const AMMONIA_VSEPR: Molecule3D = makeMolecule({
  id: 'ammonia-vsepr',
  iupacName: 'azane',
  commonName: 'Ammonia (NH₃ · Trigonal Pyramidal)',
  source: 'PRESET',
  opticalActivityHint: 'Achiral',
  description:
    'VSEPR SN=4 (3 BP + 1 LP): Axial lone-pair repulsion compresses H–N–H bond angles from 109.5° down to 107°.',
  atoms: [
    [0, 'N', 0, 0.26, 0],
    [1, 'H', 0.94, -0.13, 0],
    [2, 'H', -0.47, -0.13, 0.81],
    [3, 'H', -0.47, -0.13, -0.81],
  ],
  bonds: [
    [0, 1, 1],
    [0, 2, 1, 'WEDGE'],
    [0, 3, 1, 'DASH'],
  ],
});

export const WATER_VSEPR: Molecule3D = makeMolecule({
  id: 'water-vsepr',
  iupacName: 'oxidane',
  commonName: 'Water (H₂O · Bent 104.5°)',
  source: 'PRESET',
  opticalActivityHint: 'Achiral',
  description:
    'VSEPR SN=4 (2 BP + 2 LP): Strong LP–LP > LP–BP repulsion compresses H–O–H angle down to 104.5°.',
  atoms: [
    [0, 'O', 0, 0.14, 0],
    [1, 'H', 0.76, -0.45, 0],
    [2, 'H', -0.76, -0.45, 0],
  ],
  bonds: [
    [0, 1, 1],
    [0, 2, 1],
  ],
});

export const SF4_VSEPR: Molecule3D = makeMolecule({
  id: 'sf4-vsepr',
  iupacName: 'tetrafluoro-lambda4-sulfane',
  commonName: 'SF₄ (Seesaw · sp³d)',
  source: 'PRESET',
  opticalActivityHint: 'Achiral',
  description:
    'VSEPR SN=5 (4 BP + 1 LP): Lone pair occupies an equatorial site (Bent rule), bending axial S–F slightly (~173°) and compressing equatorial F–S–F to ~102°.',
  atoms: [
    [0, 'S', 0, 0, 0],
    [1, 'F', 0, 1.64, 0.14],
    [2, 'F', 0, -1.64, 0.14],
    [3, 'F', 1.22, 0, 0.98],
    [4, 'F', -1.22, 0, 0.98],
  ],
  bonds: [
    [0, 1, 1],
    [0, 2, 1],
    [0, 3, 1, 'WEDGE'],
    [0, 4, 1, 'WEDGE'],
  ],
});

export const CLF3_VSEPR: Molecule3D = makeMolecule({
  id: 'clf3-vsepr',
  iupacName: 'trifluoro-lambda3-chlorane',
  commonName: 'ClF₃ (Bent T-Shape · 87.5°)',
  source: 'PRESET',
  opticalActivityHint: 'Achiral',
  description:
    'VSEPR SN=5 (3 BP + 2 LP): Two equatorial lone pairs sit 120° apart to avoid 90° LP–LP repulsion, pushing axial Cl–F inward to ~87.5°.',
  atoms: [
    [0, 'Cl', 0, 0, 0],
    [1, 'F', 0.08, 1.7, 0],
    [2, 'F', 0.08, -1.7, 0],
    [3, 'F', 1.6, 0, 0],
  ],
  bonds: [
    [0, 1, 1],
    [0, 2, 1],
    [0, 3, 1],
  ],
});

export const XEF4_VSEPR: Molecule3D = makeMolecule({
  id: 'xef4-vsepr',
  iupacName: 'tetrafluoroxenon',
  commonName: 'XeF₄ (Square Planar · sp³d²)',
  source: 'PRESET',
  opticalActivityHint: 'Achiral',
  description:
    'VSEPR SN=6 (4 BP + 2 LP): Two lone pairs occupy opposite trans axial positions (180°), leaving four Xe–F bonds perfectly square planar (90°, μ = 0).',
  atoms: [
    [0, 'Xe', 0, 0, 0],
    [1, 'F', 1.94, 0, 0],
    [2, 'F', -1.94, 0, 0],
    [3, 'F', 0, 0, 1.94],
    [4, 'F', 0, 0, -1.94],
  ],
  bonds: [
    [0, 1, 1],
    [0, 2, 1],
    [0, 3, 1, 'WEDGE'],
    [0, 4, 1, 'DASH'],
  ],
});

export const BRF5_VSEPR: Molecule3D = makeMolecule({
  id: 'brf5-vsepr',
  iupacName: 'pentafluoro-lambda5-bromane',
  commonName: 'BrF₅ (Square Pyramidal · sp³d²)',
  source: 'PRESET',
  opticalActivityHint: 'Achiral',
  description:
    'VSEPR SN=6 (5 BP + 1 LP): Axial lone pair pushes all four basal Br–F bonds slightly upward toward the apical F (~84.8° < 90°).',
  atoms: [
    [0, 'Br', 0, 0, 0],
    [1, 'F', 0, 1.69, 0],
    [2, 'F', 1.77, 0.16, 0],
    [3, 'F', -1.77, 0.16, 0],
    [4, 'F', 0, 0.16, 1.77],
    [5, 'F', 0, 0.16, -1.77],
  ],
  bonds: [
    [0, 1, 1],
    [0, 2, 1],
    [0, 3, 1],
    [0, 4, 1, 'WEDGE'],
    [0, 5, 1, 'DASH'],
  ],
});

// 16. Bicyclic & Bridged Frameworks (Norbornane, Bicyclo[2.2.2]octane, Bicyclo[1.1.1]pentane, trans-Decalin)
export const NORBORNANE: Molecule3D = makeMolecule({
  id: 'norbornane',
  iupacName: 'bicyclo[2.2.1]heptane',
  commonName: 'Norbornane (Bicyclo[2.2.1])',
  source: 'PRESET',
  opticalActivityHint: 'Achiral (Meso σ plane)',
  description:
    'Strained bicyclic boat-lock skeleton (Bicyclo[2.2.1]heptane) with bridgehead C1 & C4 incapable of enolization/carbocation planarity (Bredt rule!).',
  atoms: [
    [0, 'C', 0, -0.25, -1.14], // C1 bridgehead
    [1, 'C', -1.32, -0.78, -0.77], // C2
    [2, 'C', -1.32, -0.78, 0.77], // C3
    [3, 'C', 0, -0.25, 1.14], // C4 bridgehead
    [4, 'C', 1.32, -0.78, 0.77], // C5
    [5, 'C', 1.32, -0.78, -0.77], // C6
    [6, 'C', 0, 0.84, 0], // C7 apex bridge
    [7, 'H', 0, -0.25, -2.23],
    [8, 'H', 0, -0.25, 2.23],
    [9, 'H', -2.05, -0.1, -1.2],
    [10, 'H', -1.65, -1.78, -1.05],
    [11, 'H', -2.05, -0.1, 1.2],
    [12, 'H', -1.65, -1.78, 1.05],
    [13, 'H', 2.05, -0.1, 1.2],
    [14, 'H', 1.65, -1.78, 1.05],
    [15, 'H', 2.05, -0.1, -1.2],
    [16, 'H', 1.65, -1.78, -1.05],
    [17, 'H', -0.89, 1.46, 0],
    [18, 'H', 0.89, 1.46, 0],
  ],
  bonds: [
    [0, 1, 1], [1, 2, 1], [2, 3, 1], [3, 4, 1], [4, 5, 1], [5, 0, 1],
    [0, 6, 1], [3, 6, 1],
    [0, 7, 1], [3, 8, 1],
    [1, 9, 1], [1, 10, 1],
    [2, 11, 1], [2, 12, 1],
    [4, 13, 1], [4, 14, 1],
    [5, 15, 1], [5, 16, 1],
    [6, 17, 1], [6, 18, 1],
  ],
});

export const BICYCLO_222_OCTANE: Molecule3D = makeMolecule({
  id: 'bicyclo-222-octane',
  iupacName: 'bicyclo[2.2.2]octane',
  commonName: 'Bicyclo[2.2.2]octane',
  source: 'PRESET',
  opticalActivityHint: 'Achiral (D₃h barrel)',
  description:
    'Three symmetric ethano bridges connect bridgehead carbons C1 & C4, locking all 6 bridge CH₂ groups eclipsed or slightly twisted (~D₃).',
  atoms: [
    [0, 'C', 0, 0, -1.3], // C1 bridgehead
    [1, 'C', 0, 0, 1.3], // C4 bridgehead
    [2, 'C', 1.42, 0, -0.77], // C2
    [3, 'C', 1.42, 0, 0.77], // C3
    [4, 'C', -0.71, 1.23, 0.77], // C5
    [5, 'C', -0.71, 1.23, -0.77], // C6
    [6, 'C', -0.71, -1.23, -0.77], // C7
    [7, 'C', -0.71, -1.23, 0.77], // C8
    [8, 'H', 0, 0, -2.39],
    [9, 'H', 0, 0, 2.39],
    [10, 'H', 2.04, 0.89, -1.05],
    [11, 'H', 2.04, -0.89, -1.05],
    [12, 'H', 2.04, 0.89, 1.05],
    [13, 'H', 2.04, -0.89, 1.05],
    [14, 'H', -0.25, 2.21, 1.05],
    [15, 'H', -1.79, 1.32, 1.05],
    [16, 'H', -0.25, 2.21, -1.05],
    [17, 'H', -1.79, 1.32, -1.05],
    [18, 'H', -1.79, -1.32, -1.05],
    [19, 'H', -0.25, -2.21, -1.05],
    [20, 'H', -1.79, -1.32, 1.05],
    [21, 'H', -0.25, -2.21, 1.05],
  ],
  bonds: [
    [0, 2, 1], [2, 3, 1], [3, 1, 1],
    [0, 5, 1], [5, 4, 1], [4, 1, 1],
    [0, 6, 1], [6, 7, 1], [7, 1, 1],
    [0, 8, 1], [1, 9, 1],
    [2, 10, 1], [2, 11, 1],
    [3, 12, 1], [3, 13, 1],
    [4, 14, 1], [4, 15, 1],
    [5, 16, 1], [5, 17, 1],
    [6, 18, 1], [6, 19, 1],
    [7, 20, 1], [7, 21, 1],
  ],
});

export const BICYCLO_111_PENTANE: Molecule3D = makeMolecule({
  id: 'bicyclo-111-pentane',
  iupacName: 'bicyclo[1.1.1]pentane',
  commonName: 'Bicyclo[1.1.1]pentane (BCP)',
  source: 'PRESET',
  opticalActivityHint: 'Achiral (D₃h cage)',
  description:
    'Rigid three-wing strained cage with an ultra-short non-bonded C1···C3 bridgehead separation (1.88 Å); classic JEE angle-strain showcase.',
  atoms: [
    [0, 'C', 0, 0, -0.94],
    [1, 'C', 0, 0, 0.94],
    [2, 'C', 1.22, 0, 0],
    [3, 'C', -0.61, 1.057, 0],
    [4, 'C', -0.61, -1.057, 0],
    [5, 'H', 0, 0, -2.03],
    [6, 'H', 0, 0, 2.03],
    [7, 'H', 1.88, 0.86, 0],
    [8, 'H', 1.88, -0.86, 0],
    [9, 'H', -1.68, 1.21, 0],
    [10, 'H', -0.2, 2.06, 0],
    [11, 'H', -1.68, -1.21, 0],
    [12, 'H', -0.2, -2.06, 0],
  ],
  bonds: [
    [0, 2, 1], [2, 1, 1],
    [0, 3, 1], [3, 1, 1],
    [0, 4, 1], [4, 1, 1],
    [0, 5, 1], [1, 6, 1],
    [2, 7, 1], [2, 8, 1],
    [3, 9, 1], [3, 10, 1],
    [4, 11, 1], [4, 12, 1],
  ],
});

export const DECALIN_TRANS: Molecule3D = makeMolecule({
  id: 'trans-decalin',
  iupacName: '(4aR,8aS)-decahydronaphthalene',
  commonName: 'trans-Decalin (Bicyclo[4.4.0])',
  source: 'PRESET',
  opticalActivityHint: 'Achiral (Inversion center i)',
  description:
    'Fused double-chair bicyclo[4.4.0]decane locked by trans ring-junction bridgeheads (zero conformational flip, unlike cis-decalin).',
  atoms: [
    [0, 'C', 0, 0.24, 0.72], // C4a bridgehead
    [1, 'C', 0, -0.24, -0.72], // C8a bridgehead
    [2, 'C', -1.26, -0.24, 1.44], // C4
    [3, 'C', -2.52, 0.24, 0.72], // C3
    [4, 'C', -2.52, -0.24, -0.72], // C2
    [5, 'C', -1.26, 0.24, -1.44], // C1
    [6, 'C', 1.26, 0.24, -1.44], // C8 (exact -C4)
    [7, 'C', 2.52, -0.24, -0.72], // C7 (exact -C3)
    [8, 'C', 2.52, 0.24, 0.72], // C6 (exact -C2)
    [9, 'C', 1.26, -0.24, 1.44], // C5 (exact -C1)
    [10, 'H', 0, 1.33, 0.72], // C4a axial H
    [11, 'H', 0, -1.33, -0.72], // C8a axial H
    [12, 'H', -1.26, -1.33, 1.44],
    [13, 'H', -1.26, 0.14, 2.46],
    [14, 'H', -2.52, 1.33, 0.72],
    [15, 'H', -3.41, -0.14, 1.24],
    [16, 'H', -2.52, -1.33, -0.72],
    [17, 'H', -3.41, 0.14, -1.24],
    [18, 'H', -1.26, 1.33, -1.44],
    [19, 'H', -1.26, -0.14, -2.46],
    [20, 'H', 1.26, 1.33, -1.44],
    [21, 'H', 1.26, -0.14, -2.46],
    [22, 'H', 2.52, -1.33, -0.72],
    [23, 'H', 3.41, 0.14, -1.24],
    [24, 'H', 2.52, 1.33, 0.72],
    [25, 'H', 3.41, -0.14, 1.24],
    [26, 'H', 1.26, -1.33, 1.44],
    [27, 'H', 1.26, 0.14, 2.46],
  ],
  bonds: [
    [0, 1, 1],
    [0, 2, 1], [2, 3, 1], [3, 4, 1], [4, 5, 1], [5, 1, 1],
    [1, 6, 1], [6, 7, 1], [7, 8, 1], [8, 9, 1], [9, 0, 1],
    [0, 10, 1], [1, 11, 1],
    [2, 12, 1], [2, 13, 1],
    [3, 14, 1], [3, 15, 1],
    [4, 16, 1], [4, 17, 1],
    [5, 18, 1], [5, 19, 1],
    [6, 20, 1], [6, 21, 1],
    [7, 22, 1], [7, 23, 1],
    [8, 24, 1], [8, 25, 1],
    [9, 26, 1], [9, 27, 1],
  ],
});

// 17. Bicyclo Benzenes, Fused Aromatics, Hetero-Bicycles & Polycyclic Cages
export const NAPHTHALENE: Molecule3D = makeMolecule({
  id: 'naphthalene',
  iupacName: 'naphthalene',
  commonName: 'Naphthalene (Bicyclo[4.4.0] Benzene)',
  source: 'PRESET',
  opticalActivityHint: 'Achiral (10π Aromatic)',
  description:
    'Classic bicyclic benzene (bicyclo[4.4.0]deca-1,3,5,7,9-pentaene): two fused coplanar aromatic rings sharing C4a=C8a (10π Hückel electrons).',
  symmetryPlanes: [
    { center: [0, 0, 0], normal: [0, 0, 1], label: 'σ_h (Molecular Plane)' },
    { center: [0, 0, 0], normal: [1, 0, 0], label: 'σ_v (Bridge Axis)' },
  ],
  atoms: [
    [0, 'C', 0, 0.7, 0], // C4a
    [1, 'C', 0, -0.7, 0], // C8a
    [2, 'C', 1.2124, 1.4, 0], // C1
    [3, 'C', 2.4249, 0.7, 0], // C2
    [4, 'C', 2.4249, -0.7, 0], // C3
    [5, 'C', 1.2124, -1.4, 0], // C4
    [6, 'C', -1.2124, -1.4, 0], // C8
    [7, 'C', -2.4249, -0.7, 0], // C7
    [8, 'C', -2.4249, 0.7, 0], // C6
    [9, 'C', -1.2124, 1.4, 0], // C5
    [10, 'H', 1.2124, 2.49, 0],
    [11, 'H', 3.3689, 1.245, 0],
    [12, 'H', 3.3689, -1.245, 0],
    [13, 'H', 1.2124, -2.49, 0],
    [14, 'H', -1.2124, -2.49, 0],
    [15, 'H', -3.3689, -1.245, 0],
    [16, 'H', -3.3689, 1.245, 0],
    [17, 'H', -1.2124, 2.49, 0],
  ],
  bonds: [
    [0, 1, 2],
    [0, 2, 1], [2, 3, 2], [3, 4, 1], [4, 5, 2], [5, 1, 1],
    [1, 6, 1], [6, 7, 2], [7, 8, 1], [8, 9, 2], [9, 0, 1],
    [2, 10, 1], [3, 11, 1], [4, 12, 1], [5, 13, 1],
    [6, 14, 1], [7, 15, 1], [8, 16, 1], [9, 17, 1],
  ],
});

export const BENZOCYCLOBUTENE: Molecule3D = makeMolecule({
  id: 'benzocyclobutene',
  iupacName: 'bicyclo[4.2.0]octa-1,3,5-triene',
  commonName: 'Benzocyclobutene (Bicyclo[4.2.0] Benzene)',
  source: 'PRESET',
  opticalActivityHint: 'Achiral (Strained 4+6)',
  description:
    'Strained bicyclic benzene fusing a 4-membered cyclobutene ring to an ortho-benzene ring; opens thermally to o-quinodimethane.',
  symmetryPlanes: [
    { center: [0, 0, 0], normal: [0, 0, 1], label: 'σ_h (Molecular Plane)' },
  ],
  atoms: [
    [0, 'C', 0, 0.7, 0],
    [1, 'C', 0, -0.7, 0],
    [2, 'C', -1.2124, 1.4, 0],
    [3, 'C', -2.4249, 0.7, 0],
    [4, 'C', -2.4249, -0.7, 0],
    [5, 'C', -1.2124, -1.4, 0],
    [6, 'C', 1.48, 0.76, 0],
    [7, 'C', 1.48, -0.76, 0],
    [8, 'H', -1.2124, 2.49, 0],
    [9, 'H', -3.3689, 1.245, 0],
    [10, 'H', -3.3689, -1.245, 0],
    [11, 'H', -1.2124, -2.49, 0],
    [12, 'H', 2.02, 1.32, 0.88],
    [13, 'H', 2.02, 1.32, -0.88],
    [14, 'H', 2.02, -1.32, 0.88],
    [15, 'H', 2.02, -1.32, -0.88],
  ],
  bonds: [
    [0, 1, 2], [0, 2, 1], [2, 3, 2], [3, 4, 1], [4, 5, 2], [5, 1, 1],
    [0, 6, 1], [6, 7, 1], [7, 1, 1],
    [2, 8, 1], [3, 9, 1], [4, 10, 1], [5, 11, 1],
    [6, 12, 1], [6, 13, 1], [7, 14, 1], [7, 15, 1],
  ],
});

export const INDANE: Molecule3D = makeMolecule({
  id: 'indane',
  iupacName: '2,3-dihydro-1H-indene',
  commonName: 'Indane (Bicyclo[4.3.0] Benzene)',
  source: 'PRESET',
  opticalActivityHint: 'Achiral (6+5 Fused)',
  description:
    'Bicyclo[4.3.0]nona-1,3,5-triene: a planar benzene ring ortho-fused to a slightly puckered cyclopentane envelope.',
  atoms: [
    [0, 'C', 0, 0.7, 0],
    [1, 'C', 0, -0.7, 0],
    [2, 'C', -1.2124, 1.4, 0],
    [3, 'C', -2.4249, 0.7, 0],
    [4, 'C', -2.4249, -0.7, 0],
    [5, 'C', -1.2124, -1.4, 0],
    [6, 'C', 1.44, 1.15, 0.08],
    [7, 'C', 2.28, 0.0, -0.34],
    [8, 'C', 1.44, -1.15, 0.08],
    [9, 'H', -1.2124, 2.49, 0],
    [10, 'H', -3.3689, 1.245, 0],
    [11, 'H', -3.3689, -1.245, 0],
    [12, 'H', -1.2124, -2.49, 0],
    [13, 'H', 1.72, 1.38, 1.11],
    [14, 'H', 1.62, 2.05, -0.51],
    [15, 'H', 3.24, 0.0, 0.18],
    [16, 'H', 2.48, 0.0, -1.41],
    [17, 'H', 1.72, -1.38, 1.11],
    [18, 'H', 1.62, -2.05, -0.51],
  ],
  bonds: [
    [0, 1, 2], [0, 2, 1], [2, 3, 2], [3, 4, 1], [4, 5, 2], [5, 1, 1],
    [0, 6, 1], [6, 7, 1], [7, 8, 1], [8, 1, 1],
    [2, 9, 1], [3, 10, 1], [4, 11, 1], [5, 12, 1],
    [6, 13, 1], [6, 14, 1], [7, 15, 1], [7, 16, 1], [8, 17, 1], [8, 18, 1],
  ],
});

export const INDENE: Molecule3D = makeMolecule({
  id: 'indene',
  iupacName: '1H-indene',
  commonName: 'Indene (Planar 6,5 Bicyclo)',
  source: 'PRESET',
  opticalActivityHint: 'Achiral (pKa 20 CH₂)',
  description:
    'Unsaturated bicyclic benzene (pKa ≈ 20 at C1 methylene because deprotonation yields the 10π aromatic indenyl anion).',
  symmetryPlanes: [
    { center: [0, 0, 0], normal: [0, 0, 1], label: 'σ_h (Planar Ring)' },
  ],
  atoms: [
    [0, 'C', 0, 0.7, 0],
    [1, 'C', 0, -0.7, 0],
    [2, 'C', -1.2124, 1.4, 0],
    [3, 'C', -2.4249, 0.7, 0],
    [4, 'C', -2.4249, -0.7, 0],
    [5, 'C', -1.2124, -1.4, 0],
    [6, 'C', 1.38, 1.16, 0],
    [7, 'C', 2.22, 0.12, 0],
    [8, 'C', 1.42, -1.14, 0],
    [9, 'H', -1.2124, 2.49, 0],
    [10, 'H', -3.3689, 1.245, 0],
    [11, 'H', -3.3689, -1.245, 0],
    [12, 'H', -1.2124, -2.49, 0],
    [13, 'H', 1.72, 2.19, 0],
    [14, 'H', 3.31, 0.16, 0],
    [15, 'H', 1.78, -1.72, 0.88],
    [16, 'H', 1.78, -1.72, -0.88],
  ],
  bonds: [
    [0, 1, 2], [0, 2, 1], [2, 3, 2], [3, 4, 1], [4, 5, 2], [5, 1, 1],
    [0, 6, 1], [6, 7, 2], [7, 8, 1], [8, 1, 1],
    [2, 9, 1], [3, 10, 1], [4, 11, 1], [5, 12, 1],
    [6, 13, 1], [7, 14, 1], [8, 15, 1], [8, 16, 1],
  ],
});

export const TETRALIN: Molecule3D = makeMolecule({
  id: 'tetralin',
  iupacName: '1,2,3,4-tetrahydronaphthalene',
  commonName: 'Tetralin (Benzo-Cyclohexane)',
  source: 'PRESET',
  opticalActivityHint: 'Achiral (Half-Chair 6,6)',
  description:
    'Partially hydrogenated naphthalene fusing a planar benzene ring to a puckered half-chair cyclohexane ring.',
  atoms: [
    [0, 'C', 0, 0.7, 0],
    [1, 'C', 0, -0.7, 0],
    [2, 'C', -1.2124, 1.4, 0],
    [3, 'C', -2.4249, 0.7, 0],
    [4, 'C', -2.4249, -0.7, 0],
    [5, 'C', -1.2124, -1.4, 0],
    [6, 'C', 1.24, 1.44, 0.08],
    [7, 'C', 2.48, 0.72, -0.34],
    [8, 'C', 2.48, -0.72, 0.34],
    [9, 'C', 1.24, -1.44, -0.08],
    [10, 'H', -1.2124, 2.49, 0],
    [11, 'H', -3.3689, 1.245, 0],
    [12, 'H', -3.3689, -1.245, 0],
    [13, 'H', -1.2124, -2.49, 0],
    [14, 'H', 1.24, 2.4, -0.45],
    [15, 'H', 1.24, 1.66, 1.15],
    [16, 'H', 3.38, 1.24, -0.01],
    [17, 'H', 2.52, 0.72, -1.43],
    [18, 'H', 3.38, -1.24, 0.01],
    [19, 'H', 2.52, -0.72, 1.43],
    [20, 'H', 1.24, -2.4, 0.45],
    [21, 'H', 1.24, -1.66, -1.15],
  ],
  bonds: [
    [0, 1, 2], [0, 2, 1], [2, 3, 2], [3, 4, 1], [4, 5, 2], [5, 1, 1],
    [0, 6, 1], [6, 7, 1], [7, 8, 1], [8, 9, 1], [9, 1, 1],
    [2, 10, 1], [3, 11, 1], [4, 12, 1], [5, 13, 1],
    [6, 14, 1], [6, 15, 1], [7, 16, 1], [7, 17, 1],
    [8, 18, 1], [8, 19, 1], [9, 20, 1], [9, 21, 1],
  ],
});

export const BENZONORBORNADIENE: Molecule3D = makeMolecule({
  id: 'benzonorbornadiene',
  iupacName: '1,4-dihydro-1,4-methanonaphthalene',
  commonName: 'Benzonorbornadiene (Bridged Bicyclo Benzene)',
  source: 'PRESET',
  opticalActivityHint: 'Achiral (Meso σ plane)',
  description:
    'Bridged bicyclo[2.2.1]heptadiene directly fused to a benzene ring — classic homoconjugation & π-facial stereoselectivity substrate.',
  atoms: [
    [0, 'C', 0, 0, -0.7], // C4a
    [1, 'C', 0, 0, 0.7], // C8a
    [2, 'C', 1.2124, 0, -1.4],
    [3, 'C', 2.4249, 0, -0.7],
    [4, 'C', 2.4249, 0, 0.7],
    [5, 'C', 1.2124, 0, 1.4],
    [6, 'C', -1.26, 0.56, -1.14], // C1 bridgehead
    [7, 'C', -1.26, 0.56, 1.14], // C4 bridgehead
    [8, 'C', -2.38, -0.32, -0.67], // C2
    [9, 'C', -2.38, -0.32, 0.67], // C3
    [10, 'C', -1.32, 1.56, 0], // C9 apex CH2
    [11, 'H', 1.2124, 0, -2.49],
    [12, 'H', 3.3689, 0, -1.245],
    [13, 'H', 3.3689, 0, 1.245],
    [14, 'H', 1.2124, 0, 2.49],
    [15, 'H', -1.26, 0.85, -2.19],
    [16, 'H', -1.26, 0.85, 2.19],
    [17, 'H', -3.08, -0.84, -1.3],
    [18, 'H', -3.08, -0.84, 1.3],
    [19, 'H', -0.45, 2.22, 0],
    [20, 'H', -2.23, 2.16, 0],
  ],
  bonds: [
    [0, 1, 2], [0, 2, 1], [2, 3, 2], [3, 4, 1], [4, 5, 2], [5, 1, 1],
    [0, 6, 1], [1, 7, 1], [6, 8, 1], [8, 9, 2], [9, 7, 1],
    [6, 10, 1], [7, 10, 1],
    [2, 11, 1], [3, 12, 1], [4, 13, 1], [5, 14, 1],
    [6, 15, 1], [7, 16, 1], [8, 17, 1], [9, 18, 1], [10, 19, 1], [10, 20, 1],
  ],
});

export const ANTHRACENE: Molecule3D = makeMolecule({
  id: 'anthracene',
  iupacName: 'anthracene',
  commonName: 'Anthracene (Tricyclic Benzene)',
  source: 'PRESET',
  opticalActivityHint: 'Achiral (14π Acene)',
  description:
    'Linearly fused tricyclic aromatic hydrocarbon (14π electrons); C9 & C10 central positions undergo rapid Diels–Alder cycloaddition.',
  symmetryPlanes: [
    { center: [0, 0, 0], normal: [0, 0, 1], label: 'σ_h (14π Plane)' },
  ],
  atoms: [
    [0, 'C', -1.2124, 0.7, 0],
    [1, 'C', -1.2124, -0.7, 0],
    [2, 'C', 0, 1.4, 0],
    [3, 'C', 1.2124, 0.7, 0],
    [4, 'C', 1.2124, -0.7, 0],
    [5, 'C', 0, -1.4, 0],
    [6, 'C', -2.4249, 1.4, 0],
    [7, 'C', -3.6373, 0.7, 0],
    [8, 'C', -3.6373, -0.7, 0],
    [9, 'C', -2.4249, -1.4, 0],
    [10, 'C', 2.4249, 1.4, 0],
    [11, 'C', 3.6373, 0.7, 0],
    [12, 'C', 3.6373, -0.7, 0],
    [13, 'C', 2.4249, -1.4, 0],
    [14, 'H', 0, 2.49, 0],
    [15, 'H', 0, -2.49, 0],
    [16, 'H', -2.4249, 2.49, 0],
    [17, 'H', -4.5813, 1.245, 0],
    [18, 'H', -4.5813, -1.245, 0],
    [19, 'H', -2.4249, -2.49, 0],
    [20, 'H', 2.4249, 2.49, 0],
    [21, 'H', 4.5813, 1.245, 0],
    [22, 'H', 4.5813, -1.245, 0],
    [23, 'H', 2.4249, -2.49, 0],
  ],
  bonds: [
    [0, 1, 2], [0, 2, 1], [2, 3, 2], [3, 4, 1], [4, 5, 2], [5, 1, 1],
    [0, 6, 1], [6, 7, 2], [7, 8, 1], [8, 9, 2], [9, 1, 1],
    [3, 10, 1], [10, 11, 2], [11, 12, 1], [12, 13, 2], [13, 4, 1],
    [2, 14, 1], [5, 15, 1],
    [6, 16, 1], [7, 17, 1], [8, 18, 1], [9, 19, 1],
    [10, 20, 1], [11, 21, 1], [12, 22, 1], [13, 23, 1],
  ],
});

export const BIPHENYL: Molecule3D = makeMolecule({
  id: 'biphenyl',
  iupacName: '1,1′-biphenyl',
  commonName: 'Biphenyl (Twisted 42° Diaryl)',
  source: 'PRESET',
  opticalActivityHint: 'Achiral (Atropisomer Parent)',
  description:
    'Two phenyl rings joined by a single C1–C1′ σ-bond, twisted ~42° out of coplanarity to relieve ortho H···H steric repulsion.',
  atoms: [
    [0, 'C', -0.74, 0, 0],
    [1, 'C', -1.44, 1.2124, 0],
    [2, 'C', -2.84, 1.2124, 0],
    [3, 'C', -3.54, 0, 0],
    [4, 'C', -2.84, -1.2124, 0],
    [5, 'C', -1.44, -1.2124, 0],
    [6, 'C', 0.74, 0, 0],
    [7, 'C', 1.44, 0.901, 0.811],
    [8, 'C', 2.84, 0.901, 0.811],
    [9, 'C', 3.54, 0, 0],
    [10, 'C', 2.84, -0.901, -0.811],
    [11, 'C', 1.44, -0.901, -0.811],
    [12, 'H', -0.895, 2.156, 0],
    [13, 'H', -3.385, 2.156, 0],
    [14, 'H', -4.63, 0, 0],
    [15, 'H', -3.385, -2.156, 0],
    [16, 'H', -0.895, -2.156, 0],
    [17, 'H', 0.895, 1.602, 1.443],
    [18, 'H', 3.385, 1.602, 1.443],
    [19, 'H', 4.63, 0, 0],
    [20, 'H', 3.385, -1.602, -1.443],
    [21, 'H', 0.895, -1.602, -1.443],
  ],
  bonds: [
    [0, 6, 1],
    [0, 1, 2], [1, 2, 1], [2, 3, 2], [3, 4, 1], [4, 5, 2], [5, 0, 1],
    [6, 7, 2], [7, 8, 1], [8, 9, 2], [9, 10, 1], [10, 11, 2], [11, 6, 1],
    [1, 12, 1], [2, 13, 1], [3, 14, 1], [4, 15, 1], [5, 16, 1],
    [7, 17, 1], [8, 18, 1], [9, 19, 1], [10, 20, 1], [11, 21, 1],
  ],
});

export const INDOLE: Molecule3D = makeMolecule({
  id: 'indole',
  iupacName: '1H-indole',
  commonName: 'Indole (Aza-Bicyclo[4.3.0])',
  source: 'PRESET',
  opticalActivityHint: 'Achiral (10π Hetero-Bicyclo)',
  description:
    'Planar 10π heteroaromatic bicyclic benzene (benzene fused to pyrrole); N lone pair participates in the aromatic sextet.',
  symmetryPlanes: [
    { center: [0, 0, 0], normal: [0, 0, 1], label: 'σ_h (10π Aromatic)' },
  ],
  atoms: [
    [0, 'C', 0, 0.7, 0],
    [1, 'C', 0, -0.7, 0],
    [2, 'C', -1.2124, 1.4, 0],
    [3, 'C', -2.4249, 0.7, 0],
    [4, 'C', -2.4249, -0.7, 0],
    [5, 'C', -1.2124, -1.4, 0],
    [6, 'N', 1.32, 1.12, 0],
    [7, 'C', 2.15, 0.0, 0],
    [8, 'C', 1.35, -1.12, 0],
    [9, 'H', -1.2124, 2.49, 0],
    [10, 'H', -3.3689, 1.245, 0],
    [11, 'H', -3.3689, -1.245, 0],
    [12, 'H', -1.2124, -2.49, 0],
    [13, 'H', 1.65, 2.08, 0],
    [14, 'H', 3.24, 0.0, 0],
    [15, 'H', 1.68, -2.15, 0],
  ],
  bonds: [
    [0, 1, 2], [0, 2, 1], [2, 3, 2], [3, 4, 1], [4, 5, 2], [5, 1, 1],
    [0, 6, 1], [6, 7, 1], [7, 8, 2], [8, 1, 1],
    [2, 9, 1], [3, 10, 1], [4, 11, 1], [5, 12, 1],
    [6, 13, 1], [7, 14, 1], [8, 15, 1],
  ],
});

export const QUINOLINE: Molecule3D = makeMolecule({
  id: 'quinoline',
  iupacName: 'quinoline',
  commonName: 'Quinoline (Aza-Naphthalene)',
  source: 'PRESET',
  opticalActivityHint: 'Achiral (10π Aza-Bicyclo)',
  description:
    'Bicyclic heteroaromatic combining benzene and pyridine; nitrogen lone pair sits in an sp² orbital perpendicular to the 10π system (basic like pyridine).',
  symmetryPlanes: [
    { center: [0, 0, 0], normal: [0, 0, 1], label: 'σ_h (10π Plane)' },
  ],
  atoms: [
    [0, 'C', 0, 0.7, 0],
    [1, 'C', 0, -0.7, 0],
    [2, 'N', 1.2124, 1.4, 0],
    [3, 'C', 2.4249, 0.7, 0],
    [4, 'C', 2.4249, -0.7, 0],
    [5, 'C', 1.2124, -1.4, 0],
    [6, 'C', -1.2124, -1.4, 0],
    [7, 'C', -2.4249, -0.7, 0],
    [8, 'C', -2.4249, 0.7, 0],
    [9, 'C', -1.2124, 1.4, 0],
    [10, 'H', 3.3689, 1.245, 0],
    [11, 'H', 3.3689, -1.245, 0],
    [12, 'H', 1.2124, -2.49, 0],
    [13, 'H', -1.2124, -2.49, 0],
    [14, 'H', -3.3689, -1.245, 0],
    [15, 'H', -3.3689, 1.245, 0],
    [16, 'H', -1.2124, 2.49, 0],
  ],
  bonds: [
    [0, 1, 2],
    [0, 2, 1], [2, 3, 2], [3, 4, 1], [4, 5, 2], [5, 1, 1],
    [1, 6, 1], [6, 7, 2], [7, 8, 1], [8, 9, 2], [9, 0, 1],
    [3, 10, 1], [4, 11, 1], [5, 12, 1],
    [6, 13, 1], [7, 14, 1], [8, 15, 1], [9, 16, 1],
  ],
});

export const BARRELENE: Molecule3D = makeMolecule({
  id: 'barrelene',
  iupacName: 'bicyclo[2.2.2]octa-2,5,7-triene',
  commonName: 'Barrelene (Bicyclo[2.2.2]triene)',
  source: 'PRESET',
  opticalActivityHint: 'Achiral (D₃h Möbius-Type)',
  description:
    'Three ethene paddles spanning C1 & C4 bridgeheads in a symmetric barrel; famous example of Möbius-like homoconjugation.',
  atoms: [
    [0, 'C', 0, 0, -1.25], // C1 bridgehead
    [1, 'C', 0, 0, 1.25], // C4 bridgehead
    [2, 'C', 1.38, 0, -0.67],
    [3, 'C', 1.38, 0, 0.67],
    [4, 'C', -0.69, 1.195, 0.67],
    [5, 'C', -0.69, 1.195, -0.67],
    [6, 'C', -0.69, -1.195, -0.67],
    [7, 'C', -0.69, -1.195, 0.67],
    [8, 'H', 0, 0, -2.34],
    [9, 'H', 0, 0, 2.34],
    [10, 'H', 2.28, 0, -1.28],
    [11, 'H', 2.28, 0, 1.28],
    [12, 'H', -1.14, 1.97, 1.28],
    [13, 'H', -1.14, 1.97, -1.28],
    [14, 'H', -1.14, -1.97, -1.28],
    [15, 'H', -1.14, -1.97, 1.28],
  ],
  bonds: [
    [0, 2, 1], [2, 3, 2], [3, 1, 1],
    [0, 5, 1], [5, 4, 2], [4, 1, 1],
    [0, 6, 1], [6, 7, 2], [7, 1, 1],
    [0, 8, 1], [1, 9, 1],
    [2, 10, 1], [3, 11, 1],
    [4, 12, 1], [5, 13, 1],
    [6, 14, 1], [7, 15, 1],
  ],
});

export const NORBORNENE: Molecule3D = makeMolecule({
  id: 'norbornene',
  iupacName: 'bicyclo[2.2.1]hept-2-ene',
  commonName: 'Norbornene (Bicyclo[2.2.1]ene)',
  source: 'PRESET',
  opticalActivityHint: 'Achiral (Meso σ plane)',
  description:
    'Strained bicyclic alkene; exo attack dominates in electrophilic additions and hydroboration due to steric shielding by the C7 bridge.',
  atoms: [
    [0, 'C', 0, -0.25, -1.14],
    [1, 'C', -1.32, -0.78, -0.67],
    [2, 'C', -1.32, -0.78, 0.67],
    [3, 'C', 0, -0.25, 1.14],
    [4, 'C', 1.32, -0.78, 0.77],
    [5, 'C', 1.32, -0.78, -0.77],
    [6, 'C', 0, 0.84, 0],
    [7, 'H', 0, -0.25, -2.23],
    [8, 'H', 0, -0.25, 2.23],
    [9, 'H', -2.14, -1.12, -1.28],
    [10, 'H', -2.14, -1.12, 1.28],
    [11, 'H', 2.05, -0.1, 1.2],
    [12, 'H', 1.65, -1.78, 1.05],
    [13, 'H', 2.05, -0.1, -1.2],
    [14, 'H', 1.65, -1.78, -1.05],
    [15, 'H', -0.89, 1.46, 0],
    [16, 'H', 0.89, 1.46, 0],
  ],
  bonds: [
    [0, 1, 1], [1, 2, 2], [2, 3, 1], [3, 4, 1], [4, 5, 1], [5, 0, 1],
    [0, 6, 1], [3, 6, 1],
    [0, 7, 1], [3, 8, 1],
    [1, 9, 1], [2, 10, 1],
    [4, 11, 1], [4, 12, 1],
    [5, 13, 1], [5, 14, 1],
    [6, 15, 1], [6, 16, 1],
  ],
});

export const NORBORNADIENE: Molecule3D = makeMolecule({
  id: 'norbornadiene',
  iupacName: 'bicyclo[2.2.1]hepta-2,5-diene',
  commonName: 'Norbornadiene (Bicyclo[2.2.1]diene)',
  source: 'PRESET',
  opticalActivityHint: 'Achiral (C₂v Diene)',
  description:
    'Rigid bicyclic diene with two non-conjugated alkenes held close enough for through-space homoconjugative interaction.',
  atoms: [
    [0, 'C', 0, -0.25, -1.14],
    [1, 'C', -1.32, -0.78, -0.67],
    [2, 'C', -1.32, -0.78, 0.67],
    [3, 'C', 0, -0.25, 1.14],
    [4, 'C', 1.32, -0.78, 0.67],
    [5, 'C', 1.32, -0.78, -0.67],
    [6, 'C', 0, 0.84, 0],
    [7, 'H', 0, -0.25, -2.23],
    [8, 'H', 0, -0.25, 2.23],
    [9, 'H', -2.14, -1.12, -1.28],
    [10, 'H', -2.14, -1.12, 1.28],
    [11, 'H', 2.14, -1.12, 1.28],
    [12, 'H', 2.14, -1.12, -1.28],
    [13, 'H', -0.89, 1.46, 0],
    [14, 'H', 0.89, 1.46, 0],
  ],
  bonds: [
    [0, 1, 1], [1, 2, 2], [2, 3, 1], [3, 4, 1], [4, 5, 2], [5, 0, 1],
    [0, 6, 1], [3, 6, 1],
    [0, 7, 1], [3, 8, 1],
    [1, 9, 1], [2, 10, 1],
    [4, 11, 1], [5, 12, 1],
    [6, 13, 1], [6, 14, 1],
  ],
});

export const ADAMANTANE: Molecule3D = makeMolecule({
  id: 'adamantane',
  iupacName: 'tricyclo[3.3.1.13,7]decane',
  commonName: 'Adamantane (Diamondoid Cage)',
  source: 'PRESET',
  opticalActivityHint: 'Achiral (T_d Diamond Cage)',
  description:
    'Three fused cyclohexane chairs locked into a strain-free tetrahedral diamond lattice (C10H16) with 4 equivalent tertiary bridgeheads.',
  atoms: [
    [0, 'C', 0.89, 0.89, 0.89],
    [1, 'C', 0.89, -0.89, -0.89],
    [2, 'C', -0.89, 0.89, -0.89],
    [3, 'C', -0.89, -0.89, 0.89],
    [4, 'C', 1.78, 0, 0],
    [5, 'C', -1.78, 0, 0],
    [6, 'C', 0, 1.78, 0],
    [7, 'C', 0, -1.78, 0],
    [8, 'C', 0, 0, 1.78],
    [9, 'C', 0, 0, -1.78],
    [10, 'H', 1.52, 1.52, 1.52],
    [11, 'H', 1.52, -1.52, -1.52],
    [12, 'H', -1.52, 1.52, -1.52],
    [13, 'H', -1.52, -1.52, 1.52],
    [14, 'H', 2.41, 0.63, -0.63],
    [15, 'H', 2.41, -0.63, 0.63],
    [16, 'H', -2.41, 0.63, 0.63],
    [17, 'H', -2.41, -0.63, -0.63],
    [18, 'H', 0.63, 2.41, -0.63],
    [19, 'H', -0.63, 2.41, 0.63],
    [20, 'H', 0.63, -2.41, 0.63],
    [21, 'H', -0.63, -2.41, -0.63],
    [22, 'H', 0.63, -0.63, 2.41],
    [23, 'H', -0.63, 0.63, 2.41],
    [24, 'H', 0.63, 0.63, -2.41],
    [25, 'H', -0.63, -0.63, -2.41],
  ],
  bonds: [
    [0, 4, 1], [1, 4, 1],
    [2, 5, 1], [3, 5, 1],
    [0, 6, 1], [2, 6, 1],
    [1, 7, 1], [3, 7, 1],
    [0, 8, 1], [3, 8, 1],
    [1, 9, 1], [2, 9, 1],
    [0, 10, 1], [1, 11, 1], [2, 12, 1], [3, 13, 1],
    [4, 14, 1], [4, 15, 1], [5, 16, 1], [5, 17, 1],
    [6, 18, 1], [6, 19, 1], [7, 20, 1], [7, 21, 1],
    [8, 22, 1], [8, 23, 1], [9, 24, 1], [9, 25, 1],
  ],
});

export const CUBANE: Molecule3D = makeMolecule({
  id: 'cubane',
  iupacName: 'pentacyclo[4.2.0.02,5.03,8.04,7]octane',
  commonName: 'Cubane (90° Polyhedral Cage)',
  source: 'PRESET',
  opticalActivityHint: 'Achiral (O_h Cube)',
  description:
    'Platonic hydrocarbon cube with 90° C–C–C bond angles (high s-character C–H bonds and extraordinary strain energy ~695 kJ/mol).',
  atoms: [
    [0, 'C', -0.78, -0.78, -0.78],
    [1, 'C', 0.78, -0.78, -0.78],
    [2, 'C', 0.78, 0.78, -0.78],
    [3, 'C', -0.78, 0.78, -0.78],
    [4, 'C', -0.78, -0.78, 0.78],
    [5, 'C', 0.78, -0.78, 0.78],
    [6, 'C', 0.78, 0.78, 0.78],
    [7, 'C', -0.78, 0.78, 0.78],
    [8, 'H', -1.41, -1.41, -1.41],
    [9, 'H', 1.41, -1.41, -1.41],
    [10, 'H', 1.41, 1.41, -1.41],
    [11, 'H', -1.41, 1.41, -1.41],
    [12, 'H', -1.41, -1.41, 1.41],
    [13, 'H', 1.41, -1.41, 1.41],
    [14, 'H', 1.41, 1.41, 1.41],
    [15, 'H', -1.41, 1.41, 1.41],
  ],
  bonds: [
    [0, 1, 1], [1, 2, 1], [2, 3, 1], [3, 0, 1],
    [4, 5, 1], [5, 6, 1], [6, 7, 1], [7, 4, 1],
    [0, 4, 1], [1, 5, 1], [2, 6, 1], [3, 7, 1],
    [0, 8, 1], [1, 9, 1], [2, 10, 1], [3, 11, 1],
    [4, 12, 1], [5, 13, 1], [6, 14, 1], [7, 15, 1],
  ],
});

export const SPIROPENTANE: Molecule3D = makeMolecule({
  id: 'spiropentane',
  iupacName: 'spiro[2.2]pentane',
  commonName: 'Spiropentane (Spiro[2.2])',
  source: 'PRESET',
  opticalActivityHint: 'Achiral (D₂d Orthogonal Rings)',
  description:
    'Two perpendicular cyclopropane rings sharing a single quaternary spiro carbon; substituted derivatives exhibit axial chirality without chiral centers.',
  atoms: [
    [0, 'C', 0, 0, 0], // Spiro C3
    [1, 'C', -1.31, 0.755, 0],
    [2, 'C', -1.31, -0.755, 0],
    [3, 'C', 1.31, 0, 0.755],
    [4, 'C', 1.31, 0, -0.755],
    [5, 'H', -1.85, 1.3, 0.88],
    [6, 'H', -1.85, 1.3, -0.88],
    [7, 'H', -1.85, -1.3, 0.88],
    [8, 'H', -1.85, -1.3, -0.88],
    [9, 'H', 1.85, 0.88, 1.3],
    [10, 'H', 1.85, -0.88, 1.3],
    [11, 'H', 1.85, 0.88, -1.3],
    [12, 'H', 1.85, -0.88, -1.3],
  ],
  bonds: [
    [0, 1, 1], [1, 2, 1], [2, 0, 1],
    [0, 3, 1], [3, 4, 1], [4, 0, 1],
    [1, 5, 1], [1, 6, 1], [2, 7, 1], [2, 8, 1],
    [3, 9, 1], [3, 10, 1], [4, 11, 1], [4, 12, 1],
  ],
});

export const TETRAFLUOROCOT_S4: Molecule3D = makeMolecule({
  id: 'tetrafluorocot-s4',
  iupacName: '1,3,5,7-tetrafluorocycloocta-1,3,5,7-tetraene',
  commonName: 'Tetrafluoro-COT (Pure S₄ AOS)',
  source: 'PRESET',
  opticalActivityHint: 'Achiral (Pure S₄ AOS · No POS/COS)',
  description:
    'Classic JEE Advanced symmetry exception: Tub-shaped cyclooctatetraene derivative with ZERO planes of symmetry (POS) and ZERO inversion center (COS), yet ACHIRAL solely via its S₄ alternating axis (AOS).',
  atoms: [
    [0, 'C', 1.626, 0.6735, 0.42],
    [1, 'C', 0.6735, 1.626, 0.42],
    [2, 'C', -0.6735, 1.626, -0.42],
    [3, 'C', -1.626, 0.6735, -0.42],
    [4, 'C', -1.626, -0.6735, 0.42],
    [5, 'C', -0.6735, -1.626, 0.42],
    [6, 'C', 0.6735, -1.626, -0.42],
    [7, 'C', 1.626, -0.6735, -0.42],
    [8, 'F', 2.8733, 1.1901, 0.58],
    [9, 'H', 1.0907, 2.633, 0.52],
    [10, 'F', -1.1901, 2.8733, -0.58],
    [11, 'H', -2.633, 1.0907, -0.52],
    [12, 'F', -2.8733, -1.1901, 0.58],
    [13, 'H', -1.0907, -2.633, 0.52],
    [14, 'F', 1.1901, -2.8733, -0.58],
    [15, 'H', 2.633, -1.0907, -0.52],
  ],
  bonds: [
    [0, 1, 2], [1, 2, 1], [2, 3, 2], [3, 4, 1],
    [4, 5, 2], [5, 6, 1], [6, 7, 2], [7, 0, 1],
    [0, 8, 1], [1, 9, 1], [2, 10, 1], [3, 11, 1],
    [4, 12, 1], [5, 13, 1], [6, 14, 1], [7, 15, 1],
  ],
});

export const BICYCLO_CORE_PRESETS: Molecule3D[] = [
  NAPHTHALENE,
  BENZOCYCLOBUTENE,
  INDANE,
  TETRALIN,
  BENZONORBORNADIENE,
  NORBORNANE,
  NORBORNENE,
  NORBORNADIENE,
  BICYCLO_222_OCTANE,
  BARRELENE,
  BICYCLO_111_PENTANE,
  DECALIN_TRANS,
  ADAMANTANE,
  CUBANE,
  SPIROPENTANE,
];

export interface PresetCategoryGroup {
  id: 'bicyclo-benzene' | 'bicyclo-cage' | 'vsepr-coord' | 'exceptions' | 'stereo-rings';
  label: string;
  shortLabel: string;
  presets: Molecule3D[];
}

export const PRESET_CATEGORY_GROUPS: PresetCategoryGroup[] = [
  {
    id: 'bicyclo-benzene',
    label: 'Bicyclo Benzenes & Fused Aromatics',
    shortLabel: 'Bicyclo Benzenes',
    presets: [
      NAPHTHALENE,
      BENZOCYCLOBUTENE,
      INDANE,
      INDENE,
      TETRALIN,
      BENZONORBORNADIENE,
      ANTHRACENE,
      BIPHENYL,
      INDOLE,
      QUINOLINE,
    ],
  },
  {
    id: 'bicyclo-cage',
    label: 'Bicyclo, Bridged & Polycyclic Cages',
    shortLabel: 'Bicyclo & Cages',
    presets: [
      NORBORNANE,
      NORBORNENE,
      NORBORNADIENE,
      BICYCLO_222_OCTANE,
      BARRELENE,
      BICYCLO_111_PENTANE,
      DECALIN_TRANS,
      ADAMANTANE,
      CUBANE,
      SPIROPENTANE,
    ],
  },
  {
    id: 'vsepr-coord',
    label: 'VSEPR & Coordination Complexes',
    shortLabel: 'VSEPR & Coord',
    presets: [
      AMMONIA_VSEPR,
      WATER_VSEPR,
      SF4_VSEPR,
      CLF3_VSEPR,
      XEF4_VSEPR,
      BRF5_VSEPR,
      NH3_BF3_ADDUCT,
      CISPLATIN,
      DIBORANE,
    ],
  },
  {
    id: 'exceptions',
    label: 'JEE Exceptions & H-Bonding',
    shortLabel: 'JEE Exceptions',
    presets: [
      O_NITROPHENOL,
      ETHYLENE_GLYCOL_ANTI,
      ETHYLENE_GLYCOL_GAUCHE,
      ACETYLACETONE_KETO,
      ACETYLACETONE_ENOL,
      ACETONE_ENOL,
    ],
  },
  {
    id: 'stereo-rings',
    label: 'Stereochemistry, Rings & Symmetry',
    shortLabel: 'Stereo & Symmetry',
    presets: [
      LACTIC_ACID_R,
      BENZENE,
      CYCLOHEXANE_CHAIR,
      CYCLOHEXANE_BOAT,
      CIS_2_BUTENE,
      TRANS_2_BUTENE,
      MESO_TARTARIC_ACID,
      TETRAFLUOROCOT_S4,
      CHLOROBUTANE_R,
      DIMETHYLALLENE,
      ETHYNE,
    ],
  },
];

// Curated JEE Starter Compounds for the 3D Lab Preset Selector
export const STARTER_PRESETS: Molecule3D[] = PRESET_CATEGORY_GROUPS.flatMap((g) => g.presets);

export const STABLE_STRUCTURE_CATALOG = {
  trans2Butene: TRANS_2_BUTENE,
  cyclohexaneChair: CYCLOHEXANE_CHAIR,
  acetoneKeto: ACETONE_KETO,
  acetylacetoneEnol: ACETYLACETONE_ENOL,
  ethyleneGlycolGauche: ETHYLENE_GLYCOL_GAUCHE,
  oNitrophenol: O_NITROPHENOL,
};

// 6 Curated Class 11 & 12 JEE Isomer Families
export const ISOMER_FAMILIES: IsomerFamily[] = [
  {
    id: 'lactic-acid',
    title: 'Lactic Acid Family',
    formula: 'C3H6O3',
    topic: 'Optical Isomerism (R/S Enantiomers & Position)',
    classLevel: 'Class 12',
    summary:
      'Compare non-superimposable (R) and (S) enantiomers at C2 against the achiral C3 position isomer (Hydracrylic acid).',
    isomers: [
      {
        id: 'iso-lactic-r',
        category: 'Enantiomer',
        keyDifference: 'Priority 1 (-OH) → 2 (-COOH) → 3 (-CH3) runs clockwise with -H in back: (2R).',
        molecule: LACTIC_ACID_R,
      },
      {
        id: 'iso-lactic-s',
        category: 'Enantiomer',
        keyDifference: 'Exact mirror image of (2R); counterclockwise CIP order: (2S), dextrorotatory (+).',
        molecule: LACTIC_ACID_S,
      },
      {
        id: 'iso-hydracrylic',
        category: 'Position Isomer',
        keyDifference: 'Hydroxyl relocated to C3 eliminates chirality; optically inactive with zero stereocenters.',
        molecule: HYDRACRYLIC_ACID,
      },
    ],
  },
  {
    id: 'butene-family',
    title: 'Butene Family',
    formula: 'C4H8',
    topic: 'E/Z Geometric, Position & Chain Isomerism',
    classLevel: 'Class 11',
    summary:
      'Inspect restricted rotation around the C=C π-bond using XY and XZ viewing planes to distinguish E, Z, terminal, and branched isomers.',
    isomers: [
      {
        id: 'iso-trans-butene',
        category: 'E/Z Geometric',
        keyDifference: 'Higher-priority -CH3 groups sit opposite across C=C (E). Zero dipole moment (μ = 0 D).',
        molecule: TRANS_2_BUTENE,
      },
      {
        id: 'iso-cis-butene',
        category: 'E/Z Geometric',
        keyDifference: 'Both -CH3 groups sit on the same side (Z). Net dipole (0.33 D) raises boiling point.',
        molecule: CIS_2_BUTENE,
      },
      {
        id: 'iso-but1ene',
        category: 'Position Isomer',
        keyDifference: 'Double bond shifted to C1=C2; identical H atoms on C1 prevent geometric isomerism.',
        molecule: BUT_1_ENE,
      },
      {
        id: 'iso-isobutylene',
        category: 'Chain Isomer',
        keyDifference: 'Branched carbon skeleton with 6 α-hydrogens (strongest hyperconjugation stability).',
        molecule: ISOBUTYLENE,
      },
    ],
  },
  {
    id: 'tartaric-acid',
    title: 'Tartaric Acid Family',
    formula: 'C4H6O6',
    topic: 'Meso Compound vs. Optically Active Diastereomer',
    classLevel: 'Class 12',
    summary:
      'Toggle the teal Symmetry (σ) plane to see why (2R,3S) meso-tartaric acid is optically inactive via internal compensation, unlike (2R,3R).',
    isomers: [
      {
        id: 'iso-meso-tartaric',
        category: 'Meso Compound',
        keyDifference: 'Contains 2 chiral centers (2R,3S) bisected by an internal σ mirror plane → Optically Inactive.',
        molecule: MESO_TARTARIC_ACID,
      },
      {
        id: 'iso-d-tartaric',
        category: 'Diastereomer',
        keyDifference: '(2R,3R) configuration destroys internal symmetry; optically active and has different MP/solubility from meso.',
        molecule: D_TARTARIC_ACID,
      },
    ],
  },
  {
    id: '2-chlorobutane',
    title: '2-Chlorobutane Pair',
    formula: 'C4H9Cl',
    topic: 'Chiral Haloalkane & SN2 Walden Inversion',
    classLevel: 'Class 12',
    summary:
      'The archetypal chiral alkyl halide tested in JEE nucleophilic substitution (SN2 inversion vs SN1 racemization).',
    isomers: [
      {
        id: 'iso-clbut-r',
        category: 'Enantiomer',
        keyDifference: 'CIP order: -Cl (1) > -C2H5 (2) > -CH3 (3) > -H (4) → Clockwise (2R).',
        molecule: CHLOROBUTANE_R,
      },
      {
        id: 'iso-clbut-s',
        category: 'Enantiomer',
        keyDifference: 'Counterclockwise (2S) enantiomer; equal boiling point, density, and refractive index.',
        molecule: CHLOROBUTANE_S,
      },
    ],
  },
  {
    id: 'c3h6o-carbonyls',
    title: 'C₃H₆O Carbonyls',
    formula: 'C3H6O',
    topic: 'Keto-Enol Tautomerism & Functional Isomers',
    classLevel: 'Class 11 & 12',
    summary:
      'Examine dynamic 1,3-proton migration between Acetone and its Enol tautomer alongside the aldehyde functional isomer Propanal.',
    isomers: [
      {
        id: 'iso-acetone',
        category: 'Tautomer',
        keyDifference: 'Dominant keto tautomer (>99.99%); strong C=O bond and 6 acidic α-hydrogens.',
        molecule: ACETONE_KETO,
      },
      {
        id: 'iso-enol',
        category: 'Tautomer',
        keyDifference: 'Dynamic tautomer with C=C and -OH; key nucleophilic intermediate in aldol & halogenation.',
        molecule: ACETONE_ENOL,
      },
      {
        id: 'iso-propanal',
        category: 'Functional Isomer',
        keyDifference: 'Terminal aldehyde (-CHO) functional group; oxidized readily by Tollens and Fehling reagents.',
        molecule: PROPANAL,
      },
    ],
  },
  {
    id: 'rings-conformers',
    title: 'Rings & Conformers',
    formula: 'C6H6 / C6H12',
    topic: 'Aromatic 6π Orbitals & Cyclohexane Chair/Boat',
    classLevel: 'Class 11',
    summary:
      'Compare planar delocalized aromaticity in Benzene with strain-free Chair vs. flagpole-strained Boat conformers of Cyclohexane.',
    isomers: [
      {
        id: 'iso-benzene',
        category: 'Conformer',
        keyDifference: 'Planar 6π aromatic ring (sp² carbons, 120°). Toggle Orbitals to visualize continuous π-clouds.',
        molecule: BENZENE,
      },
      {
        id: 'iso-chair',
        category: 'Conformer',
        keyDifference: 'Chair conformer: 0 torsional strain, all adjacent C-H bonds staggered (6 axial, 6 equatorial).',
        molecule: CYCLOHEXANE_CHAIR,
      },
      {
        id: 'iso-boat',
        category: 'Conformer',
        keyDifference: 'Boat conformer (+30 kJ/mol): destabilized by C1-C4 flagpole steric clash and eclipsed bonds.',
        molecule: CYCLOHEXANE_BOAT,
      },
    ],
  },
];

export const ALL_PRESET_MAP: Record<string, Molecule3D> = Object.fromEntries([
  [METHANE_CORE.id, METHANE_CORE],
  ...STARTER_PRESETS.map((m) => [m.id, m]),
  ...ISOMER_FAMILIES.flatMap((f) => f.isomers.map((i) => [i.molecule.id, i.molecule])),
]);
