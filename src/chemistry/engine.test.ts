import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeLocalStereochemistry,
  attachBuilderPiece,
  attachBuilderPieceToAtoms,
  capOpenValencesWithHydrogen,
  computeCyclohexaneChairFlip,
  computeDBE,
  computeNewmanPotentialEnergy,
  computeOpticalRotationMetrics,
  connectOrBridgeAtoms,
  deleteAtomsFromMolecule,
  determineRSFrom3D,
  flipAlkeneCisTrans,
  invertChiralityAtAtom,
  measureAngle,
  measureDistance,
  parseChemicalFormula,
  replaceElementOnAtoms,
} from './engine';
import type { Molecule3D } from '../types/chemistry';
import {
  BENZENE,
  CHLOROBUTANE_R,
  CHLOROBUTANE_S,
  CIS_2_BUTENE,
  CYCLOHEXANE_CHAIR,
  D_TARTARIC_ACID,
  ETHYNE,
  LACTIC_ACID_R,
  LACTIC_ACID_S,
  MESO_TARTARIC_ACID,
  TRANS_2_BUTENE,
} from './presets';

test('parseChemicalFormula handles nested parentheses and hydrates accurately', () => {
  const citric = parseChemicalFormula('C6H8O7');
  assert.equal(citric.counts.C, 6);
  assert.equal(citric.counts.H, 8);
  assert.equal(citric.counts.O, 7);
  assert.ok(Math.abs(citric.molarMass - 192.123) < 0.05);
  assert.equal(citric.dbe, 3);

  const calciumHydroxide = parseChemicalFormula('Ca(OH)2');
  assert.equal(calciumHydroxide.counts.Ca, 1);
  assert.equal(calciumHydroxide.counts.O, 2);
  assert.equal(calciumHydroxide.counts.H, 2);
  assert.ok(Math.abs(calciumHydroxide.molarMass - 74.092) < 0.05);

  const blueVitriol = parseChemicalFormula('CuSO4.5H2O');
  assert.equal(blueVitriol.counts.Cu, 1);
  assert.equal(blueVitriol.counts.S, 1);
  assert.equal(blueVitriol.counts.O, 9);
  assert.equal(blueVitriol.counts.H, 10);
  assert.ok(Math.abs(blueVitriol.molarMass - 249.68) < 0.1);

  const ferricSulfate = parseChemicalFormula('Fe2(SO4)3');
  assert.equal(ferricSulfate.counts.Fe, 2);
  assert.equal(ferricSulfate.counts.S, 3);
  assert.equal(ferricSulfate.counts.O, 12);
});

test('computeDBE matches standard organic compounds', () => {
  // Benzene C6H6 -> DBE = 4
  assert.equal(computeDBE({ C: 6, H: 6 }), 4);
  // Lactic acid C3H6O3 -> DBE = 1
  assert.equal(computeDBE({ C: 3, H: 6, O: 3 }), 1);
  // 2-Chlorobutane C4H9Cl -> DBE = 0
  assert.equal(computeDBE({ C: 4, H: 9, Cl: 1 }), 0);
  // Pyridine C5H5N -> DBE = 4
  assert.equal(computeDBE({ C: 5, H: 5, N: 1 }), 4);
});

test('determineRSFrom3D assigns R for clockwise and S for counterclockwise viewing down C->4', () => {
  // Viewer looking from +Z towards origin; p4 is in back (-Z)
  // p1 (12 o'clock) -> p2 (3 o'clock) -> p3 (9 o'clock) = clockwise = R
  const cfgR = determineRSFrom3D(
    { x: 0, y: 1, z: 0 },
    { x: 1, y: 0, z: 0 },
    { x: -1, y: 0, z: 0 },
    { x: 0, y: 0, z: -1 },
  );
  assert.equal(cfgR, 'R');

  // Swap p2 and p3 -> counterclockwise = S
  const cfgS = determineRSFrom3D(
    { x: 0, y: 1, z: 0 },
    { x: -1, y: 0, z: 0 },
    { x: 1, y: 0, z: 0 },
    { x: 0, y: 0, z: -1 },
  );
  assert.equal(cfgS, 'S');
});

