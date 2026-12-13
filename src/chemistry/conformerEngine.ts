/**
 * Pure Conformational Chemistry Engine for:
 * 1. Custom Newman Projection & Sawhorse torsional/steric/H-bond/gauche-effect energy + Boltzmann populations.
 * 2. Multi-Substituent Cyclohexane Chair-Flip (C1–C6 up/down substituents, IUPAC A-values,
 *    1,3-diaxial H-bonding, ΔG°, K_eq, Boltzmann % Chair 1 vs Chair 2).
 *
 * Zero DOM/React dependencies — unit-tested via node:test.
 */

const R_KJ_MOL_K = 0.008314462618;

/* ============================================================================
 * PART 1: CUSTOM NEWMAN PROJECTION ENGINE
 * ============================================================================ */

export type NewmanGroupId =
  | 'H'
  | 'CH3'
  | 'C2H5'
  | 'tBu'
  | 'F'
  | 'Cl'
  | 'Br'
  | 'OH'
  | 'COOH'
  | 'NH2';

export interface NewmanGroupSpec {
  id: NewmanGroupId;
  formula: string;
  name: string;
  /** Effective steric radius index (0 = H, 1 = CH3/F, up to 2.8 = t-Bu) */
  stericBulk: number;
  /** Supports intramolecular H-bonding at gauche (~60°) */
  hBondCapable?: boolean;
  /** Exhibits strong stereoelectronic σ(C-H) → σ*(C-X) gauche effect */
  gaucheEffect?: boolean;
  /** Visual emphasis category */
  kind: 'hydrogen' | 'alkyl' | 'halogen' | 'polar';
}

export const NEWMAN_GROUP_LIBRARY: Record<NewmanGroupId, NewmanGroupSpec> = {
  H: { id: 'H', formula: 'H', name: 'Hydrogen', stericBulk: 0.0, kind: 'hydrogen' },
  CH3: { id: 'CH3', formula: 'CH₃', name: 'Methyl', stericBulk: 1.0, kind: 'alkyl' },
  C2H5: { id: 'C2H5', formula: 'C₂H₅', name: 'Ethyl', stericBulk: 1.22, kind: 'alkyl' },
  tBu: { id: 'tBu', formula: 't-Bu', name: 'tert-Butyl', stericBulk: 2.35, kind: 'alkyl' },
  F: { id: 'F', formula: 'F', name: 'Fluoro', stericBulk: 0.42, gaucheEffect: true, kind: 'halogen' },
  Cl: { id: 'Cl', formula: 'Cl', name: 'Chloro', stericBulk: 0.92, kind: 'halogen' },
  Br: { id: 'Br', formula: 'Br', name: 'Bromo', stericBulk: 1.08, kind: 'halogen' },
  OH: { id: 'OH', formula: 'OH', name: 'Hydroxyl', stericBulk: 0.52, hBondCapable: true, kind: 'polar' },
  COOH: { id: 'COOH', formula: 'COOH', name: 'Carboxyl', stericBulk: 1.12, hBondCapable: true, kind: 'polar' },
  NH2: { id: 'NH2', formula: 'NH₂', name: 'Amino', stericBulk: 0.62, hBondCapable: true, kind: 'polar' },
};

export type NewmanTriplet = [NewmanGroupId, NewmanGroupId, NewmanGroupId];

export interface NewmanPreset {
  id: string;
  title: string;
  bondAxis: string;
  front: NewmanTriplet;
  rear: NewmanTriplet;
  defaultAngle: number;
  jeeHighlight: string;
}

