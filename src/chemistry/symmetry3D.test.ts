import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeMoleculeSymmetry3D } from './symmetry3D';
import { analyzeLocalStereochemistry } from './engine';
import {
  ADAMANTANE,
  BENZENE,
  CIS_2_BUTENE,
  CUBANE,
  CYCLOHEXANE_CHAIR,
  D_TARTARIC_ACID,
  DECALIN_TRANS,
  DIMETHYLALLENE,
  LACTIC_ACID_R,
  LACTIC_ACID_S,
  MESO_TARTARIC_ACID,
  NAPHTHALENE,
  SPIROPENTANE,
  TETRAFLUOROCOT_S4,
  TRANS_2_BUTENE,
} from './presets';

function withAnnotatedStereo(mol: typeof MESO_TARTARIC_ACID) {
  const { annotatedAtoms } = analyzeLocalStereochemistry(mol.atoms, mol.bonds);
  return { ...mol, atoms: annotatedAtoms };
}

test('Chiral molecules have NO POS, NO COS, NO AOS and classify as Chiral', () => {
  for (const chiralMol of [LACTIC_ACID_R, LACTIC_ACID_S, D_TARTARIC_ACID, DIMETHYLALLENE]) {
    const rep = analyzeMoleculeSymmetry3D(withAnnotatedStereo(chiralMol));
    assert.equal(rep.hasPos, false, `${chiralMol.id} should not have POS`);
    assert.equal(rep.hasCos, false, `${chiralMol.id} should not have COS`);
    assert.equal(rep.hasAos, false, `${chiralMol.id} should not have AOS`);
    assert.equal(rep.isChiral, true, `${chiralMol.id} should be chiral`);
    assert.equal(rep.classification, 'Chiral (Optically Active)');
  }
  // 1,3-Dimethylallene should still report a proper C2 axis even though it is chiral
  const allene = analyzeMoleculeSymmetry3D(DIMETHYLALLENE);
  assert.ok(allene.properAxes.some((ax) => ax.order === 2));
});

test('meso-Tartaric acid detects internal POS (sigma), NO COS, and Achiral (Meso)', () => {
  const rep = analyzeMoleculeSymmetry3D(withAnnotatedStereo(MESO_TARTARIC_ACID));
  assert.equal(rep.hasPos, true);
  assert.equal(rep.hasCos, false);
  assert.equal(rep.hasAos, false);
  assert.equal(rep.isChiral, false);
  assert.equal(rep.classification, 'Achiral (Meso)');
});

test('Naphthalene, Benzene, trans-2-Butene, trans-Decalin detect COS (i) and POS', () => {
  for (const mol of [NAPHTHALENE, BENZENE, TRANS_2_BUTENE, DECALIN_TRANS, CYCLOHEXANE_CHAIR]) {
    const rep = analyzeMoleculeSymmetry3D(mol);
    assert.equal(rep.hasCos, true, `${mol.id} should have COS (i)`);
    assert.equal(rep.hasPos, true, `${mol.id} should have POS (σ)`);
    assert.equal(rep.isChiral, false);
    assert.ok(rep.cosCenter !== null);
  }

  const cisButene = analyzeMoleculeSymmetry3D(CIS_2_BUTENE);
  assert.equal(cisButene.hasPos, true);
  assert.equal(cisButene.hasCos, false);
  assert.equal(cisButene.isChiral, false);
});

test('Spiropentane, Adamantane, Cubane, and Cyclohexane Chair detect AOS (S4 / S6)', () => {
  const spiro = analyzeMoleculeSymmetry3D(SPIROPENTANE);
  assert.equal(spiro.hasPos, true);
  assert.equal(spiro.hasCos, false);
  assert.equal(spiro.hasAos, true);
  assert.ok(spiro.aosAxes.some((a) => a.order === 4));
  assert.equal(spiro.isChiral, false);

  const adam = analyzeMoleculeSymmetry3D(ADAMANTANE);
  assert.equal(adam.hasPos, true);
  assert.equal(adam.hasCos, false);
  assert.equal(adam.hasAos, true);
  assert.ok(adam.aosAxes.some((a) => a.order === 4));

  const cubane = analyzeMoleculeSymmetry3D(CUBANE);
  assert.equal(cubane.hasPos, true);
  assert.equal(cubane.hasCos, true);
  assert.equal(cubane.hasAos, true);

  const chair = analyzeMoleculeSymmetry3D(CYCLOHEXANE_CHAIR);
  assert.equal(chair.hasAos, true);
  assert.ok(chair.aosAxes.some((a) => a.order === 6));
});

test('1,3,5,7-Tetrafluorocyclooctatetraene has NO POS, NO COS, ONLY S4 AOS -> Achiral', () => {
  const s4Rep = analyzeMoleculeSymmetry3D(TETRAFLUOROCOT_S4);
  assert.equal(s4Rep.hasPos, false, 'Pure S4 molecule must have NO POS');
  assert.equal(s4Rep.hasCos, false, 'Pure S4 molecule must have NO COS');
  assert.equal(s4Rep.hasAos, true, 'Pure S4 molecule must have S4 AOS');
  assert.ok(s4Rep.aosAxes.some((a) => a.order === 4));
  assert.equal(s4Rep.isChiral, false, 'Must be achiral due to S4 AOS');
  assert.equal(s4Rep.classification, 'Achiral');
});