test('chiral molecule detection and chirality inversion flips R <-> S', () => {
  // CHBrClF tetrahedral carbon at origin
  const chbrclf: Molecule3D = {
    id: 'test-chbrclf',
    iupacName: 'bromo(chloro)fluoromethane',
    commonName: 'CHBrClF',
    formula: 'CHBrClF',
    molecularWeight: 147.37,
    source: 'PRESET',
    atoms: [
      { id: 0, element: 'C', x: 0, y: 0, z: 0, hybridization: 'SP3' },
      { id: 1, element: 'Br', x: 0, y: 1.94, z: 0.2, hybridization: 'SP3' }, // priority 1
      { id: 2, element: 'Cl', x: 1.65, y: -0.6, z: 0.2, hybridization: 'SP3' }, // priority 2
      { id: 3, element: 'F', x: -1.25, y: -0.5, z: 0.2, hybridization: 'SP3' }, // priority 3
      { id: 4, element: 'H', x: 0, y: 0, z: -1.09, hybridization: 'NONE' }, // priority 4 (back)
    ],
    bonds: [
      { fromId: 0, toId: 1, order: 1, stereo: 'NONE' },
      { fromId: 0, toId: 2, order: 1, stereo: 'WEDGE' },
      { fromId: 0, toId: 3, order: 1, stereo: 'NONE' },
      { fromId: 0, toId: 4, order: 1, stereo: 'DASH' },
    ],
  };

  const initial = analyzeLocalStereochemistry(chbrclf.atoms, chbrclf.bonds);
  assert.equal(initial.summary.chiralCenters.length, 1);
  assert.equal(initial.summary.chiralCenters[0].configuration, 'R');
  assert.equal(initial.summary.opticalActivity, 'Optically Active');

  const inverted = invertChiralityAtAtom(chbrclf, 0);
  const afterInvert = analyzeLocalStereochemistry(inverted.atoms, inverted.bonds);
  assert.equal(afterInvert.summary.chiralCenters.length, 1);
  assert.equal(afterInvert.summary.chiralCenters[0].configuration, 'S');
});

test('attachBuilderPiece replaces hydrogen on saturated methane to form methanol (CH4O)', () => {
  const methane: Molecule3D = {
    id: 'ch4',
    iupacName: 'Methane',
    commonName: 'Methane',
    formula: 'CH4',
    molecularWeight: 16.04,
    source: 'BUILDER',
    atoms: [
      { id: 0, element: 'C', x: 0, y: 0, z: 0, hybridization: 'SP3' },
      { id: 1, element: 'H', x: 0.63, y: 0.63, z: 0.63, hybridization: 'NONE' },
      { id: 2, element: 'H', x: -0.63, y: -0.63, z: 0.63, hybridization: 'NONE' },
      { id: 3, element: 'H', x: -0.63, y: 0.63, z: -0.63, hybridization: 'NONE' },
      { id: 4, element: 'H', x: 0.63, y: -0.63, z: -0.63, hybridization: 'NONE' },
    ],
    bonds: [
      { fromId: 0, toId: 1, order: 1, stereo: 'NONE' },
      { fromId: 0, toId: 2, order: 1, stereo: 'NONE' },
      { fromId: 0, toId: 3, order: 1, stereo: 'NONE' },
      { fromId: 0, toId: 4, order: 1, stereo: 'NONE' },
    ],
  };

  const methanol = attachBuilderPiece(methane, 0, 'OH', 1, 'NONE');
  assert.equal(methanol.formula, 'CH4O');
  assert.equal(methanol.atoms.length, 6);
});

