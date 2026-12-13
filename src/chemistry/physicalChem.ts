/**
 * Pure, deterministic Class 11 & 12 JEE Physical Chemistry calculation engine.
 * Covers Ionic Equilibrium (pH & Buffers), Electrochemistry (Nernst & ΔG°),
 * Chemical Kinetics (0th/1st/2nd order & Arrhenius), and Atomic Structure (Bohr & Rydberg).
 */

export interface WeakAcidPhResult {
  pH: number;
  pOH: number;
  hPlusMolar: number;
  degreeOfDissociation: number; // alpha (0..1)
  usedExactQuadratic: boolean;
  classification: 'Strongly Acidic' | 'Weakly Acidic' | 'Neutral' | 'Basic';
}

/**
 * Exact quadratic solver for monoprotic weak acid dissociation:
 * Ka = x^2 / (C - x)  =>  x^2 + Ka*x - Ka*C = 0
 * Flags when the JEE Ostwald approximation (alpha < 5%) breaks down.
 */
export function calculateWeakAcidPh(concentrationM: number, pKa: number): WeakAcidPhResult {
  const C = Math.max(1e-9, concentrationM);
  const Ka = Math.pow(10, -pKa);
  // Exact root of x^2 + Ka*x - Ka*C = 0
  const xExact = (-Ka + Math.sqrt(Ka * Ka + 4 * Ka * C)) / 2;
  // Add water auto-ionization floor if ultra-dilute
  const hPlus = xExact < 1e-6 ? (xExact + Math.sqrt(xExact * xExact + 4e-14)) / 2 : xExact;
  const alpha = Math.min(1, xExact / C);
  const pH = Math.max(0, Math.min(14, -Math.log10(Math.max(1e-14, hPlus))));
  const pOH = 14 - pH;
  const usedExactQuadratic = alpha >= 0.05 || C < 1e-5;

  const classification =
    pH < 3 ? 'Strongly Acidic' : pH < 6.8 ? 'Weakly Acidic' : pH <= 7.2 ? 'Neutral' : 'Basic';

  return {
    pH,
    pOH,
    hPlusMolar: hPlus,
    degreeOfDissociation: alpha,
    usedExactQuadratic,
    classification,
  };
}

export interface BufferPhResult {
  pH: number;
  pOH: number;
  ratioSaltToAcid: number;
  bufferCapacityNote: string;
}

/**
 * Henderson-Hasselbalch equation for acidic/basic buffers.
 */
export function calculateBufferPh(
  kind: 'acidic' | 'basic',
  pKaOrKb: number,
  conjugateConcM: number,
  weakSpeciesConcM: number,
): BufferPhResult {
  const salt = Math.max(1e-6, conjugateConcM);
  const weak = Math.max(1e-6, weakSpeciesConcM);
  const ratio = salt / weak;
  const logRatio = Math.log10(ratio);

  const pH =
    kind === 'acidic'
      ? Math.max(0, Math.min(14, pKaOrKb + logRatio))
      : Math.max(0, Math.min(14, 14 - (pKaOrKb + logRatio)));
  const pOH = 14 - pH;

  const inOptimalWindow = ratio >= 0.1 && ratio <= 10;
  const bufferCapacityNote =
    Math.abs(ratio - 1) < 0.08
      ? 'Maximum buffer capacity (ratio ≈ 1, pH = pKa).'
      : inOptimalWindow
        ? 'Within effective JEE buffer range (0.1 ≤ [Salt]/[Acid] ≤ 10).'
        : 'Outside optimal 10:1 buffer window — capacity drops sharply.';

  return { pH, pOH, ratioSaltToAcid: ratio, bufferCapacityNote };
}

export interface NernstResult {
  eCellV: number;
  deltaGStdKj: number;
  deltaGKj: number;
  log10Kc: number;
  spontaneous: boolean;
  verdict: string;
}

const FARADAY_C_PER_MOL = 96485;
const R_GAS_J_MOL_K = 8.314462618;

/**
 * Nernst Equation at arbitrary temperature T (K):
 * E_cell = E°_cell - (2.302585 * R * T / (n * F)) * log10(Q)
 */
export function calculateNernstCell(
  eStdV: number,
  electronsN: number,
  reactionQuotientQ: number,
  temperatureK: number = 298.15,
): NernstResult {
  const n = Math.max(1, Math.round(electronsN));
  const Q = Math.max(1e-18, reactionQuotientQ);
  const T = Math.max(100, temperatureK);
  const nernstFactor = (Math.LN10 * R_GAS_J_MOL_K * T) / (n * FARADAY_C_PER_MOL);
  const eCellV = eStdV - nernstFactor * Math.log10(Q);
  const deltaGStdKj = (-n * FARADAY_C_PER_MOL * eStdV) / 1000;
  const deltaGKj = (-n * FARADAY_C_PER_MOL * eCellV) / 1000;
  const log10Kc = eStdV / nernstFactor;
  const spontaneous = eCellV > 0;

  const verdict =
    Math.abs(eCellV) < 1e-4
      ? 'Cell at equilibrium (E = 0 V, Q = Kc)'
      : spontaneous
        ? 'Spontaneous galvanic reaction (E > 0, ΔG < 0)'
        : 'Non-spontaneous in forward direction (E < 0, ΔG > 0)';

  return {
    eCellV,
    deltaGStdKj,
    deltaGKj,
    log10Kc,
    spontaneous,
    verdict,
  };
}

