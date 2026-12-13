import type {
  Atom3D,
  Bond3D,
  BondAngleConstraint,
  BondLengthConstraint,
  GeometryConstraints,
  Molecule3D,
} from '../types/chemistry';
import {
  analyzeLocalStereochemistry,
  centerAtoms,
  measureAngle,
  measureDistance,
  pruneGeometryConstraints,
} from './engine';

export { pruneGeometryConstraints };

export interface AngleCandidate {
  id: string;
  atomAId: number;
  vertexId: number;
  atomCId: number;
  label: string;
  currentDeg: number;
}

export function bondLengthConstraintId(fromId: number, toId: number): string {
  const a = Math.min(fromId, toId);
  const b = Math.max(fromId, toId);
  return `len:${a}-${b}`;
}

export function bondAngleConstraintId(
  atomAId: number,
  vertexId: number,
  atomCId: number,
): string {
  const a = Math.min(atomAId, atomCId);
  const c = Math.max(atomAId, atomCId);
  return `ang:${a}-${vertexId}-${c}`;
}

export function clampTargetAngstrom(val: number): number {
  if (!Number.isFinite(val)) return 1.54;
  return Number(Math.max(0.65, Math.min(3.5, val)).toFixed(3));
}

export function clampTargetAngleDeg(val: number): number {
  if (!Number.isFinite(val)) return 109.5;
  return Number(Math.max(30, Math.min(180, val)).toFixed(1));
}

export function hasActiveLockedConstraints(constraints?: GeometryConstraints): boolean {
  if (!constraints) return false;
  return (
    constraints.bondLengths.some((c) => c.locked) ||
    constraints.bondAngles.some((c) => c.locked)
  );
}

/**
 * Enumerates valid A–Vertex–C bond angle triplets (with at least 2 bonds on Vertex).
 */
export function listMoleculeAngleCandidates(
  atoms: Atom3D[],
  bonds: Bond3D[],
  preferredVertexId?: number | null,
): AngleCandidate[] {
  const atomById = new Map(atoms.map((a) => [a.id, a]));
  const adj = new Map<number, number[]>();
  for (const a of atoms) adj.set(a.id, []);
  for (const b of bonds) {
    adj.get(b.fromId)?.push(b.toId);
    adj.get(b.toId)?.push(b.fromId);
  }

  const candidates: AngleCandidate[] = [];
  for (const vertex of atoms) {
    const nbs = adj.get(vertex.id) || [];
    if (nbs.length < 2) continue;
    for (let i = 0; i < nbs.length; i++) {
      for (let j = i + 1; j < nbs.length; j++) {
        const aId = nbs[i];
        const cId = nbs[j];
        const aAtom = atomById.get(aId);
        const cAtom = atomById.get(cId);
        if (!aAtom || !cAtom) continue;
        const currentDeg = measureAngle(aAtom, vertex, cAtom);
        candidates.push({
          id: bondAngleConstraintId(aId, vertex.id, cId),
          atomAId: aId,
          vertexId: vertex.id,
          atomCId: cId,
          label: `${aAtom.element}#${aId}–${vertex.element}#${vertex.id}–${cAtom.element}#${cId}`,
          currentDeg,
        });
      }
    }
  }

  return candidates.sort((a, b) => {
    const aPref = preferredVertexId !== null && preferredVertexId !== undefined && a.vertexId === preferredVertexId ? 0 : 1;
    const bPref = preferredVertexId !== null && preferredVertexId !== undefined && b.vertexId === preferredVertexId ? 0 : 1;
    if (aPref !== bPref) return aPref - bPref;
    const vA = atomById.get(a.vertexId);
    const vB = atomById.get(b.vertexId);
    const heavyA = vA && vA.element !== 'H' ? 0 : 1;
    const heavyB = vB && vB.element !== 'H' ? 0 : 1;
    if (heavyA !== heavyB) return heavyA - heavyB;
    return a.vertexId - b.vertexId;
  });
}

function buildAdjacencyIds(atoms: Atom3D[], bonds: Bond3D[]): Map<number, number[]> {
  const adj = new Map<number, number[]>();
  for (const a of atoms) adj.set(a.id, []);
  for (const b of bonds) {
    adj.get(b.fromId)?.push(b.toId);
    adj.get(b.toId)?.push(b.fromId);
  }
  return adj;
}

/**
 * Collects all atoms reachable from `branchRootId` without crossing the `(pivotId, branchRootId)` bond.
 * Also reports whether another path loops back to `pivotId` (indicating a ring/cycle).
 */
