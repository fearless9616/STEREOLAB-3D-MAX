import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateBohrTransition,
  calculateBufferPh,
  calculateKineticsProfile,
  calculateNernstCell,
  calculateWeakAcidPh,
} from './physicalChem';
import { findDistinguishingTests } from './organicLabTests';

test('calculateWeakAcidPh matches acetic acid pH and flags quadratic regime when dilute', () => {
  // 0.1 M CH3COOH (pKa = 4.76) => pH ≈ 2.88, alpha ≈ 1.3% (Ostwald valid)
  const normal = calculateWeakAcidPh(0.1, 4.76);
  assert.ok(Math.abs(normal.pH - 2.88) < 0.03, `Expected ~2.88, got ${normal.pH}`);
  assert.equal(normal.usedExactQuadratic, false);

  // 0.001 M weak acid with pKa = 3 => alpha = 61.8% (must use exact quadratic)
  const dilute = calculateWeakAcidPh(0.001, 3.0);
  assert.equal(dilute.usedExactQuadratic, true);
  assert.ok(dilute.degreeOfDissociation > 0.5 && dilute.degreeOfDissociation < 0.7);
});

test('calculateBufferPh obeys Henderson-Hasselbalch for acidic and basic buffers', () => {
  const equimolar = calculateBufferPh('acidic', 4.76, 0.2, 0.2);
  assert.ok(Math.abs(equimolar.pH - 4.76) < 0.001);
  assert.match(equimolar.bufferCapacityNote, /Maximum buffer capacity/i);

  const basicBuf = calculateBufferPh('basic', 4.75, 0.1, 0.1);
  assert.ok(Math.abs(basicBuf.pH - 9.25) < 0.001);
});

test('calculateNernstCell computes Daniell cell E_cell, ΔG° and log Kc accurately', () => {
  // Daniell cell: E° = 1.10 V, n = 2, Q = 1 at 298.15 K
  const std = calculateNernstCell(1.1, 2, 1, 298.15);
  assert.ok(Math.abs(std.eCellV - 1.1) < 1e-4);
  assert.ok(Math.abs(std.deltaGStdKj - -212.267) < 0.2);
  assert.ok(Math.abs(std.log10Kc - 37.19) < 0.2);
  assert.equal(std.spontaneous, true);

  // Q = 100 reduces E_cell by 0.05916 V for n=2
  const shifted = calculateNernstCell(1.1, 2, 100, 298.15);
  assert.ok(Math.abs(shifted.eCellV - 1.0408) < 0.002);
});

test('calculateKineticsProfile obeys 0th, 1st, and 2nd order half-life and JEE t99/t90 rules', () => {
  const first = calculateKineticsProfile(1, 2.0, 0.693147);
  assert.ok(Math.abs(first.halfLife - 1.0) < 0.005);
  assert.ok(Math.abs(first.time99Pct / first.time90Pct - 2.0) < 0.001);
  assert.equal(first.curvePoints.length, 25);

  const zero = calculateKineticsProfile(0, 4.0, 0.5);
  assert.equal(zero.halfLife, 4.0);

  const second = calculateKineticsProfile(2, 2.0, 0.5);
  assert.equal(second.halfLife, 1.0);
});

test('calculateBohrTransition computes H-alpha Balmer line (n=3 -> n=2) accurately', () => {
  const hAlpha = calculateBohrTransition(1, 2, 3);
  assert.equal(hAlpha.seriesName, 'Balmer Series');
  assert.equal(hAlpha.spectralRegion, 'Visible');
  assert.ok(Math.abs(hAlpha.wavelengthNm - 656.5) < 1.0);
  assert.ok(Math.abs(hAlpha.deltaEEv - 1.889) < 0.02);
  assert.equal(hAlpha.maxSpectralLines, 1);

  const lyman4 = calculateBohrTransition(1, 1, 4);
  assert.equal(lyman4.seriesName, 'Lyman Series');
  assert.equal(lyman4.spectralRegion, 'Ultraviolet');
  assert.equal(lyman4.maxSpectralLines, 6);
});

test('findDistinguishingTests identifies classic JEE organic differentiation pairs', () => {
  // Aliphatic vs Aromatic aldehyde => Fehling's and Iodoform distinguish them cleanly
  const aldPair = findDistinguishingTests('aliphatic-aldehyde', 'aromatic-aldehyde');
  const aldTestIds = aldPair.map((r) => r.test.id);
  assert.ok(aldTestIds.includes('fehling'));
  assert.ok(aldTestIds.includes('iodoform'));

  // Phenol vs Carboxylic Acid => NaHCO3 (acid +) and Neutral FeCl3 (phenol +)
  const phenolAcid = findDistinguishingTests('phenol', 'carboxylic-acid');
  const ids = phenolAcid.map((r) => r.test.id);
  assert.ok(ids.includes('nahco3'));
  assert.ok(ids.includes('fecl3'));

  // Same class returns empty
  assert.equal(findDistinguishingTests('phenol', 'phenol').length, 0);
});