test('curated 3D preset geometries verify accurately for R/S, E/Z, Meso, and Hybridization', () => {
  const lacR = analyzeLocalStereochemistry(LACTIC_ACID_R.atoms, LACTIC_ACID_R.bonds).summary;
  assert.equal(lacR.formula, 'C3H6O3');
  assert.equal(lacR.chiralCenters[0]?.configuration, 'R');

  const lacS = analyzeLocalStereochemistry(LACTIC_ACID_S.atoms, LACTIC_ACID_S.bonds).summary;
  assert.equal(lacS.chiralCenters[0]?.configuration, 'S');

  const transB = analyzeLocalStereochemistry(TRANS_2_BUTENE.atoms, TRANS_2_BUTENE.bonds).summary;
  assert.equal(transB.geometricConfig, 'E');

  const cisB = analyzeLocalStereochemistry(CIS_2_BUTENE.atoms, CIS_2_BUTENE.bonds).summary;
  assert.equal(cisB.geometricConfig, 'Z');

  const meso = analyzeLocalStereochemistry(MESO_TARTARIC_ACID.atoms, MESO_TARTARIC_ACID.bonds).summary;
  assert.equal(meso.chiralCenters.length, 2);
  assert.equal(meso.opticalActivity, 'Optically Inactive (Meso)');

  const dTart = analyzeLocalStereochemistry(D_TARTARIC_ACID.atoms, D_TARTARIC_ACID.bonds).summary;
  assert.equal(dTart.opticalActivity, 'Optically Active');

  const clR = analyzeLocalStereochemistry(CHLOROBUTANE_R.atoms, CHLOROBUTANE_R.bonds).summary;
  assert.equal(clR.chiralCenters[0]?.configuration, 'R');

  const clS = analyzeLocalStereochemistry(CHLOROBUTANE_S.atoms, CHLOROBUTANE_S.bonds).summary;
  assert.equal(clS.chiralCenters[0]?.configuration, 'S');

  const benz = analyzeLocalStereochemistry(BENZENE.atoms, BENZENE.bonds).summary;
  assert.equal(benz.hybridizationCounts.SP2, 6);
  assert.equal(benz.dbe, 4);

  const eth = analyzeLocalStereochemistry(ETHYNE.atoms, ETHYNE.bonds).summary;
  assert.equal(eth.hybridizationCounts.SP, 2);
  assert.equal(eth.dbe, 2);
});

test('geometry ruler and optical rotation calculators produce exact values', () => {
  assert.equal(measureDistance({ x: 0, y: 0, z: 0 }, { x: 1.54, y: 0, z: 0 }), 1.54);
  assert.equal(
    measureAngle({ x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }),
    90,
  );

  const opt = computeOpticalRotationMetrics({
    observedRotationDeg: 6.0,
    pathLengthDm: 1,
    concentrationGPerMl: 0.2,
    pureSpecificRotationDeg: 50,
  });
  assert.equal(opt.specificRotation, 30);
  assert.equal(opt.enantiomericExcessPct, 60);
  assert.equal(opt.majorEnantiomerPct, 80);
  assert.equal(opt.minorEnantiomerPct, 20);
});

test('flipAlkeneCisTrans accurately toggles trans-2-butene (E) <-> cis-2-butene (Z)', () => {
  const flipped = flipAlkeneCisTrans(TRANS_2_BUTENE);
  const summary = analyzeLocalStereochemistry(flipped.atoms, flipped.bonds).summary;
  assert.equal(summary.geometricConfig, 'Z');

  const flippedBack = flipAlkeneCisTrans(flipped);
  const summaryBack = analyzeLocalStereochemistry(flippedBack.atoms, flippedBack.bonds).summary;
  assert.equal(summaryBack.geometricConfig, 'E');
});

test('expanded ring and branched chain puzzle pieces preserve exact formulas and valences', () => {
  const methane: Molecule3D = {
    id: 'ch4',
    iupacName: 'Methane',
    commonName: 'Methane',
    formula: 'CH4',
    molecularWeight: 16.04,
    source: 'BUILDER',
    atoms: [
      { id: 0, element: 'C', x: 0, y: 0, z: 0, hybridization: 'SP3' },
      { id: 1, element: 'H', x: 0.63, y: 0.63, z: 0.63, hybridization: 'NONE' },
      { id: 2, element: 'H', x: -0.63, y: -0.63, z: 0.63, hybridization: 'NONE' },
      { id: 3, element: 'H', x: -0.63, y: 0.63, z: -0.63, hybridization: 'NONE' },
      { id: 4, element: 'H', x: 0.63, y: -0.63, z: -0.63, hybridization: 'NONE' },
    ],
    bonds: [
      { fromId: 0, toId: 1, order: 1, stereo: 'NONE' },
      { fromId: 0, toId: 2, order: 1, stereo: 'NONE' },
      { fromId: 0, toId: 3, order: 1, stereo: 'NONE' },
      { fromId: 0, toId: 4, order: 1, stereo: 'NONE' },
    ],
  };

  const toluene = attachBuilderPiece(methane, 0, 'PHENYL', 1, 'NONE');
  assert.equal(toluene.formula, 'C7H8');

  const picoline = attachBuilderPiece(methane, 0, 'PYRIDYL', 1, 'NONE');
  assert.equal(picoline.formula, 'C6H7N');

  const neopentane = attachBuilderPiece(methane, 0, 'TBUTYL', 1, 'NONE');
  assert.equal(neopentane.formula, 'C5H12');
});