export type ReactionOrder = 0 | 1 | 2;

export interface KineticsSummary {
  order: ReactionOrder;
  halfLife: number;
  time90Pct: number;
  time99Pct: number;
  rateUnit: string;
  curvePoints: Array<{ t: number; conc: number }>;
  jeeShortcut: string;
}

export function calculateKineticsProfile(
  order: ReactionOrder,
  initialConcM: number,
  rateConstantK: number,
): KineticsSummary {
  const a0 = Math.max(0.01, initialConcM);
  const k = Math.max(1e-5, rateConstantK);

  let halfLife: number;
  let time90Pct: number;
  let time99Pct: number;
  let rateUnit: string;
  let jeeShortcut: string;

  if (order === 0) {
    halfLife = a0 / (2 * k);
    time90Pct = (0.9 * a0) / k;
    time99Pct = (0.99 * a0) / k;
    rateUnit = 'mol L⁻¹ s⁻¹';
    jeeShortcut = 'Zero order: t₁/₂ ∝ [A]₀ and reaction completes finitely at t₁₀₀% = [A]₀ / k.';
  } else if (order === 1) {
    halfLife = Math.LN2 / k;
    time90Pct = Math.log(10) / k;
    time99Pct = Math.log(100) / k;
    rateUnit = 's⁻¹';
    jeeShortcut = 'First order JEE rule: t₁/₂ is independent of [A]₀; t₉₉.₉% ≈ 10 × t₁/₂ and t₉₉% ≈ 2 × t₉₀%.';
  } else {
    halfLife = 1 / (k * a0);
    time90Pct = 9 / (k * a0);
    time99Pct = 99 / (k * a0);
    rateUnit = 'L mol⁻¹ s⁻¹';
    jeeShortcut = 'Second order: t₁/₂ ∝ 1/[A]₀ — each successive half-life doubles in duration.';
  }

  const maxT = Math.min(order === 0 ? a0 / k : halfLife * 4.5, 1e6);
  const steps = 24;
  const curvePoints: Array<{ t: number; conc: number }> = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * maxT;
    let conc: number;
    if (order === 0) {
      conc = Math.max(0, a0 - k * t);
    } else if (order === 1) {
      conc = a0 * Math.exp(-k * t);
    } else {
      conc = a0 / (1 + k * a0 * t);
    }
    curvePoints.push({ t, conc });
  }

  return {
    order,
    halfLife,
    time90Pct,
    time99Pct,
    rateUnit,
    curvePoints,
    jeeShortcut,
  };
}

export interface BohrTransitionResult {
  radiusLowerAngstrom: number;
  radiusUpperAngstrom: number;
  energyLowerEv: number;
  energyUpperEv: number;
  deltaEEv: number;
  wavelengthNm: number;
  wavenumberCmInv: number;
  seriesName: string;
  spectralRegion: 'Ultraviolet' | 'Visible' | 'Infrared';
  maxSpectralLines: number;
}

const RYDBERG_M_INV = 1.09677583e7;

/**
 * Bohr model & Rydberg transition for hydrogen-like species (H, He+, Li2+, Be3+).
 */
export function calculateBohrTransition(
  atomicNumberZ: number,
  nLower: number,
  nUpper: number,
): BohrTransitionResult {
  const Z = Math.max(1, Math.min(10, Math.round(atomicNumberZ)));
  const n1 = Math.max(1, Math.round(Math.min(nLower, nUpper)));
  const n2 = Math.max(n1 + 1, Math.round(Math.max(nLower, nUpper)));

  const radiusLowerAngstrom = (0.529 * n1 * n1) / Z;
  const radiusUpperAngstrom = (0.529 * n2 * n2) / Z;
  const energyLowerEv = (-13.6 * Z * Z) / (n1 * n1);
  const energyUpperEv = (-13.6 * Z * Z) / (n2 * n2);
  const deltaEEv = energyUpperEv - energyLowerEv;

  const invLambdaM = RYDBERG_M_INV * Z * Z * (1 / (n1 * n1) - 1 / (n2 * n2));
  const wavelengthNm = 1e9 / invLambdaM;
  const wavenumberCmInv = invLambdaM / 100;

  const seriesMap: Record<number, string> = {
    1: 'Lyman Series',
    2: 'Balmer Series',
    3: 'Paschen Series',
    4: 'Brackett Series',
    5: 'Pfund Series',
    6: 'Humphreys Series',
  };
  const seriesName = seriesMap[n1] || `n₁ = ${n1} Series`;

  const spectralRegion: BohrTransitionResult['spectralRegion'] =
    wavelengthNm < 380 ? 'Ultraviolet' : wavelengthNm <= 750 ? 'Visible' : 'Infrared';

  const diff = n2 - n1;
  const maxSpectralLines = (diff * (diff + 1)) / 2;

  return {
    radiusLowerAngstrom,
    radiusUpperAngstrom,
    energyLowerEv,
    energyUpperEv,
    deltaEEv,
    wavelengthNm,
    wavenumberCmInv,
    seriesName,
    spectralRegion,
    maxSpectralLines,
  };
}