function collectBranchWithoutCrossingPivot(
  pivotId: number,
  branchRootId: number,
  adj: Map<number, number[]>,
): { branchIds: Set<number>; reachesPivot: boolean } {
  const branchIds = new Set<number>([branchRootId]);
  const queue = [branchRootId];
  let reachesPivot = false;

  while (queue.length > 0) {
    const curr = queue.shift()!;
    for (const nb of adj.get(curr) || []) {
      if (curr === branchRootId && nb === pivotId) continue;
      if (nb === pivotId) {
        reachesPivot = true;
        continue;
      }
      if (!branchIds.has(nb)) {
        branchIds.add(nb);
        queue.push(nb);
      }
    }
  }

  return { branchIds, reachesPivot };
}

function rotatePointAroundAxis(
  p: Atom3D,
  origin: Atom3D,
  axis: { x: number; y: number; z: number },
  angleRad: number,
): { x: number; y: number; z: number } {
  const rx = p.x - origin.x;
  const ry = p.y - origin.y;
  const rz = p.z - origin.z;
  const cosA = Math.cos(angleRad);
  const sinA = Math.sin(angleRad);
  const dot = rx * axis.x + ry * axis.y + rz * axis.z;

  // Rodrigues' rotation formula: v_rot = v cos + (k x v) sin + k (k . v)(1 - cos)
  const cx = axis.y * rz - axis.z * ry;
  const cy = axis.z * rx - axis.x * rz;
  const cz = axis.x * ry - axis.y * rx;
  const oneMinusCos = 1 - cosA;

  return {
    x: origin.x + rx * cosA + cx * sinA + axis.x * dot * oneMinusCos,
    y: origin.y + ry * cosA + cy * sinA + axis.y * dot * oneMinusCos,
    z: origin.z + rz * cosA + cz * sinA + axis.z * dot * oneMinusCos,
  };
}

function orthogonalUnitPerp(ux: number, uy: number, uz: number): { x: number; y: number; z: number } {
  const rx = Math.abs(uy) < 0.85 ? 0 : 1;
  const ry = Math.abs(uy) < 0.85 ? 1 : 0;
  const rz = 0;
  const nx = uy * rz - uz * ry;
  const ny = uz * rx - ux * rz;
  const nz = ux * ry - uy * rx;
  const mag = Math.hypot(nx, ny, nz) || 1;
  return { x: nx / mag, y: ny / mag, z: nz / mag };
}

function enforceSingleBondLength(
  pts: Atom3D[],
  byId: Map<number, Atom3D>,
  adj: Map<number, number[]>,
  constraint: BondLengthConstraint,
): void {
  const fromAtom = byId.get(constraint.fromId);
  const toAtom = byId.get(constraint.toId);
  if (!fromAtom || !toAtom) return;

  const target = clampTargetAngstrom(constraint.targetAngstrom);
  const dx = toAtom.x - fromAtom.x;
  const dy = toAtom.y - fromAtom.y;
  const dz = toAtom.z - fromAtom.z;
  const dist = Math.hypot(dx, dy, dz);
  const ux = dist > 1e-6 ? dx / dist : 1;
  const uy = dist > 1e-6 ? dy / dist : 0;
  const uz = dist > 1e-6 ? dz / dist : 0;
  const delta = target - dist;
  if (Math.abs(delta) < 1e-5) return;

  const branchTo = collectBranchWithoutCrossingPivot(fromAtom.id, toAtom.id, adj);
  if (!branchTo.reachesPivot) {
    for (const a of pts) {
      if (branchTo.branchIds.has(a.id)) {
        a.x += ux * delta;
        a.y += uy * delta;
        a.z += uz * delta;
      }
    }
    return;
  }

  // Ring bond: split displacement symmetrically between both endpoints
  fromAtom.x -= ux * (delta * 0.5);
  fromAtom.y -= uy * (delta * 0.5);
  fromAtom.z -= uz * (delta * 0.5);
  toAtom.x += ux * (delta * 0.5);
  toAtom.y += uy * (delta * 0.5);
  toAtom.z += uz * (delta * 0.5);
}

