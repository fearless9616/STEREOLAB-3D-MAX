import type { Atom3D, Bond3D, Molecule3D } from '../types/chemistry';

export interface SymmetryPlaneElement {
  id: string;
  center: [number, number, number];
  normal: [number, number, number];
  label: string;
  kind: 'sigma_h' | 'sigma_v' | 'sigma_d';
}

export interface SymmetryCenterElement {
  id: string;
  center: [number, number, number];
  label: string;
}

export interface SymmetryAxisElement {
  id: string;
  origin: [number, number, number];
  direction: [number, number, number];
  order: number;
  kind: 'AOS' | 'PROPER';
  label: string;
}

export interface MoleculeSymmetryReport {
  centroid: [number, number, number];
  hasPos: boolean;
  hasCos: boolean;
  hasAos: boolean;
  posCount: number;
  aosCount: number;
  properAxisCount: number;
  posPlanes: SymmetryPlaneElement[];
  cosCenter: SymmetryCenterElement | null;
  aosAxes: SymmetryAxisElement[];
  properAxes: SymmetryAxisElement[];
  isChiral: boolean;
  classification: 'Chiral (Optically Active)' | 'Achiral (Meso)' | 'Achiral';
  chiralityReason: string;
  summaryBadges: Array<{
    code: 'POS' | 'COS' | 'AOS' | 'CHIRAL' | 'ACHIRAL';
    present: boolean;
    label: string;
    detail: string;
  }>;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

function normalize(v: Vec3): Vec3 | null {
  const len = Math.hypot(v.x, v.y, v.z);
  if (len < 1e-6) return null;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function dot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

function canonicalAxisSign(v: Vec3): Vec3 {
  if (Math.abs(v.z) > 1e-3) return v.z >= 0 ? v : { x: -v.x, y: -v.y, z: -v.z };
  if (Math.abs(v.y) > 1e-3) return v.y >= 0 ? v : { x: -v.x, y: -v.y, z: -v.z };
  return v.x >= 0 ? v : { x: -v.x, y: -v.y, z: -v.z };
}

function addUniqueDirection(list: Vec3[], raw: Vec3 | null, minCos = 0.992) {
  if (!raw) return;
  const u = normalize(raw);
  if (!u) return;
  for (const existing of list) {
    if (Math.abs(dot(existing, u)) > minCos) return;
  }
  list.push(canonicalAxisSign(u));
}

function reflectVec(v: Vec3, n: Vec3): Vec3 {
  const d = 2 * dot(v, n);
  return {
    x: v.x - d * n.x,
    y: v.y - d * n.y,
    z: v.z - d * n.z,
  };
}

function rotateAroundAxis(v: Vec3, axis: Vec3, angleRad: number): Vec3 {
  const cos = Math.cos(angleRad);
  const sin = Math.sin(angleRad);
  const kDotV = dot(axis, v);
  const kCrossV = cross(axis, v);
  return {
    x: v.x * cos + kCrossV.x * sin + axis.x * kDotV * (1 - cos),
    y: v.y * cos + kCrossV.y * sin + axis.y * kDotV * (1 - cos),
    z: v.z * cos + kCrossV.z * sin + axis.z * kDotV * (1 - cos),
  };
}

function buildDegreeSignature(atoms: Atom3D[], bonds: Bond3D[]) {
  const idxById = new Map<number, number>();
  atoms.forEach((a, i) => idxById.set(a.id, i));

  // Identify conjugated aromatic bond keys (6-membered SP2 cycles with uniform bond lengths ~1.36–1.44 Å)
  const sp2Neighbors: number[][] = atoms.map(() => []);
  const bondMap = new Map<string, number>();

  for (const b of bonds) {
    const ia = idxById.get(b.fromId);
    const ib = idxById.get(b.toId);
    if (ia === undefined || ib === undefined || ia === ib) continue;
    const key = ia < ib ? `${ia}:${ib}` : `${ib}:${ia}`;
    bondMap.set(key, b.order);
    if (atoms[ia].hybridization === 'SP2' && atoms[ib].hybridization === 'SP2') {
      const dist = Math.hypot(
        atoms[ia].x - atoms[ib].x,
        atoms[ia].y - atoms[ib].y,
        atoms[ia].z - atoms[ib].z,
      );
      if (dist >= 1.32 && dist <= 1.45) {
        sp2Neighbors[ia].push(ib);
        sp2Neighbors[ib].push(ia);
      }
    }
  }

  const aromaticBondKeys = new Set<string>();
  const ringAtomSet = new Set<number>();
  // Detect 6-membered (or 5-membered) SP2 cycles
  for (let start = 0; start < atoms.length; start++) {
    if (sp2Neighbors[start].length < 2) continue;
    const dfs = (curr: number, path: number[]) => {
      for (const nxt of sp2Neighbors[curr]) {
        if (nxt === start && (path.length === 5 || path.length === 6)) {
          for (let k = 0; k < path.length; k++) {
            const u = path[k];
            const v = path[(k + 1) % path.length];
            aromaticBondKeys.add(u < v ? `${u}:${v}` : `${v}:${u}`);
            ringAtomSet.add(u);
          }
          return;
        }
        if (path.length < 6 && nxt > start && !path.includes(nxt)) {
          dfs(nxt, [...path, nxt]);
        }
      }
    };
    dfs(start, [start]);
  }

  const adjNeighbors: string[][] = atoms.map(() => []);
  for (const b of bonds) {
    const ia = idxById.get(b.fromId);
    const ib = idxById.get(b.toId);
    if (ia === undefined || ib === undefined || ia === ib) continue;
    const key = ia < ib ? `${ia}:${ib}` : `${ib}:${ia}`;
    const effOrder = aromaticBondKeys.has(key) ? 'ar' : String(b.order);
    adjNeighbors[ia].push(`${atoms[ib].element}${effOrder}`);
    adjNeighbors[ib].push(`${atoms[ia].element}${effOrder}`);
  }

  const degreeKeys = adjNeighbors.map((nbrs) => nbrs.sort().join('|'));
  return { degreeKeys, bondMap, aromaticBondKeys };
}

function verifyOrthogonalSymmetry(
  centered: Array<{ id: number; element: string; pos: Vec3; degreeKey: string }>,
  bondMap: Map<string, number>,
  aromaticBondKeys: Set<string>,
  transform: (v: Vec3) => Vec3,
  maxDistTol = 0.28,
  maxRmsdTol = 0.14,
): boolean {
  const n = centered.length;
  if (n === 0) return false;
  const used = new Uint8Array(n);
  const perm = new Int32Array(n);
  let sumSq = 0;

  for (let i = 0; i < n; i++) {
    const src = centered[i];
    const tp = transform(src.pos);
    let bestJ = -1;
    let bestDistSq = maxDistTol * maxDistTol;

    for (let j = 0; j < n; j++) {
      if (used[j]) continue;
      const dst = centered[j];
      if (dst.element !== src.element || dst.degreeKey !== src.degreeKey) continue;
      const dx = tp.x - dst.pos.x;
      const dy = tp.y - dst.pos.y;
      const dz = tp.z - dst.pos.z;
      const dSq = dx * dx + dy * dy + dz * dz;
      if (dSq <= bestDistSq) {
        bestDistSq = dSq;
        bestJ = j;
      }
    }

    if (bestJ === -1) return false;
    used[bestJ] = 1;
    perm[i] = bestJ;
    sumSq += bestDistSq;
  }

  if (Math.sqrt(sumSq / n) > maxRmsdTol) return false;

  // Verify bond graph & bond orders (treating Kekule aromatic ring edges as equivalent 1.5 order)
  for (const [key, order] of bondMap.entries()) {
    const [aStr, bStr] = key.split(':');
    const ia = Number(aStr);
    const ib = Number(bStr);
    const pa = perm[ia];
    const pb = perm[ib];
    const mappedKey = pa < pb ? `${pa}:${pb}` : `${pb}:${pa}`;
    const mappedOrder = bondMap.get(mappedKey);
    if (mappedOrder === undefined) return false;
    if (mappedOrder !== order && !(aromaticBondKeys.has(key) && aromaticBondKeys.has(mappedKey))) {
      return false;
    }
  }

  return true;
}

function getSubscriptDigit(n: number): string {
  const subs: Record<number, string> = {
    2: '₂',
    3: '₃',
    4: '₄',
    6: '₆',
  };
  return subs[n] ?? String(n);
}

function hasChiralityCenter(atoms: Atom3D[]): boolean {
  return atoms.some((a) => a.chiralLabel === 'R' || a.chiralLabel === 'S');
}

export function analyzeMoleculeSymmetry3D(molecule: Molecule3D): MoleculeSymmetryReport {
  const atoms = molecule.atoms;
  const bonds = molecule.bonds;

  if (atoms.length === 0) {
    return {
      centroid: [0, 0, 0],
      hasPos: false,
      hasCos: false,
      hasAos: false,
      posCount: 0,
      aosCount: 0,
      properAxisCount: 0,
      posPlanes: [],
      cosCenter: null,
      aosAxes: [],
      properAxes: [],
      isChiral: false,
      classification: 'Achiral',
      chiralityReason: 'Empty structure.',
      summaryBadges: [],
    };
  }

  const cx = atoms.reduce((s, a) => s + a.x, 0) / atoms.length;
  const cy = atoms.reduce((s, a) => s + a.y, 0) / atoms.length;
  const cz = atoms.reduce((s, a) => s + a.z, 0) / atoms.length;
  const centroid: [number, number, number] = [
    Number(cx.toFixed(4)),
    Number(cy.toFixed(4)),
    Number(cz.toFixed(4)),
  ];

  const { degreeKeys, bondMap, aromaticBondKeys } = buildDegreeSignature(atoms, bonds);

  const centered = atoms.map((a, i) => ({
    id: a.id,
    element: a.element,
    degreeKey: degreeKeys[i],
    pos: { x: a.x - cx, y: a.y - cy, z: a.z - cz },
  }));

  // 1. COS (Inversion center i: r -> -r)
  const hasCos = verifyOrthogonalSymmetry(centered, bondMap, aromaticBondKeys, (p) => ({
    x: -p.x,
    y: -p.y,
    z: -p.z,
  }));
  const cosCenter: SymmetryCenterElement | null = hasCos
    ? {
        id: 'cos-i',
        center: centroid,
        label: 'i (COS)',
      }
    : null;

  // Prioritize heavy atoms + up to 28 representative atoms for candidate vector generation
  const heavyIndices: number[] = [];
  const lightIndices: number[] = [];
  centered.forEach((c, idx) => {
    if (c.element !== 'H' && c.element !== 'D') heavyIndices.push(idx);
    else lightIndices.push(idx);
  });
  const sampleIndices = [...heavyIndices, ...lightIndices].slice(0, 28);

  // 2. POS (Planes of Symmetry σ)
  const candidateNormals: Vec3[] = [
    { x: 0, y: 0, z: 1 },
    { x: 1, y: 0, z: 0 },
    { x: 0, y: 1, z: 0 },
  ];

  if (molecule.symmetryPlanes) {
    for (const sp of molecule.symmetryPlanes) {
      addUniqueDirection(candidateNormals, {
        x: sp.normal[0],
        y: sp.normal[1],
        z: sp.normal[2],
      });
    }
  }

  for (let a = 0; a < sampleIndices.length; a++) {
    const i = sampleIndices[a];
    const pi = centered[i];
    for (let b = a + 1; b < sampleIndices.length; b++) {
      const j = sampleIndices[b];
      const pj = centered[j];
      if (pi.element === pj.element && pi.degreeKey === pj.degreeKey) {
        addUniqueDirection(candidateNormals, {
          x: pi.pos.x - pj.pos.x,
          y: pi.pos.y - pj.pos.y,
          z: pi.pos.z - pj.pos.z,
        });
      }
      if (dot(pi.pos, pi.pos) > 0.04 && dot(pj.pos, pj.pos) > 0.04) {
        addUniqueDirection(candidateNormals, cross(pi.pos, pj.pos));
      }
    }
    if (candidateNormals.length > 260) break;
  }

  const validNormals: Vec3[] = [];
  for (const nVec of candidateNormals) {
    if (verifyOrthogonalSymmetry(centered, bondMap, aromaticBondKeys, (p) => reflectVec(p, nVec))) {
      addUniqueDirection(validNormals, nVec, 0.985);
    }
  }

  // 3. Proper Axes (C_n) & Alternating / Improper Axes (S_n AOS)
  const candidateAxes: Vec3[] = [
    { x: 0, y: 0, z: 1 },
    { x: 0, y: 1, z: 0 },
    { x: 1, y: 0, z: 0 },
    normalize({ x: 1, y: 1, z: 1 })!,
    normalize({ x: 1, y: -1, z: 1 })!,
    normalize({ x: 1, y: 1, z: -1 })!,
    normalize({ x: -1, y: 1, z: 1 })!,
    normalize({ x: 1, y: 1, z: 0 })!,
    normalize({ x: 1, y: -1, z: 0 })!,
    normalize({ x: 1, y: 0, z: 1 })!,
    normalize({ x: 1, y: 0, z: -1 })!,
    normalize({ x: 0, y: 1, z: 1 })!,
    normalize({ x: 0, y: 1, z: -1 })!,
  ];

  for (let a = 0; a < sampleIndices.length; a++) {
    const i = sampleIndices[a];
    const pi = centered[i];
    if (dot(pi.pos, pi.pos) > 0.04) {
      addUniqueDirection(candidateAxes, pi.pos);
    }
    for (let b = a + 1; b < sampleIndices.length; b++) {
      const j = sampleIndices[b];
      const pj = centered[j];
      if (pi.element === pj.element && pi.degreeKey === pj.degreeKey) {
        addUniqueDirection(candidateAxes, {
          x: pi.pos.x + pj.pos.x,
          y: pi.pos.y + pj.pos.y,
          z: pi.pos.z + pj.pos.z,
        });
        addUniqueDirection(candidateAxes, {
          x: pi.pos.x - pj.pos.x,
          y: pi.pos.y - pj.pos.y,
          z: pi.pos.z - pj.pos.z,
        });
      }
      if (dot(pi.pos, pi.pos) > 0.04 && dot(pj.pos, pj.pos) > 0.04) {
        addUniqueDirection(candidateAxes, cross(pi.pos, pj.pos));
      }
    }
    if (candidateAxes.length > 260) break;
  }

  const properAxesRaw: Array<{ dir: Vec3; order: number }> = [];
  const aosAxesRaw: Array<{ dir: Vec3; order: number }> = [];

  for (const axis of candidateAxes) {
    let highestProper = 0;
    for (const order of [6, 4, 3, 2]) {
      const angle = (2 * Math.PI) / order;
      if (
        verifyOrthogonalSymmetry(centered, bondMap, aromaticBondKeys, (p) =>
          rotateAroundAxis(p, axis, angle),
        )
      ) {
        highestProper = order;
        break;
      }
    }
    if (highestProper >= 2) {
      const duplicate = properAxesRaw.some((ex) => Math.abs(dot(ex.dir, axis)) > 0.985);
      if (!duplicate) {
        properAxesRaw.push({ dir: axis, order: highestProper });
      }
    }

    let highestAos = 0;
    for (const order of [6, 4, 3]) {
      const angle = (2 * Math.PI) / order;
      if (
        verifyOrthogonalSymmetry(centered, bondMap, aromaticBondKeys, (p) =>
          reflectVec(rotateAroundAxis(p, axis, angle), axis),
        )
      ) {
        highestAos = order;
        break;
      }
    }
    if (highestAos >= 3) {
      const duplicate = aosAxesRaw.some((ex) => Math.abs(dot(ex.dir, axis)) > 0.985);
      if (!duplicate) {
        aosAxesRaw.push({ dir: axis, order: highestAos });
      }
    }
  }

  properAxesRaw.sort((a, b) => b.order - a.order);
  aosAxesRaw.sort((a, b) => b.order - a.order);

  const principalAxis = properAxesRaw[0]?.dir ?? aosAxesRaw[0]?.dir ?? null;

  const posPlanes: SymmetryPlaneElement[] = validNormals.slice(0, 6).map((nVec, idx) => {
    const isPerpToPrincipal = principalAxis ? Math.abs(dot(nVec, principalAxis)) > 0.95 : false;
    const isParallelToPrincipal = principalAxis ? Math.abs(dot(nVec, principalAxis)) < 0.1 : false;
    const kind: SymmetryPlaneElement['kind'] = isPerpToPrincipal
      ? 'sigma_h'
      : isParallelToPrincipal
        ? 'sigma_v'
        : 'sigma_d';
    const baseSym = kind === 'sigma_h' ? 'σ_h' : kind === 'sigma_v' ? 'σ_v' : 'σ_d';

    const presetMatch = molecule.symmetryPlanes?.find((sp) => {
      const spN = normalize({ x: sp.normal[0], y: sp.normal[1], z: sp.normal[2] });
      return spN && Math.abs(dot(spN, nVec)) > 0.96;
    });

    return {
      id: `pos-${idx}`,
      center: centroid,
      normal: [Number(nVec.x.toFixed(4)), Number(nVec.y.toFixed(4)), Number(nVec.z.toFixed(4))],
      label: presetMatch ? presetMatch.label : `${baseSym} (POS)`,
      kind,
    };
  });

  const aosAxes: SymmetryAxisElement[] = aosAxesRaw.slice(0, 4).map((ax, idx) => ({
    id: `aos-${idx}`,
    origin: centroid,
    direction: [
      Number(ax.dir.x.toFixed(4)),
      Number(ax.dir.y.toFixed(4)),
      Number(ax.dir.z.toFixed(4)),
    ],
    order: ax.order,
    kind: 'AOS',
    label: `S${getSubscriptDigit(ax.order)} (AOS)`,
  }));

  const properAxes: SymmetryAxisElement[] = properAxesRaw.slice(0, 4).map((ax, idx) => ({
    id: `proper-${idx}`,
    origin: centroid,
    direction: [
      Number(ax.dir.x.toFixed(4)),
      Number(ax.dir.y.toFixed(4)),
      Number(ax.dir.z.toFixed(4)),
    ],
    order: ax.order,
    kind: 'PROPER',
    label: `C${getSubscriptDigit(ax.order)}`,
  }));

  const hasPos = posPlanes.length > 0;
  const hasAos = aosAxes.length > 0;
  const isChiral = !hasPos && !hasCos && !hasAos;
  const hasStereocenters = hasChiralityCenter(atoms);

  const classification: MoleculeSymmetryReport['classification'] = isChiral
    ? 'Chiral (Optically Active)'
    : hasStereocenters && (hasPos || hasCos || hasAos)
      ? 'Achiral (Meso)'
      : 'Achiral';

  let chiralityReason = '';
  if (isChiral) {
    chiralityReason =
      properAxes.length > 0
        ? `No POS (σ), No COS (i), and No AOS (Sₙ). Only proper rotation (C${getSubscriptDigit(properAxes[0].order)}) exists → dissymmetric & non-superimposable mirror image (Chiral).`
        : 'No POS (σ), No COS (i), and No AOS (Sₙ) detected → dissymmetric & non-superimposable mirror image (Chiral).';
  } else {
    const presentParts: string[] = [];
    if (hasPos) presentParts.push(`${validNormals.length}× POS (σ)`);
    if (hasCos) presentParts.push('COS (i)');
    if (hasAos) presentParts.push(`AOS (${aosAxes.map((a) => `S${getSubscriptDigit(a.order)}`).join(', ')})`);
    chiralityReason =
      classification === 'Achiral (Meso)'
        ? `Contains stereocenters neutralized internally by ${presentParts.join(' + ')} → Optically Inactive Meso.`
        : `Superimposable on mirror image due to ${presentParts.join(' + ')}.`;
  }

  const summaryBadges: MoleculeSymmetryReport['summaryBadges'] = [
    {
      code: 'POS',
      present: hasPos,
      label: hasPos ? `POS (${validNormals.length}σ)` : 'No POS',
      detail: hasPos ? 'Plane of symmetry σ present' : 'No internal mirror plane σ',
    },
    {
      code: 'COS',
      present: hasCos,
      label: hasCos ? 'COS (i)' : 'No COS',
      detail: hasCos ? 'Inversion center i at centroid' : 'No center of inversion i',
    },
    {
      code: 'AOS',
      present: hasAos,
      label: hasAos ? `AOS (${aosAxes[0].label.split(' ')[0]})` : 'No AOS',
      detail: hasAos
        ? `Alternating improper axis ${aosAxes.map((a) => `S${getSubscriptDigit(a.order)}`).join(', ')}`
        : 'No Sₙ (n ≥ 3) alternating axis',
    },
    {
      code: isChiral ? 'CHIRAL' : 'ACHIRAL',
      present: true,
      label: classification,
      detail: chiralityReason,
    },
  ];

  return {
    centroid,
    hasPos,
    hasCos,
    hasAos,
    posCount: validNormals.length,
    aosCount: aosAxesRaw.length,
    properAxisCount: properAxesRaw.length,
    posPlanes,
    cosCenter,
    aosAxes,
    properAxes,
    isChiral,
    classification,
    chiralityReason,
    summaryBadges,
  };
}