export const NEWMAN_PRESETS: NewmanPreset[] = [
  {
    id: 'butane',
    title: 'n-Butane',
    bondAxis: 'C2–C3',
    front: ['CH3', 'H', 'H'],
    rear: ['CH3', 'H', 'H'],
    defaultAngle: 180,
    jeeHighlight: 'Anti (180°) is global minimum (0 kJ/mol); Gauche (60°) costs +3.8 kJ/mol; Fully Eclipsed (0°) hits +19.0 kJ/mol.',
  },
  {
    id: 'ethylene-glycol',
    title: 'Ethylene Glycol',
    bondAxis: 'HOCH₂–CH₂OH',
    front: ['OH', 'H', 'H'],
    rear: ['OH', 'H', 'H'],
    defaultAngle: 60,
    jeeHighlight: 'JEE Advanced favourite: Intramolecular O–H···O hydrogen bonding makes Gauche (60°) MORE stable than Anti (180°)!',
  },
  {
    id: 'difluoroethane',
    title: '1,2-Difluoroethane',
    bondAxis: 'FCH₂–CH₂F',
    front: ['F', 'H', 'H'],
    rear: ['F', 'H', 'H'],
    defaultAngle: 60,
    jeeHighlight: 'Gauche Effect: antiperiplanar σ(C–H) → σ*(C–F) hyperconjugation stabilizes Gauche (60°) over Anti despite F···F dipole repulsion.',
  },
  {
    id: 'ethane',
    title: 'Ethane',
    bondAxis: 'C1–C2',
    front: ['H', 'H', 'H'],
    rear: ['H', 'H', 'H'],
    defaultAngle: 60,
    jeeHighlight: 'Pure torsional barrier of 12.0 kJ/mol (~4.0 kJ/mol per H–H eclipse); all staggered minima are degenerate.',
  },
  {
    id: '2-methylbutane',
    title: '2-Methylbutane',
    bondAxis: 'C2–C3',
    front: ['CH3', 'CH3', 'H'],
    rear: ['CH3', 'H', 'H'],
    defaultAngle: 180,
    jeeHighlight: 'Two degenerate lowest-energy staggered conformers each have 1 gauche CH₃···CH₃ interaction; the third has 2 gauche clashes.',
  },
  {
    id: '2-3-dimethylbutane',
    title: '2,3-Dimethylbutane',
    bondAxis: 'C2–C3',
    front: ['CH3', 'CH3', 'H'],
    rear: ['CH3', 'CH3', 'H'],
    defaultAngle: 180,
    jeeHighlight: 'Symmetric sterically crowded alkane: Anti-H conformer (2 gauche) vs Gauche-H conformer (3 gauche CH₃···CH₃ clashes).',
  },
];

export interface NewmanEnergyResult {
  angleDeg: number;
  totalKjMol: number;
  torsionalKjMol: number;
  stericKjMol: number;
  stabilizingKjMol: number;
  conformationName: string;
  strainSummary: string;
  hasHBond: boolean;
  hasGaucheEffect: boolean;
}

export interface NewmanBoltzmannSummary {
  tempK: number;
  antiEnergyKjMol: number;
  gaucheEnergyKjMol: number;
  maxBarrierKjMol: number;
  antiPct: number;
  gaucheTotalPct: number;
  preferredConformer: 'Anti (180°)' | 'Gauche (60° / 300°)' | 'Degenerate Staggered';
}

function angularSeparationDeg(a: number, b: number): number {
  const diff = Math.abs(((a - b) % 360 + 540) % 360 - 180);
  return diff;
}

