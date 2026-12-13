import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STEREO_PAIR_PRESETS,
  compareStereoPair,
  computePolarimeterSimulation,
  evaluateFischerConfig,
  reflectFischerAcrossMirror,
  swapFischerSlots,
} from './stereoComparator';

function getPreset(id: string) {
  const found = STEREO_PAIR_PRESETS.find((p) => p.id === id);
  assert.ok(found, `Preset ${id} must exist`);
  return found;
}

test('Glyceraldehyde D-(+) evaluates as (R) and D, while L-(-) evaluates as (S) and L', () => {
  const glyc = getPreset('glyceraldehyde');
  const left = evaluateFischerConfig(glyc.leftCenter);
  const right = evaluateFischerConfig(glyc.rightCenter);

  assert.equal(left.rsConfig, 'R');
  assert.equal(left.dlConfig, 'D');
  assert.equal(left.lowestOnHorizontal, true);

  assert.equal(right.rsConfig, 'S');
  assert.equal(right.dlConfig, 'L');
});

test('L-Cysteine JEE CIP exception evaluates as L AND (R) because -CH2SH outranks -COOH', () => {
  const cys = getPreset('cysteine');
  const left = evaluateFischerConfig(cys.leftCenter);
  const right = evaluateFischerConfig(cys.rightCenter);

  assert.equal(left.dlConfig, 'L');
  assert.equal(left.rsConfig, 'R');
  assert.equal(left.prioritiesBySlot.bottom, 2); // -CH2SH is Priority 2
  assert.equal(left.prioritiesBySlot.top, 3); // -COOH is Priority 3

  assert.equal(right.dlConfig, 'D');
  assert.equal(right.rsConfig, 'S');
});

test('L-Alanine evaluates as L and (S), proving contrast with L-Cysteine (R)', () => {
  const ala = getPreset('alanine');
  const left = evaluateFischerConfig(ala.leftCenter);
  assert.equal(left.dlConfig, 'L');
  assert.equal(left.rsConfig, 'S');
});

test('One odd swap inverts R<->S and turns an enantiomeric pair into identical homomers; two swaps retain R/S', () => {
  const lactic = getPreset('lactic-acid');
  const origLeft = evaluateFischerConfig(lactic.leftCenter);
  assert.equal(origLeft.rsConfig, 'R');
  assert.equal(origLeft.dlConfig, 'D');

  // 1 odd interchange (left <-> right) inverts R -> S and D -> L
  const swappedOnce = swapFischerSlots(lactic.leftCenter, 'left', 'right');
  const evalOnce = evaluateFischerConfig(swappedOnce);
  assert.equal(evalOnce.rsConfig, 'S');
  assert.equal(evalOnce.dlConfig, 'L');

  // Comparing swappedOnce against preset.rightCenter yields Identical (Homomers)
  const rel = compareStereoPair(lactic, swappedOnce, lactic.rightCenter);
  assert.equal(rel.relationship, 'identical');
  assert.equal(rel.leftEffectiveAlpha, 3.8);
  assert.equal(rel.rightEffectiveAlpha, 3.8);

  // 2 even interchanges restore original (R) configuration (and move H to vertical dash)
  const swappedTwice = swapFischerSlots(swappedOnce, 'top', 'right');
  const evalTwice = evaluateFischerConfig(swappedTwice);
  assert.equal(evalTwice.rsConfig, 'R');
  assert.equal(evalTwice.lowestOnHorizontal, false);
});

test('Mirror reflection across vertical plane flips R <-> S cleanly', () => {
  const butanol = getPreset('2-butanol');
  const reflected = reflectFischerAcrossMirror(butanol.leftCenter);
  assert.equal(evaluateFischerConfig(butanol.leftCenter).rsConfig, 'R');
  assert.equal(evaluateFischerConfig(reflected).rsConfig, 'S');
  assert.equal(evaluateFischerConfig(butanol.leftCenter).dlConfig, 'N/A');
});

test('Tartaric Acid active vs meso classifies as meso-pair with zero meso optical rotation', () => {
  const meso = getPreset('tartaric-meso');
  const cmp = compareStereoPair(meso, meso.leftCenter, meso.rightCenter);
  assert.equal(cmp.relationship, 'meso-pair');
  assert.equal(cmp.leftEffectiveAlpha, 12.0);
  assert.equal(cmp.rightEffectiveAlpha, 0);
  assert.equal(cmp.rightOpticalSign, '(0)');
});

test('Polarimeter obeys Biot Law, racemic external compensation, %ee, and Malus Law matching', () => {
  // Pure (S)-(+)-2-Butanol ([α] = +13.5°), l = 2.0 dm, c = 0.25 g/mL => α_obs = +6.75°
  const pureRes = computePolarimeterSimulation({
    leftSpecificRotation: -13.5,
    rightSpecificRotation: 13.5,
    leftFractionPct: 0,
    pathLengthDm: 2.0,
    concentrationGPerMl: 0.25,
    analyzerAngleDeg: 6.75,
    isEnantiomericPair: true,
  });
  assert.equal(Number(pureRes.observedRotationDeg.toFixed(2)), 6.75);
  assert.equal(pureRes.enantiomericExcessPct, 100);
  assert.equal(pureRes.opticalClass, 'dextrorotatory');
  assert.equal(pureRes.isAnalyzerMatched, true);
  assert.ok(Math.abs(pureRes.analyzerIntensity - 1) < 1e-6);
  assert.ok(Math.abs(pureRes.leftHalfShadeBrightness - pureRes.rightHalfShadeBrightness) < 1e-6);

  // 50:50 Racemic mixture => α_obs = 0, %ee = 0, racemic external compensation
  const racemicRes = computePolarimeterSimulation({
    leftSpecificRotation: -13.5,
    rightSpecificRotation: 13.5,
    leftFractionPct: 50,
    pathLengthDm: 2.0,
    concentrationGPerMl: 0.25,
    analyzerAngleDeg: 25,
    isEnantiomericPair: true,
  });
  assert.equal(racemicRes.observedRotationDeg, 0);
  assert.equal(racemicRes.enantiomericExcessPct, 0);
  assert.equal(racemicRes.opticalClass, 'racemic');
  assert.equal(racemicRes.isAnalyzerMatched, false);

  // 75:25 enantiomeric mixture => %ee = 50%
  const mix75 = computePolarimeterSimulation({
    leftSpecificRotation: -12.0,
    rightSpecificRotation: 12.0,
    leftFractionPct: 75,
    pathLengthDm: 1.0,
    concentrationGPerMl: 0.5,
    analyzerAngleDeg: 0,
    isEnantiomericPair: true,
  });
  assert.equal(mix75.enantiomericExcessPct, 50);
  assert.equal(Number(mix75.mixtureSpecificRotation.toFixed(2)), -6.0);
  assert.equal(Number(mix75.observedRotationDeg.toFixed(2)), -3.0);
  assert.equal(mix75.opticalClass, 'levorotatory');
});
