/**
 * Pure R/S (CIP), D/L (Fischer-Rosanoff), and Optical Activity Polarimeter Simulation Engine.
 * Zero DOM/React dependencies — strictly unit-tested via node:test.
 */

export type FischerSlot = 'top' | 'bottom' | 'left' | 'right';

export interface FischerSubstituent {
  id: string;
  label: string;
  /** Compact chemical display formula */
  formula: string;
  /** Higher value = higher CIP priority (1 is highest) */
  cipWeight: number;
  /** Explanation of why this group holds its CIP rank */
  cipReason: string;
  /** Marks the reference substituent (-OH or -NH2) used for Fischer D/L assignment */
  isDlReference?: boolean;
  /** Optional subtle accent group type for visual clarity */
  kind: 'carbonyl' | 'hetero' | 'alkyl' | 'hydrogen' | 'thiol';
}

export interface FischerCenter {
  top: FischerSubstituent;
  bottom: FischerSubstituent;
  left: FischerSubstituent;
  right: FischerSubstituent;
}

export interface FischerEvaluation {
  /** CIP priority (1..4) assigned to each Fischer slot */
  prioritiesBySlot: Record<FischerSlot, 1 | 2 | 3 | 4>;
  /** Slot holding priority 1, 2, 3, and 4 */
  slotByPriority: Record<1 | 2 | 3 | 4, FischerSlot>;
  /** Apparent 1 -> 2 -> 3 visual direction on the 2D Fischer cross */
  visualDirection: 'clockwise' | 'counterclockwise';
  /** Whether priority 4 lies on a horizontal (wedge) bond requiring reversal */
  lowestOnHorizontal: boolean;
  /** True IUPAC absolute configuration */
  rsConfig: 'R' | 'S';
  /** True whether all 4 groups are distinct (stereogenic/chiral centre) */
  isChiral: boolean;
  /** Formula of duplicate group if centre is achiral */
  duplicateFormula: string | null;
  /** R, S, or Achiral for UI badges & self-test mode */
  effectiveConfig: 'R' | 'S' | 'Achiral';
  /** Fischer-Rosanoff D/L relative configuration (or 'N/A' if not a D/L reference scaffold) */
  dlConfig: 'D' | 'L' | 'N/A';
  /** Slot of the D/L reference group (-OH / -NH2) if present */
  dlReferenceSlot: FischerSlot | null;
  /** Concise rule justification shown to the student */
  cipRuleNote: string;
  dlRuleNote: string;
}

export interface StereoPairPreset {
  id: string;
  title: string;
  subtitle: string;
  formula: string;
  classTag: 'Class 11' | 'Class 12' | 'Biomolecules';
  jeeTrapNote: string;
  solventNote: string;
  /** Default Left isomer (A) */
  leftName: string;
  leftCenter: FischerCenter;
  leftSpecificRotation: number; // [α]^20_D in degrees
  leftSecondaryCenterNote?: string;
  leftIsMeso?: boolean;
  leftPreset3dId?: string;
  /** Default Right isomer (B) */
  rightName: string;
  rightCenter: FischerCenter;
  rightSpecificRotation: number;
  rightSecondaryCenterNote?: string;
  rightIsMeso?: boolean;
  rightPreset3dId?: string;
  /** True when the two defaults are true enantiomers (exact opposite specific rotation) */
  isEnantiomericPair: boolean;
}

export type PairRelationship =
  | 'enantiomers'
  | 'identical'
  | 'diastereomers'
  | 'meso-pair';

export interface PairComparisonResult {
  relationship: PairRelationship;
  label: string;
  summary: string;
  /** Effective [α]^20_D of left & right after any interactive swaps */
  leftEffectiveAlpha: number;
  rightEffectiveAlpha: number;
  leftOpticalSign: '(+)' | '(−)' | '(0)';
  rightOpticalSign: '(+)' | '(−)' | '(0)';
}

export interface PolarimeterInput {
  /** Specific rotation [α] of Left isomer A (deg·mL/(g·dm)) */
  leftSpecificRotation: number;
  /** Specific rotation [α] of Right isomer B (deg·mL/(g·dm)) */
  rightSpecificRotation: number;
  /** Percentage of Left isomer A in the mixture (0 to 100) */
  leftFractionPct: number;
  /** Polarimeter sample tube length l in decimeters (dm), typically 0.5 – 3.0 */
  pathLengthDm: number;
  /** Sample concentration c in g/mL, typically 0.05 – 0.50 */
  concentrationGPerMl: number;
  /** User-rotated analyzer eyepiece angle θ in degrees (-90 to +90) */
  analyzerAngleDeg: number;
  /** True when the pair is an enantiomeric pair (so %ee is defined) */
  isEnantiomericPair: boolean;
  /** Optional explicit meso flag when the pure active isomer is internally compensated */
  isMesoInactive?: boolean;
}

export interface PolarimeterResult {
  /** Weighted mixture specific rotation [α]_mix */
  mixtureSpecificRotation: number;
  /** Observed optical rotation α_obs = [α]_mix * l * c (degrees) */
  observedRotationDeg: number;
  /** Enantiomeric excess %ee (0 – 100) when enantiomeric, null for diastereomeric mix */
  enantiomericExcessPct: number | null;
  /** Major enantiomer percentage (50 – 100) */
  majorFractionPct: number;
  /** Optical classification */
  opticalClass:
    | 'dextrorotatory'
    | 'levorotatory'
    | 'racemic'
    | 'meso-inactive'
    | 'compensated-zero';
  opticalLabel: string;
  /** Malus's Law transmission intensity (0 to 1): cos^2(θ - α_obs) */
  analyzerIntensity: number;
  /** Angular error between analyzer setting and true α_obs */
  alignmentErrorDeg: number;
  /** True when analyzer is calibrated within ±1.2° of α_obs (half-shade matched) */
  isAnalyzerMatched: boolean;
  /** Half-shade left/right field brightness (0.12 to 1.0) for the polarimeter eyepiece */
  leftHalfShadeBrightness: number;
  rightHalfShadeBrightness: number;
}