function computeRawNewmanComponents(
  angleDeg: number,
  front: NewmanTriplet,
  rear: NewmanTriplet,
): {
  torsional: number;
  steric: number;
  stabilizing: number;
  hasHBond: boolean;
  hasGaucheEffect: boolean;
} {
  const norm = ((angleDeg % 360) + 360) % 360;
  // Base 3-fold torsional term (12.0 kJ/mol at eclipsed for 3 H-H pairs)
  const baseTorsional = 6.0 * (1 + Math.cos((3 * norm * Math.PI) / 180));

  let steric = 0;
  let stabilizing = 0;
  let hasHBond = false;
  let hasGaucheEffect = false;

  const frontAngles = [0, 120, 240];
  const rearAngles = [norm, (norm + 120) % 360, (norm + 240) % 360];

  for (let i = 0; i < 3; i++) {
    const fSpec = NEWMAN_GROUP_LIBRARY[front[i]];
    for (let j = 0; j < 3; j++) {
      const rSpec = NEWMAN_GROUP_LIBRARY[rear[j]];
      const sep = angularSeparationDeg(frontAngles[i], rearAngles[j]);

      // Steric clash at eclipsed (0°) and gauche (60°)
      const bulkProd = fSpec.stericBulk * rSpec.stericBulk;
      if (bulkProd > 0) {
        // Eclipsed peak around sep = 0° (for CH3-CH3: +7.0 kJ/mol above 12 -> 19.0 total)
        const eclipseFactor = Math.exp(-Math.pow(sep / 26, 2));
        steric += 7.0 * bulkProd * eclipseFactor;

        // Gauche steric shoulder around sep = 60° (for CH3-CH3: +3.8 kJ/mol)
        const gaucheFactor = Math.exp(-Math.pow((sep - 60) / 22, 2));
        steric += 3.8 * bulkProd * gaucheFactor;
      } else if (fSpec.stericBulk > 0 || rSpec.stericBulk > 0) {
        // Bulky-vs-H eclipsing adds minor torsional bump (~1.8 kJ/mol for CH3-H at 0°/120°)
        const singleBulk = Math.max(fSpec.stericBulk, rSpec.stericBulk);
        const eclipseFactor = Math.exp(-Math.pow(sep / 24, 2));
        steric += 1.6 * singleBulk * eclipseFactor;
      }

      // Intramolecular H-bonding stabilization near 60° (gauche)
      if (fSpec.hBondCapable && rSpec.hBondCapable) {
        const hbFactor = Math.exp(-Math.pow((sep - 60) / 20, 2));
        if (hbFactor > 0.45) hasHBond = true;
        stabilizing += 7.2 * hbFactor;
      }

      // Stereoelectronic Gauche Effect (F-F / σ -> σ* hyperconjugation near 60°)
      if (fSpec.gaucheEffect && rSpec.gaucheEffect) {
        const geFactor = Math.exp(-Math.pow((sep - 60) / 20, 2));
        if (geFactor > 0.45) hasGaucheEffect = true;
        stabilizing += 4.4 * geFactor;
      }
    }
  }

  return {
    torsional: baseTorsional,
    steric,
    stabilizing,
    hasHBond,
    hasGaucheEffect,
  };
}

/**
 * Computes custom Newman conformational energy (normalized so global minimum = 0.0 kJ/mol)
 * with explicit torsional, steric, and stabilizing decomposition.
 */
export function computeCustomNewmanEnergy(
  angleDeg: number,
  front: NewmanTriplet,
  rear: NewmanTriplet,
): NewmanEnergyResult {
  const norm = ((angleDeg % 360) + 360) % 360;

  // Find global minimum raw energy across 0..355° so relative energy starts cleanly at 0.0 kJ/mol
  let minRaw = Infinity;
  for (let d = 0; d < 360; d += 5) {
    const c = computeRawNewmanComponents(d, front, rear);
    const raw = c.torsional + c.steric - c.stabilizing;
    if (raw < minRaw) minRaw = raw;
  }

  const current = computeRawNewmanComponents(norm, front, rear);
  const rawCurr = current.torsional + current.steric - current.stabilizing;
  const totalKjMol = Math.max(0, Number((rawCurr - minRaw).toFixed(1)));

  // Classify dihedral geometry
  const mod120 = norm % 120;
  let conformationName = 'Skew / Intermediate';
  let strainSummary = 'Between staggered minimum and eclipsed transition barrier.';

  if (norm <= 10 || norm >= 350) {
    conformationName = 'Syn-Periplanar (Fully Eclipsed, 0°)';
    strainSummary = `Maximum torsional + steric repulsion between front ${NEWMAN_GROUP_LIBRARY[front[0]].formula} and rear ${NEWMAN_GROUP_LIBRARY[rear[0]].formula}.`;
  } else if (Math.abs(norm - 180) <= 10) {
    conformationName = 'Anti-Periplanar (Staggered, 180°)';
    strainSummary = current.stabilizing > 0.5
      ? 'Zero steric clash, though lacks the gauche stabilizing interaction.'
      : 'Front and rear principal groups lie 180° apart — minimal steric repulsion.';
  } else if (Math.abs(norm - 60) <= 12 || Math.abs(norm - 300) <= 12) {
    conformationName = norm < 180 ? 'Gauche (+) Synclinal (60°)' : 'Gauche (−) Synclinal (300°)';
    strainSummary = current.hasHBond
      ? 'Stabilized by intramolecular O–H···O hydrogen bond (5-membered chelate ring)!'
      : current.hasGaucheEffect
        ? 'Stabilized by antiperiplanar σ(C–H) → σ*(C–F) Gauche Effect hyperconjugation!'
        : 'Staggered minimum with 60° gauche steric interaction between adjacent groups.';
  } else if (mod120 <= 12 || mod120 >= 108) {
    conformationName = 'Anticlinal Eclipsed (120° / 240°)';
    strainSummary = 'Eclipsed torsional barrier across all three C–X bond pairs.';
  }

  return {
    angleDeg: Math.round(norm),
    totalKjMol,
    torsionalKjMol: Number(current.torsional.toFixed(1)),
    stericKjMol: Number(current.steric.toFixed(1)),
    stabilizingKjMol: Number(current.stabilizing.toFixed(1)),
    conformationName,
    strainSummary,
    hasHBond: current.hasHBond,
    hasGaucheEffect: current.hasGaucheEffect,
  };
}

