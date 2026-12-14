import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Molecule3D } from '../types/chemistry';
import { analyzeMoleculeVsepr3D } from './vsepr3D';
import { analyzeLocalStereochemistry, centerAtoms } from './engine';

function buildMol(
  id: string,
  atoms: Array<[number, string, number, number, number]>,
  bonds: Array<[number, number, 1 | 2 | 3, ('NONE' | 'WEDGE' | 'DASH')?, ('covalent' | 'coordinate')?]>,
): Molecule3D {
  const rawAtoms = atoms.map(([aid, el, x, y, z]) => ({
    id: aid,
    element: el,
    x,
    y,
    z,
    hybridization: (el === 'H' ? 'NONE' : 'SP3') as 'NONE' | 'SP3',
  }));
  const bondList = bonds.map(([fromId, toId, order, stereo, kind]) => ({
    fromId,
    toId,
    order,
    stereo: stereo ?? ('NONE' as const),
    ...(kind ? { kind } : {}),
  }));
  const centered = centerAtoms(rawAtoms);
  const { annotatedAtoms, summary } = analyzeLocalStereochemistry(centered, bondList);
  return {
    id,
    iupacName: id,
    commonName: id,
    formula: summary.formula,
    molecularWeight: summary.molecularWeight,
    atoms: annotatedAtoms,
    bonds: bondList,
    source: 'PRESET',
  };
}

