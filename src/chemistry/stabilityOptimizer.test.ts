import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeMostStableStructure,
  estimateMolecularStrainKjMol,
  relaxMolecule3DGeometry,
} from './stabilityOptimizer';
import {
  ACETONE_ENOL,
  ACETYLACETONE_KETO,
  CIS_2_BUTENE,
  CYCLOHEXANE_BOAT,
  ETHYLENE_GLYCOL_ANTI,
  METHANE_CORE,
  O_NITROPHENOL,
  STABLE_STRUCTURE_CATALOG,
} from './presets';

test('computeMostStableStructure converts cis-2-butene to trans-2-butene', () => {
  const res = computeMostStableStructure(CIS_2_BUTENE, STABLE_STRUCTURE_CATALOG);
  assert.equal(res.changed, true);
  assert.equal(res.optimizedMolecule.id, 'trans-2-butene');
  assert.ok(res.energyGainKjMol < 0);
});

test('computeMostStableStructure relaxes Cyclohexane Boat to Chair', () => {
  const res = computeMostStableStructure(CYCLOHEXANE_BOAT, STABLE_STRUCTURE_CATALOG);
  assert.equal(res.changed, true);
  assert.equal(res.optimizedMolecule.id, 'cyclohexane-chair');
  assert.equal(res.energyGainKjMol, -30);
});

test('computeMostStableStructure applies JEE tautomer & Gauche H-bond exceptions', () => {
  const acetoneRes = computeMostStableStructure(ACETONE_ENOL, STABLE_STRUCTURE_CATALOG);
  assert.equal(acetoneRes.changed, true);
  assert.equal(acetoneRes.optimizedMolecule.id, 'acetone-keto');
  assert.equal(acetoneRes.isJeeException, false);

  const acacRes = computeMostStableStructure(ACETYLACETONE_KETO, STABLE_STRUCTURE_CATALOG);
  assert.equal(acacRes.changed, true);
  assert.equal(acacRes.optimizedMolecule.id, 'acetylacetone-enol');
  assert.equal(acacRes.isJeeException, true);

  const egRes = computeMostStableStructure(ETHYLENE_GLYCOL_ANTI, STABLE_STRUCTURE_CATALOG);
  assert.equal(egRes.changed, true);
  assert.equal(egRes.optimizedMolecule.id, 'ethylene-glycol-gauche');
  assert.equal(egRes.isJeeException, true);
});

test('computeMostStableStructure recognizes already-optimal JEE chelate structure', () => {
  const res = computeMostStableStructure(O_NITROPHENOL, STABLE_STRUCTURE_CATALOG);
  assert.equal(res.changed, false);
  assert.equal(res.isJeeException, true);
});

test('relaxMolecule3DGeometry strictly reduces steric and bond-stretch strain on distorted custom molecules', () => {
  const distorted = {
    ...METHANE_CORE,
    id: 'custom-distorted-methane',
    atoms: METHANE_CORE.atoms.map((a, idx) =>
      idx === 1
        ? { ...a, x: a.x * 1.9, y: a.y * 1.9, z: a.z * 1.9 }
        : idx === 2
          ? { ...a, x: a.x * 0.45, y: a.y * 0.45, z: a.z * 0.45 }
          : { ...a },
    ),
  };

  const before = estimateMolecularStrainKjMol(distorted.atoms, distorted.bonds);
  const relaxedAtoms = relaxMolecule3DGeometry(distorted.atoms, distorted.bonds, 54);
  const after = estimateMolecularStrainKjMol(relaxedAtoms, distorted.bonds);
  assert.ok(after < before, `Expected strain to drop (${before} -> ${after})`);

  const res = computeMostStableStructure(distorted, STABLE_STRUCTURE_CATALOG);
  assert.equal(res.changed, true);
  assert.ok(res.energyGainKjMol < 0);
});