function enforceSingleBondAngle(
  pts: Atom3D[],
  byId: Map<number, Atom3D>,
  adj: Map<number, number[]>,
  constraint: BondAngleConstraint,
): void {
  const atomA = byId.get(constraint.atomAId);
  const vertex = byId.get(constraint.vertexId);
  const atomC = byId.get(constraint.atomCId);
  if (!atomA || !vertex || !atomC) return;

  const v1x = atomA.x - vertex.x;
  const v1y = atomA.y - vertex.y;
  const v1z = atomA.z - vertex.z;
  const v2x = atomC.x - vertex.x;
  const v2y = atomC.y - vertex.y;
  const v2z = atomC.z - vertex.z;

  const m1 = Math.hypot(v1x, v1y, v1z);
  const m2 = Math.hypot(v2x, v2y, v2z);
  if (m1 < 1e-5 || m2 < 1e-5) return;

  const u1x = v1x / m1;
  const u1y = v1y / m1;
  const u1z = v1z / m1;
  const u2x = v2x / m2;
  const u2y = v2y / m2;
  const u2z = v2z / m2;

  const cosTheta = Math.max(-1, Math.min(1, u1x * u2x + u1y * u2y + u1z * u2z));
  const currentRad = Math.acos(cosTheta);
  const targetRad = (clampTargetAngleDeg(constraint.targetDeg) * Math.PI) / 180;
  const deltaRad = targetRad - currentRad;
  if (Math.abs(deltaRad) < 1e-4) return;

  const cx = u1y * u2z - u1z * u2y;
  const cy = u1z * u2x - u1x * u2z;
  const cz = u1x * u2y - u1y * u2x;
  const crossMag = Math.hypot(cx, cy, cz);
  const axis =
    crossMag > 1e-5
      ? { x: cx / crossMag, y: cy / crossMag, z: cz / crossMag }
      : orthogonalUnitPerp(u1x, u1y, u1z);

  const branchC = collectBranchWithoutCrossingPivot(vertex.id, atomC.id, adj);
  if (!branchC.reachesPivot && !branchC.branchIds.has(atomA.id)) {
    for (const a of pts) {
      if (branchC.branchIds.has(a.id)) {
        const next = rotatePointAroundAxis(a, vertex, axis, deltaRad);
        a.x = next.x;
        a.y = next.y;
        a.z = next.z;
      }
    }
    return;
  }

  const branchA = collectBranchWithoutCrossingPivot(vertex.id, atomA.id, adj);
  if (!branchA.reachesPivot && !branchA.branchIds.has(atomC.id)) {
    for (const a of pts) {
      if (branchA.branchIds.has(a.id)) {
        const next = rotatePointAroundAxis(a, vertex, axis, -deltaRad);
        a.x = next.x;
        a.y = next.y;
        a.z = next.z;
      }
    }
    return;
  }

  // Ring angle: split rotation equally between atomA and atomC
  const nextC = rotatePointAroundAxis(atomC, vertex, axis, deltaRad * 0.5);
  atomC.x = nextC.x;
  atomC.y = nextC.y;
  atomC.z = nextC.z;
  const nextA = rotatePointAroundAxis(atomA, vertex, axis, -deltaRad * 0.5);
  atomA.x = nextA.x;
  atomA.y = nextA.y;
  atomA.z = nextA.z;
}

/**
 * Applies all locked bond length and bond angle constraints directly to atom coordinates,
 * moving rigid substituent branches around pivot atoms/bonds so downstream geometry stays intact.
 */
export function applyConstraintProjections(
  atoms: Atom3D[],
  bonds: Bond3D[],
  constraints?: GeometryConstraints,
  passes = 6,
): Atom3D[] {
  const pts = atoms.map((a) => ({ ...a }));
  if (!constraints || !hasActiveLockedConstraints(constraints)) return pts;

  const byId = new Map(pts.map((a) => [a.id, a]));
  const adj = buildAdjacencyIds(pts, bonds);
  const lockedLengths = constraints.bondLengths.filter((c) => c.locked);
  const lockedAngles = constraints.bondAngles.filter((c) => c.locked);

  for (let pass = 0; pass < passes; pass++) {
    for (const c of lockedLengths) {
      enforceSingleBondLength(pts, byId, adj, c);
    }
    for (const c of lockedAngles) {
      enforceSingleBondAngle(pts, byId, adj, c);
    }
  }

  return pts.map((a) => ({
    ...a,
    x: Number(a.x.toFixed(4)),
    y: Number(a.y.toFixed(4)),
    z: Number(a.z.toFixed(4)),
  }));
}

/**
 * Solves active geometry constraints on a Molecule3D and refreshes centering & stereochemistry metadata.
 */