test('computeNewmanPotentialEnergy matches ethane and n-butane torsional barriers', () => {
  const ethaneStaggered = computeNewmanPotentialEnergy(60, 'ethane');
  const ethaneEclipsed = computeNewmanPotentialEnergy(0, 'ethane');
  assert.ok(ethaneStaggered.energyKjMol < 0.1);
  assert.ok(Math.abs(ethaneEclipsed.energyKjMol - 12.0) < 0.2);

  const butaneAnti = computeNewmanPotentialEnergy(180, 'butane');
  const butaneFull = computeNewmanPotentialEnergy(0, 'butane');
  assert.ok(butaneAnti.energyKjMol < 1.5);
  assert.ok(butaneFull.energyKjMol > 17);
});

test('computeCyclohexaneChairFlip reproduces canonical chair-flip energies and A-value equilibria', () => {
  // Unsubstituted cyclohexane (-H)
  const chair1H = computeCyclohexaneChairFlip(0, 'H');
  const halfChairH = computeCyclohexaneChairFlip(16, 'H');
  const twistBoatH = computeCyclohexaneChairFlip(33, 'H');
  const boatH = computeCyclohexaneChairFlip(50, 'H');
  const chair2H = computeCyclohexaneChairFlip(100, 'H');

  assert.equal(chair1H.energyKjMol, 0);
  assert.equal(chair1H.substituentPosition, 'Axial');
  assert.equal(halfChairH.energyKjMol, 45);
  assert.equal(twistBoatH.energyKjMol, 23);
  assert.equal(boatH.energyKjMol, 29);
  assert.equal(chair2H.energyKjMol, 0);
  assert.equal(chair2H.substituentPosition, 'Equatorial');
  assert.equal(chair2H.equatorialPercentAt298K, 50);

  // Methylcyclohexane (-CH3, A = 7.3 kJ/mol, ~95% equatorial at 298 K)
  const chair1Me = computeCyclohexaneChairFlip(0, 'CH3');
  const chair2Me = computeCyclohexaneChairFlip(100, 'CH3');
  assert.equal(chair1Me.energyKjMol, 7.3);
  assert.equal(chair2Me.energyKjMol, 0);
  assert.ok(chair2Me.equatorialPercentAt298K > 94 && chair2Me.equatorialPercentAt298K < 96);

  // tert-Butylcyclohexane (-tBu, A = 22.8 kJ/mol, >99.9% conformationally locked equatorial)
  const chair1Tbu = computeCyclohexaneChairFlip(0, 'tBu');
  const chair2Tbu = computeCyclohexaneChairFlip(100, 'tBu');
  assert.equal(chair1Tbu.energyKjMol, 22.8);
  assert.equal(chair2Tbu.energyKjMol, 0);
  assert.ok(chair2Tbu.equatorialPercentAt298K > 99.9);
});

test('all curated starter presets have zero false-positive valence warnings and non-negative DBE', async () => {
  const { STARTER_PRESETS } = await import('./presets');
  for (const preset of STARTER_PRESETS) {
    const { summary } = analyzeLocalStereochemistry(preset.atoms, preset.bonds);
    assert.deepEqual(
      summary.valenceWarnings,
      [],
      `Unexpected valence warning in ${preset.id}: ${summary.valenceWarnings.join('; ')}`,
    );
    assert.ok(
      summary.dbe >= 0,
      `Expected non-negative DBE for ${preset.id}, got ${summary.dbe}`,
    );
  }
});

