import test from 'node:test';
import assert from 'node:assert/strict';
import { generateLocalIsomersForMolecule } from './localIsomerGenerator';
import { CIS_2_BUTENE, LACTIC_ACID_R } from './presets';
import type { Molecule3D } from '../types/chemistry';

test('generateLocalIsomersForMolecule generates 6 authentic C7H14 3D isomers with exact formula C7H14', () => {
  const customC7H14: Molecule3D = {
    id: 'custom-c7h14',
    iupacName: 'Custom Structure',
    commonName: 'Custom Structure',
    formula: 'C7H14',
    molecularWeight: 98.19,
    atoms: [],
    bonds: [],
    opticalActivityHint: 'Achiral',
    source: 'BUILDER',
  };

  const isomers = generateLocalIsomersForMolecule(customC7H14, 'C7H14');
  assert.equal(isomers.length, 6);
  for (const iso of isomers) {
    assert.equal(iso.molecule.formula, 'C7H14', `${iso.iupacName} should have exact formula C7H14`);
    assert.ok(iso.molecule.atoms.length === 21, `${iso.iupacName} should have 7C + 14H = 21 atoms`);
    assert.ok(iso.molecule.bonds.length >= 20, `${iso.iupacName} should have valid covalent bonds`);
  }
  const names = isomers.map((i) => i.iupacName);
  assert.ok(names.includes('Hept-1-ene'));
  assert.ok(names.includes('(E)-Hept-2-ene'));
  assert.ok(names.includes('(Z)-Hept-2-ene'));
  assert.ok(names.includes('Cycloheptane'));
  assert.ok(names.includes('Methylcyclohexane'));
});

test('generateLocalIsomersForMolecule generates mirror enantiomer for chiral Lactic Acid', () => {
  const isomers = generateLocalIsomersForMolecule(LACTIC_ACID_R);
  assert.ok(isomers.length >= 1);
  assert.equal(isomers[0].category, 'Enantiomer');
  assert.equal(isomers[0].molecule.formula, 'C3H6O3');
});

test('generateLocalIsomersForMolecule generates E/Z geometric isomer and ring-chain isomers for cis-2-Butene (C4H8)', () => {
  const isomers = generateLocalIsomersForMolecule(CIS_2_BUTENE);
  assert.ok(isomers.length >= 4);
  assert.ok(isomers.some((i) => i.category === 'E/Z Geometric'));
  assert.ok(isomers.some((i) => i.iupacName === 'Cyclobutane'));
  for (const iso of isomers) {
    assert.equal(iso.molecule.formula, 'C4H8');
  }
});

test('generateLocalIsomersForMolecule generates alcohol and ether functional isomers for C4H10O', () => {
  const placeholder: Molecule3D = {
    id: 'test-c4h10o',
    iupacName: 'Butan-1-ol',
    commonName: 'Butanol',
    formula: 'C4H10O',
    molecularWeight: 74.12,
    atoms: [],
    bonds: [],
    opticalActivityHint: 'Achiral',
    source: 'BUILDER',
  };
  const isomers = generateLocalIsomersForMolecule(placeholder, 'C4H10O');
  assert.ok(isomers.length >= 3);
  for (const iso of isomers) {
    assert.equal(iso.molecule.formula, 'C4H10O');
  }
  assert.ok(isomers.some((i) => i.category === 'Functional Isomer'));
});
