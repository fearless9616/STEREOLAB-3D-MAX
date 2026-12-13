/**
 * Pure, unit-tested JEE Physical Chemistry calculators for:
 * 1. Ideal Gas vs van der Waals Real Gas (P, Z compressibility factor)
 * 2. Colligative Properties & van 't Hoff Factor (ΔTb, ΔTf, π, dissociation/association i)
 */

export const R_LITRE_ATM = 0.082057; // L·atm·mol⁻¹·K⁻¹

export interface GasComparisonResult {
  idealPressureAtm: number;
  realPressureAtm: number;
  compressibilityZ: number;
  regime: 'Attractive Dominant (Z < 1)' | 'Repulsive Dominant (Z > 1)' | 'Near-Ideal (Z ≈ 1)';
  boyleTempK: number | null;
}

export function calculateGasComparison(params: {
  moles: number;
  tempK: number;
  volumeL: number;
  a: number; // L²·atm·mol⁻²
  b: number; // L·mol⁻¹
}): GasComparisonResult {
  const n = Math.max(0.01, params.moles);
  const T = Math.max(10, params.tempK);
  const V = Math.max(n * Math.max(params.b, 0) + 0.05, params.volumeL);
  const a = Math.max(0, params.a);
  const b = Math.max(0, params.b);

  const idealPressureAtm = (n * R_LITRE_ATM * T) / V;
  const realPressureAtm = Math.max(
    0,
    (n * R_LITRE_ATM * T) / (V - n * b) - (a * n * n) / (V * V),
  );
  const compressibilityZ = idealPressureAtm > 0 ? realPressureAtm / idealPressureAtm : 1;

  let regime: GasComparisonResult['regime'] = 'Near-Ideal (Z ≈ 1)';
  if (compressibilityZ < 0.985) regime = 'Attractive Dominant (Z < 1)';
  else if (compressibilityZ > 1.015) regime = 'Repulsive Dominant (Z > 1)';

  const boyleTempK = b > 0 && a > 0 ? a / (R_LITRE_ATM * b) : null;

  return {
    idealPressureAtm: Number(idealPressureAtm.toFixed(3)),
    realPressureAtm: Number(realPressureAtm.toFixed(3)),
    compressibilityZ: Number(compressibilityZ.toFixed(4)),
    regime,
    boyleTempK: boyleTempK !== null ? Number(boyleTempK.toFixed(1)) : null,
  };
}

export interface ColligativeResult {
  vanTHoffI: number;
  deltaTbK: number;
  boilingPointC: number;
  deltaTfK: number;
  freezingPointC: number;
  osmoticPressureAtm: number;
}

export function calculateColligativeProperties(params: {
  mode: 'dissociation' | 'association';
  particlesN: number; // ions per formula unit (dissociation) or mer-size (association, e.g. 2 for dimer)
  alpha: number; // degree of dissociation / association [0, 1]
  molalityM: number; // mol/kg
  tempK: number;
  kb?: number; // default water 0.52 K·kg·mol⁻¹
  kf?: number; // default water 1.86 K·kg·mol⁻¹
}): ColligativeResult {
  const n = Math.max(1, Math.round(params.particlesN));
  const alpha = Math.min(1, Math.max(0, params.alpha));
  const m = Math.max(0, params.molalityM);
  const T = Math.max(200, params.tempK);
  const kb = params.kb ?? 0.52;
  const kf = params.kf ?? 1.86;

  const vanTHoffI =
    params.mode === 'dissociation'
      ? 1 + (n - 1) * alpha
      : 1 - (1 - 1 / n) * alpha;

  const deltaTbK = vanTHoffI * kb * m;
  const deltaTfK = vanTHoffI * kf * m;
  // Dilute aqueous approximation M ≈ m for osmotic pressure π = i M R T
  const osmoticPressureAtm = vanTHoffI * m * R_LITRE_ATM * T;

  return {
    vanTHoffI: Number(vanTHoffI.toFixed(3)),
    deltaTbK: Number(deltaTbK.toFixed(3)),
    boilingPointC: Number((100 + deltaTbK).toFixed(3)),
    deltaTfK: Number(deltaTfK.toFixed(3)),
    freezingPointC: Number((0 - deltaTfK).toFixed(3)),
    osmoticPressureAtm: Number(osmoticPressureAtm.toFixed(2)),
  };
}
