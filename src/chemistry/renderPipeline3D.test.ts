import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeInstancedDrawCallBudget,
  MOLECULAR_LOD_SPECS,
  selectMolecularLodTier,
} from './renderPipeline3D';

test('selectMolecularLodTier picks high detail close up on hardware WebGL', () => {
  const tier = selectMolecularLodTier({
    cameraDistance: 7.5,
    atomCount: 14,
    isInteracting: false,
    isSoftwareGl: false,
    compact: false,
  });
  assert.equal(tier, 'high');
});

test('selectMolecularLodTier drops to medium during active drag or mid-distance zoom', () => {
  assert.equal(
    selectMolecularLodTier({
      cameraDistance: 11.5,
      atomCount: 12,
      isInteracting: false,
      isSoftwareGl: false,
    }),
    'medium',
  );
  assert.equal(
    selectMolecularLodTier({
      cameraDistance: 8.0,
      atomCount: 24,
      isInteracting: true,
      isSoftwareGl: false,
    }),
    'medium',
  );
  assert.equal(
    selectMolecularLodTier({
      cameraDistance: 8.0,
      atomCount: 12,
      isInteracting: true,
      isSoftwareGl: false,
      compact: true,
    }),
    'medium',
  );
});

test('selectMolecularLodTier drops to low for far zoom, large molecules under drag, or large software WebGL scenes', () => {
  assert.equal(
    selectMolecularLodTier({
      cameraDistance: 18,
      atomCount: 12,
      isInteracting: false,
      isSoftwareGl: false,
    }),
    'low',
  );
  assert.equal(
    selectMolecularLodTier({
      cameraDistance: 8,
      atomCount: 52,
      isInteracting: true,
      isSoftwareGl: false,
    }),
    'low',
  );
  assert.equal(
    selectMolecularLodTier({
      cameraDistance: 9,
      atomCount: 32,
      isInteracting: false,
      isSoftwareGl: true,
    }),
    'low',
  );
  assert.equal(
    selectMolecularLodTier({
      cameraDistance: 9,
      atomCount: 14,
      isInteracting: false,
      isSoftwareGl: true,
    }),
    'medium',
  );
});

test('MOLECULAR_LOD_SPECS strictly decreases vertex tessellation from high -> medium -> low', () => {
  assert.ok(
    MOLECULAR_LOD_SPECS.high.sphereWidthSegments >
      MOLECULAR_LOD_SPECS.medium.sphereWidthSegments,
  );
  assert.ok(
    MOLECULAR_LOD_SPECS.medium.sphereWidthSegments >
      MOLECULAR_LOD_SPECS.low.sphereWidthSegments,
  );
  assert.ok(
    MOLECULAR_LOD_SPECS.high.cylinderRadialSegments >
      MOLECULAR_LOD_SPECS.low.cylinderRadialSegments,
  );
});

test('computeInstancedDrawCallBudget collapses per-object draw calls to <= 5 instanced batches', () => {
  const budget = computeInstancedDrawCallBudget({
    atomCount: 40,
    bondSegmentCount: 84,
    collarCount: 20,
    effectDashCount: 24,
    arrowCount: 4,
  });
  assert.equal(budget.uninstancedDrawCalls, 172);
  assert.equal(budget.instancedDrawCalls, 5);
});