/** Curated IUPAC CIP substituent library for custom chiral centre building */
export const FISCHER_SUBSTITUENT_PALETTE: FischerSubstituent[] = [
  { id: 'i', label: 'Iodo', formula: '-I', cipWeight: 5300, cipReason: 'I (Z=53) — highest atomic number halogen', kind: 'hetero' },
  { id: 'br', label: 'Bromo', formula: '-Br', cipWeight: 3500, cipReason: 'Br (Z=35) — directly bonded halogen', kind: 'hetero' },
  { id: 'cl', label: 'Chloro', formula: '-Cl', cipWeight: 1700, cipReason: 'Cl (Z=17) — directly bonded halogen', kind: 'hetero' },
  { id: 'sh', label: 'Thiol', formula: '-SH', cipWeight: 1600, cipReason: 'S (Z=16) — outranks O, N, and C', kind: 'thiol' },
  { id: 'f', label: 'Fluoro', formula: '-F', cipWeight: 900, cipReason: 'F (Z=9) — outranks O (Z=8)', kind: 'hetero' },
  { id: 'oh', label: 'Hydroxyl', formula: '-OH', cipWeight: 800, cipReason: 'O (Z=8) — D/L reference substituent', isDlReference: true, kind: 'hetero' },
  { id: 'nh2', label: 'Amino', formula: '-NH₂', cipWeight: 700, cipReason: 'N (Z=7) — amino acid D/L reference', isDlReference: true, kind: 'hetero' },
  { id: 'ch2sh', label: 'Mercaptomethyl', formula: '-CH₂SH', cipWeight: 690, cipReason: 'C bonded to (S,H,H) — outranks -COOH (O,O,O)!', kind: 'thiol' },
  { id: 'cooh', label: 'Carboxylic acid', formula: '-COOH', cipWeight: 680, cipReason: 'C bonded to (O,O,O) via C=O + C-O', kind: 'carbonyl' },
  { id: 'cho', label: 'Aldehyde', formula: '-CHO', cipWeight: 660, cipReason: 'C bonded to (O,O,H) via C=O', kind: 'carbonyl' },
  { id: 'ch2oh', label: 'Hydroxymethyl', formula: '-CH₂OH', cipWeight: 640, cipReason: 'C bonded to (O,H,H)', kind: 'alkyl' },
  { id: 'ph', label: 'Phenyl', formula: '-C₆H₅', cipWeight: 630, cipReason: 'Aromatic C bonded to (C,C,C)', kind: 'alkyl' },
  { id: 'vinyl', label: 'Vinyl', formula: '-CH=CH₂', cipWeight: 625, cipReason: 'Alkene C bonded to (C,C,H)', kind: 'alkyl' },
  { id: 'et', label: 'Ethyl', formula: '-C₂H₅', cipWeight: 615, cipReason: 'C bonded to (C,H,H)', kind: 'alkyl' },
  { id: 'ch3', label: 'Methyl', formula: '-CH₃', cipWeight: 605, cipReason: 'C bonded to (H,H,H)', kind: 'alkyl' },
  { id: 'd', label: 'Deuterium', formula: '-D', cipWeight: 102, cipReason: '²H isotope (mass 2) outranks ¹H (mass 1)', kind: 'hydrogen' },
  { id: 'h', label: 'Hydrogen', formula: '-H', cipWeight: 100, cipReason: '¹H (Z=1, mass 1) — lowest CIP priority', kind: 'hydrogen' },
];

const SCREEN_COORDS: Record<FischerSlot, { x: number; y: number }> = {
  top: { x: 0, y: -1 },
  right: { x: 1, y: 0 },
  bottom: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
};

const SLOTS: FischerSlot[] = ['top', 'right', 'bottom', 'left'];

/**
 * Evaluates exact CIP R/S configuration, chirality status, and Fischer-Rosanoff D/L assignment.
 */