/**
 * Computes Boltzmann conformer population distribution across the 3 staggered minima
 * (Anti at 180°, Gauche+ at 60°, Gauche- at 300°) at temperature T (Kelvin).
 */
export function computeNewmanBoltzmann(
  front: NewmanTriplet,
  rear: NewmanTriplet,
  tempK = 298.15,
): NewmanBoltzmannSummary {
  const T = Math.max(100, Math.min(800, tempK));
  const eAnti = computeCustomNewmanEnergy(180, front, rear).totalKjMol;
  const eG1 = computeCustomNewmanEnergy(60, front, rear).totalKjMol;
  const eG2 = computeCustomNewmanEnergy(300, front, rear).totalKjMol;

  let maxBarrier = 0;
  for (let d = 0; d < 360; d += 10) {
    const e = computeCustomNewmanEnergy(d, front, rear).totalKjMol;
    if (e > maxBarrier) maxBarrier = e;
  }

  const wAnti = Math.exp(-eAnti / (R_KJ_MOL_K * T));
  const wG1 = Math.exp(-eG1 / (R_KJ_MOL_K * T));
  const wG2 = Math.exp(-eG2 / (R_KJ_MOL_K * T));
  const z = wAnti + wG1 + wG2;

  const antiPct = Number(((wAnti / z) * 100).toFixed(1));
  const gaucheTotalPct = Number((((wG1 + wG2) / z) * 100).toFixed(1));
  const avgGauche = Number(((eG1 + eG2) / 2).toFixed(1));

  let preferredConformer: NewmanBoltzmannSummary['preferredConformer'];
  if (Math.abs(eAnti - avgGauche) < 0.25) {
    preferredConformer = 'Degenerate Staggered';
  } else if (eAnti < avgGauche) {
    preferredConformer = 'Anti (180°)';
  } else {
    preferredConformer = 'Gauche (60° / 300°)';
  }

  return {
    tempK: T,
    antiEnergyKjMol: eAnti,
    gaucheEnergyKjMol: avgGauche,
    maxBarrierKjMol: Number(maxBarrier.toFixed(1)),
    antiPct,
    gaucheTotalPct,
    preferredConformer,
  };
}

/* ============================================================================
 * PART 2: MULTI-SUBSTITUENT CYCLOHEXANE CHAIR-FLIP ENGINE
 * ============================================================================ */

export type ChairGroupId =
  | 'H'
  | 'F'
  | 'Cl'
  | 'Br'
  | 'OH'
  | 'CH3'
  | 'C2H5'
  | 'iPr'
  | 'tBu'
  | 'Ph'
  | 'COOH';

