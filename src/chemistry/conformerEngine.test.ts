import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHAIR_PRESETS,
  NEWMAN_PRESETS,
  computeCustomNewmanEnergy,
  computeMultiChairProgressEnergy,
  computeNewmanBoltzmann,
  evaluateMultiChairEquilibrium,
} from './conformerEngine';
import {
  FISCHER_SUBSTITUENT_PALETTE,
  STEREO_PAIR_PRESETS,
  canonicalizeLowestToBottom,
  cyclicRotateThreeGroups,
  evaluateFischerConfig,
  rotateFischer180,
  rotateFischer90CW,
  setFischerSlotSubstituent,
} from './stereoComparator';

test('Fischer 180° rotation and 3-group cyclic rotation preserve R/S, while 90° rotation inverts R/S', () => {
  const base = STEREO_PAIR_PRESETS[0].leftCenter; // D-(+)-Glyceraldehyde (R)
  const baseEval = evaluateFischerConfig(base);
  assert.equal(baseEval.rsConfig, 'R');
  assert.equal(baseEval.isChiral, true);

  const rot180 = rotateFischer180(base);
  assert.equal(evaluateFischerConfig(rot180).rsConfig, 'R');

  const cyclic = cyclicRotateThreeGroups(base, 'top');
  assert.equal(evaluateFischerConfig(cyclic).rsConfig, 'R');

  const rot90 = rotateFischer90CW(base);
  assert.equal(evaluateFischerConfig(rot90).rsConfig, 'S');
});

test('canonicalizeLowestToBottom moves priority 4 to bottom vertical dash without changing R/S', () => {
  const base = STEREO_PAIR_PRESETS[0].leftCenter;
  const origRs = evaluateFischerConfig(base).rsConfig;
  const canonical = canonicalizeLowestToBottom(base);
  const canonEval = evaluateFischerConfig(canonical);
  assert.equal(canonEval.slotByPriority[4], 'bottom');
  assert.equal(canonEval.lowestOnHorizontal, false);
  assert.equal(canonEval.rsConfig, origRs);
});

test('setFischerSlotSubstituent flags Achiral when two identical substituents are placed on a carbon', () => {
  const base = STEREO_PAIR_PRESETS[1].leftCenter; // Lactic acid
  const methyl = FISCHER_SUBSTITUENT_PALETTE.find((s) => s.id === 'ch3')!;
  const achiralCenter = setFischerSlotSubstituent(base, 'top', methyl);
  const ev = evaluateFischerConfig(achiralCenter);
  assert.equal(ev.isChiral, false);
  assert.equal(ev.effectiveConfig, 'Achiral');
  assert.equal(ev.duplicateFormula, '-CH₃');
});

test('Custom Newman engine reproduces n-Butane anti < gauche < eclipsed and Ethylene Glycol gauche H-bond preference', () => {
  const butane = NEWMAN_PRESETS.find((p) => p.id === 'butane')!;
  const eAnti = computeCustomNewmanEnergy(180, butane.front, butane.rear);
  const eGauche = computeCustomNewmanEnergy(60, butane.front, butane.rear);
  const eEclipsed = computeCustomNewmanEnergy(0, butane.front, butane.rear);
  assert.equal(eAnti.totalKjMol, 0);
  assert.ok(eGauche.totalKjMol > 3 && eGauche.totalKjMol < 4.5);
  assert.ok(eEclipsed.totalKjMol > 18);

  const bBoltz = computeNewmanBoltzmann(butane.front, butane.rear, 298.15);
  assert.equal(bBoltz.preferredConformer, 'Anti (180°)');
  assert.ok(bBoltz.antiPct > 60);

  const glycol = NEWMAN_PRESETS.find((p) => p.id === 'ethylene-glycol')!;
  const gGauche = computeCustomNewmanEnergy(60, glycol.front, glycol.rear);
  const gAnti = computeCustomNewmanEnergy(180, glycol.front, glycol.rear);
  assert.equal(gGauche.hasHBond, true);
  assert.ok(gGauche.totalKjMol < gAnti.totalKjMol, 'Ethylene glycol Gauche must be more stable than Anti');

  const gBoltz = computeNewmanBoltzmann(glycol.front, glycol.rear, 298.15);
  assert.equal(gBoltz.preferredConformer, 'Gauche (60° / 300°)');
  assert.ok(gBoltz.gaucheTotalPct > 85);
});

test('Multi-substituent Chair-Flip thermodynamics correctly models cis/trans 1,4-DiMe, t-Bu lock, and cis-1,3-Diol H-bond trap', () => {
  const cis14 = CHAIR_PRESETS.find((p) => p.id === 'cis-1-4-dm')!;
  const cis14Eq = evaluateMultiChairEquilibrium(cis14.ring, 298.15);
  assert.equal(cis14Eq.deltaGKjMol, 0);
  assert.equal(cis14Eq.chair1Pct, 50);
  assert.equal(cis14Eq.chair2Pct, 50);

  const trans14 = CHAIR_PRESETS.find((p) => p.id === 'trans-1-4-dm')!;
  const trans14Eq = evaluateMultiChairEquilibrium(trans14.ring, 298.15);
  assert.equal(trans14Eq.favoredChair, 'Chair 2');
  assert.ok(trans14Eq.chair2Pct > 99);

  const tBu = CHAIR_PRESETS.find((p) => p.id === 'tbu')!;
  const tBuEq = evaluateMultiChairEquilibrium(tBu.ring, 298.15);
  assert.equal(tBuEq.isLocked, true);
  assert.ok(tBuEq.chair2Pct >= 99.9);

  const cis13Diol = CHAIR_PRESETS.find((p) => p.id === 'cis-1-3-diol')!;
  const diolEq = evaluateMultiChairEquilibrium(cis13Diol.ring, 298.15);
  assert.equal(diolEq.hasDiaxialHBondChair1, true);
  assert.equal(diolEq.favoredChair, 'Chair 1', 'cis-1,3-Cyclohexanediol prefers diaxial Chair 1 due to H-bonding');

  const boatState = computeMultiChairProgressEnergy(50, trans14.ring);
  const c2State = computeMultiChairProgressEnergy(100, trans14.ring);
  assert.ok(boatState.energyKjMol > c2State.energyKjMol);
});