export function evaluateFischerConfig(center: FischerCenter): FischerEvaluation {
  // Detect duplicate substituents (achiral centre check — normalize optional leading bond hyphen)
  const seenFormula = new Map<string, number>();
  let duplicateFormula: string | null = null;
  for (const slot of SLOTS) {
    const raw = center[slot].formula;
    const norm = raw.replace(/^[-–—]\s*/, '').trim();
    const count = (seenFormula.get(norm) ?? 0) + 1;
    seenFormula.set(norm, count);
    if (count >= 2 && !duplicateFormula) {
      duplicateFormula = `-${norm}`;
    }
  }
  const isChiral = duplicateFormula === null;

  // Sort slots descending by cipWeight -> priority 1 (highest) to 4 (lowest)
  const sorted = [...SLOTS].sort((a, b) => center[b].cipWeight - center[a].cipWeight);

  const prioritiesBySlot = {} as Record<FischerSlot, 1 | 2 | 3 | 4>;
  const slotByPriority = {} as Record<1 | 2 | 3 | 4, FischerSlot>;
  sorted.forEach((slot, idx) => {
    const p = (idx + 1) as 1 | 2 | 3 | 4;
    prioritiesBySlot[slot] = p;
    slotByPriority[p] = slot;
  });

  // Compute 2D orientation of 1 -> 2 -> 3 in screen coordinates (+y down)
  const p1 = SCREEN_COORDS[slotByPriority[1]];
  const p2 = SCREEN_COORDS[slotByPriority[2]];
  const p3 = SCREEN_COORDS[slotByPriority[3]];
  const cross = (p2.x - p1.x) * (p3.y - p1.y) - (p2.y - p1.y) * (p3.x - p1.x);
  const visualDirection: 'clockwise' | 'counterclockwise' =
    cross > 0 ? 'clockwise' : 'counterclockwise';

  const lowestSlot = slotByPriority[4];
  const lowestOnHorizontal = lowestSlot === 'left' || lowestSlot === 'right';

  // Fischer rule: horizontal bonds project forward (wedge), so reverse apparent 1->2->3 direction
  const rsConfig: 'R' | 'S' = lowestOnHorizontal
    ? visualDirection === 'clockwise'
      ? 'S'
      : 'R'
    : visualDirection === 'clockwise'
      ? 'R'
      : 'S';

  const effectiveConfig: 'R' | 'S' | 'Achiral' = isChiral ? rsConfig : 'Achiral';

  // Fischer-Rosanoff D/L rule: reference -OH / -NH2 on right => D, on left => L
  const dlReferenceSlot =
    SLOTS.find((slot) => Boolean(center[slot].isDlReference)) ?? null;
  let dlConfig: 'D' | 'L' | 'N/A' = 'N/A';
  let dlRuleNote = 'Pure CIP scaffold (not a Fischer carbohydrate/amino-acid D/L reference)';

  if (!isChiral) {
    dlConfig = 'N/A';
    dlRuleNote = `Duplicate ${duplicateFormula} groups create an internal symmetry plane (achiral)`;
  } else if (dlReferenceSlot === 'right') {
    dlConfig = 'D';
    dlRuleNote = `${center.right.formula} lies on the Right horizontal bond → D-series`;
  } else if (dlReferenceSlot === 'left') {
    dlConfig = 'L';
    dlRuleNote = `${center.left.formula} lies on the Left horizontal bond → L-series`;
  } else if (dlReferenceSlot) {
    dlConfig = 'N/A';
    dlRuleNote = `Move ${center[dlReferenceSlot].formula} to a horizontal bond for canonical Fischer D/L reading`;
  }

  const dirShort = visualDirection === 'clockwise' ? 'CW' : 'CCW';
  const lowestLabel = center[lowestSlot].formula;
  const cipRuleNote = !isChiral
    ? `Achiral carbon: two identical ${duplicateFormula} groups — no non-superimposable R/S enantiomers`
    : lowestOnHorizontal
      ? `1→2→3 is ${dirShort}; priority ④ (${lowestLabel}) on horizontal wedge → invert to (${rsConfig})`
      : `1→2→3 is ${dirShort}; priority ④ (${lowestLabel}) on vertical dash → direct (${rsConfig})`;

  return {
    prioritiesBySlot,
    slotByPriority,
    visualDirection,
    lowestOnHorizontal,
    rsConfig,
    isChiral,
    duplicateFormula,
    effectiveConfig,
    dlConfig,
    dlReferenceSlot,
    cipRuleNote,
    dlRuleNote,
  };
}

/**
 * Swaps two positions on a Fischer center (1 odd interchange always inverts R <-> S).
 */
export function swapFischerSlots(
  center: FischerCenter,
  slotA: FischerSlot,
  slotB: FischerSlot,
): FischerCenter {
  if (slotA === slotB) return center;
  return {
    ...center,
    [slotA]: center[slotB],
    [slotB]: center[slotA],
  };
}

/**
 * Reflects a Fischer projection across a vertical mirror plane σ (swaps left <-> right).
 */
export function reflectFischerAcrossMirror(center: FischerCenter): FischerCenter {
  return swapFischerSlots(center, 'left', 'right');
}

/**
 * Allowed Fischer 180° in-plane rotation (2 swaps: top<->bottom, left<->right) — preserves R/S!
 */
export function rotateFischer180(center: FischerCenter): FischerCenter {
  return {
    top: center.bottom,
    bottom: center.top,
    left: center.right,
    right: center.left,
  };
}

/**
 * Forbidden Fischer 90° clockwise rotation (3 swaps = odd permutation) — INVERTS R <-> S!
 */
export function rotateFischer90CW(center: FischerCenter): FischerCenter {
  return {
    top: center.left,
    right: center.top,
    bottom: center.right,
    left: center.bottom,
  };
}

/**
 * Even 3-group cyclic rotation holding `fixedSlot` constant (2 swaps) — preserves R/S!
 */
export function cyclicRotateThreeGroups(
  center: FischerCenter,
  fixedSlot: FischerSlot = 'top',
): FischerCenter {
  const moving = SLOTS.filter((s) => s !== fixedSlot);
  const [a, b, c] = moving;
  return {
    ...center,
    [a]: center[c],
    [b]: center[a],
    [c]: center[b],
  };
}

/**
 * Canonicalizes a Fischer projection by moving priority ④ to the vertical bottom dash
 * using ONLY even permutations (preserves absolute R/S configuration!).
 */
