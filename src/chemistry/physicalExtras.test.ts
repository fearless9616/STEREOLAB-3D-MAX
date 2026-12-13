import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateColligativeProperties, calculateGasComparison } from './physicalExtras';

test('calculateGasComparison matches ideal gas and computes CO2 attractive Z < 1 & Boyle temperature', () => {
  const res = calculateGasComparison({
    moles: 1,
    tempK: 300,
    volumeL: 1.0,
    a: 3.59,
    b: 0.0427,
  });
  assert.ok(Math.abs(res.idealPressureAtm - 24.617) < 0.05);
  assert.ok(res.realPressureAtm < res.idealPressureAtm, 'CO2 at 300 K, 1 L should show net attraction');
  assert.ok(res.compressibilityZ < 1);
  assert.equal(res.regime, 'Attractive Dominant (Z < 1)');
  assert.ok(res.boyleTempK !== null && Math.abs(res.boyleTempK - 1024.6) < 2);
});

test('calculateColligativeProperties obeys van t Hoff dissociation and dimerization formulas', () => {
  // K2SO4 (n = 3) with 80% dissociation => i = 1 + 2(0.8) = 2.6
  const diss = calculateColligativeProperties({
    mode: 'dissociation',
    particlesN: 3,
    alpha: 0.8,
    molalityM: 0.5,
    tempK: 300,
  });
  assert.equal(diss.vanTHoffI, 2.6);
  assert.ok(Math.abs(diss.deltaTbK - 2.6 * 0.52 * 0.5) < 0.002);
  assert.ok(Math.abs(diss.deltaTfK - 2.6 * 1.86 * 0.5) < 0.002);
  assert.ok(diss.freezingPointC < 0);

  // Benzoic acid dimerization in benzene (n = 2, alpha = 0.8) => i = 1 - 0.5(0.8) = 0.6
  const assoc = calculateColligativeProperties({
    mode: 'association',
    particlesN: 2,
    alpha: 0.8,
    molalityM: 1.0,
    tempK: 300,
    kb: 2.53,
    kf: 5.12,
  });
  assert.equal(assoc.vanTHoffI, 0.6);
  assert.ok(Math.abs(assoc.deltaTfK - 0.6 * 5.12) < 0.002);
});
