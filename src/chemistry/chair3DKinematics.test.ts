import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHAIR_CAMERA_PRESETS,
  CHAIR_ZOOM_DEFAULT,
  CHAIR_ZOOM_MAX,
  CHAIR_ZOOM_MIN,
  buildSubstituent3DAtoms,
  clampChairZoomDistance,
  computeChairZoomPercent,
  getChairCameraPreset,
  sampleChair3DFrame,
  vDistance,
  vLength,
} from './chair3DKinematics';
import { CHAIR_PRESETS, createEmptyChairRing } from './conformerEngine';

test('Chair 1 (0%) produces ideal C-C bond lengths (~1.54 Å) and vertical axial vs radial equatorial bonds', () => {
  const ring = createEmptyChairRing();
  const frame = sampleChair3DFrame(0, ring);

  assert.equal(frame.carbons.length, 6);
  for (let i = 0; i < 6; i++) {
    const a = frame.carbons[i].position;
    const b = frame.carbons[(i + 1) % 6].position;
    const bondLen = vDistance(a, b);
    assert.ok(
      bondLen > 1.50 && bondLen < 1.58,
      `Expected C${i + 1}-C${((i + 1) % 6) + 1} bond ~1.54 Å, got ${bondLen.toFixed(3)}`,
    );
  }

  // C1(0), C3(2), C5(4): UP is strictly Axial (+Y), DOWN is Equatorial (outward & slightly down)
  for (const idx of [0, 2, 4]) {
    const c = frame.carbons[idx];
    assert.equal(c.upRole, 'axial');
    assert.equal(c.downRole, 'equatorial');
    assert.ok(c.upDir.y > 0.95, `C${idx + 1} UP axial should point vertically (+Y), got y=${c.upDir.y}`);
    assert.ok(
      c.downDir.y < -0.2 && c.downDir.y > -0.5,
      `C${idx + 1} DOWN equatorial should tilt ~-19.5°, got y=${c.downDir.y}`,
    );
  }

  // C2(1), C4(3), C6(5): DOWN is strictly Axial (-Y), UP is Equatorial (outward & slightly up)
  for (const idx of [1, 3, 5]) {
    const c = frame.carbons[idx];
    assert.equal(c.upRole, 'equatorial');
    assert.equal(c.downRole, 'axial');
    assert.ok(c.downDir.y < -0.95, `C${idx + 1} DOWN axial should point vertically (-Y), got y=${c.downDir.y}`);
    assert.ok(
      c.upDir.y > 0.2 && c.upDir.y < 0.5,
      `C${idx + 1} UP equatorial should tilt ~+19.5°, got y=${c.upDir.y}`,
    );
  }
});

test('Chair 2 (100%) inverts every axial <-> equatorial bond while keeping UP above DOWN', () => {
  const ring = CHAIR_PRESETS[0].ring; // Methylcyclohexane
  const chair1 = sampleChair3DFrame(0, ring);
  const chair2 = sampleChair3DFrame(100, ring);

  for (let i = 0; i < 6; i++) {
    assert.notEqual(chair1.carbons[i].upRole, chair2.carbons[i].upRole);
    assert.notEqual(chair1.carbons[i].downRole, chair2.carbons[i].downRole);
    assert.ok(
      chair2.carbons[i].upDir.y > chair2.carbons[i].downDir.y,
      `C${i + 1} UP must stay above DOWN after ring flip`,
    );
  }

  // C1 UP flips from vertical axial (+Y) to equatorial outward (+19.5°)
  assert.ok(chair1.carbons[0].upDir.y > 0.95);
  assert.ok(chair2.carbons[0].upDir.y > 0.2 && chair2.carbons[0].upDir.y < 0.5);
  assert.ok(chair2.carbons[0].downDir.y < -0.95);
});

test('Boat (50%) raises both C1 & C4 flaps and brings flagpole tips into steric proximity', () => {
  const ring = createEmptyChairRing();
  const chair1 = sampleChair3DFrame(0, ring);
  const boat = sampleChair3DFrame(50, ring);

  assert.ok(boat.carbons[0].position.y > 0.4, 'C1 bow should be raised in Boat');
  assert.ok(boat.carbons[3].position.y > 0.4, 'C4 stern should be raised in Boat');
  assert.ok(
    boat.flagpoleDistance < chair1.flagpoleDistance - 0.8,
    `Boat flagpole distance (${boat.flagpoleDistance.toFixed(2)}) should be much tighter than Chair 1 (${chair1.flagpoleDistance.toFixed(2)})`,
  );
});

test('camera presets and zoom helpers stay within safe 3D inspection bounds', () => {
  assert.equal(CHAIR_CAMERA_PRESETS.length, 5);
  for (const preset of CHAIR_CAMERA_PRESETS) {
    const resolved = getChairCameraPreset(preset.id);
    assert.equal(resolved.id, preset.id);
    const dist = vLength(resolved.position);
    assert.ok(dist >= CHAIR_ZOOM_MIN && dist <= CHAIR_ZOOM_MAX);
  }

  assert.equal(clampChairZoomDistance(0.5), CHAIR_ZOOM_MIN);
  assert.equal(clampChairZoomDistance(99), CHAIR_ZOOM_MAX);
  assert.equal(computeChairZoomPercent(CHAIR_ZOOM_DEFAULT), 100);
  assert.ok(computeChairZoomPercent(CHAIR_ZOOM_MIN) > 180);
  assert.ok(computeChairZoomPercent(CHAIR_ZOOM_MAX) < 60);
});

test('buildSubstituent3DAtoms creates realistic multi-atom 3D clusters for bulky & polar groups', () => {
  const origin = { x: 1.45, y: 0.25, z: 0 };
  const up = { x: 0, y: 1, z: 0 };

  assert.equal(buildSubstituent3DAtoms('H', origin, up).length, 1);
  assert.equal(buildSubstituent3DAtoms('OH', origin, up).length, 2);
  assert.equal(buildSubstituent3DAtoms('CH3', origin, up).length, 4);
  assert.equal(buildSubstituent3DAtoms('COOH', origin, up).length, 4);
  assert.equal(buildSubstituent3DAtoms('tBu', origin, up).length, 13); // central C + 3 CH3
  assert.equal(buildSubstituent3DAtoms('Ph', origin, up).length, 11); // 6 ring C + 5 H
});
