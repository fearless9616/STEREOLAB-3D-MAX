import test from 'node:test';
import assert from 'node:assert/strict';
import {
  attachBuilderPiece,
  deleteAtomFromMolecule,
  measureAngle,
  measureDistance,
} from './engine';
import {
  bondAngleConstraintId,
  bondLengthConstraintId,
  listMoleculeAngleCandidates,
  removeGeometryConstraint,
  toggleGeometryConstraintLock,
  upsertBondAngleConstraint,
  upsertBondLengthConstraint,
} from './geometryConstraints';
import { METHANE_CORE, STABLE_STRUCTURE_CATALOG, CIS_2_BUTENE } from './presets';
import { computeMostStableStructure, relaxMolecule3DGeometry } from './stabilityOptimizer';

test('upsertBondLengthConstraint updates 3D bond distance accurately while preserving downstream branch', () => {
  // Build ethanol-like molecule: CH3-OH from methane core
  const withOh = attachBuilderPiece(METHANE_CORE, 0, 'OH', 1, 'NONE');
  const oxygen = withOh.atoms.find((a) => a.element === 'O');
  const carbon = withOh.atoms.find((a) => a.element === 'C');
  assert.ok(oxygen && carbon);
  const ohBond = withOh.bonds.find(
    (b) =>
      (b.fromId === oxygen.id || b.toId === oxygen.id) &&
      withOh.atoms.find((a) => a.id === (b.fromId === oxygen.id ? b.toId : b.fromId))?.element === 'H',
  );
  assert.ok(ohBond);
  const oHId = ohBond.fromId === oxygen.id ? ohBond.toId : ohBond.fromId;
  const oHBefore = measureDistance(
    oxygen,
    withOh.atoms.find((a) => a.id === oHId)!,
  );

  // Lock C-O bond length to 1.85 Å
  const updated = upsertBondLengthConstraint(withOh, carbon.id, oxygen.id, 1.85, true);
  const uC = updated.atoms.find((a) => a.id === carbon.id)!;
  const uO = updated.atoms.find((a) => a.id === oxygen.id)!;
  const uOH = updated.atoms.find((a) => a.id === oHId)!;

  assert.ok(Math.abs(measureDistance(uC, uO) - 1.85) < 0.005);
  // Downstream O-H bond length should remain intact
  assert.ok(Math.abs(measureDistance(uO, uOH) - oHBefore) < 0.005);
  assert.equal(updated.constraints?.bondLengths.length, 1);
  assert.equal(updated.constraints?.bondLengths[0].locked, true);
});

test('upsertBondAngleConstraint rotates arm to exact target angle while preserving bond lengths', () => {
  const candidates = listMoleculeAngleCandidates(METHANE_CORE.atoms, METHANE_CORE.bonds, 0);
  assert.ok(candidates.length >= 1);
  const target = candidates[0];

  const aBefore = METHANE_CORE.atoms.find((a) => a.id === target.atomAId)!;
  const vBefore = METHANE_CORE.atoms.find((a) => a.id === target.vertexId)!;
  const cBefore = METHANE_CORE.atoms.find((a) => a.id === target.atomCId)!;
  const lenVA = measureDistance(vBefore, aBefore);
  const lenVC = measureDistance(vBefore, cBefore);

  // Lock H-C-H angle to 125.0 deg
  const updated = upsertBondAngleConstraint(
    METHANE_CORE,
    target.atomAId,
    target.vertexId,
    target.atomCId,
    125.0,
    true,
  );
  const aAfter = updated.atoms.find((a) => a.id === target.atomAId)!;
  const vAfter = updated.atoms.find((a) => a.id === target.vertexId)!;
  const cAfter = updated.atoms.find((a) => a.id === target.atomCId)!;

  assert.ok(Math.abs(measureAngle(aAfter, vAfter, cAfter) - 125.0) < 0.3);
  assert.ok(Math.abs(measureDistance(vAfter, aAfter) - lenVA) < 0.005);
  assert.ok(Math.abs(measureDistance(vAfter, cAfter) - lenVC) < 0.005);
});