export function canonicalizeLowestToBottom(center: FischerCenter): FischerCenter {
  const ev = evaluateFischerConfig(center);
  const lowestSlot = ev.slotByPriority[4];
  if (lowestSlot === 'bottom') return center;
  if (lowestSlot === 'top') {
    return rotateFischer180(center);
  }
  // If lowest is on left or right, hold top fixed and cycle the other 3 groups until lowest reaches bottom
  let next = cyclicRotateThreeGroups(center, 'top');
  if (evaluateFischerConfig(next).slotByPriority[4] !== 'bottom') {
    next = cyclicRotateThreeGroups(next, 'top');
  }
  return next;
}

/**
 * Assigns a custom substituent onto any of the 4 Fischer bonds.
 */
export function setFischerSlotSubstituent(
  center: FischerCenter,
  slot: FischerSlot,
  substituent: FischerSubstituent,
): FischerCenter {
  return {
    ...center,
    [slot]: substituent,
  };
}

export function formatOpticalSign(alpha: number): '(+)' | '(−)' | '(0)' {
  if (Math.abs(alpha) < 0.05) return '(0)';
  return alpha > 0 ? '(+)' : '(−)';
}

/**
 * Evaluates the live stereochemical relationship between Left (A) and Right (B)
 * after any user swaps or mirror reflections, and updates their effective [α] signs.
 */
export function compareStereoPair(
  preset: StereoPairPreset,
  leftCenter: FischerCenter,
  rightCenter: FischerCenter,
): PairComparisonResult {
  const defaultLeftEval = evaluateFischerConfig(preset.leftCenter);
  const defaultRightEval = evaluateFischerConfig(preset.rightCenter);
  const currLeftEval = evaluateFischerConfig(leftCenter);
  const currRightEval = evaluateFischerConfig(rightCenter);

  // If user inverted a chiral center relative to its preset default, negate its [α]
  const leftFlipped = currLeftEval.rsConfig !== defaultLeftEval.rsConfig;
  const rightFlipped = currRightEval.rsConfig !== defaultRightEval.rsConfig;

  const leftEffectiveAlpha = preset.leftIsMeso
    ? 0
    : leftFlipped
      ? -preset.leftSpecificRotation
      : preset.leftSpecificRotation;

  const rightEffectiveAlpha = preset.rightIsMeso
    ? 0
    : rightFlipped
      ? -preset.rightSpecificRotation
      : preset.rightSpecificRotation;

  const leftOpticalSign = formatOpticalSign(leftEffectiveAlpha);
  const rightOpticalSign = formatOpticalSign(rightEffectiveAlpha);

  if (preset.rightIsMeso && !rightFlipped) {
    return {
      relationship: 'meso-pair',
      label: 'Diastereomers (Active vs Meso)',
      summary:
        'Left is optically active (chiral); Right is an optically inactive meso isomer with an internal mirror plane σ (internal compensation).',
      leftEffectiveAlpha,
      rightEffectiveAlpha,
      leftOpticalSign,
      rightOpticalSign,
    };
  }

  if (!preset.isEnantiomericPair) {
    return {
      relationship: 'diastereomers',
      label: 'Diastereomers (Non-Mirror Stereoisomers)',
      summary:
        'Not mirror images: they differ at one stereocenter while sharing another, giving different [α], melting points, and solubilities.',
      leftEffectiveAlpha,
      rightEffectiveAlpha,
      leftOpticalSign,
      rightOpticalSign,
    };
  }

  if (currLeftEval.rsConfig === currRightEval.rsConfig) {
    return {
      relationship: 'identical',
      label: 'Identical (Homomers)',
      summary: `Both panels have the same (${currLeftEval.rsConfig}) configuration and identical specific rotation ${leftEffectiveAlpha >= 0 ? '+' : ''}${leftEffectiveAlpha.toFixed(1)}° — superimposable!`,
      leftEffectiveAlpha,
      rightEffectiveAlpha,
      leftOpticalSign,
      rightOpticalSign,
    };
  }

  return {
    relationship: 'enantiomers',
    label: 'Enantiomers (Mirror Images)',
    summary: `Non-superimposable (${currLeftEval.rsConfig}) and (${currRightEval.rsConfig}) mirror images with equal and opposite specific rotations (±${Math.abs(leftEffectiveAlpha).toFixed(1)}°).`,
    leftEffectiveAlpha,
    rightEffectiveAlpha,
    leftOpticalSign,
    rightOpticalSign,
  };
}

/**
 * Simulates Biot's Law optical rotation and Malus's Law split-field polarimeter analyzer response.
 */