test('valence checker still flags genuinely over-valent carbon, nitrogen, oxygen, and non-bridging hydrogen', () => {
  const badAtoms = [
    { id: 0, element: 'C', x: 0, y: 0, z: 0, hybridization: 'SP3' as const },
    { id: 1, element: 'H', x: 1, y: 0, z: 0, hybridization: 'NONE' as const },
    { id: 2, element: 'H', x: -1, y: 0, z: 0, hybridization: 'NONE' as const },
    { id: 3, element: 'H', x: 0, y: 1, z: 0, hybridization: 'NONE' as const },
    { id: 4, element: 'H', x: 0, y: -1, z: 0, hybridization: 'NONE' as const },
    { id: 5, element: 'H', x: 0, y: 0, z: 1, hybridization: 'NONE' as const },
  ];
  const badBonds = [
    { fromId: 0, toId: 1, order: 1 as const, stereo: 'NONE' as const },
    { fromId: 0, toId: 2, order: 1 as const, stereo: 'NONE' as const },
    { fromId: 0, toId: 3, order: 1 as const, stereo: 'NONE' as const },
    { fromId: 0, toId: 4, order: 1 as const, stereo: 'NONE' as const },
    { fromId: 0, toId: 5, order: 1 as const, stereo: 'NONE' as const },
  ];
  const res = analyzeLocalStereochemistry(badAtoms, badBonds);
  assert.equal(res.summary.valenceWarnings.length, 1);
  assert.match(res.summary.valenceWarnings[0], /C#0 exceeds standard valence/);
});

test('bicyclo & expanded builder pieces produce exact formulas and zero valence warnings', () => {
  const methane: Molecule3D = {
    id: 'ch4',
    iupacName: 'Methane',
    commonName: 'Methane',
    formula: 'CH4',
    molecularWeight: 16.04,
    source: 'BUILDER',
    atoms: [
      { id: 0, element: 'C', x: 0, y: 0, z: 0, hybridization: 'SP3' },
      { id: 1, element: 'H', x: 0.63, y: 0.63, z: 0.63, hybridization: 'NONE' },
      { id: 2, element: 'H', x: -0.63, y: -0.63, z: 0.63, hybridization: 'NONE' },
      { id: 3, element: 'H', x: -0.63, y: 0.63, z: -0.63, hybridization: 'NONE' },
      { id: 4, element: 'H', x: 0.63, y: -0.63, z: -0.63, hybridization: 'NONE' },
    ],
    bonds: [
      { fromId: 0, toId: 1, order: 1, stereo: 'NONE' },
      { fromId: 0, toId: 2, order: 1, stereo: 'NONE' },
      { fromId: 0, toId: 3, order: 1, stereo: 'NONE' },
      { fromId: 0, toId: 4, order: 1, stereo: 'NONE' },
    ],
  };

  const cases: Array<[string, string]> = [
    ['NORBORNYL', 'C8H14'],
    ['BICYCLO_222', 'C9H16'],
    ['BICYCLO_111', 'C6H10'],
    ['BICYCLO_110', 'C5H8'],
    ['DECALIN', 'C11H20'],
    ['HYDRINDANE', 'C10H18'],
    ['OXABICYCLO', 'C7H12O'],
    ['SPIROPENTYL', 'C6H10'],
    ['CF3', 'C2H3F3'],
    ['SO3H', 'CH4O3S'],
    ['NME2', 'C3H9N'],
    ['ALLYL', 'C4H8'],
    ['ISOBUTYL', 'C5H12'],
    ['CYCLOBUTYL', 'C5H10'],
    ['FURYL', 'C5H6O'],
  ];

  for (const [pieceId, expectedFormula] of cases) {
    const built = attachBuilderPiece(methane, 0, pieceId, 1, 'NONE');
    assert.equal(built.formula, expectedFormula, `Expected ${pieceId} -> ${expectedFormula}, got ${built.formula}`);
    const { summary } = analyzeLocalStereochemistry(built.atoms, built.bonds);
    assert.deepEqual(
      summary.valenceWarnings,
      [],
      `Unexpected valence warning for ${pieceId}: ${summary.valenceWarnings.join('; ')}`,
    );
  }
});

test('multi-atom delete, batch attach, element swap, and cap-H behave cleanly', () => {
  const methane: Molecule3D = {
    id: 'ch4',
    iupacName: 'Methane',
    commonName: 'Methane',
    formula: 'CH4',
    molecularWeight: 16.04,
    source: 'BUILDER',
    atoms: [
      { id: 0, element: 'C', x: 0, y: 0, z: 0, hybridization: 'SP3' },
      { id: 1, element: 'H', x: 0.63, y: 0.63, z: 0.63, hybridization: 'NONE' },
      { id: 2, element: 'H', x: -0.63, y: -0.63, z: 0.63, hybridization: 'NONE' },
      { id: 3, element: 'H', x: -0.63, y: 0.63, z: -0.63, hybridization: 'NONE' },
      { id: 4, element: 'H', x: 0.63, y: -0.63, z: -0.63, hybridization: 'NONE' },
    ],
    bonds: [
      { fromId: 0, toId: 1, order: 1, stereo: 'NONE' },
      { fromId: 0, toId: 2, order: 1, stereo: 'NONE' },
      { fromId: 0, toId: 3, order: 1, stereo: 'NONE' },
      { fromId: 0, toId: 4, order: 1, stereo: 'NONE' },
    ],
  };

  // Batch delete 2 hydrogens at once
  const ch2Radical = deleteAtomsFromMolecule(methane, [1, 2]);
  assert.equal(ch2Radical.atoms.length, 3);
  assert.equal(ch2Radical.bonds.length, 2);

  // Guard: deleting all atoms keeps molecule intact
  const guarded = deleteAtomsFromMolecule(methane, [0, 1, 2, 3, 4]);
  assert.equal(guarded.atoms.length, 5);

  // Cap open valences restores CH4
  const capped = capOpenValencesWithHydrogen(ch2Radical);
  assert.equal(capped.formula, 'CH4');
  assert.equal(capped.atoms.length, 5);

  // Batch replace 2 hydrogens -> Fluorine (CH2F2)
  const difluoromethane = replaceElementOnAtoms(methane, [1, 2], 'F');
  assert.equal(difluoromethane.formula, 'CH2F2');

  // Batch attach -CH3 onto 2 selected hydrogens -> Propane (C3H8)
  const propane = attachBuilderPieceToAtoms(methane, [1, 2], 'CH3', 1, 'NONE');
  assert.equal(propane.formula, 'C3H8');
});

test('connectOrBridgeAtoms turns cyclohexane into bicyclo[2.2.1]heptane and bicyclo[2.2.2]octane cleanly', () => {
  // C1 (id 0) and C4 (id 3) on CYCLOHEXANE_CHAIR
  const norbornane = connectOrBridgeAtoms(CYCLOHEXANE_CHAIR, 0, 3, 'ch2-bridge');
  assert.equal(norbornane.formula, 'C7H12');
  assert.deepEqual(
    analyzeLocalStereochemistry(norbornane.atoms, norbornane.bonds).summary.valenceWarnings,
    [],
  );

  const bicyclo222 = connectOrBridgeAtoms(CYCLOHEXANE_CHAIR, 0, 3, 'ch2ch2-bridge');
  assert.equal(bicyclo222.formula, 'C8H14');
  assert.deepEqual(
    analyzeLocalStereochemistry(bicyclo222.atoms, bicyclo222.bonds).summary.valenceWarnings,
    [],
  );

  const oxanorbornane = connectOrBridgeAtoms(CYCLOHEXANE_CHAIR, 0, 3, 'o-bridge');
  assert.equal(oxanorbornane.formula, 'C6H10O');

  // Direct C1-C4 bond fuses cyclohexane into bicyclo[2.2.0]hexane (C6H10)
  const fused = connectOrBridgeAtoms(CYCLOHEXANE_CHAIR, 0, 3, 'bond', 1);
  assert.equal(fused.formula, 'C6H10');
});

test('bicyclo benzene builder pieces and ring-fusion modes create Naphthalene, Tetralin, Indane cleanly', () => {
  const methane: Molecule3D = {
    id: 'ch4',
    iupacName: 'Methane',
    commonName: 'Methane',
    formula: 'CH4',
    molecularWeight: 16.04,
    source: 'BUILDER',
    atoms: [
      { id: 0, element: 'C', x: 0, y: 0, z: 0, hybridization: 'SP3' },
      { id: 1, element: 'H', x: 0.63, y: 0.63, z: 0.63, hybridization: 'NONE' },
      { id: 2, element: 'H', x: -0.63, y: -0.63, z: 0.63, hybridization: 'NONE' },
      { id: 3, element: 'H', x: -0.63, y: 0.63, z: -0.63, hybridization: 'NONE' },
      { id: 4, element: 'H', x: 0.63, y: -0.63, z: -0.63, hybridization: 'NONE' },
    ],
    bonds: [
      { fromId: 0, toId: 1, order: 1, stereo: 'NONE' },
      { fromId: 0, toId: 2, order: 1, stereo: 'NONE' },
      { fromId: 0, toId: 3, order: 1, stereo: 'NONE' },
      { fromId: 0, toId: 4, order: 1, stereo: 'NONE' },
    ],
  };

  const newPieceCases: Array<[string, string]> = [
    ['NAPHTHYL', 'C11H10'],
    ['BENZOCYCLOBUTENYL', 'C9H10'],
    ['INDANYL', 'C10H12'],
    ['INDOLYL', 'C9H9N'],
    ['NORBORNENYL', 'C8H12'],
    ['ADAMANTYL', 'C11H18'],
    ['BIPHENYL_GRP', 'C13H12'],
    ['THIENYL', 'C5H6S'],
  ];

  for (const [pieceId, expectedFormula] of newPieceCases) {
    const built = attachBuilderPiece(methane, 0, pieceId, 1, 'NONE');
    assert.equal(built.formula, expectedFormula, `Expected ${pieceId} -> ${expectedFormula}, got ${built.formula}`);
    const { summary } = analyzeLocalStereochemistry(built.atoms, built.bonds);
    assert.deepEqual(
      summary.valenceWarnings,
      [],
      `Unexpected valence warning for ${pieceId}: ${summary.valenceWarnings.join('; ')}`,
    );
  }

  // Fuse adjacent Benzene C0-C1 with +Benzo -> Naphthalene C10H8
  const naphthaleneFromBenzene = connectOrBridgeAtoms(BENZENE, 0, 1, 'benzo-fuse');
  assert.equal(naphthaleneFromBenzene.formula, 'C10H8');
  assert.deepEqual(
    analyzeLocalStereochemistry(naphthaleneFromBenzene.atoms, naphthaleneFromBenzene.bonds).summary.valenceWarnings,
    [],
  );

  // Fuse Benzene C0-C1 with +C4H8 -> Tetralin C10H12
  const tetralinFromBenzene = connectOrBridgeAtoms(BENZENE, 0, 1, 'ch2x4-bridge');
  assert.equal(tetralinFromBenzene.formula, 'C10H12');
  assert.deepEqual(
    analyzeLocalStereochemistry(tetralinFromBenzene.atoms, tetralinFromBenzene.bonds).summary.valenceWarnings,
    [],
  );

  // Fuse Benzene C0-C1 with +C3H6 -> Indane C9H10
  const indaneFromBenzene = connectOrBridgeAtoms(BENZENE, 0, 1, 'ch2x3-bridge');
  assert.equal(indaneFromBenzene.formula, 'C9H10');
  assert.deepEqual(
    analyzeLocalStereochemistry(indaneFromBenzene.atoms, indaneFromBenzene.bonds).summary.valenceWarnings,
    [],
  );

  // Bridge Benzene C0-C3 with +CH=CH -> 1,4-ethenobenzene (C8H6)
  const barreleneFromBenzene = connectOrBridgeAtoms(BENZENE, 0, 3, 'chch-bridge');
  assert.equal(barreleneFromBenzene.formula, 'C8H6');
  assert.deepEqual(
    analyzeLocalStereochemistry(barreleneFromBenzene.atoms, barreleneFromBenzene.bonds).summary.valenceWarnings,
    [],
  );
});