describe('vsepr3D pure analyzer', () => {
  it('computes NH3 trigonal pyramidal with 1 axial lone pair and 3 LP–BP vectors', () => {
    const nh3 = buildMol(
      'nh3',
      [
        [0, 'N', 0, 0.25, 0],
        [1, 'H', 0.94, -0.13, 0],
        [2, 'H', -0.47, -0.13, 0.81],
        [3, 'H', -0.47, -0.13, -0.81],
      ],
      [
        [0, 1, 1],
        [0, 2, 1],
        [0, 3, 1],
      ],
    );

    const report = analyzeMoleculeVsepr3D(nh3);
    assert.equal(report.focalSummary?.element, 'N');
    assert.equal(report.focalSummary?.stericNumber, 4);
    assert.equal(report.focalSummary?.bondPairs, 3);
    assert.equal(report.focalSummary?.lonePairs, 1);
    assert.equal(report.focalSummary?.molecularShape, 'Trigonal Pyramidal');
    assert.equal(report.lonePairs.length, 1);
    // Lone pair points upward (+Y) away from the three H atoms
    assert.ok(report.lonePairs[0].direction[1] > 0.95);
    assert.equal(report.repulsionVectors.filter((r) => r.kind === 'LP-LP').length, 0);
    assert.equal(report.repulsionVectors.filter((r) => r.kind === 'LP-BP').length, 3);
  });

  it('computes H2O bent geometry with 2 lone pairs, LP–LP repulsion, and LP–BP vectors', () => {
    const h2o = buildMol(
      'h2o',
      [
        [0, 'O', 0, 0, 0],
        [1, 'H', 0.76, -0.59, 0],
        [2, 'H', -0.76, -0.59, 0],
      ],
      [
        [0, 1, 1],
        [0, 2, 1],
      ],
    );

    const report = analyzeMoleculeVsepr3D(h2o);
    assert.equal(report.focalSummary?.stericNumber, 4);
    assert.equal(report.focalSummary?.bondPairs, 2);
    assert.equal(report.focalSummary?.lonePairs, 2);
    assert.equal(report.focalSummary?.molecularShape, 'Bent (V-Shape)');
    assert.equal(report.lonePairs.length, 2);
    // Both lone pairs point out of the plane symmetrically in +Y and ±Z
    assert.ok(report.lonePairs[0].direction[1] > 0.45);
    assert.ok(report.lonePairs[1].direction[1] > 0.45);
    assert.ok(Math.abs(report.lonePairs[0].direction[2] + report.lonePairs[1].direction[2]) < 1e-5);
    assert.equal(report.repulsionVectors.filter((r) => r.kind === 'LP-LP').length, 1);
    assert.equal(report.repulsionVectors.filter((r) => r.kind === 'LP-BP').length, 4);
  });

  it('computes SF4 seesaw equatorial lone pair (SN=5, 4 BP + 1 LP)', () => {
    const sf4 = buildMol(
      'sf4',
      [
        [0, 'S', 0, 0, 0],
        [1, 'F', 0, 1.64, -0.1],
        [2, 'F', 0, -1.64, -0.1],
        [3, 'F', 1.2, 0, 0.96],
        [4, 'F', -1.2, 0, 0.96],
      ],
      [
        [0, 1, 1],
        [0, 2, 1],
        [0, 3, 1],
        [0, 4, 1],
      ],
    );

    const report = analyzeMoleculeVsepr3D(sf4);
    assert.equal(report.focalSummary?.element, 'S');
    assert.equal(report.focalSummary?.stericNumber, 5);
    assert.equal(report.focalSummary?.bondPairs, 4);
    assert.equal(report.focalSummary?.lonePairs, 1);
    assert.equal(report.focalSummary?.molecularShape, 'Seesaw');
    assert.equal(report.lonePairs.length, 1);
    assert.equal(report.lonePairs[0].isEquatorialTbp, true);
    // Equatorial LP points along -Z away from the two +Z equatorial F atoms
    assert.ok(report.lonePairs[0].direction[2] < -0.95);
    assert.ok(report.repulsionVectors.some((r) => r.kind === 'LP-BP'));
  });

  it('computes ClF3 Bent T-shape with 2 equatorial lone pairs at 120° and LP–LP vector', () => {
    const clf3 = buildMol(
      'clf3',
      [
        [0, 'Cl', 0, 0, 0],
        [1, 'F', 0.08, 1.7, 0],
        [2, 'F', 0.08, -1.7, 0],
        [3, 'F', 1.6, 0, 0],
      ],
      [
        [0, 1, 1],
        [0, 2, 1],
        [0, 3, 1],
      ],
    );

    const report = analyzeMoleculeVsepr3D(clf3);
    assert.equal(report.focalSummary?.element, 'Cl');
    assert.equal(report.focalSummary?.stericNumber, 5);
    assert.equal(report.focalSummary?.bondPairs, 3);
    assert.equal(report.focalSummary?.lonePairs, 2);
    assert.equal(report.focalSummary?.molecularShape, 'Bent T-Shape');
    assert.equal(report.lonePairs.length, 2);
    // Dot product between two 120° equatorial LPs should be ~ -0.5
    const d0 = report.lonePairs[0].direction;
    const d1 = report.lonePairs[1].direction;
    const dot = d0[0] * d1[0] + d0[1] * d1[1] + d0[2] * d1[2];
    assert.ok(Math.abs(dot + 0.5) < 0.08);
    assert.equal(report.repulsionVectors.filter((r) => r.kind === 'LP-LP').length, 1);
  });

  it('computes XeF4 square planar with 2 trans axial lone pairs at 180° and zero LP–LP repulsion arc', () => {
    const xef4 = buildMol(
      'xef4',
      [
        [0, 'Xe', 0, 0, 0],
        [1, 'F', 1.94, 0, 0],
        [2, 'F', -1.94, 0, 0],
        [3, 'F', 0, 0, 1.94],
        [4, 'F', 0, 0, -1.94],
      ],
      [
        [0, 1, 1],
        [0, 2, 1],
        [0, 3, 1],
        [0, 4, 1],
      ],
    );

    const report = analyzeMoleculeVsepr3D(xef4);
    assert.equal(report.focalSummary?.element, 'Xe');
    assert.equal(report.focalSummary?.stericNumber, 6);
    assert.equal(report.focalSummary?.bondPairs, 4);
    assert.equal(report.focalSummary?.lonePairs, 2);
    assert.equal(report.focalSummary?.molecularShape, 'Square Planar');
    assert.equal(report.lonePairs.length, 2);
    // Trans axial along ±Y
    assert.ok(Math.abs(report.lonePairs[0].direction[1]) > 0.98);
    assert.ok(Math.abs(report.lonePairs[1].direction[1]) > 0.98);
    assert.ok(report.lonePairs[0].direction[1] * report.lonePairs[1].direction[1] < -0.95);
    // 180° trans LPs have zero mutual LP-LP arc, while all 8 90° LP-BP repulsions exist
    assert.equal(report.repulsionVectors.filter((r) => r.kind === 'LP-LP').length, 0);
    assert.equal(report.repulsionVectors.filter((r) => r.kind === 'LP-BP').length, 8);
  });

  it('computes BrF5 square pyramidal with 1 axial lone pair opposite the apical F', () => {
    const brf5 = buildMol(
      'brf5',
      [
        [0, 'Br', 0, 0, 0],
        [1, 'F', 0, 1.69, 0],
        [2, 'F', 1.77, 0.16, 0],
        [3, 'F', -1.77, 0.16, 0],
        [4, 'F', 0, 0.16, 1.77],
        [5, 'F', 0, 0.16, -1.77],
      ],
      [
        [0, 1, 1],
        [0, 2, 1],
        [0, 3, 1],
        [0, 4, 1],
        [0, 5, 1],
      ],
    );

    const report = analyzeMoleculeVsepr3D(brf5);
    assert.equal(report.focalSummary?.molecularShape, 'Square Pyramidal');
    assert.equal(report.lonePairs.length, 1);
    // Lone pair points along -Y opposite the +Y apical F
    assert.ok(report.lonePairs[0].direction[1] < -0.95);
    // Basal F atoms are ~85° from apical F -> ~95° from -Y LP, so 4 basal LP-BP vectors exist
    assert.equal(report.repulsionVectors.filter((r) => r.kind === 'LP-BP').length, 4);
  });

  it('removes donor lone pair on N when forming N→B coordinate bond', () => {
    const adduct = buildMol(
      'nh3-bf3',
      [
        [0, 'N', -0.82, 0, 0],
        [1, 'B', 0.82, 0, 0],
        [2, 'H', -1.24, 0.94, 0],
        [3, 'H', -1.24, -0.47, 0.81],
        [4, 'H', -1.24, -0.47, -0.81],
        [5, 'F', 1.28, 1.31, 0],
        [6, 'F', 1.28, -0.65, 1.13],
        [7, 'F', 1.28, -0.65, -1.13],
      ],
      [
        [0, 1, 1, 'NONE', 'coordinate'],
        [0, 2, 1],
        [0, 3, 1],
        [0, 4, 1],
        [1, 5, 1],
        [1, 6, 1],
        [1, 7, 1],
      ],
    );

    const report = analyzeMoleculeVsepr3D(adduct);
    assert.equal(report.lonePairs.length, 0);
  });

  it('focuses lone pairs cleanly on the selected or primary focal atom in larger molecules', () => {
    const diol = buildMol(
      'diol',
      [
        [0, 'C', -0.75, 0, 0],
        [1, 'C', 0.75, 0, 0],
        [2, 'O', -1.25, 1.3, 0],
        [3, 'O', 1.25, -1.3, 0],
        [4, 'H', -2.2, 1.3, 0],
        [5, 'H', 2.2, -1.3, 0],
        [6, 'H', -1.1, -0.6, 0.85],
      ],
      [
        [0, 1, 1],
        [0, 2, 1],
        [1, 3, 1],
        [2, 4, 1],
        [3, 5, 1],
        [0, 6, 1],
      ],
    );

    const defaultReport = analyzeMoleculeVsepr3D(diol);
    assert.equal(defaultReport.focalSummary?.atomId, 2);
    assert.equal(defaultReport.lonePairs.length, 2);
    assert.ok(defaultReport.lonePairs.every((lp) => lp.atomId === 2));

    const selectedSecondO = analyzeMoleculeVsepr3D(diol, 3);
    assert.equal(selectedSecondO.focalSummary?.atomId, 3);
    assert.equal(selectedSecondO.lonePairs.length, 2);
    assert.ok(selectedSecondO.lonePairs.every((lp) => lp.atomId === 3));
  });
});
