import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BROMOCHLOROBUTANE_A,
  BROMOCHLOROBUTANE_DIASTEREOMER,
  DIMETHYLALLENE_AS,
  L_TARTARIC_ACID_2S3S,
  STEREO_COMPARISON_PRESETS,
  classifyStereoisomerPair,
  computeMinimumHeavyAtomRmsd,
  createMirrorVariant,
  createSingleCenterInvertedVariant,
} from './stereoComparison3D';
import {
  CIS_2_BUTENE,
  CYCLOHEXANE_BOAT,
  CYCLOHEXANE_CHAIR,
  DIMETHYLALLENE,
  D_TARTARIC_ACID,
  HYDRACRYLIC_ACID,
  LACTIC_ACID_R,
  LACTIC_ACID_S,
  MESO_TARTARIC_ACID,
  TRANS_2_BUTENE,
} from './presets';

test('classifies (2R) vs (2S) Lactic Acid as non-superimposable Enantiomers with 0 mirror RMSD', () => {
  const res = classifyStereoisomerPair(LACTIC_ACID_R, LACTIC_ACID_S);
  assert.equal(res.relationship, 'Enantiomers');
  assert.equal(res.sameFormula, true);
  assert.equal(res.sameConnectivity, true);
  assert.equal(res.isMirrorPair, true);
  assert.equal(res.isSuperimposable, false);
  assert.equal(res.centerRows.length, 1);
  assert.equal(res.centerRows[0].leftConfig, 'R');
  assert.equal(res.centerRows[0].rightConfig, 'S');
  assert.equal(res.centerRows[0].status, 'Inverted (R↔S)');
  assert.ok(res.mirrorRmsd !== null && res.mirrorRmsd < 0.05);
  assert.ok(res.superimpositionRmsd !== null && res.superimpositionRmsd > 0.25);
});

test('classifies (2R,3R)-Tartaric Acid vs meso-(2R,3S)-Tartaric Acid as Diastereomers', () => {
  const res = classifyStereoisomerPair(D_TARTARIC_ACID, MESO_TARTARIC_ACID);
  assert.equal(res.relationship, 'Diastereomers');
  assert.equal(res.leftIsMeso, false);
  assert.equal(res.rightIsMeso, true);
  assert.equal(res.centerRows.length, 2);
  const retained = res.centerRows.filter((r) => r.status === 'Retained').length;
  const inverted = res.centerRows.filter((r) => r.status === 'Inverted (R↔S)').length;
  assert.equal(retained, 1);
  assert.equal(inverted, 1);
  assert.equal(res.propertyRows[0].comparison, 'Different');
});

test('classifies (2R,3R) vs (2S,3S) Tartaric Acid as Enantiomers with both centers inverted', () => {
  const res = classifyStereoisomerPair(D_TARTARIC_ACID, L_TARTARIC_ACID_2S3S);
  assert.equal(res.relationship, 'Enantiomers');
  assert.equal(res.centerRows.length, 2);
  assert.equal(res.centerRows[0].status, 'Inverted (R↔S)');
  assert.equal(res.centerRows[1].status, 'Inverted (R↔S)');
});

test('classifies trans-(2E) vs cis-(2Z) 2-Butene as Geometric Diastereomers (E/Z)', () => {
  const res = classifyStereoisomerPair(TRANS_2_BUTENE, CIS_2_BUTENE);
  assert.equal(res.relationship, 'Geometric Diastereomers (E/Z)');
  assert.equal(res.leftSummary.geometricConfig, 'E');
  assert.equal(res.rightSummary.geometricConfig, 'Z');
  assert.equal(res.propertyRows[0].comparison, 'Different');
});

test('classifies 2-Bromo-3-chlorobutane pair as Diastereomers with 1 retained & 1 inverted center', () => {
  const res = classifyStereoisomerPair(BROMOCHLOROBUTANE_A, BROMOCHLOROBUTANE_DIASTEREOMER);
  assert.equal(res.relationship, 'Diastereomers');
  assert.equal(res.centerRows.length, 2);
  assert.equal(res.centerRows.filter((r) => r.status === 'Retained').length, 1);
  assert.equal(res.centerRows.filter((r) => r.status === 'Inverted (R↔S)').length, 1);
});

test('classifies 1,3-Dimethylallene (aR) vs (aS) as Axial Enantiomers without chiral carbon', () => {
  const res = classifyStereoisomerPair(DIMETHYLALLENE, DIMETHYLALLENE_AS);
  assert.equal(res.relationship, 'Enantiomers');
  assert.equal(res.leftHasAxialChirality, true);
  assert.equal(res.rightHasAxialChirality, true);
  assert.equal(res.centerRows.length, 0);
});

test('classifies Identical, Constitutional Isomers, and Conformational Stereoisomers accurately', () => {
  const same = classifyStereoisomerPair(LACTIC_ACID_R, LACTIC_ACID_R);
  assert.equal(same.relationship, 'Identical');
  assert.equal(same.superimpositionRmsd, 0);

  const constIso = classifyStereoisomerPair(LACTIC_ACID_R, HYDRACRYLIC_ACID);
  assert.equal(constIso.relationship, 'Constitutional Isomers');

  const conf = classifyStereoisomerPair(CYCLOHEXANE_CHAIR, CYCLOHEXANE_BOAT);
  assert.equal(conf.relationship, 'Conformational Stereoisomers');
});

test('interactive transform helpers produce valid mirror enantiomer and single-center diastereomer', () => {
  const mirrorLactic = createMirrorVariant(LACTIC_ACID_R);
  assert.equal(classifyStereoisomerPair(LACTIC_ACID_R, mirrorLactic).relationship, 'Enantiomers');

  const singleInvTartaric = createSingleCenterInvertedVariant(D_TARTARIC_ACID);
  assert.equal(
    classifyStereoisomerPair(D_TARTARIC_ACID, singleInvTartaric).relationship,
    'Diastereomers',
  );

  // Verify every curated preset has non-empty atoms and a valid stereoisomer classification
  assert.equal(STEREO_COMPARISON_PRESETS.length, 8);
  for (const preset of STEREO_COMPARISON_PRESETS) {
    const analysis = classifyStereoisomerPair(preset.left, preset.right);
    assert.notEqual(analysis.relationship, 'Different Compounds');
    assert.notEqual(analysis.relationship, 'Identical');
    assert.ok(computeMinimumHeavyAtomRmsd(preset.left, preset.right) !== null);
  }
});