export interface ChairGroupSpec {
  id: ChairGroupId;
  formula: string;
  name: string;
  /** Standard IUPAC A-value (ΔG° axial - equatorial) in kJ/mol */
  aValueKjMol: number;
  hBondDonor?: boolean;
}

export const CHAIR_GROUP_LIBRARY: Record<ChairGroupId, ChairGroupSpec> = {
  H: { id: 'H', formula: 'H', name: 'Hydrogen', aValueKjMol: 0.0 },
  F: { id: 'F', formula: 'F', name: 'Fluoro', aValueKjMol: 0.6 },
  Cl: { id: 'Cl', formula: 'Cl', name: 'Chloro', aValueKjMol: 2.0 },
  Br: { id: 'Br', formula: 'Br', name: 'Bromo', aValueKjMol: 2.0 },
  OH: { id: 'OH', formula: 'OH', name: 'Hydroxyl', aValueKjMol: 3.9, hBondDonor: true },
  COOH: { id: 'COOH', formula: 'COOH', name: 'Carboxyl', aValueKjMol: 5.7, hBondDonor: true },
  CH3: { id: 'CH3', formula: 'CH₃', name: 'Methyl', aValueKjMol: 7.3 },
  C2H5: { id: 'C2H5', formula: 'C₂H₅', name: 'Ethyl', aValueKjMol: 7.5 },
  iPr: { id: 'iPr', formula: 'i-Pr', name: 'Isopropyl', aValueKjMol: 9.2 },
  Ph: { id: 'Ph', formula: 'Ph', name: 'Phenyl', aValueKjMol: 12.6 },
  tBu: { id: 'tBu', formula: 't-Bu', name: 'tert-Butyl', aValueKjMol: 20.5 },
};

export interface CarbonBonds {
  up: ChairGroupId;
  down: ChairGroupId;
}

/** 6 carbons (index 0 = C1 .. index 5 = C6), each with independent UP and DOWN substituents */
export type ChairRingConfig = [
  CarbonBonds,
  CarbonBonds,
  CarbonBonds,
  CarbonBonds,
  CarbonBonds,
  CarbonBonds,
];

export function createEmptyChairRing(): ChairRingConfig {
  return [
    { up: 'H', down: 'H' },
    { up: 'H', down: 'H' },
    { up: 'H', down: 'H' },
    { up: 'H', down: 'H' },
    { up: 'H', down: 'H' },
    { up: 'H', down: 'H' },
  ];
}

export interface ChairPreset {
  id: string;
  title: string;
  shortLabel: string;
  ring: ChairRingConfig;
  jeeNote: string;
}

function ringWith(
  entries: Array<{ carbon: 1 | 2 | 3 | 4 | 5 | 6; up?: ChairGroupId; down?: ChairGroupId }>,
): ChairRingConfig {
  const r = createEmptyChairRing();
  for (const e of entries) {
    const idx = e.carbon - 1;
    r[idx] = {
      up: e.up ?? 'H',
      down: e.down ?? 'H',
    };
  }
  return r;
}