test('toggleGeometryConstraintLock, removeGeometryConstraint, and deleteAtomFromMolecule manage constraints cleanly', () => {
  let mol = upsertBondLengthConstraint(METHANE_CORE, 0, 1, 1.45, true);
  const lenId = bondLengthConstraintId(0, 1);
  assert.equal(mol.constraints?.bondLengths[0].locked, true);

  mol = toggleGeometryConstraintLock(mol, 'length', lenId);
  assert.equal(mol.constraints?.bondLengths[0].locked, false);

  mol = toggleGeometryConstraintLock(mol, 'length', lenId);
  assert.equal(mol.constraints?.bondLengths[0].locked, true);

  // Deleting atom 1 removes its constraint automatically
  const afterDelete = deleteAtomFromMolecule(mol, 1);
  assert.equal(afterDelete.constraints, undefined);

  // Removing angle constraint explicitly cleans empty constraints object
  const cands = listMoleculeAngleCandidates(METHANE_CORE.atoms, METHANE_CORE.bonds, 0);
  const angMol = upsertBondAngleConstraint(
    METHANE_CORE,
    cands[0].atomAId,
    cands[0].vertexId,
    cands[0].atomCId,
    120,
    true,
  );
  const angId = bondAngleConstraintId(cands[0].atomAId, cands[0].vertexId, cands[0].atomCId);
  const removed = removeGeometryConstraint(angMol, 'angle', angId);
  assert.equal(removed.constraints, undefined);
});

test('relaxMolecule3DGeometry and computeMostStableStructure hold locked bond length & angle rigid', () => {
  // Add CH3 onto methane -> ethane-like molecule, lock C-C bond to 1.82 Å and H-C-C angle to 120°
  const base = attachBuilderPiece(METHANE_CORE, 1, 'CH3', 1, 'NONE');
  const carbons = base.atoms.filter((a) => a.element === 'C');
  assert.equal(carbons.length, 2);
  const [c1, c2] = carbons;

  // Find an H attached to c1
  const hOnC1 = base.bonds
    .map((b) => (b.fromId === c1.id ? b.toId : b.toId === c1.id ? b.fromId : null))
    .find((id): id is number => id !== null && base.atoms.find((a) => a.id === id)?.element === 'H');
  assert.ok(typeof hOnC1 === 'number');

  let constrained = upsertBondLengthConstraint(base, c1.id, c2.id, 1.82, true);
  constrained = upsertBondAngleConstraint(constrained, hOnC1, c1.id, c2.id, 120.0, true);

  // Perturb an unconstrained atom slightly so MM relaxation actually runs
  const perturbedAtoms = constrained.atoms.map((a) =>
    a.id !== c1.id && a.id !== c2.id && a.id !== hOnC1
      ? { ...a, x: a.x + 0.35, y: a.y - 0.25 }
      : a,
  );
  const relaxed = relaxMolecule3DGeometry(perturbedAtoms, constrained.bonds, 54, constrained.constraints);
  const rC1 = relaxed.find((a) => a.id === c1.id)!;
  const rC2 = relaxed.find((a) => a.id === c2.id)!;
  const rH = relaxed.find((a) => a.id === hOnC1)!;

  assert.ok(Math.abs(measureDistance(rC1, rC2) - 1.82) < 0.005);
  assert.ok(Math.abs(measureAngle(rH, rC1, rC2) - 120.0) < 0.35);

  // Even on a curated preset like cis-2-butene, locking a bond skips full preset replacement and honors constraints
  const lockedCis = upsertBondLengthConstraint(CIS_2_BUTENE, 0, 1, 1.5, true);
  const stable = computeMostStableStructure(lockedCis, STABLE_STRUCTURE_CATALOG);
  const sA = stable.optimizedMolecule.atoms.find((a) => a.id === 0)!;
  const sB = stable.optimizedMolecule.atoms.find((a) => a.id === 1)!;
  assert.ok(Math.abs(measureDistance(sA, sB) - 1.5) < 0.005);
  assert.equal(stable.optimizedMolecule.constraints?.bondLengths.length, 1);
});
