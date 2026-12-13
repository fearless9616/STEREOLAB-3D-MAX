export type MolecularLodTier = 'high' | 'medium' | 'low';

export interface LodSpec {
  tier: MolecularLodTier;
  sphereWidthSegments: number;
  sphereHeightSegments: number;
  cylinderRadialSegments: number;
  coneRadialSegments: number;
}

export const MOLECULAR_LOD_SPECS: Record<MolecularLodTier, LodSpec> = {
  high: {
    tier: 'high',
    sphereWidthSegments: 28,
    sphereHeightSegments: 20,
    cylinderRadialSegments: 16,
    coneRadialSegments: 14,
  },
  medium: {
    tier: 'medium',
    sphereWidthSegments: 18,
    sphereHeightSegments: 13,
    cylinderRadialSegments: 10,
    coneRadialSegments: 10,
  },
  low: {
    tier: 'low',
    sphereWidthSegments: 12,
    sphereHeightSegments: 9,
    cylinderRadialSegments: 8,
    coneRadialSegments: 8,
  },
};

export interface LodSelectionInput {
  cameraDistance: number;
  atomCount: number;
  isInteracting: boolean;
  isSoftwareGl: boolean;
  compact?: boolean;
}

/**
 * Deterministic 3-tier Level-of-Detail (LOD) selector for 60 FPS molecular rendering.
 * Keeps close-up inspection razor-smooth while dropping vertex load dynamically
 * during fast rotation/zoom or on large macromolecules and compact dual viewports.
 */
export function selectMolecularLodTier(input: LodSelectionInput): MolecularLodTier {
  const { cameraDistance, atomCount, isInteracting, isSoftwareGl, compact = false } = input;

  if (isSoftwareGl) {
    return atomCount > 28 || cameraDistance > 14 ? 'low' : 'medium';
  }

  // Far zoom or heavy macromolecule during active drag -> low-poly tier for locked 60 FPS
  if (cameraDistance >= 16.5 || (atomCount >= 48 && isInteracting)) {
    return 'low';
  }

  // Mid-distance, compact dual-chamber viewports, or active drag on medium/large molecules -> medium tier
  if (
    cameraDistance >= 10.5 ||
    (isInteracting && (atomCount >= 18 || compact)) ||
    (compact && atomCount >= 26)
  ) {
    return 'medium';
  }

  return 'high';
}

/**
 * Computes estimated draw-call reduction from instanced batching.
 * Useful for telemetry tests verifying instanced pipeline consolidation.
 */
export function computeInstancedDrawCallBudget(params: {
  atomCount: number;
  bondSegmentCount: number;
  collarCount: number;
  effectDashCount: number;
  arrowCount: number;
}): { uninstancedDrawCalls: number; instancedDrawCalls: number } {
  const uninstancedDrawCalls =
    params.atomCount +
    params.bondSegmentCount +
    params.collarCount +
    params.effectDashCount +
    params.arrowCount;

  let instancedDrawCalls = 0;
  if (params.atomCount > 0) instancedDrawCalls += 1;
  if (params.bondSegmentCount > 0) instancedDrawCalls += 1;
  if (params.collarCount > 0) instancedDrawCalls += 1;
  if (params.effectDashCount > 0) instancedDrawCalls += 1;
  if (params.arrowCount > 0) instancedDrawCalls += 1;

  return { uninstancedDrawCalls, instancedDrawCalls };
}