export const CHAIR_PRESETS: ChairPreset[] = [
  {
    id: 'methyl',
    title: 'Methylcyclohexane',
    shortLabel: 'Methyl (C1)',
    ring: ringWith([{ carbon: 1, up: 'CH3' }]),
    jeeNote: 'Single CH₃ (A = 7.3 kJ/mol): ~95% Equatorial (Chair 2) vs ~5% Axial (Chair 1) at 298 K.',
  },
  {
    id: 'tbu',
    title: 'tert-Butylcyclohexane',
    shortLabel: 'tert-Butyl Lock',
    ring: ringWith([{ carbon: 1, up: 'tBu' }]),
    jeeNote: 'A-value = 20.5 kJ/mol creates a conformational lock (>99.97% Equatorial in Chair 2).',
  },
  {
    id: 'trans-1-4-dm',
    title: 'trans-1,4-Dimethylcyclohexane',
    shortLabel: 'trans-1,4-DiMe',
    ring: ringWith([
      { carbon: 1, up: 'CH3' },
      { carbon: 4, down: 'CH3' },
    ]),
    jeeNote: 'Chair 1 is (a,a) (+14.6 kJ/mol); Chair 2 is (e,e) (0 kJ/mol) — overwhelming di-equatorial preference!',
  },
  {
    id: 'cis-1-4-dm',
    title: 'cis-1,4-Dimethylcyclohexane',
    shortLabel: 'cis-1,4-DiMe',
    ring: ringWith([
      { carbon: 1, up: 'CH3' },
      { carbon: 4, up: 'CH3' },
    ]),
    jeeNote: 'Chair 1 is (a,e) and Chair 2 is (e,a): exact 50% / 50% degenerate equilibrium (ΔG° = 0)!',
  },
  {
    id: 'cis-1-3-diol',
    title: 'cis-1,3-Cyclohexanediol',
    shortLabel: 'cis-1,3-Diol (H-Bond!)',
    ring: ringWith([
      { carbon: 1, up: 'OH' },
      { carbon: 3, up: 'OH' },
    ]),
    jeeNote: 'Classic JEE Advanced trap: intramolecular 1,3-diaxial O–H···O H-bonding (~13 kJ/mol) makes the (a,a) Chair 1 MORE stable than (e,e) Chair 2 in dilute CCl₄!',
  },
  {
    id: 'cis-1-tbu-4-me',
    title: 'cis-1-tert-Butyl-4-methylcyclohexane',
    shortLabel: 'cis-1-tBu-4-Me',
    ring: ringWith([
      { carbon: 1, up: 'tBu' },
      { carbon: 4, up: 'CH3' },
    ]),
    jeeNote: 't-Bu (A=20.5) dominates the ring lock, staying Equatorial in Chair 2 and forcing CH₃ into the Axial position (ΔG° = −13.2 kJ/mol).',
  },
  {
    id: 'trans-1-tbu-4-me',
    title: 'trans-1-tert-Butyl-4-methylcyclohexane',
    shortLabel: 'trans-1-tBu-4-Me',
    ring: ringWith([
      { carbon: 1, up: 'tBu' },
      { carbon: 4, down: 'CH3' },
    ]),
    jeeNote: 'Both bulky groups occupy Equatorial positions simultaneously in Chair 2 (ΔG° = −27.8 kJ/mol — virtually 100% locked!).',
  },
];

export interface ChairEquilibriumResult {
  chair1StrainKjMol: number;
  chair2StrainKjMol: number;
  chair1HBondBonusKjMol: number;
  chair2HBondBonusKjMol: number;
  /** Net ΔG° = E(Chair 2) - E(Chair 1); negative favors Chair 2, positive favors Chair 1 */
  deltaGKjMol: number;
  keqChair2OverChair1: number;
  chair1Pct: number;
  chair2Pct: number;
  favoredChair: 'Chair 1' | 'Chair 2' | 'Degenerate (50 / 50)';
  isLocked: boolean;
  chair1AxialLabels: string[];
  chair2AxialLabels: string[];
  hasDiaxialHBondChair1: boolean;
  hasDiaxialHBondChair2: boolean;
}

/**
 * In canonical Chair 1:
 *   C1(0), C3(2), C5(4) have UP = Axial, DOWN = Equatorial.
 *   C2(1), C4(3), C6(5) have UP = Equatorial, DOWN = Axial.
 * In flipped Chair 2, every single bond reverses Axial <-> Equatorial while preserving UP/DOWN!
 */