export function solveMoleculeConstraints(
  molecule: Molecule3D,
  constraintsOverride?: GeometryConstraints,
): Molecule3D {
  const pruned = pruneGeometryConstraints(
    constraintsOverride ?? molecule.constraints,
    molecule.atoms,
    molecule.bonds,
  );
  const projected = applyConstraintProjections(molecule.atoms, molecule.bonds, pruned, 6);
  const centered = centerAtoms(projected);
  const { annotatedAtoms, summary } = analyzeLocalStereochemistry(centered, molecule.bonds);

  return {
    ...molecule,
    atoms: annotatedAtoms,
    constraints: pruned,
    formula: summary.formula,
    molecularWeight: summary.molecularWeight,
    source: molecule.source === 'PRESET' && hasActiveLockedConstraints(pruned) ? 'BUILDER' : molecule.source,
  };
}

export function upsertBondLengthConstraint(
  molecule: Molecule3D,
  fromId: number,
  toId: number,
  targetAngstrom?: number,
  locked = true,
): Molecule3D {
  const a = molecule.atoms.find((x) => x.id === fromId);
  const b = molecule.atoms.find((x) => x.id === toId);
  if (!a || !b) return molecule;

  const id = bondLengthConstraintId(fromId, toId);
  const computedTarget =
    targetAngstrom !== undefined ? clampTargetAngstrom(targetAngstrom) : measureDistance(a, b);
  const prev = molecule.constraints ?? { bondLengths: [], bondAngles: [] };
  const nextItem: BondLengthConstraint = {
    id,
    fromId: Math.min(fromId, toId),
    toId: Math.max(fromId, toId),
    targetAngstrom: computedTarget,
    locked,
  };
  const nextLengths = prev.bondLengths.some((c) => c.id === id)
    ? prev.bondLengths.map((c) => (c.id === id ? nextItem : c))
    : [...prev.bondLengths, nextItem];

  return solveMoleculeConstraints(molecule, {
    bondLengths: nextLengths,
    bondAngles: prev.bondAngles,
  });
}

export function upsertBondAngleConstraint(
  molecule: Molecule3D,
  atomAId: number,
  vertexId: number,
  atomCId: number,
  targetDeg?: number,
  locked = true,
): Molecule3D {
  const atomA = molecule.atoms.find((x) => x.id === atomAId);
  const vertex = molecule.atoms.find((x) => x.id === vertexId);
  const atomC = molecule.atoms.find((x) => x.id === atomCId);
  if (!atomA || !vertex || !atomC) return molecule;

  const id = bondAngleConstraintId(atomAId, vertexId, atomCId);
  const computedDeg =
    targetDeg !== undefined ? clampTargetAngleDeg(targetDeg) : measureAngle(atomA, vertex, atomC);
  const prev = molecule.constraints ?? { bondLengths: [], bondAngles: [] };
  const nextItem: BondAngleConstraint = {
    id,
    atomAId,
    vertexId,
    atomCId,
    targetDeg: computedDeg,
    locked,
  };
  const nextAngles = prev.bondAngles.some((c) => c.id === id)
    ? prev.bondAngles.map((c) => (c.id === id ? nextItem : c))
    : [...prev.bondAngles, nextItem];

  return solveMoleculeConstraints(molecule, {
    bondLengths: prev.bondLengths,
    bondAngles: nextAngles,
  });
}

export function toggleGeometryConstraintLock(
  molecule: Molecule3D,
  kind: 'length' | 'angle',
  id: string,
): Molecule3D {
  const prev = molecule.constraints;
  if (!prev) return molecule;
  const next: GeometryConstraints = {
    bondLengths:
      kind === 'length'
        ? prev.bondLengths.map((c) => (c.id === id ? { ...c, locked: !c.locked } : c))
        : prev.bondLengths,
    bondAngles:
      kind === 'angle'
        ? prev.bondAngles.map((c) => (c.id === id ? { ...c, locked: !c.locked } : c))
        : prev.bondAngles,
  };
  return solveMoleculeConstraints(molecule, next);
}

export function removeGeometryConstraint(
  molecule: Molecule3D,
  kind: 'length' | 'angle',
  id: string,
): Molecule3D {
  const prev = molecule.constraints;
  if (!prev) return molecule;
  const next: GeometryConstraints = {
    bondLengths: kind === 'length' ? prev.bondLengths.filter((c) => c.id !== id) : prev.bondLengths,
    bondAngles: kind === 'angle' ? prev.bondAngles.filter((c) => c.id !== id) : prev.bondAngles,
  };
  const pruned = pruneGeometryConstraints(next, molecule.atoms, molecule.bonds);
  return {
    ...molecule,
    constraints: pruned,
  };
}