export function computePolarimeterSimulation(input: PolarimeterInput): PolarimeterResult {
  const fLeft = Math.max(0, Math.min(1, input.leftFractionPct / 100));
  const fRight = 1 - fLeft;
  const l = Math.max(0.1, input.pathLengthDm);
  const c = Math.max(0.01, input.concentrationGPerMl);

  const mixtureSpecificRotation =
    fLeft * input.leftSpecificRotation + fRight * input.rightSpecificRotation;
  const observedRotationDeg = mixtureSpecificRotation * l * c;

  const isTrueEnantiomerOpposite =
    input.isEnantiomericPair &&
    Math.abs(input.leftSpecificRotation + input.rightSpecificRotation) < 0.05 &&
    Math.abs(input.leftSpecificRotation) > 0.05;

  const enantiomericExcessPct = isTrueEnantiomerOpposite
    ? Math.abs(fLeft - fRight) * 100
    : null;
  const majorFractionPct = Math.max(fLeft, fRight) * 100;

  // Optical activity classification
  let opticalClass: PolarimeterResult['opticalClass'];
  let opticalLabel: string;

  if (
    input.isMesoInactive ||
    (Math.abs(input.leftSpecificRotation) < 0.05 &&
      Math.abs(input.rightSpecificRotation) < 0.05)
  ) {
    opticalClass = 'meso-inactive';
    opticalLabel = 'Optically Inactive (Meso · Internal Compensation)';
  } else if (isTrueEnantiomerOpposite && Math.abs(fLeft - 0.5) < 0.005) {
    opticalClass = 'racemic';
    opticalLabel = 'Racemic (±) · Optically Inactive (External Compensation)';
  } else if (Math.abs(observedRotationDeg) < 0.05) {
    opticalClass = 'compensated-zero';
    opticalLabel = 'Net Zero Rotation (0.00°)';
  } else if (observedRotationDeg > 0) {
    opticalClass = 'dextrorotatory';
    opticalLabel = 'Dextrorotatory (+) · Clockwise Twist';
  } else {
    opticalClass = 'levorotatory';
    opticalLabel = 'Levorotatory (−) · Counter-Clockwise Twist';
  }

  // Malus's Law: I = cos²(θ_analyzer - α_obs)
  const deltaDeg = input.analyzerAngleDeg - observedRotationDeg;
  const deltaRad = (deltaDeg * Math.PI) / 180;
  const analyzerIntensity = Math.pow(Math.cos(deltaRad), 2);
  const alignmentErrorDeg = Math.abs(deltaDeg);
  const isAnalyzerMatched = alignmentErrorDeg <= 1.25;

  // Split-field half-shade eyepiece simulation (two analyzer halves offset by ±12°)
  const halfShadeOffsetRad = (12 * Math.PI) / 180;
  const leftHalfShadeBrightness =
    0.16 + 0.84 * Math.pow(Math.cos(deltaRad - halfShadeOffsetRad), 2);
  const rightHalfShadeBrightness =
    0.16 + 0.84 * Math.pow(Math.cos(deltaRad + halfShadeOffsetRad), 2);

  return {
    mixtureSpecificRotation,
    observedRotationDeg,
    enantiomericExcessPct,
    majorFractionPct,
    opticalClass,
    opticalLabel,
    analyzerIntensity,
    alignmentErrorDeg,
    isAnalyzerMatched,
    leftHalfShadeBrightness,
    rightHalfShadeBrightness,
  };
}

// ============================================================================
// CURATED JEE ADVANCED & BIOCHEMISTRY STEREOISOMER PAIRS
// ============================================================================