export function evaluateMultiChairEquilibrium(
  ring: ChairRingConfig,
  tempK = 298.15,
): ChairEquilibriumResult {
  const T = Math.max(150, Math.min(600, tempK));

  let c1Raw = 0;
  let c2Raw = 0;
  const chair1AxialLabels: string[] = [];
  const chair2AxialLabels: string[] = [];

  // Track syn-1,3-diaxial H-bonding donors on upper face (C1,C3,C5) and lower face (C2,C4,C6)
  let c1UpHBondCount = 0;
  let c1DownHBondCount = 0;
  let c2UpHBondCount = 0;
  let c2DownHBondCount = 0;

  ring.forEach((bonds, idx) => {
    const cNum = idx + 1;
    const upIsAxialInC1 = idx % 2 === 0;
    const upSpec = CHAIR_GROUP_LIBRARY[bonds.up];
    const dnSpec = CHAIR_GROUP_LIBRARY[bonds.down];

    if (upIsAxialInC1) {
      // Chair 1: UP is axial, DOWN is eq; Chair 2: UP is eq, DOWN is axial
      if (bonds.up !== 'H') {
        c1Raw += upSpec.aValueKjMol;
        chair1AxialLabels.push(`C${cNum} ${upSpec.formula} (up)`);
        if (upSpec.hBondDonor) c1UpHBondCount++;
      }
      if (bonds.down !== 'H') {
        c2Raw += dnSpec.aValueKjMol;
        chair2AxialLabels.push(`C${cNum} ${dnSpec.formula} (down)`);
        if (dnSpec.hBondDonor) c2DownHBondCount++;
      }
    } else {
      // Chair 1: DOWN is axial, UP is eq; Chair 2: UP is axial, DOWN is eq
      if (bonds.down !== 'H') {
        c1Raw += dnSpec.aValueKjMol;
        chair1AxialLabels.push(`C${cNum} ${dnSpec.formula} (down)`);
        if (dnSpec.hBondDonor) c1DownHBondCount++;
      }
      if (bonds.up !== 'H') {
        c2Raw += upSpec.aValueKjMol;
        chair2AxialLabels.push(`C${cNum} ${upSpec.formula} (up)`);
        if (upSpec.hBondDonor) c2UpHBondCount++;
      }
    }
  });

  // Extra 1,3-syn-diaxial steric penalty when two non-H non-H-bond bulky groups clash on same face
  const c1UpBulky = [0, 2, 4].filter(
    (i) => ring[i].up !== 'H' && !CHAIR_GROUP_LIBRARY[ring[i].up].hBondDonor,
  ).length;
  const c1DnBulky = [1, 3, 5].filter(
    (i) => ring[i].down !== 'H' && !CHAIR_GROUP_LIBRARY[ring[i].down].hBondDonor,
  ).length;
  const c2UpBulky = [1, 3, 5].filter(
    (i) => ring[i].up !== 'H' && !CHAIR_GROUP_LIBRARY[ring[i].up].hBondDonor,
  ).length;
  const c2DnBulky = [0, 2, 4].filter(
    (i) => ring[i].down !== 'H' && !CHAIR_GROUP_LIBRARY[ring[i].down].hBondDonor,
  ).length;

  if (c1UpBulky >= 2) c1Raw += 4.2 * (c1UpBulky - 1);
  if (c1DnBulky >= 2) c1Raw += 4.2 * (c1DnBulky - 1);
  if (c2UpBulky >= 2) c2Raw += 4.2 * (c2UpBulky - 1);
  if (c2DnBulky >= 2) c2Raw += 4.2 * (c2DnBulky - 1);

  // Intramolecular 1,3-diaxial H-bonding stabilization (~13.0 kJ/mol per syn-1,3 donor pair)
  const c1HBondBonus =
    (c1UpHBondCount >= 2 ? 13.0 * (c1UpHBondCount - 1) : 0) +
    (c1DownHBondCount >= 2 ? 13.0 * (c1DownHBondCount - 1) : 0);
  const c2HBondBonus =
    (c2UpHBondCount >= 2 ? 13.0 * (c2UpHBondCount - 1) : 0) +
    (c2DownHBondCount >= 2 ? 13.0 * (c2DownHBondCount - 1) : 0);

  const c1Net = Number((c1Raw - c1HBondBonus).toFixed(1));
  const c2Net = Number((c2Raw - c2HBondBonus).toFixed(1));
  const deltaG = Number((c2Net - c1Net).toFixed(1));

  // Clamp exponent to avoid Infinity/NaN for extreme steric locks
  const exponent = Math.max(-40, Math.min(40, -deltaG / (R_KJ_MOL_K * T)));
  const keq = Math.exp(exponent);
  const chair2Pct = Number(((keq / (1 + keq)) * 100).toFixed(1));
  const chair1Pct = Number((100 - chair2Pct).toFixed(1));

  let favoredChair: ChairEquilibriumResult['favoredChair'];
  if (Math.abs(deltaG) < 0.15) {
    favoredChair = 'Degenerate (50 / 50)';
  } else if (deltaG < 0) {
    favoredChair = 'Chair 2';
  } else {
    favoredChair = 'Chair 1';
  }

  return {
    chair1StrainKjMol: c1Net,
    chair2StrainKjMol: c2Net,
    chair1HBondBonusKjMol: Number(c1HBondBonus.toFixed(1)),
    chair2HBondBonusKjMol: Number(c2HBondBonus.toFixed(1)),
    deltaGKjMol: deltaG,
    keqChair2OverChair1: Number(keq.toPrecision(3)),
    chair1Pct,
    chair2Pct,
    favoredChair,
    isLocked: chair1Pct >= 99.0 || chair2Pct >= 99.0,
    chair1AxialLabels,
    chair2AxialLabels,
    hasDiaxialHBondChair1: c1HBondBonus > 0,
    hasDiaxialHBondChair2: c2HBondBonus > 0,
  };
}

