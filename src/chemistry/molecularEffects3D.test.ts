import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeMolecularEffects3D } from './molecularEffects3D';
import {
  ACETYLACETONE_ENOL,
  CIS_2_BUTENE,
  CISPLATIN,
  CYCLOHEXANE_BOAT,
  DIBORANE,
  ETHYLENE_GLYCOL_GAUCHE,
  NH3_BF3_ADDUCT,
  O_NITROPHENOL,
} from './presets';

test('o-Nitrophenol detects both 6-membered intramolecular chelate H-bond and N→O coordinate bond', () => {
  const report = analyzeMolecularEffects3D(O_NITROPHENOL);
  assert.ok(report.hydrogenBonds.length >= 1, 'Expected intramolecular H-bond');
  assert.equal(report.hydrogenBonds[0].isChelateRing, true);
  assert.ok(
    report.coordinateBonds.some((c) => c.label === 'N→O'),
    'Expected N→O nitro coordinate bond',
  );
  assert.ok(
    report.exceptions.some((e) => e.category === 'H-Bonding' && e.isException),
    'Expected JEE H-bonding exception insight',
  );
});

test('NH3->BF3 Lewis adduct detects N→B coordinate bond and JEE exception', () => {
  const report = analyzeMolecularEffects3D(NH3_BF3_ADDUCT);
  assert.equal(report.coordinateBonds.length, 1);
  assert.equal(report.coordinateBonds[0].label, 'N→B');
  assert.ok(report.exceptions.some((e) => e.category === 'Coordinate Bond' && e.isException));
});

test('Cisplatin detects 4 ligand→Pt square-planar dsp² coordinate bonds', () => {
  const report = analyzeMolecularEffects3D(CISPLATIN);
  assert.equal(report.coordinateBonds.length, 4);
  assert.ok(report.coordinateBonds.every((c) => c.label.endsWith('→Pt')));
  assert.ok(
    report.exceptions.some(
      (e) => e.category === 'Coordinate Bond' && e.title.includes('dsp²'),
    ),
  );
});

test('Diborane (B2H6) detects two 3c-2e banana bridging bonds', () => {
  const report = analyzeMolecularEffects3D(DIBORANE);
  assert.equal(report.bananaBonds.length, 2);
  assert.ok(report.exceptions.some((e) => e.category === '3c-2e Banana Bond' && e.isException));
});

test('Ethylene glycol Gauche and Acetylacetone Enol detect stabilizing intramolecular H-bonds', () => {
  const egReport = analyzeMolecularEffects3D(ETHYLENE_GLYCOL_GAUCHE);
  assert.ok(egReport.hydrogenBonds.length >= 1);
  assert.ok(egReport.exceptions.some((e) => e.summary.includes('Gauche')));

  const acacReport = analyzeMolecularEffects3D(ACETYLACETONE_ENOL);
  assert.ok(acacReport.hydrogenBonds.length >= 1);
  assert.equal(acacReport.hydrogenBonds[0].isChelateRing, true);
  assert.ok(acacReport.exceptions.some((e) => e.summary.includes('Enol')));
});

test('Cyclohexane Boat and cis-2-Butene flag non-bonded steric clashes', () => {
  const boatReport = analyzeMolecularEffects3D(CYCLOHEXANE_BOAT);
  assert.ok(boatReport.stericClashes.length >= 1, 'Expected boat flagpole steric clash');

  const cisReport = analyzeMolecularEffects3D(CIS_2_BUTENE);
  assert.ok(cisReport.stericClashes.length >= 1, 'Expected cis-2-butene methyl steric clash');
});