export const STEREO_PAIR_PRESETS: StereoPairPreset[] = [
  {
    id: 'glyceraldehyde',
    title: 'Glyceraldehyde',
    subtitle: 'Rosanoff D/L Standard · 2,3-Dihydroxypropanal',
    formula: 'C₃H₆O₃',
    classTag: 'Biomolecules',
    jeeTrapNote:
      'Historical Fischer reference: D-(+)-Glyceraldehyde has –OH on the Right and happens to be (R) and (+). Never assume D always means (R) or (+) for other molecules!',
    solventNote: 'H₂O, 20°C, Na-D (589 nm)',
    leftName: 'D-(+)-Glyceraldehyde',
    leftCenter: {
      top: { id: 'cho', label: 'CHO', formula: '–CHO', cipWeight: 30, cipReason: 'C bonded to (O,O,H)', kind: 'carbonyl' },
      bottom: { id: 'ch2oh', label: 'CH₂OH', formula: '–CH₂OH', cipWeight: 20, cipReason: 'C bonded to (O,H,H)', kind: 'alkyl' },
      right: { id: 'oh', label: 'OH', formula: '–OH', cipWeight: 40, cipReason: 'O (Z = 8)', isDlReference: true, kind: 'hetero' },
      left: { id: 'h', label: 'H', formula: '–H', cipWeight: 1, cipReason: 'H (Z = 1)', kind: 'hydrogen' },
    },
    leftSpecificRotation: 8.7,
    rightName: 'L-(−)-Glyceraldehyde',
    rightCenter: {
      top: { id: 'cho', label: 'CHO', formula: '–CHO', cipWeight: 30, cipReason: 'C bonded to (O,O,H)', kind: 'carbonyl' },
      bottom: { id: 'ch2oh', label: 'CH₂OH', formula: '–CH₂OH', cipWeight: 20, cipReason: 'C bonded to (O,H,H)', kind: 'alkyl' },
      left: { id: 'oh', label: 'OH', formula: '–OH', cipWeight: 40, cipReason: 'O (Z = 8)', isDlReference: true, kind: 'hetero' },
      right: { id: 'h', label: 'H', formula: '–H', cipWeight: 1, cipReason: 'H (Z = 1)', kind: 'hydrogen' },
    },
    rightSpecificRotation: -8.7,
    isEnantiomericPair: true,
  },
  {
    id: 'lactic-acid',
    title: 'Lactic Acid',
    subtitle: 'Classic JEE Trap: D is Levorotatory (−) · 2-Hydroxypropanoic Acid',
    formula: 'C₃H₆O₃',
    classTag: 'Class 12',
    jeeTrapNote:
      'JEE Favorite Trap: D-Lactic acid is (R) with –OH on Right, YET it rotates plane-polarized light to the LEFT (−3.8°)! D/L shows Fischer geometry, NOT (+)/(−) optical sign.',
    solventNote: 'H₂O, 20°C, Na-D (589 nm)',
    leftName: 'D-(−)-Lactic Acid',
    leftCenter: {
      top: { id: 'cooh', label: 'COOH', formula: '–COOH', cipWeight: 30, cipReason: 'C bonded to (O,O,O)', kind: 'carbonyl' },
      bottom: { id: 'ch3', label: 'CH₃', formula: '–CH₃', cipWeight: 10, cipReason: 'C bonded to (H,H,H)', kind: 'alkyl' },
      right: { id: 'oh', label: 'OH', formula: '–OH', cipWeight: 40, cipReason: 'O (Z = 8)', isDlReference: true, kind: 'hetero' },
      left: { id: 'h', label: 'H', formula: '–H', cipWeight: 1, cipReason: 'H (Z = 1)', kind: 'hydrogen' },
    },
    leftSpecificRotation: -3.8,
    leftPreset3dId: 'lactic-acid-r',
    rightName: 'L-(+)-Lactic Acid',
    rightCenter: {
      top: { id: 'cooh', label: 'COOH', formula: '–COOH', cipWeight: 30, cipReason: 'C bonded to (O,O,O)', kind: 'carbonyl' },
      bottom: { id: 'ch3', label: 'CH₃', formula: '–CH₃', cipWeight: 10, cipReason: 'C bonded to (H,H,H)', kind: 'alkyl' },
      left: { id: 'oh', label: 'OH', formula: '–OH', cipWeight: 40, cipReason: 'O (Z = 8)', isDlReference: true, kind: 'hetero' },
      right: { id: 'h', label: 'H', formula: '–H', cipWeight: 1, cipReason: 'H (Z = 1)', kind: 'hydrogen' },
    },
    rightSpecificRotation: 3.8,
    rightPreset3dId: 'lactic-acid-s',
    isEnantiomericPair: true,
  },
  {
    id: 'cysteine',
    title: 'Cysteine (JEE CIP Exception)',
    subtitle: 'Natural L-Amino Acid that is (R), NOT (S)!',
    formula: 'C₃H₇NO₂S',
    classTag: 'Biomolecules',
    jeeTrapNote:
      'High-Yield JEE Adv Exception: 19 of 20 chiral natural L-amino acids are (S), EXCEPT L-Cysteine which is (R)! Because Sulfur (Z = 16) outranks Oxygen (Z = 8), –CH₂SH takes Priority ② over –COOH (③).',
    solventNote: '5M HCl, 20°C, Na-D (589 nm)',
    leftName: 'L-(+)-Cysteine',
    leftCenter: {
      top: { id: 'cooh', label: 'COOH', formula: '–COOH', cipWeight: 25, cipReason: 'C bonded to (O,O,O) → ③', kind: 'carbonyl' },
      bottom: { id: 'ch2sh', label: 'CH₂SH', formula: '–CH₂SH', cipWeight: 35, cipReason: 'C bonded to S (Z = 16 > O) → ②!', kind: 'thiol' },
      left: { id: 'nh2', label: 'NH₂', formula: '–NH₂', cipWeight: 40, cipReason: 'N (Z = 7) → ①', isDlReference: true, kind: 'hetero' },
      right: { id: 'h', label: 'H', formula: '–H', cipWeight: 1, cipReason: 'H (Z = 1) → ④', kind: 'hydrogen' },
    },
    leftSpecificRotation: 6.5,
    rightName: 'D-(−)-Cysteine',
    rightCenter: {
      top: { id: 'cooh', label: 'COOH', formula: '–COOH', cipWeight: 25, cipReason: 'C bonded to (O,O,O) → ③', kind: 'carbonyl' },
      bottom: { id: 'ch2sh', label: 'CH₂SH', formula: '–CH₂SH', cipWeight: 35, cipReason: 'C bonded to S (Z = 16 > O) → ②!', kind: 'thiol' },
      right: { id: 'nh2', label: 'NH₂', formula: '–NH₂', cipWeight: 40, cipReason: 'N (Z = 7) → ①', isDlReference: true, kind: 'hetero' },
      left: { id: 'h', label: 'H', formula: '–H', cipWeight: 1, cipReason: 'H (Z = 1) → ④', kind: 'hydrogen' },
    },
    rightSpecificRotation: -6.5,
    isEnantiomericPair: true,
  },
  {
    id: 'alanine',
    title: 'Alanine',
    subtitle: 'Canonical Proteinogenic L-(S) α-Amino Acid',
    formula: 'C₃H₇NO₂',
    classTag: 'Biomolecules',
    jeeTrapNote:
      'Standard α-amino acid benchmark: –NH₂ on Left gives L-Alanine with CIP priority –NH₂ (①) > –COOH (②) > –CH₃ (③) > –H (④), yielding (S)-(+)-Alanine (+14.5° in 6M HCl).',
    solventNote: '6M HCl, 20°C, Na-D (589 nm)',
    leftName: 'L-(+)-Alanine',
    leftCenter: {
      top: { id: 'cooh', label: 'COOH', formula: '–COOH', cipWeight: 30, cipReason: 'C bonded to (O,O,O)', kind: 'carbonyl' },
      bottom: { id: 'ch3', label: 'CH₃', formula: '–CH₃', cipWeight: 10, cipReason: 'C bonded to (H,H,H)', kind: 'alkyl' },
      left: { id: 'nh2', label: 'NH₂', formula: '–NH₂', cipWeight: 40, cipReason: 'N (Z = 7)', isDlReference: true, kind: 'hetero' },
      right: { id: 'h', label: 'H', formula: '–H', cipWeight: 1, cipReason: 'H (Z = 1)', kind: 'hydrogen' },
    },
    leftSpecificRotation: 14.5,
    rightName: 'D-(−)-Alanine',
    rightCenter: {
      top: { id: 'cooh', label: 'COOH', formula: '–COOH', cipWeight: 30, cipReason: 'C bonded to (O,O,O)', kind: 'carbonyl' },
      bottom: { id: 'ch3', label: 'CH₃', formula: '–CH₃', cipWeight: 10, cipReason: 'C bonded to (H,H,H)', kind: 'alkyl' },
      right: { id: 'nh2', label: 'NH₂', formula: '–NH₂', cipWeight: 40, cipReason: 'N (Z = 7)', isDlReference: true, kind: 'hetero' },
      left: { id: 'h', label: 'H', formula: '–H', cipWeight: 1, cipReason: 'H (Z = 1)', kind: 'hydrogen' },
    },
    rightSpecificRotation: -14.5,
    isEnantiomericPair: true,
  },
  {
    id: 'tartaric-enantiomers',
    title: 'Tartaric Acid (Enantiomers)',
    subtitle: 'Pasteur’s Classic Optical Pair · (2R,3R) vs (2S,3S)',
    formula: 'C₄H₆O₆',
    classTag: 'Class 12',
    jeeTrapNote:
      'In Rosanoff D/L notation (bottom chiral C3), natural (+)-Tartaric acid (2R,3R) has C3–OH on Left → L-(+)-Tartaric acid (+12.0°), while (2S,3S) is D-(−)-Tartaric acid (−12.0°).',
    solventNote: 'H₂O, 20°C, Na-D (589 nm)',
    leftName: 'L-(+)-Tartaric Acid (2R,3R)',
    leftCenter: {
      top: { id: 'chohcooh', label: 'C2(R)', formula: '–CH(OH)COOH', cipWeight: 28, cipReason: 'C2(R) bonded to (O,C,H)', kind: 'carbonyl' },
      bottom: { id: 'cooh', label: 'COOH', formula: '–COOH', cipWeight: 34, cipReason: 'C bonded to (O,O,O)', kind: 'carbonyl' },
      left: { id: 'oh', label: 'OH', formula: '–OH', cipWeight: 40, cipReason: 'O (Z = 8) on C3', isDlReference: true, kind: 'hetero' },
      right: { id: 'h', label: 'H', formula: '–H', cipWeight: 1, cipReason: 'H (Z = 1)', kind: 'hydrogen' },
    },
    leftSecondaryCenterNote: 'C2 is (R) · C3 is (R) (shown)',
    leftSpecificRotation: 12.0,
    rightName: 'D-(−)-Tartaric Acid (2S,3S)',
    rightCenter: {
      top: { id: 'chohcooh', label: 'C2(S)', formula: '–CH(OH)COOH', cipWeight: 28, cipReason: 'C2(S) bonded to (O,C,H)', kind: 'carbonyl' },
      bottom: { id: 'cooh', label: 'COOH', formula: '–COOH', cipWeight: 34, cipReason: 'C bonded to (O,O,O)', kind: 'carbonyl' },
      right: { id: 'oh', label: 'OH', formula: '–OH', cipWeight: 40, cipReason: 'O (Z = 8) on C3', isDlReference: true, kind: 'hetero' },
      left: { id: 'h', label: 'H', formula: '–H', cipWeight: 1, cipReason: 'H (Z = 1)', kind: 'hydrogen' },
    },
    rightSecondaryCenterNote: 'C2 is (S) · C3 is (S) (shown)',
    rightSpecificRotation: -12.0,
    isEnantiomericPair: true,
  },
  {
    id: 'tartaric-meso',
    title: 'Active vs Meso Tartaric Acid',
    subtitle: 'Internal Plane σ Compensation · (2R,3R) vs Meso (2R,3S)',
    formula: 'C₄H₆O₆',
    classTag: 'Class 12',
    jeeTrapNote:
      'Meso-Tartaric acid (2R,3S) has 2 chiral centers yet is achiral & optically inactive ([α] = 0.0°) because C2(R) and C3(S) internally cancel across an internal mirror plane σ!',
    solventNote: 'H₂O, 20°C, Na-D (589 nm)',
    leftName: 'L-(+)-Tartaric Acid (2R,3R)',
    leftCenter: {
      top: { id: 'chohcooh', label: 'C2(R)', formula: '–CH(OH)COOH', cipWeight: 28, cipReason: 'C2(R) bonded to (O,C,H)', kind: 'carbonyl' },
      bottom: { id: 'cooh', label: 'COOH', formula: '–COOH', cipWeight: 34, cipReason: 'C bonded to (O,O,O)', kind: 'carbonyl' },
      left: { id: 'oh', label: 'OH', formula: '–OH', cipWeight: 40, cipReason: 'O (Z = 8) on C3', isDlReference: true, kind: 'hetero' },
      right: { id: 'h', label: 'H', formula: '–H', cipWeight: 1, cipReason: 'H (Z = 1)', kind: 'hydrogen' },
    },
    leftSecondaryCenterNote: 'C2 is (R) · C3 is (R) (shown)',
    leftSpecificRotation: 12.0,
    rightName: 'meso-Tartaric Acid (2R,3S)',
    rightCenter: {
      top: { id: 'chohcooh', label: 'C2(R)', formula: '–CH(OH)COOH', cipWeight: 28, cipReason: 'C2(R) mirrors C3(S) across σ', kind: 'carbonyl' },
      bottom: { id: 'cooh', label: 'COOH', formula: '–COOH', cipWeight: 34, cipReason: 'C bonded to (O,O,O)', kind: 'carbonyl' },
      right: { id: 'oh', label: 'OH', formula: '–OH', cipWeight: 40, cipReason: 'O (Z = 8) on C3 (same side as C2–OH)', isDlReference: true, kind: 'hetero' },
      left: { id: 'h', label: 'H', formula: '–H', cipWeight: 1, cipReason: 'H (Z = 1)', kind: 'hydrogen' },
    },
    rightSecondaryCenterNote: 'Internal σ-plane · C2(R) cancels C3(S)',
    rightSpecificRotation: 0.0,
    rightIsMeso: true,
    rightPreset3dId: 'meso-tartaric-acid',
    isEnantiomericPair: false,
  },
  {
    id: '2-butanol',
    title: '2-Butanol',
    subtitle: 'Pure CIP (R)/(S) Alcohol · No Fischer D/L Convention',
    formula: 'C₄H₁₀O',
    classTag: 'Class 12',
    jeeTrapNote:
      'Simple secondary alcohols use pure CIP (R)/(S) nomenclature: –OH (①) > –CH₂CH₃ (②) > –CH₃ (③) > –H (④). (R)-2-Butanol is levorotatory (−13.5°); (S)-2-Butanol is dextrorotatory (+13.5°).',
    solventNote: 'Neat liquid, 20°C, Na-D (589 nm)',
    leftName: '(R)-(−)-2-Butanol',
    leftCenter: {
      top: { id: 'et', label: 'CH₂CH₃', formula: '–CH₂CH₃', cipWeight: 24, cipReason: 'C bonded to (C,H,H)', kind: 'alkyl' },
      bottom: { id: 'me', label: 'CH₃', formula: '–CH₃', cipWeight: 10, cipReason: 'C bonded to (H,H,H)', kind: 'alkyl' },
      right: { id: 'oh', label: 'OH', formula: '–OH', cipWeight: 40, cipReason: 'O (Z = 8)', kind: 'hetero' },
      left: { id: 'h', label: 'H', formula: '–H', cipWeight: 1, cipReason: 'H (Z = 1)', kind: 'hydrogen' },
    },
    leftSpecificRotation: -13.5,
    rightName: '(S)-(+)-2-Butanol',
    rightCenter: {
      top: { id: 'et', label: 'CH₂CH₃', formula: '–CH₂CH₃', cipWeight: 24, cipReason: 'C bonded to (C,H,H)', kind: 'alkyl' },
      bottom: { id: 'me', label: 'CH₃', formula: '–CH₃', cipWeight: 10, cipReason: 'C bonded to (H,H,H)', kind: 'alkyl' },
      left: { id: 'oh', label: 'OH', formula: '–OH', cipWeight: 40, cipReason: 'O (Z = 8)', kind: 'hetero' },
      right: { id: 'h', label: 'H', formula: '–H', cipWeight: 1, cipReason: 'H (Z = 1)', kind: 'hydrogen' },
    },
    rightSpecificRotation: 13.5,
    isEnantiomericPair: true,
  },
  {
    id: 'glucose-c5',
    title: 'Glucose (C5 D/L Reference)',
    subtitle: 'Penultimate Carbon C5 Governs D/L in Carbohydrates',
    formula: 'C₆H₁₂O₆',
    classTag: 'Biomolecules',
    jeeTrapNote:
      'In monosaccharides (4+ chiral centers), D/L is determined SOLELY by the highest-numbered chiral carbon (C5 in Glucose). D-(+)-Glucose has C5–OH on Right (5R) and [α]²⁰_D = +52.7° (mutarotated equilibrium).',
    solventNote: 'H₂O equilibrium, 20°C, Na-D (589 nm)',
    leftName: 'D-(+)-Glucose (C5 = R)',
    leftCenter: {
      top: { id: 'c1c4', label: '(CHOH)₃CHO', formula: '–(CHOH)₃CHO', cipWeight: 32, cipReason: 'C4 bonded to (O,C,H)', kind: 'carbonyl' },
      bottom: { id: 'ch2oh', label: 'CH₂OH', formula: '–CH₂OH', cipWeight: 20, cipReason: 'C6 bonded to (O,H,H)', kind: 'alkyl' },
      right: { id: 'oh', label: 'OH', formula: '–OH', cipWeight: 40, cipReason: 'O (Z = 8) on C5', isDlReference: true, kind: 'hetero' },
      left: { id: 'h', label: 'H', formula: '–H', cipWeight: 1, cipReason: 'H (Z = 1)', kind: 'hydrogen' },
    },
    leftSecondaryCenterNote: 'Full config: (2R,3S,4R,5R) · C5 shown',
    leftSpecificRotation: 52.7,
    rightName: 'L-(−)-Glucose (C5 = S)',
    rightCenter: {
      top: { id: 'c1c4', label: '(CHOH)₃CHO', formula: '–(CHOH)₃CHO', cipWeight: 32, cipReason: 'C4 bonded to (O,C,H)', kind: 'carbonyl' },
      bottom: { id: 'ch2oh', label: 'CH₂OH', formula: '–CH₂OH', cipWeight: 20, cipReason: 'C6 bonded to (O,H,H)', kind: 'alkyl' },
      left: { id: 'oh', label: 'OH', formula: '–OH', cipWeight: 40, cipReason: 'O (Z = 8) on C5', isDlReference: true, kind: 'hetero' },
      right: { id: 'h', label: 'H', formula: '–H', cipWeight: 1, cipReason: 'H (Z = 1)', kind: 'hydrogen' },
    },
    rightSecondaryCenterNote: 'Full config: (2S,3R,4S,5S) · C5 shown',
    rightSpecificRotation: -52.7,
    isEnantiomericPair: true,
  },
];