export interface ChairProgressState {
  progress: number;
  conformerName: string;
  energyKjMol: number;
  stageIndex: number;
}

/**
 * Smooth multi-substituent potential energy surface across Chair 1 (0%) -> Boat (50%) -> Chair 2 (100%).
 */
export function computeMultiChairProgressEnergy(
  progress: number,
  ring: ChairRingConfig,
): ChairProgressState {
  const p = Math.max(0, Math.min(100, progress));
  const eq = evaluateMultiChairEquilibrium(ring);
  const minChair = Math.min(eq.chair1StrainKjMol, eq.chair2StrainKjMol);
  const eC1 = eq.chair1StrainKjMol - minChair;
  const eC2 = eq.chair2StrainKjMol - minChair;
  const avgStrain = (eC1 + eC2) / 2;

  const anchors: Array<{ p: number; e: number }> = [
    { p: 0, e: eC1 },
    { p: 16, e: 45.0 + avgStrain * 0.55 },
    { p: 33, e: 23.0 + avgStrain * 0.35 },
    { p: 50, e: 29.5 + avgStrain * 0.45 },
    { p: 67, e: 23.0 + avgStrain * 0.35 },
    { p: 84, e: 45.0 + avgStrain * 0.55 },
    { p: 100, e: eC2 },
  ];

  let energy = eC1;
  for (let i = 0; i < anchors.length - 1; i++) {
    const a = anchors[i];
    const b = anchors[i + 1];
    if (p >= a.p && p <= b.p) {
      const t = (p - a.p) / (b.p - a.p);
      const ease = 0.5 * (1 - Math.cos(Math.PI * t));
      energy = a.e + (b.e - a.e) * ease;
      break;
    }
  }

  let conformerName = 'Chair 1';
  let stageIndex = 0;
  if (p < 8) {
    conformerName = 'Chair 1';
    stageIndex = 0;
  } else if (p < 25) {
    conformerName = 'Half-Chair 1 (TS)';
    stageIndex = 1;
  } else if (p < 42) {
    conformerName = 'Twist-Boat 1';
    stageIndex = 2;
  } else if (p <= 58) {
    conformerName = 'Boat (Flagpole TS)';
    stageIndex = 3;
  } else if (p < 75) {
    conformerName = 'Twist-Boat 2';
    stageIndex = 4;
  } else if (p < 92) {
    conformerName = 'Half-Chair 2 (TS)';
    stageIndex = 5;
  } else {
    conformerName = 'Chair 2';
    stageIndex = 6;
  }

  return {
    progress: p,
    conformerName,
    energyKjMol: Number(energy.toFixed(1)),
    stageIndex,
  };
}
