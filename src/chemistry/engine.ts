import type {
  Atom3D,
  Bond3D,
  BondStereo,
  BuilderPiece,
  GeometryConstraints,
  Hybridization,
  LocalStereoSummary,
  Molecule3D,
} from '../types/chemistry';
import {
  ATOMIC_MASSES,
  ATOMIC_NUMBERS,
  getStandardValence,
} from './elements';

export interface FormulaParseResult {
  counts: Record<string, number>;
  molarMass: number;
  dbe: number;
  composition: Array<{
    element: string;
    count: number;
    massContribution: number;
    percentage: number;
  }>;
}

/**
 * Recursive chemical formula parser supporting nested (), [], and hydrates (e.g. CuSO4.5H2O, Fe2(SO4)3, Ca(OH)2).
 */
export function parseChemicalFormula(rawFormula: string): FormulaParseResult {
  const cleaned = rawFormula.trim().replace(/\s+/g, '');
  if (!cleaned) {
    throw new Error('Please enter a chemical formula (e.g., C6H8O7 or CuSO4.5H2O).');
  }

  const totalCounts: Record<string, number> = {};
  const parts = cleaned.split(/[·.]/);

  for (const part of parts) {
    if (!part) continue;
    let idx = 0;
    let partMultiplier = 1;
    const leadingDigits = part.match(/^(\d+)/);
    if (leadingDigits) {
      partMultiplier = parseInt(leadingDigits[1], 10);
      idx = leadingDigits[1].length;
    }

    const parseGroup = (): Record<string, number> => {
      const local: Record<string, number> = {};
      while (idx < part.length) {
        const ch = part[idx];
        if (ch === '(' || ch === '[') {
          const closing = ch === '(' ? ')' : ']';
          idx += 1;
          const nested = parseGroup();
          if (part[idx] !== closing) {
            throw new Error(`Unmatched "${ch}" in formula "${rawFormula}".`);
          }
          idx += 1;
          const mult = readNumber();
          for (const [el, count] of Object.entries(nested)) {
            local[el] = (local[el] || 0) + count * mult;
          }
        } else if (ch === ')' || ch === ']') {
          break;
        } else if (/[A-Z]/.test(ch)) {
          let sym = ch;
          idx += 1;
          while (idx < part.length && /[a-z]/.test(part[idx])) {
            sym += part[idx];
            idx += 1;
          }
          if (!(sym in ATOMIC_MASSES)) {
            throw new Error(`Unknown element symbol "${sym}" in formula.`);
          }
          const count = readNumber();
          local[sym] = (local[sym] || 0) + count;
        } else {
          throw new Error(`Unexpected character "${ch}" in formula "${rawFormula}".`);
        }
      }
      return local;
    };

    const readNumber = (): number => {
      let numStr = '';
      while (idx < part.length && /\d/.test(part[idx])) {
        numStr += part[idx];
        idx += 1;
      }
      return numStr ? parseInt(numStr, 10) : 1;
    };

    const partCounts = parseGroup();
    if (idx < part.length) {
      throw new Error(`Unexpected token "${part[idx]}" in formula "${rawFormula}".`);
    }
    for (const [el, count] of Object.entries(partCounts)) {
      totalCounts[el] = (totalCounts[el] || 0) + count * partMultiplier;
    }
  }

  let molarMass = 0;
  for (const [el, count] of Object.entries(totalCounts)) {
    molarMass += (ATOMIC_MASSES[el] ?? 12.011) * count;
  }

  const composition = Object.entries(totalCounts)
    .map(([element, count]) => {
      const massContribution = (ATOMIC_MASSES[element] ?? 12.011) * count;
      return {
        element,
        count,
        massContribution: Number(massContribution.toFixed(4)),
        percentage: molarMass > 0 ? Number(((massContribution / molarMass) * 100).toFixed(2)) : 0,
      };
    })
    .sort((a, b) => b.percentage - a.percentage);

  const dbe = computeDBE(totalCounts);

  return {
    counts: totalCounts,
    molarMass: Number(molarMass.toFixed(3)),
    dbe,
    composition,
  };
}

/**
 * Degree of Unsaturation (DBE / IHD) = C - H/2 - X/2 + N/2 + 1
 */
export function computeDBE(counts: Record<string, number>): number {
  const c = (counts.C || 0) + (counts.Si || 0);
  const h = (counts.H || 0) + (counts.D || 0) + (counts.T || 0);
  const x = (counts.F || 0) + (counts.Cl || 0) + (counts.Br || 0) + (counts.I || 0);
  const n = (counts.N || 0) + (counts.P || 0);
  if (c === 0 && h === 0 && x === 0 && n === 0) return 0;
  return Number((c - h / 2 - x / 2 + n / 2 + 1).toFixed(1));
}

export function describeDbeInterpretations(dbe: number): string[] {
  if (dbe < 0) return ['Invalid / radical or ionic formula (negative DBE).'];
  if (dbe === 0) return ['Fully saturated acyclic compound (0 rings, 0 π-bonds).'];
  if (!Number.isInteger(dbe)) {
    return ['Fractional DBE indicates an odd-electron radical or charged ion.'];
  }
  const interpretations: string[] = [];
  if (dbe >= 4) {
    interpretations.push(
      `Benzene / aromatic ring (1 ring + 3 π-bonds = 4 DBE)${dbe > 4 ? ` + ${dbe - 4} additional ring/π-bond(s)` : ''}`,
    );
  }
  if (dbe === 1) {
    interpretations.push('1 double bond (C=C, C=O, or C=N)');
    interpretations.push('OR 1 ring (cycloalkane / cyclic ether)');
  } else if (dbe === 2) {
    interpretations.push('1 triple bond (C≡C or C≡N)');
    interpretations.push('OR 2 double bonds (diene / allene / dicarbonyl)');
    interpretations.push('OR 1 ring + 1 double bond (cycloalkene / lactone)');
    interpretations.push('OR 2 fused/spiro rings (bicycloalkane)');
  } else if (dbe === 3) {
    interpretations.push('1 triple bond + 1 double bond (enyne)');
    interpretations.push('OR 3 double bonds (triene)');
    interpretations.push('OR 1 ring + 2 double bonds (cyclohexadiene)');
    interpretations.push('OR 2 rings + 1 double bond');
  } else {
    const maxTriple = Math.floor(dbe / 2);
    interpretations.push(`${dbe} double bonds (polyene / polycarbonyl)`);
    interpretations.push(`${maxTriple} triple bond(s)${dbe % 2 === 1 ? ' + 1 double bond or ring' : ''}`);
    interpretations.push(`1 ring + ${dbe - 1} π-bonds (or ${Math.min(3, dbe)} rings + ${Math.max(0, dbe - 3)} π-bonds)`);
  }
  return interpretations;
}

/**
 * Hill system formula: C first, then H, then remaining elements alphabetically.
 */
export function formatHillFormula(counts: Record<string, number>): string {
  const keys = Object.keys(counts).filter((k) => counts[k] > 0);
  const ordered: string[] = [];
  if (counts.C) {
    ordered.push('C');
    if (counts.H) ordered.push('H');
    for (const k of keys.filter((x) => x !== 'C' && x !== 'H').sort()) {
      ordered.push(k);
    }
  } else {
    ordered.push(...keys.sort());
  }
  return ordered.map((el) => `${el}${counts[el] > 1 ? counts[el] : ''}`).join('');
}

export function computeFormulaAndMW(atoms: Atom3D[]): {
  formula: string;
  molecularWeight: number;
  counts: Record<string, number>;
} {
  const counts: Record<string, number> = {};
  let mw = 0;
  for (const a of atoms) {
    counts[a.element] = (counts[a.element] || 0) + 1;
    mw += ATOMIC_MASSES[a.element] ?? 12.011;
  }
  return {
    formula: formatHillFormula(counts) || '—',
    molecularWeight: Number(mw.toFixed(2)),
    counts,
  };
}

export function centerAtoms(atoms: Atom3D[]): Atom3D[] {
  if (atoms.length === 0) return [];
  let cx = 0;
  let cy = 0;
  let cz = 0;
  for (const a of atoms) {
    cx += a.x;
    cy += a.y;
    cz += a.z;
  }
  cx /= atoms.length;
  cy /= atoms.length;
  cz /= atoms.length;
  return atoms.map((a) => ({
    ...a,
    x: Number((a.x - cx).toFixed(4)),
    y: Number((a.y - cy).toFixed(4)),
    z: Number((a.z - cz).toFixed(4)),
  }));
}

export function recomputeHybridizations(atoms: Atom3D[], bonds: Bond3D[]): Atom3D[] {
  const bondMap = new Map<number, Bond3D[]>();
  for (const a of atoms) bondMap.set(a.id, []);
  for (const b of bonds) {
    bondMap.get(b.fromId)?.push(b);
    bondMap.get(b.toId)?.push(b);
  }

  return atoms.map((atom) => {
    if (atom.element === 'H' || atom.element === 'D' || atom.element === 'T') {
      return { ...atom, hybridization: 'NONE' as Hybridization };
    }
    const adj = bondMap.get(atom.id) || [];
    const maxOrder = adj.reduce((m, b) => Math.max(m, b.order), 1);
    const doubleCount = adj.filter((b) => b.order === 2).length;
    const tripleCount = adj.filter((b) => b.order === 3).length;

    let hyb: Hybridization = 'SP3';
    if (tripleCount >= 1 || doubleCount >= 2) {
      hyb = 'SP';
    } else if (maxOrder === 2) {
      hyb = 'SP2';
    } else if (atom.element === 'B') {
      hyb = 'SP2';
    } else {
      hyb = 'SP3';
    }
    return { ...atom, hybridization: hyb };
  });
}

function getAdjacency(
  atoms: Atom3D[],
  bonds: Bond3D[],
): {
  atomById: Map<number, Atom3D>;
  neighbors: Map<number, Array<{ id: number; order: 1 | 2 | 3 }>>;
} {
  const atomById = new Map<number, Atom3D>();
  const neighbors = new Map<number, Array<{ id: number; order: 1 | 2 | 3 }>>();
  for (const a of atoms) {
    atomById.set(a.id, a);
    neighbors.set(a.id, []);
  }
  for (const b of bonds) {
    neighbors.get(b.fromId)?.push({ id: b.toId, order: b.order });
    neighbors.get(b.toId)?.push({ id: b.fromId, order: b.order });
  }
  return { atomById, neighbors };
}

/**
 * Generates a canonical CIP breadth-first priority tuple for a substituent branch starting at `startId`
 * coming from `parentId`, expanding double/triple bonds with phantom atoms per IUPAC CIP rules.
 */
function buildCipSignature(
  startId: number,
  parentId: number,
  atomById: Map<number, Atom3D>,
  neighbors: Map<number, Array<{ id: number; order: 1 | 2 | 3 }>>,
  maxDepth = 5,
): number[][] {
  const layers: number[][] = [];
  type Node = { id: number; via: number; phantomZ?: number };
  let frontier: Node[] = [{ id: startId, via: parentId }];
  const visitedEdges = new Set<string>([`${parentId}-${startId}`]);

  for (let depth = 0; depth < maxDepth && frontier.length > 0; depth++) {
    const zValues: number[] = [];
    const nextFrontier: Node[] = [];

    for (const node of frontier) {
      if (node.phantomZ !== undefined) {
        zValues.push(node.phantomZ);
        continue;
      }
      const atom = atomById.get(node.id);
      if (!atom) continue;
      // Distinguish isotopes (D > H) by adding fractional atomic mass weight
      const baseZ = ATOMIC_NUMBERS[atom.element] ?? 6;
      const massBonus = (ATOMIC_MASSES[atom.element] ?? 12) * 0.0001;
      zValues.push(baseZ + massBonus);

      const adj = neighbors.get(node.id) || [];
      for (const edge of adj) {
        if (edge.id === node.via) {
          // Multiple bond back to parent adds phantom copies of parent atom
          if (edge.order > 1) {
            const parentAtom = atomById.get(node.via);
            const pZ = ATOMIC_NUMBERS[parentAtom?.element ?? 'C'] ?? 6;
            for (let k = 1; k < edge.order; k++) {
              nextFrontier.push({ id: -1, via: node.id, phantomZ: pZ });
            }
          }
          continue;
        }
        const edgeKey = `${node.id}-${edge.id}`;
        const childAtom = atomById.get(edge.id);
        const cZ = ATOMIC_NUMBERS[childAtom?.element ?? 'C'] ?? 6;
        if (!visitedEdges.has(edgeKey)) {
          visitedEdges.add(edgeKey);
          nextFrontier.push({ id: edge.id, via: node.id });
        } else {
          // Ring closure phantom atom
          nextFrontier.push({ id: -1, via: node.id, phantomZ: cZ });
        }
        // Multiple bond forward adds phantom copies of child atom
        for (let k = 1; k < edge.order; k++) {
          nextFrontier.push({ id: -1, via: node.id, phantomZ: cZ });
        }
      }
    }

    zValues.sort((a, b) => b - a);
    layers.push(zValues);
    frontier = nextFrontier;
  }

  return layers;
}

function compareCipSignatures(a: number[][], b: number[][]): number {
  const maxL = Math.max(a.length, b.length);
  for (let i = 0; i < maxL; i++) {
    const la = a[i] || [];
    const lb = b[i] || [];
    const maxLen = Math.max(la.length, lb.length);
    for (let j = 0; j < maxLen; j++) {
      const va = la[j] ?? -1;
      const vb = lb[j] ?? -1;
      if (Math.abs(va - vb) > 1e-6) {
        return va > vb ? 1 : -1;
      }
    }
  }
  return 0;
}

function describeGroupLabel(
  startId: number,
  parentId: number,
  atomById: Map<number, Atom3D>,
  neighbors: Map<number, Array<{ id: number; order: 1 | 2 | 3 }>>,
): string {
  const root = atomById.get(startId);
  if (!root) return '?';
  const adj = (neighbors.get(startId) || []).filter((e) => e.id !== parentId);
  if (adj.length === 0) return `-${root.element}`;

  // Build concise functional group hint
  const counts: Record<string, number> = {};
  let hasDoubleO = false;
  let hasSingleO = false;
  for (const e of adj) {
    const n = atomById.get(e.id);
    if (!n) continue;
    counts[n.element] = (counts[n.element] || 0) + 1;
    if (n.element === 'O' && e.order === 2) hasDoubleO = true;
    if (n.element === 'O' && e.order === 1) hasSingleO = true;
  }

  if (root.element === 'O' && counts.H === 1 && adj.length === 1) return '-OH';
  if (root.element === 'C' && hasDoubleO && hasSingleO) return '-COOH';
  if (root.element === 'C' && hasDoubleO && counts.H === 1) return '-CHO';
  if (root.element === 'C' && counts.H === 3 && adj.length === 3) return '-CH3';
  if (root.element === 'N' && counts.H === 2 && adj.length === 2) return '-NH2';
  if (root.element === 'C' && counts.H === 2 && counts.C === 1) return '-CH2R';
  if (root.element === 'C' && counts.H === 2 && counts.O === 1) return '-CH2OH';
  return `-${root.element}(${adj
    .map((e) => atomById.get(e.id)?.element ?? '')
    .join('')})`;
}

/**
 * Signed 3D determinant for R/S assignment:
 * Looking down vector C -> p4, if p1 -> p2 -> p3 is clockwise => R, else S.
 * Using v_i = pos(p_i) - pos(C):
 * Viewing from C towards p4 means p4 is away (into screen).
 * In a right-handed coordinate system, (v1 - v4) x (v2 - v4) · (v3 - v4) > 0 corresponds to S or R;
 * Let's verify explicitly with canonical vectors:
 * C=(0,0,0), p4=(0,0,-1) [away from viewer looking from +Z],
 * p1=(0,1,0) [12 o'clock], p2=(1,0,0) [3 o'clock], p3=(-1,0,0) [9 o'clock] => CLOCKWISE => (R).
 * Compute u1 = p1 - p4 = (0,1,1), u2 = p2 - p4 = (1,0,1), u3 = p3 - p4 = (-1,0,1).
 * u1 x u2 = (1*1 - 1*0, 1*1 - 0*1, 0*0 - 1*1) = (1, 1, -1).
 * (u1 x u2) · u3 = 1*(-1) + 1*(0) + (-1)*(1) = -2 < 0!
 * Therefore: det(u1, u2, u3) < 0 => CLOCKWISE => 'R'; det(u1, u2, u3) > 0 => COUNTERCLOCKWISE => 'S'!
 */
export function determineRSFrom3D(
  p1: { x: number; y: number; z: number },
  p2: { x: number; y: number; z: number },
  p3: { x: number; y: number; z: number },
  p4: { x: number; y: number; z: number },
): 'R' | 'S' {
  const u1x = p1.x - p4.x;
  const u1y = p1.y - p4.y;
  const u1z = p1.z - p4.z;

  const u2x = p2.x - p4.x;
  const u2y = p2.y - p4.y;
  const u2z = p2.z - p4.z;

  const u3x = p3.x - p4.x;
  const u3y = p3.y - p4.y;
  const u3z = p3.z - p4.z;

  const cx = u1y * u2z - u1z * u2y;
  const cy = u1z * u2x - u1x * u2z;
  const cz = u1x * u2y - u1y * u2x;

  const det = cx * u3x + cy * u3y + cz * u3z;
  return det < 0 ? 'R' : 'S';
}

export function analyzeLocalStereochemistry(
  rawAtoms: Atom3D[],
  bonds: Bond3D[],
): { summary: LocalStereoSummary; annotatedAtoms: Atom3D[] } {
  const atoms = recomputeHybridizations(rawAtoms, bonds);
  const { formula, molecularWeight, counts } = computeFormulaAndMW(atoms);
  const hasCarbonBackbone = (counts.C || 0) + (counts.Si || 0) > 0;
  const dbe = hasCarbonBackbone ? computeDBE(counts) : 0;
  const { atomById, neighbors } = getAdjacency(atoms, bonds);

  const hybridizationCounts = { SP3: 0, SP2: 0, SP: 0 };
  const valenceWarnings: string[] = [];

  const EXPANDED_OCTET_MAX: Record<string, number> = {
    N: 4,
    B: 4,
    Al: 4,
    P: 6,
    As: 6,
    Sb: 6,
    S: 6,
    Se: 6,
    Te: 6,
    Cl: 7,
    Br: 7,
    I: 7,
    Kr: 4,
    Xe: 8,
    Pt: 6,
    Fe: 6,
    Co: 6,
    Ni: 6,
    Cu: 6,
    Cr: 6,
    Mn: 7,
    Zn: 6,
    Pd: 6,
    Rh: 6,
    Ru: 8,
    Ir: 6,
    Os: 8,
    Ti: 6,
    V: 6,
  };

  for (const atom of atoms) {
    if (atom.hybridization === 'SP3') hybridizationCounts.SP3 += 1;
    if (atom.hybridization === 'SP2') hybridizationCounts.SP2 += 1;
    if (atom.hybridization === 'SP') hybridizationCounts.SP += 1;

    const adj = neighbors.get(atom.id) || [];
    const totalOrder = adj.reduce((acc, e) => acc + e.order, 0);

    // 3c-2e bridging hydrogen in boranes / alanes (e.g. Diborane B2H6)
    const isBridgingHydride =
      (atom.element === 'H' || atom.element === 'D' || atom.element === 'T') &&
      adj.length === 2 &&
      adj.every((e) => {
        const nb = atomById.get(e.id);
        return e.order === 1 && (nb?.element === 'B' || nb?.element === 'Al');
      });

    const maxVal = isBridgingHydride
      ? 2
      : (EXPANDED_OCTET_MAX[atom.element] ?? getStandardValence(atom.element));

    if (totalOrder > maxVal) {
      valenceWarnings.push(
        `${atom.element}#${atom.id} exceeds standard valence (${totalOrder}/${maxVal})`,
      );
    }
  }

  // Detect chiral centers
  const chiralCenters: LocalStereoSummary['chiralCenters'] = [];
  const chiralMap = new Map<number, 'R' | 'S'>();
  const cipPriorityMap = new Map<number, 1 | 2 | 3 | 4>();

  for (const atom of atoms) {
    if (atom.element !== 'C' || atom.hybridization !== 'SP3') continue;
    const adj = neighbors.get(atom.id) || [];
    if (adj.length !== 4 || adj.some((e) => e.order !== 1)) continue;

    const scored = adj.map((edge) => ({
      atomId: edge.id,
      sig: buildCipSignature(edge.id, atom.id, atomById, neighbors, 6),
      label: describeGroupLabel(edge.id, atom.id, atomById, neighbors),
    }));

    // Verify all 4 groups are strictly distinct by CIP signature
    let allDistinct = true;
    for (let i = 0; i < scored.length; i++) {
      for (let j = i + 1; j < scored.length; j++) {
        if (compareCipSignatures(scored[i].sig, scored[j].sig) === 0) {
          allDistinct = false;
          break;
        }
      }
      if (!allDistinct) break;
    }
    if (!allDistinct) continue;

    // Sort highest priority first (rank 1 -> 4)
    scored.sort((a, b) => compareCipSignatures(b.sig, a.sig));

    const p1 = atomById.get(scored[0].atomId)!;
    const p2 = atomById.get(scored[1].atomId)!;
    const p3 = atomById.get(scored[2].atomId)!;
    const p4 = atomById.get(scored[3].atomId)!;

    const config = determineRSFrom3D(p1, p2, p3, p4);
    chiralMap.set(atom.id, config);

    const priorities = scored.map((s, idx) => ({
      atomId: s.atomId,
      rank: (idx + 1) as 1 | 2 | 3 | 4,
      label: s.label,
    }));

    // Assign CIP priority badges on substituents of the first chiral center (or non-conflicting centers)
    if (chiralCenters.length === 0) {
      for (const p of priorities) {
        cipPriorityMap.set(p.atomId, p.rank);
      }
    }

    chiralCenters.push({
      atomId: atom.id,
      configuration: config,
      priorities,
    });
  }

  // Detect E/Z geometric isomerism on C=C double bonds
  let geometricConfig: 'E' | 'Z' | 'None' = 'None';
  let geometricBonds = 0;

  for (const bond of bonds) {
    if (bond.order !== 2) continue;
    const a = atomById.get(bond.fromId);
    const b = atomById.get(bond.toId);
    if (!a || !b || a.element !== 'C' || b.element !== 'C') continue;

    const aSubs = (neighbors.get(a.id) || []).filter((e) => e.id !== b.id);
    const bSubs = (neighbors.get(b.id) || []).filter((e) => e.id !== a.id);
    if (aSubs.length !== 2 || bSubs.length !== 2) continue;

    const aSig0 = buildCipSignature(aSubs[0].id, a.id, atomById, neighbors, 5);
    const aSig1 = buildCipSignature(aSubs[1].id, a.id, atomById, neighbors, 5);
    const cmpA = compareCipSignatures(aSig0, aSig1);
    if (cmpA === 0) continue;

    const bSig0 = buildCipSignature(bSubs[0].id, b.id, atomById, neighbors, 5);
    const bSig1 = buildCipSignature(bSubs[1].id, b.id, atomById, neighbors, 5);
    const cmpB = compareCipSignatures(bSig0, bSig1);
    if (cmpB === 0) continue;

    geometricBonds += 1;
    const aHigh = atomById.get(cmpA > 0 ? aSubs[0].id : aSubs[1].id)!;
    const bHigh = atomById.get(cmpB > 0 ? bSubs[0].id : bSubs[1].id)!;

    // Project (aHigh - a) and (bHigh - b) perpendicular to double-bond axis (b - a)
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const abz = b.z - a.z;
    const abLenSq = abx * abx + aby * aby + abz * abz || 1;

    const va = { x: aHigh.x - a.x, y: aHigh.y - a.y, z: aHigh.z - a.z };
    const vb = { x: bHigh.x - b.x, y: bHigh.y - b.y, z: bHigh.z - b.z };

    const projA = (va.x * abx + va.y * aby + va.z * abz) / abLenSq;
    const perpA = {
      x: va.x - projA * abx,
      y: va.y - projA * aby,
      z: va.z - projA * abz,
    };

    const projB = (vb.x * abx + vb.y * aby + vb.z * abz) / abLenSq;
    const perpB = {
      x: vb.x - projB * abx,
      y: vb.y - projB * aby,
      z: vb.z - projB * abz,
    };

    const dot = perpA.x * perpB.x + perpA.y * perpB.y + perpA.z * perpB.z;
    geometricConfig = dot >= 0 ? 'Z' : 'E';
  }

  // Detect Meso condition (even number of chiral centers with balanced R & S and identical substituent signatures)
  let opticalActivity: LocalStereoSummary['opticalActivity'] = 'Achiral';
  if (chiralCenters.length > 0) {
    const rCount = chiralCenters.filter((c) => c.configuration === 'R').length;
    const sCount = chiralCenters.filter((c) => c.configuration === 'S').length;
    const isBalancedPair =
      chiralCenters.length === 2 &&
      rCount === 1 &&
      sCount === 1 &&
      chiralCenters[0].priorities.map((p) => p.label).join('|') ===
        chiralCenters[1].priorities.map((p) => p.label).join('|');
    opticalActivity = isBalancedPair ? 'Optically Inactive (Meso)' : 'Optically Active';
  }

  const totalCenters = chiralCenters.length + geometricBonds;
  const totalStereoisomersEstimate =
    opticalActivity === 'Optically Inactive (Meso)'
      ? Math.max(1, Math.pow(2, totalCenters) - 1)
      : Math.pow(2, totalCenters);

  const annotatedAtoms: Atom3D[] = atoms.map((a) => ({
    ...a,
    chiralLabel: chiralMap.get(a.id),
    cipPriority: cipPriorityMap.get(a.id),
  }));

  return {
    annotatedAtoms,
    summary: {
      formula,
      molecularWeight,
      dbe,
      hybridizationCounts,
      chiralCenters,
      geometricConfig,
      opticalActivity,
      totalStereoisomersEstimate,
      valenceWarnings,
    },
  };
}

export function measureDistance(
  a: { x: number; y: number; z: number },
  b: { x: number; y: number; z: number },
): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return Number(Math.sqrt(dx * dx + dy * dy + dz * dz).toFixed(3));
}

export function measureAngle(
  a: { x: number; y: number; z: number },
  vertex: { x: number; y: number; z: number },
  c: { x: number; y: number; z: number },
): number {
  const v1x = a.x - vertex.x;
  const v1y = a.y - vertex.y;
  const v1z = a.z - vertex.z;
  const v2x = c.x - vertex.x;
  const v2y = c.y - vertex.y;
  const v2z = c.z - vertex.z;

  const mag1 = Math.sqrt(v1x * v1x + v1y * v1y + v1z * v1z);
  const mag2 = Math.sqrt(v2x * v2x + v2y * v2y + v2z * v2z);
  if (mag1 < 1e-6 || mag2 < 1e-6) return 0;

  const cosTheta = Math.max(
    -1,
    Math.min(1, (v1x * v2x + v1y * v2y + v1z * v2z) / (mag1 * mag2)),
  );
  return Number(((Math.acos(cosTheta) * 180) / Math.PI).toFixed(1));
}

export function reflectMoleculeMirror(molecule: Molecule3D): Molecule3D {
  const mirroredAtoms = molecule.atoms.map((a) => ({
    ...a,
    x: Number((-a.x).toFixed(4)),
  }));
  const { annotatedAtoms, summary } = analyzeLocalStereochemistry(
    mirroredAtoms,
    molecule.bonds,
  );
  return {
    ...molecule,
    id: `${molecule.id}_mirror`,
    iupacName: `Mirror Image of ${molecule.iupacName}`,
    commonName: `Mirror (${molecule.commonName})`,
    atoms: annotatedAtoms,
    formula: summary.formula,
    molecularWeight: summary.molecularWeight,
  };
}

/**
 * Invert chirality at a selected tetrahedral stereocenter by reflecting the positions of its two lightest substituent subgraphs across the plane of the remaining two bonds.
 */
export function invertChiralityAtAtom(
  molecule: Molecule3D,
  centerAtomId: number,
): Molecule3D {
  const { atomById, neighbors } = getAdjacency(molecule.atoms, molecule.bonds);
  const center = atomById.get(centerAtomId);
  if (!center) return molecule;

  const adj = neighbors.get(centerAtomId) || [];
  if (adj.length < 2) return molecule;

  // Pick two non-ring substituent branches to swap coordinates/orientations
  const getBranchIds = (startId: number): Set<number> => {
    const visited = new Set<number>([centerAtomId]);
    const branch = new Set<number>();
    const queue = [startId];
    while (queue.length > 0) {
      const curr = queue.shift()!;
      if (visited.has(curr)) continue;
      visited.add(curr);
      branch.add(curr);
      for (const n of neighbors.get(curr) || []) {
        if (!visited.has(n.id)) queue.push(n.id);
      }
    }
    return branch;
  };

  // Find two disjoint branches (preferring smaller ones)
  const branches = adj
    .map((e) => ({ rootId: e.id, ids: getBranchIds(e.id) }))
    .sort((a, b) => a.ids.size - b.ids.size);

  const b1 = branches[0];
  const b2 = branches.find((b) => {
    if (b.rootId === b1.rootId) return false;
    for (const id of b.ids) {
      if (b1.ids.has(id)) return false;
    }
    return true;
  });

  if (!b1 || !b2) {
    // Fallback: reflect entire molecule across X plane
    return reflectMoleculeMirror(molecule);
  }

  const root1 = atomById.get(b1.rootId)!;
  const root2 = atomById.get(b2.rootId)!;

  // Compute unit direction vectors from center to root1 and root2
  const v1 = normalizeVec({
    x: root1.x - center.x,
    y: root1.y - center.y,
    z: root1.z - center.z,
  });
  const v2 = normalizeVec({
    x: root2.x - center.x,
    y: root2.y - center.y,
    z: root2.z - center.z,
  });

  // Bisector axis of v1 and v2; rotating by 180 deg around bisector swaps v1 <-> v2 while preserving bond lengths & internal angles!
  const axis = normalizeVec({
    x: v1.x + v2.x,
    y: v1.y + v2.y,
    z: v1.z + v2.z,
  });

  const rotate180AroundAxis = (p: { x: number; y: number; z: number }) => {
    const rx = p.x - center.x;
    const ry = p.y - center.y;
    const rz = p.z - center.z;
    const dot = rx * axis.x + ry * axis.y + rz * axis.z;
    return {
      x: Number((center.x + 2 * dot * axis.x - rx).toFixed(4)),
      y: Number((center.y + 2 * dot * axis.y - ry).toFixed(4)),
      z: Number((center.z + 2 * dot * axis.z - rz).toFixed(4)),
    };
  };

  const nextAtoms = molecule.atoms.map((a) => {
    if (b1.ids.has(a.id) || b2.ids.has(a.id)) {
      const rotated = rotate180AroundAxis(a);
      return { ...a, ...rotated };
    }
    return a;
  });

  const { annotatedAtoms, summary } = analyzeLocalStereochemistry(
    nextAtoms,
    molecule.bonds,
  );
  return {
    ...molecule,
    iupacName: `${molecule.iupacName} (Inverted)`,
    atoms: annotatedAtoms,
    formula: summary.formula,
    molecularWeight: summary.molecularWeight,
    source: 'BUILDER',
  };
}

type Vec3 = { x: number; y: number; z: number };

function normalizeVec(v: Vec3): Vec3 {
  const len = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
  if (len < 1e-6) return { x: 1, y: 0, z: 0 };
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

function crossVec(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function orthogonalBasis(dir: Vec3): { u: Vec3; v: Vec3 } {
  const d = normalizeVec(dir);
  const ref = Math.abs(d.y) < 0.85 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
  const u = normalizeVec(crossVec(d, ref));
  const v = normalizeVec(crossVec(d, u));
  return { u, v };
}

function idealBondLength(elA: string, elB: string, order: 1 | 2 | 3): number {
  if (elA === 'H' || elB === 'H' || elA === 'D' || elB === 'D') return 1.09;
  if (order === 3) return 1.2;
  if (order === 2) return elA === 'O' || elB === 'O' ? 1.23 : 1.34;
  if (elA === 'Cl' || elB === 'Cl') return 1.77;
  if (elA === 'Br' || elB === 'Br') return 1.94;
  if (elA === 'I' || elB === 'I') return 2.14;
  if (elA === 'F' || elB === 'F') return 1.35;
  if (elA === 'O' || elB === 'O') return 1.43;
  if (elA === 'N' || elB === 'N') return 1.47;
  if (elA === 'S' || elB === 'S') return 1.82;
  if (elA === 'Se' || elB === 'Se') return 1.95;
  if (elA === 'Si' || elB === 'Si') return 1.86;
  if (elA === 'B' || elB === 'B') return 1.56;
  if (elA === 'P' || elB === 'P') return 1.84;
  return 1.54;
}

/**
 * Computes the optimal next VSEPR unit vector away from existing bonded neighbors around `anchor`.
 */
function findOptimalVseprDirection(
  anchor: Atom3D,
  neighborPositions: Vec3[],
  targetOrder: 1 | 2 | 3,
): Vec3 {
  if (neighborPositions.length === 0) {
    return { x: 1, y: 0, z: 0 };
  }
  const dirs = neighborPositions.map((p) =>
    normalizeVec({ x: p.x - anchor.x, y: p.y - anchor.y, z: p.z - anchor.z }),
  );

  if (dirs.length === 1) {
    const d0 = dirs[0];
    if (targetOrder === 3) {
      return { x: -d0.x, y: -d0.y, z: -d0.z };
    }
    const angleDeg = targetOrder === 2 ? 120 : 109.5;
    const rad = (angleDeg * Math.PI) / 180;
    const { u } = orthogonalBasis(d0);
    const cosA = Math.cos(rad);
    const sinA = Math.sin(rad);
    return normalizeVec({
      x: d0.x * cosA + u.x * sinA,
      y: d0.y * cosA + u.y * sinA,
      z: d0.z * cosA + u.z * sinA,
    });
  }

  if (dirs.length === 2) {
    const bisector = normalizeVec({
      x: -(dirs[0].x + dirs[1].x),
      y: -(dirs[0].y + dirs[1].y),
      z: -(dirs[0].z + dirs[1].z),
    });
    if (targetOrder === 2) return bisector;
    const normal = normalizeVec(crossVec(dirs[0], dirs[1]));
    const tilt = (54.75 * Math.PI) / 180;
    return normalizeVec({
      x: bisector.x * Math.cos(tilt) + normal.x * Math.sin(tilt),
      y: bisector.y * Math.cos(tilt) + normal.y * Math.sin(tilt),
      z: bisector.z * Math.cos(tilt) + normal.z * Math.sin(tilt),
    });
  }

  // 3+ neighbors: point strictly opposite the average vector of existing bonds
  const sum = dirs.reduce(
    (acc, d) => ({ x: acc.x + d.x, y: acc.y + d.y, z: acc.z + d.z }),
    { x: 0, y: 0, z: 0 },
  );
  return normalizeVec({ x: -sum.x, y: -sum.y, z: -sum.z });
}

export const BUILDER_PIECES: BuilderPiece[] = [
  // Bicyclo, Fused Benzene, Bridged & Cage Frameworks (14)
  { id: 'NAPHTHYL', label: 'Naphthyl', formulaTag: 'C10H7', name: 'Naphthyl [4.4.0]', category: 'bicyclo' },
  { id: 'BENZOCYCLOBUTENYL', label: 'Benzo[4.2.0]', formulaTag: 'C8H7', name: 'Benzocyclobutenyl', category: 'bicyclo' },
  { id: 'INDANYL', label: 'Indanyl [4.3.0]', formulaTag: 'C9H9', name: 'Indanyl (6,5)', category: 'bicyclo' },
  { id: 'INDOLYL', label: 'Indolyl', formulaTag: 'C8H6N', name: 'Indolyl (Aza-6,5)', category: 'bicyclo' },
  { id: 'NORBORNYL', label: '[2.2.1]', formulaTag: 'C7H11', name: 'Norbornyl', category: 'bicyclo' },
  { id: 'NORBORNENYL', label: '[2.2.1]ene', formulaTag: 'C7H9', name: 'Norbornenyl', category: 'bicyclo' },
  { id: 'BICYCLO_222', label: '[2.2.2]', formulaTag: 'C8H13', name: 'Bicyclo[2.2.2]octyl', category: 'bicyclo' },
  { id: 'BICYCLO_111', label: 'BCP [1.1.1]', formulaTag: 'C5H7', name: 'Bicyclo[1.1.1]pentyl', category: 'bicyclo' },
  { id: 'BICYCLO_110', label: '[1.1.0]', formulaTag: 'C4H5', name: 'Bicyclo[1.1.0]butyl', category: 'bicyclo' },
  { id: 'DECALIN', label: '[4.4.0] Sat', formulaTag: 'C10H17', name: 'Decalin (Fused 6,6)', category: 'bicyclo' },
  { id: 'HYDRINDANE', label: '[4.3.0] Sat', formulaTag: 'C9H15', name: 'Hydrindane (6,5)', category: 'bicyclo' },
  { id: 'OXABICYCLO', label: '7-Oxa[2.2.1]', formulaTag: 'C6H9O', name: 'Oxanorbornyl', category: 'bicyclo' },
  { id: 'ADAMANTYL', label: 'Adamantyl', formulaTag: 'C10H15', name: '1-Adamantyl Cage', category: 'bicyclo' },
  { id: 'SPIROPENTYL', label: 'Spiro[2.2]', formulaTag: 'C5H7', name: 'Spiropentyl', category: 'bicyclo' },

  // Functional Groups (13)
  { id: 'OH', label: '-OH', formulaTag: 'OH', name: 'Hydroxyl', category: 'functional' },
  { id: 'CHO', label: '-CHO', formulaTag: 'CHO', name: 'Aldehyde', category: 'functional' },
  { id: 'COOH', label: '-COOH', formulaTag: 'COOH', name: 'Carboxylic', category: 'functional' },
  { id: 'ACETYL', label: '-COCH₃', formulaTag: 'C2H3O', name: 'Ketone / Acetyl', category: 'functional' },
  { id: 'ESTER', label: '-COOCH₃', formulaTag: 'C2H3O2', name: 'Methyl Ester', category: 'functional' },
  { id: 'AMIDE', label: '-CONH₂', formulaTag: 'CH2NO', name: 'Amide', category: 'functional' },
  { id: 'NH2', label: '-NH₂', formulaTag: 'NH2', name: 'Amine', category: 'functional' },
  { id: 'NME2', label: '-NMe₂', formulaTag: 'C2H6N', name: 'Dimethylamino', category: 'functional' },
  { id: 'NO2', label: '-NO₂', formulaTag: 'NO2', name: 'Nitro', category: 'functional' },
  { id: 'CN', label: '-C≡N', formulaTag: 'CN', name: 'Cyano', category: 'functional' },
  { id: 'OCH3', label: '-OCH₃', formulaTag: 'OCH3', name: 'Methoxy', category: 'functional' },
  { id: 'CF3', label: '-CF₃', formulaTag: 'CF3', name: 'Trifluoromethyl', category: 'functional' },
  { id: 'SO3H', label: '-SO₃H', formulaTag: 'HO3S', name: 'Sulfonic Acid', category: 'functional' },

  // Predefined Chains (9)
  { id: 'CH3', label: '-CH₃', formulaTag: 'CH3', name: 'Methyl', category: 'chain' },
  { id: 'C2H5', label: '-C₂H₅', formulaTag: 'C2H5', name: 'Ethyl', category: 'chain' },
  { id: 'PROPYL', label: '-C₃H₇', formulaTag: 'C3H7', name: 'n-Propyl', category: 'chain' },
  { id: 'ISOPROPYL', label: '-iPr', formulaTag: 'C3H7', name: 'Isopropyl', category: 'chain' },
  { id: 'ISOBUTYL', label: '-iBu', formulaTag: 'C4H9', name: 'Isobutyl', category: 'chain' },
  { id: 'TBUTYL', label: '-tBu', formulaTag: 'C4H9', name: 'tert-Butyl', category: 'chain' },
  { id: 'VINYL', label: '-CH=CH₂', formulaTag: 'C2H3', name: 'Vinyl (sp²)', category: 'chain' },
  { id: 'ALLYL', label: '-CH₂CH=CH₂', formulaTag: 'C3H5', name: 'Allyl', category: 'chain' },
  { id: 'ETHYNYL', label: '-C≡CH', formulaTag: 'C2H', name: 'Ethynyl (sp)', category: 'chain' },

  // Rings & Heterocycles (10)
  { id: 'PHENYL', label: '-C₆H₅', formulaTag: 'C6H5', name: 'Benzene Ring', category: 'ring' },
  { id: 'BIPHENYL_GRP', label: '-C₁₂H₉', formulaTag: 'C12H9', name: 'Biphenyl', category: 'ring' },
  { id: 'CYCLOHEXYL', label: 'c-C₆H₁₁', formulaTag: 'C6H11', name: 'Cyclohexyl', category: 'ring' },
  { id: 'CYCLOPENTYL', label: 'c-C₅H₉', formulaTag: 'C5H9', name: 'Cyclopentyl', category: 'ring' },
  { id: 'CYCLOBUTYL', label: 'c-C₄H₇', formulaTag: 'C4H7', name: 'Cyclobutyl', category: 'ring' },
  { id: 'CYCLOPROPYL', label: 'c-C₃H₅', formulaTag: 'C3H5', name: 'Cyclopropyl', category: 'ring' },
  { id: 'PYRIDYL', label: 'Pyridyl', formulaTag: 'C5H4N', name: 'Pyridine Ring', category: 'ring' },
  { id: 'FURYL', label: 'Furyl', formulaTag: 'C4H3O', name: 'Furan Ring', category: 'ring' },
  { id: 'THIENYL', label: 'Thienyl', formulaTag: 'C4H3S', name: 'Thiophene Ring', category: 'ring' },
  { id: 'EPOXIDE', label: 'Oxirane', formulaTag: 'C2H3O', name: 'Epoxide Ring', category: 'ring' },

  // Heteroatoms, Halogens & Isotopes (14)
  { id: 'C', label: 'C', formulaTag: 'C', name: 'Carbon', category: 'atom' },
  { id: 'N', label: 'N', formulaTag: 'N', name: 'Nitrogen', category: 'atom' },
  { id: 'O', label: 'O', formulaTag: 'O', name: 'Oxygen', category: 'atom' },
  { id: 'SH', label: '-SH', formulaTag: 'SH', name: 'Sulfur / Thiol', category: 'atom' },
  { id: 'P', label: 'P', formulaTag: 'P', name: 'Phosphorus', category: 'atom' },
  { id: 'B', label: 'B', formulaTag: 'B', name: 'Boron', category: 'atom' },
  { id: 'Si', label: 'Si', formulaTag: 'Si', name: 'Silicon', category: 'atom' },
  { id: 'Se', label: 'Se', formulaTag: 'Se', name: 'Selenium', category: 'atom' },
  { id: 'F', label: '-F', formulaTag: 'F', name: 'Fluorine', category: 'atom' },
  { id: 'Cl', label: '-Cl', formulaTag: 'Cl', name: 'Chlorine', category: 'atom' },
  { id: 'Br', label: '-Br', formulaTag: 'Br', name: 'Bromine', category: 'atom' },
  { id: 'I', label: '-I', formulaTag: 'I', name: 'Iodine', category: 'atom' },
  { id: 'H', label: 'H', formulaTag: 'H', name: 'Hydrogen', category: 'atom' },
  { id: 'D', label: 'D (²H)', formulaTag: 'D', name: 'Deuterium', category: 'atom' },
];

export function attachBuilderPiece(
  molecule: Molecule3D,
  targetAtomId: number | null,
  pieceId: string,
  requestedOrder: 1 | 2 | 3 = 1,
  requestedStereo: BondStereo = 'NONE',
): Molecule3D {
  let atoms = molecule.atoms.map((a) => ({ ...a }));
  let bonds = molecule.bonds.map((b) => ({ ...b }));

  if (atoms.length === 0) {
    atoms.push({ id: 0, element: 'C', x: 0, y: 0, z: 0, hybridization: 'SP3' });
  }

  let anchor = atoms.find((a) => a.id === targetAtomId);
  if (!anchor) {
    anchor = atoms.find((a) => a.element === 'C') ?? atoms[0];
  }

  // If clicking a Hydrogen/Deuterium to attach a heavier group, automatically replace that Hydrogen on its parent!
  let replacedDirection: Vec3 | null = null;
  if ((anchor.element === 'H' || anchor.element === 'D') && pieceId !== 'H' && pieceId !== 'D') {
    const parentBond = bonds.find(
      (b) => b.fromId === anchor!.id || b.toId === anchor!.id,
    );
    if (parentBond) {
      const parentId =
        parentBond.fromId === anchor.id ? parentBond.toId : parentBond.fromId;
      const parent = atoms.find((a) => a.id === parentId);
      if (parent) {
        replacedDirection = normalizeVec({
          x: anchor.x - parent.x,
          y: anchor.y - parent.y,
          z: anchor.z - parent.z,
        });
        atoms = atoms.filter((a) => a.id !== anchor!.id);
        bonds = bonds.filter(
          (b) => b.fromId !== anchor!.id && b.toId !== anchor!.id,
        );
        anchor = parent;
      }
    }
  }

  // Check available valence on anchor; if saturated and has H neighbors, replace one H per needed order!
  const getUsedValence = (id: number) =>
    bonds
      .filter((b) => b.fromId === id || b.toId === id)
      .reduce((sum, b) => sum + b.order, 0);

  const maxVal = getStandardValence(anchor.element);
  const singleBondOnlyPieces = new Set([
    'H', 'D', 'Cl', 'Br', 'F', 'I', 'OH', 'NH2', 'NME2', 'SH', 'CH3', 'C2H5', 'PROPYL',
    'ISOPROPYL', 'ISOBUTYL', 'TBUTYL', 'CHO', 'COOH', 'ESTER', 'AMIDE', 'NO2', 'CN',
    'OCH3', 'CF3', 'SO3H', 'VINYL', 'ALLYL', 'ETHYNYL', 'ACETYL', 'PHENYL', 'BIPHENYL_GRP',
    'CYCLOHEXYL', 'CYCLOPENTYL', 'CYCLOBUTYL', 'CYCLOPROPYL', 'PYRIDYL', 'FURYL', 'THIENYL', 'EPOXIDE',
    'NAPHTHYL', 'BENZOCYCLOBUTENYL', 'INDANYL', 'INDOLYL', 'NORBORNYL', 'NORBORNENYL',
    'BICYCLO_222', 'BICYCLO_111', 'BICYCLO_110', 'DECALIN', 'HYDRINDANE',
    'OXABICYCLO', 'ADAMANTYL', 'SPIROPENTYL',
  ]);
  const effectiveOrder: 1 | 2 | 3 = singleBondOnlyPieces.has(pieceId)
    ? 1
    : requestedOrder;

  while (getUsedValence(anchor.id) + effectiveOrder > maxVal) {
    const hBond = bonds.find((b) => {
      if (b.fromId !== anchor!.id && b.toId !== anchor!.id) return false;
      const otherId = b.fromId === anchor!.id ? b.toId : b.fromId;
      return atoms.find((a) => a.id === otherId)?.element === 'H';
    });
    if (!hBond) break;
    const hId = hBond.fromId === anchor.id ? hBond.toId : hBond.fromId;
    const hAtom = atoms.find((a) => a.id === hId);
    if (hAtom && !replacedDirection) {
      replacedDirection = normalizeVec({
        x: hAtom.x - anchor.x,
        y: hAtom.y - anchor.y,
        z: hAtom.z - anchor.z,
      });
    }
    atoms = atoms.filter((a) => a.id !== hId);
    bonds = bonds.filter((b) => b.fromId !== hId && b.toId !== hId);
  }

  let nextId = atoms.reduce((m, a) => Math.max(m, a.id), -1) + 1;
  const addAtom = (element: string, pos: Vec3): Atom3D => {
    const atom: Atom3D = {
      id: nextId++,
      element,
      x: Number(pos.x.toFixed(4)),
      y: Number(pos.y.toFixed(4)),
      z: Number(pos.z.toFixed(4)),
      hybridization: element === 'H' ? 'NONE' : 'SP3',
    };
    atoms.push(atom);
    return atom;
  };
  const addBond = (
    fromId: number,
    toId: number,
    order: 1 | 2 | 3 = 1,
    stereo: BondStereo = 'NONE',
  ) => {
    bonds.push({ fromId, toId, order, stereo });
  };

  const existingNeighbors = bonds
    .filter((b) => b.fromId === anchor!.id || b.toId === anchor!.id)
    .map((b) =>
      atoms.find((a) => a.id === (b.fromId === anchor!.id ? b.toId : b.fromId)),
    )
    .filter((a): a is Atom3D => Boolean(a));

  const dir =
    replacedDirection ??
    findOptimalVseprDirection(anchor, existingNeighbors, effectiveOrder);
  const { u, v } = orthogonalBasis(dir);

  const offset = (base: Vec3, d: Vec3, len: number): Vec3 => ({
    x: base.x + d.x * len,
    y: base.y + d.y * len,
    z: base.z + d.z * len,
  });

  const addImplicitH = (parent: Atom3D, parentIncomingDir: Vec3, count: number) => {
    const { u: bu, v: bv } = orthogonalBasis(parentIncomingDir);
    for (let i = 0; i < count; i++) {
      const phi = (i * 2 * Math.PI) / Math.max(1, count) + 0.4;
      const theta = count === 1 ? (109.5 * Math.PI) / 180 : (70.5 * Math.PI) / 180;
      const hDir = normalizeVec({
        x:
          parentIncomingDir.x * Math.cos(theta) +
          (bu.x * Math.cos(phi) + bv.x * Math.sin(phi)) * Math.sin(theta),
        y:
          parentIncomingDir.y * Math.cos(theta) +
          (bu.y * Math.cos(phi) + bv.y * Math.sin(phi)) * Math.sin(theta),
        z:
          parentIncomingDir.z * Math.cos(theta) +
          (bu.z * Math.cos(phi) + bv.z * Math.sin(phi)) * Math.sin(theta),
      });
      const h = addAtom('H', offset(parent, hDir, 1.09));
      addBond(parent.id, h.id, 1);
    }
  };

  switch (pieceId) {
    case 'OH': {
      const o = addAtom('O', offset(anchor, dir, 1.43));
      addBond(anchor.id, o.id, 1, requestedStereo);
      const hDir = normalizeVec({
        x: dir.x * 0.35 + u.x * 0.93,
        y: dir.y * 0.35 + u.y * 0.93,
        z: dir.z * 0.35 + u.z * 0.93,
      });
      const h = addAtom('H', offset(o, hDir, 0.97));
      addBond(o.id, h.id, 1);
      break;
    }
    case 'SH': {
      const s = addAtom('S', offset(anchor, dir, 1.82));
      addBond(anchor.id, s.id, 1, requestedStereo);
      const hDir = normalizeVec({
        x: dir.x * 0.35 + u.x * 0.93,
        y: dir.y * 0.35 + u.y * 0.93,
        z: dir.z * 0.35 + u.z * 0.93,
      });
      const h = addAtom('H', offset(s, hDir, 1.34));
      addBond(s.id, h.id, 1);
      break;
    }
    case 'NH2': {
      const n = addAtom('N', offset(anchor, dir, 1.47));
      addBond(anchor.id, n.id, 1, requestedStereo);
      addImplicitH(n, dir, 2);
      break;
    }
    case 'CH3': {
      const c = addAtom('C', offset(anchor, dir, 1.54));
      addBond(anchor.id, c.id, 1, requestedStereo);
      addImplicitH(c, dir, 3);
      break;
    }
    case 'C2H5': {
      const c1 = addAtom('C', offset(anchor, dir, 1.54));
      addBond(anchor.id, c1.id, 1, requestedStereo);
      const c2Dir = normalizeVec({
        x: dir.x * 0.33 + u.x * 0.94,
        y: dir.y * 0.33 + u.y * 0.94,
        z: dir.z * 0.33 + u.z * 0.94,
      });
      const c2 = addAtom('C', offset(c1, c2Dir, 1.54));
      addBond(c1.id, c2.id, 1);
      // 2 H on c1
      const h1Dir = normalizeVec({
        x: dir.x * 0.33 - u.x * 0.47 + v.x * 0.81,
        y: dir.y * 0.33 - u.y * 0.47 + v.y * 0.81,
        z: dir.z * 0.33 - u.z * 0.47 + v.z * 0.81,
      });
      const h2Dir = normalizeVec({
        x: dir.x * 0.33 - u.x * 0.47 - v.x * 0.81,
        y: dir.y * 0.33 - u.y * 0.47 - v.y * 0.81,
        z: dir.z * 0.33 - u.z * 0.47 - v.z * 0.81,
      });
      addBond(c1.id, addAtom('H', offset(c1, h1Dir, 1.09)).id, 1);
      addBond(c1.id, addAtom('H', offset(c1, h2Dir, 1.09)).id, 1);
      addImplicitH(c2, c2Dir, 3);
      break;
    }
    case 'CHO': {
      const c = addAtom('C', offset(anchor, dir, 1.51));
      addBond(anchor.id, c.id, 1, requestedStereo);
      const oDir = normalizeVec({
        x: dir.x * 0.5 + u.x * 0.866,
        y: dir.y * 0.5 + u.y * 0.866,
        z: dir.z * 0.5 + u.z * 0.866,
      });
      const hDir = normalizeVec({
        x: dir.x * 0.5 - u.x * 0.866,
        y: dir.y * 0.5 - u.y * 0.866,
        z: dir.z * 0.5 - u.z * 0.866,
      });
      addBond(c.id, addAtom('O', offset(c, oDir, 1.22)).id, 2);
      addBond(c.id, addAtom('H', offset(c, hDir, 1.1)).id, 1);
      break;
    }
    case 'COOH': {
      const c = addAtom('C', offset(anchor, dir, 1.51));
      addBond(anchor.id, c.id, 1, requestedStereo);
      const o1Dir = normalizeVec({
        x: dir.x * 0.5 + u.x * 0.866,
        y: dir.y * 0.5 + u.y * 0.866,
        z: dir.z * 0.5 + u.z * 0.866,
      });
      const o2Dir = normalizeVec({
        x: dir.x * 0.5 - u.x * 0.866,
        y: dir.y * 0.5 - u.y * 0.866,
        z: dir.z * 0.5 - u.z * 0.866,
      });
      addBond(c.id, addAtom('O', offset(c, o1Dir, 1.22)).id, 2);
      const o2 = addAtom('O', offset(c, o2Dir, 1.36));
      addBond(c.id, o2.id, 1);
      addBond(o2.id, addAtom('H', offset(o2, dir, 0.97)).id, 1);
      break;
    }
    case 'NO2': {
      const n = addAtom('N', offset(anchor, dir, 1.48));
      addBond(anchor.id, n.id, 1, requestedStereo);
      const o1Dir = normalizeVec({
        x: dir.x * 0.5 + u.x * 0.866,
        y: dir.y * 0.5 + u.y * 0.866,
        z: dir.z * 0.5 + u.z * 0.866,
      });
      const o2Dir = normalizeVec({
        x: dir.x * 0.5 - u.x * 0.866,
        y: dir.y * 0.5 - u.y * 0.866,
        z: dir.z * 0.5 - u.z * 0.866,
      });
      addBond(n.id, addAtom('O', offset(n, o1Dir, 1.22)).id, 2);
      addBond(n.id, addAtom('O', offset(n, o2Dir, 1.22)).id, 1);
      break;
    }
    case 'CN': {
      const c = addAtom('C', offset(anchor, dir, 1.46));
      addBond(anchor.id, c.id, 1, requestedStereo);
      const n = addAtom('N', offset(c, dir, 1.16));
      addBond(c.id, n.id, 3);
      break;
    }
    case 'OCH3': {
      const o = addAtom('O', offset(anchor, dir, 1.43));
      addBond(anchor.id, o.id, 1, requestedStereo);
      const cDir = normalizeVec({
        x: dir.x * 0.35 + u.x * 0.93,
        y: dir.y * 0.35 + u.y * 0.93,
        z: dir.z * 0.35 + u.z * 0.93,
      });
      const c = addAtom('C', offset(o, cDir, 1.43));
      addBond(o.id, c.id, 1);
      addImplicitH(c, cDir, 3);
      break;
    }
    case 'VINYL': {
      const c1 = addAtom('C', offset(anchor, dir, 1.5));
      addBond(anchor.id, c1.id, 1, requestedStereo);
      const c2Dir = normalizeVec({
        x: dir.x * 0.5 + u.x * 0.866,
        y: dir.y * 0.5 + u.y * 0.866,
        z: dir.z * 0.5 + u.z * 0.866,
      });
      const h1Dir = normalizeVec({
        x: dir.x * 0.5 - u.x * 0.866,
        y: dir.y * 0.5 - u.y * 0.866,
        z: dir.z * 0.5 - u.z * 0.866,
      });
      const c2 = addAtom('C', offset(c1, c2Dir, 1.34));
      addBond(c1.id, c2.id, 2);
      addBond(c1.id, addAtom('H', offset(c1, h1Dir, 1.09)).id, 1);
      addBond(c2.id, addAtom('H', offset(c2, dir, 1.09)).id, 1);
      const h3Dir = normalizeVec({
        x: c2Dir.x * 0.5 + u.x * 0.866,
        y: c2Dir.y * 0.5 + u.y * 0.866,
        z: c2Dir.z * 0.5 + u.z * 0.866,
      });
      addBond(c2.id, addAtom('H', offset(c2, h3Dir, 1.09)).id, 1);
      break;
    }
    case 'ETHYNYL': {
      const c1 = addAtom('C', offset(anchor, dir, 1.47));
      addBond(anchor.id, c1.id, 1, requestedStereo);
      const c2 = addAtom('C', offset(c1, dir, 1.2));
      addBond(c1.id, c2.id, 3);
      addBond(c2.id, addAtom('H', offset(c2, dir, 1.07)).id, 1);
      break;
    }
    case 'ACETYL': {
      const c1 = addAtom('C', offset(anchor, dir, 1.51));
      addBond(anchor.id, c1.id, 1, requestedStereo);
      const oDir = normalizeVec({
        x: dir.x * 0.5 + u.x * 0.866,
        y: dir.y * 0.5 + u.y * 0.866,
        z: dir.z * 0.5 + u.z * 0.866,
      });
      const mDir = normalizeVec({
        x: dir.x * 0.5 - u.x * 0.866,
        y: dir.y * 0.5 - u.y * 0.866,
        z: dir.z * 0.5 - u.z * 0.866,
      });
      addBond(c1.id, addAtom('O', offset(c1, oDir, 1.22)).id, 2);
      const c2 = addAtom('C', offset(c1, mDir, 1.51));
      addBond(c1.id, c2.id, 1);
      addImplicitH(c2, mDir, 3);
      break;
    }
    case 'PHENYL': {
      const r = 1.4;
      const centerPos = offset(anchor, dir, 1.5 + r);
      const ringCarbons: Atom3D[] = [];
      for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI) / 3 + Math.PI;
        const radial = {
          x: dir.x * Math.cos(angle) + u.x * Math.sin(angle),
          y: dir.y * Math.cos(angle) + u.y * Math.sin(angle),
          z: dir.z * Math.cos(angle) + u.z * Math.sin(angle),
        };
        const c = addAtom('C', offset(centerPos, radial, r));
        ringCarbons.push(c);
        if (i > 0) {
          addBond(c.id, addAtom('H', offset(c, radial, 1.09)).id, 1);
        }
      }
      addBond(anchor.id, ringCarbons[0].id, 1, requestedStereo);
      for (let i = 0; i < 6; i++) {
        const next = (i + 1) % 6;
        addBond(ringCarbons[i].id, ringCarbons[next].id, i % 2 === 0 ? 2 : 1);
      }
      break;
    }
    case 'ESTER': {
      const c1 = addAtom('C', offset(anchor, dir, 1.51));
      addBond(anchor.id, c1.id, 1, requestedStereo);
      const o1Dir = normalizeVec({
        x: dir.x * 0.5 + u.x * 0.866,
        y: dir.y * 0.5 + u.y * 0.866,
        z: dir.z * 0.5 + u.z * 0.866,
      });
      const o2Dir = normalizeVec({
        x: dir.x * 0.5 - u.x * 0.866,
        y: dir.y * 0.5 - u.y * 0.866,
        z: dir.z * 0.5 - u.z * 0.866,
      });
      addBond(c1.id, addAtom('O', offset(c1, o1Dir, 1.22)).id, 2);
      const o2 = addAtom('O', offset(c1, o2Dir, 1.36));
      addBond(c1.id, o2.id, 1);
      const cMe = addAtom('C', offset(o2, dir, 1.43));
      addBond(o2.id, cMe.id, 1);
      addImplicitH(cMe, dir, 3);
      break;
    }
    case 'AMIDE': {
      const c1 = addAtom('C', offset(anchor, dir, 1.51));
      addBond(anchor.id, c1.id, 1, requestedStereo);
      const oDir = normalizeVec({
        x: dir.x * 0.5 + u.x * 0.866,
        y: dir.y * 0.5 + u.y * 0.866,
        z: dir.z * 0.5 + u.z * 0.866,
      });
      const nDir = normalizeVec({
        x: dir.x * 0.5 - u.x * 0.866,
        y: dir.y * 0.5 - u.y * 0.866,
        z: dir.z * 0.5 - u.z * 0.866,
      });
      addBond(c1.id, addAtom('O', offset(c1, oDir, 1.23)).id, 2);
      const n = addAtom('N', offset(c1, nDir, 1.35));
      addBond(c1.id, n.id, 1);
      addImplicitH(n, nDir, 2);
      break;
    }
    case 'PROPYL': {
      const c1 = addAtom('C', offset(anchor, dir, 1.54));
      addBond(anchor.id, c1.id, 1, requestedStereo);
      const d2 = normalizeVec({
        x: dir.x * 0.35 + u.x * 0.93,
        y: dir.y * 0.35 + u.y * 0.93,
        z: dir.z * 0.35 + u.z * 0.93,
      });
      const c2 = addAtom('C', offset(c1, d2, 1.54));
      addBond(c1.id, c2.id, 1);
      const d3 = normalizeVec({
        x: dir.x * 0.92 - u.x * 0.38,
        y: dir.y * 0.92 - u.y * 0.38,
        z: dir.z * 0.92 - u.z * 0.38,
      });
      const c3 = addAtom('C', offset(c2, d3, 1.54));
      addBond(c2.id, c3.id, 1);
      addImplicitH(c1, dir, 2);
      addImplicitH(c2, d2, 2);
      addImplicitH(c3, d3, 3);
      break;
    }
    case 'ISOPROPYL': {
      const c1 = addAtom('C', offset(anchor, dir, 1.54));
      addBond(anchor.id, c1.id, 1, requestedStereo);
      const m1Dir = normalizeVec({
        x: dir.x * 0.34 + u.x * 0.82 + v.x * 0.45,
        y: dir.y * 0.34 + u.y * 0.82 + v.y * 0.45,
        z: dir.z * 0.34 + u.z * 0.82 + v.z * 0.45,
      });
      const m2Dir = normalizeVec({
        x: dir.x * 0.34 - u.x * 0.82 + v.x * 0.45,
        y: dir.y * 0.34 - u.y * 0.82 + v.y * 0.45,
        z: dir.z * 0.34 - u.z * 0.82 + v.z * 0.45,
      });
      const hDir = normalizeVec({
        x: dir.x * 0.34 - v.x * 0.94,
        y: dir.y * 0.34 - v.y * 0.94,
        z: dir.z * 0.34 - v.z * 0.94,
      });
      const m1 = addAtom('C', offset(c1, m1Dir, 1.54));
      const m2 = addAtom('C', offset(c1, m2Dir, 1.54));
      addBond(c1.id, m1.id, 1);
      addBond(c1.id, m2.id, 1);
      addBond(c1.id, addAtom('H', offset(c1, hDir, 1.09)).id, 1);
      addImplicitH(m1, m1Dir, 3);
      addImplicitH(m2, m2Dir, 3);
      break;
    }
    case 'TBUTYL': {
      const c1 = addAtom('C', offset(anchor, dir, 1.54));
      addBond(anchor.id, c1.id, 1, requestedStereo);
      for (let i = 0; i < 3; i++) {
        const phi = (i * 2 * Math.PI) / 3 + 0.3;
        const mDir = normalizeVec({
          x: dir.x * 0.33 + (u.x * Math.cos(phi) + v.x * Math.sin(phi)) * 0.94,
          y: dir.y * 0.33 + (u.y * Math.cos(phi) + v.y * Math.sin(phi)) * 0.94,
          z: dir.z * 0.33 + (u.z * Math.cos(phi) + v.z * Math.sin(phi)) * 0.94,
        });
        const mc = addAtom('C', offset(c1, mDir, 1.54));
        addBond(c1.id, mc.id, 1);
        addImplicitH(mc, mDir, 3);
      }
      break;
    }
    case 'CYCLOHEXYL': {
      const r = 1.46;
      const centerPos = offset(anchor, dir, 1.54 + r);
      const ringCarbons: Atom3D[] = [];
      for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI) / 3 + Math.PI;
        const pucker = i % 2 === 0 ? 0.24 : -0.24;
        const radial = {
          x: dir.x * Math.cos(angle) + u.x * Math.sin(angle),
          y: dir.y * Math.cos(angle) + u.y * Math.sin(angle),
          z: dir.z * Math.cos(angle) + u.z * Math.sin(angle),
        };
        const pos = {
          x: centerPos.x + radial.x * r + v.x * pucker,
          y: centerPos.y + radial.y * r + v.y * pucker,
          z: centerPos.z + radial.z * r + v.z * pucker,
        };
        const c = addAtom('C', pos);
        ringCarbons.push(c);
        if (i === 0) {
          addBond(c.id, addAtom('H', offset(c, v, 1.09)).id, 1);
        } else {
          addBond(c.id, addAtom('H', offset(c, radial, 1.09)).id, 1);
          addBond(
            c.id,
            addAtom('H', offset(c, { x: v.x * (i % 2 === 0 ? 1 : -1), y: v.y * (i % 2 === 0 ? 1 : -1), z: v.z * (i % 2 === 0 ? 1 : -1) }, 1.09)).id,
            1,
          );
        }
      }
      addBond(anchor.id, ringCarbons[0].id, 1, requestedStereo);
      for (let i = 0; i < 6; i++) {
        addBond(ringCarbons[i].id, ringCarbons[(i + 1) % 6].id, 1);
      }
      break;
    }
    case 'CYCLOPENTYL': {
      const r = 1.31;
      const centerPos = offset(anchor, dir, 1.54 + r);
      const ringCarbons: Atom3D[] = [];
      for (let i = 0; i < 5; i++) {
        const angle = (i * 2 * Math.PI) / 5 + Math.PI;
        const radial = {
          x: dir.x * Math.cos(angle) + u.x * Math.sin(angle),
          y: dir.y * Math.cos(angle) + u.y * Math.sin(angle),
          z: dir.z * Math.cos(angle) + u.z * Math.sin(angle),
        };
        const c = addAtom('C', offset(centerPos, radial, r));
        ringCarbons.push(c);
        if (i === 0) {
          addBond(c.id, addAtom('H', offset(c, v, 1.09)).id, 1);
        } else {
          addBond(c.id, addAtom('H', offset(c, normalizeVec({ x: radial.x + v.x * 0.7, y: radial.y + v.y * 0.7, z: radial.z + v.z * 0.7 }), 1.09)).id, 1);
          addBond(c.id, addAtom('H', offset(c, normalizeVec({ x: radial.x - v.x * 0.7, y: radial.y - v.y * 0.7, z: radial.z - v.z * 0.7 }), 1.09)).id, 1);
        }
      }
      addBond(anchor.id, ringCarbons[0].id, 1, requestedStereo);
      for (let i = 0; i < 5; i++) {
        addBond(ringCarbons[i].id, ringCarbons[(i + 1) % 5].id, 1);
      }
      break;
    }
    case 'CYCLOPROPYL': {
      const c1 = addAtom('C', offset(anchor, dir, 1.51));
      addBond(anchor.id, c1.id, 1, requestedStereo);
      const c2 = addAtom('C', offset(c1, normalizeVec({ x: dir.x * 0.866 + u.x * 0.5, y: dir.y * 0.866 + u.y * 0.5, z: dir.z * 0.866 + u.z * 0.5 }), 1.51));
      const c3 = addAtom('C', offset(c1, normalizeVec({ x: dir.x * 0.866 - u.x * 0.5, y: dir.y * 0.866 - u.y * 0.5, z: dir.z * 0.866 - u.z * 0.5 }), 1.51));
      addBond(c1.id, c2.id, 1);
      addBond(c1.id, c3.id, 1);
      addBond(c2.id, c3.id, 1);
      addBond(c1.id, addAtom('H', offset(c1, v, 1.08)).id, 1);
      addImplicitH(c2, u, 2);
      addImplicitH(c3, { x: -u.x, y: -u.y, z: -u.z }, 2);
      break;
    }
    case 'PYRIDYL': {
      const r = 1.39;
      const centerPos = offset(anchor, dir, 1.5 + r);
      const ringAtoms: Atom3D[] = [];
      for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI) / 3 + Math.PI;
        const radial = {
          x: dir.x * Math.cos(angle) + u.x * Math.sin(angle),
          y: dir.y * Math.cos(angle) + u.y * Math.sin(angle),
          z: dir.z * Math.cos(angle) + u.z * Math.sin(angle),
        };
        const el = i === 3 ? 'N' : 'C';
        const atom = addAtom(el, offset(centerPos, radial, r));
        ringAtoms.push(atom);
        if (i > 0 && el === 'C') {
          addBond(atom.id, addAtom('H', offset(atom, radial, 1.09)).id, 1);
        }
      }
      addBond(anchor.id, ringAtoms[0].id, 1, requestedStereo);
      for (let i = 0; i < 6; i++) {
        addBond(ringAtoms[i].id, ringAtoms[(i + 1) % 6].id, i % 2 === 0 ? 2 : 1);
      }
      break;
    }
    case 'EPOXIDE': {
      const c1 = addAtom('C', offset(anchor, dir, 1.51));
      addBond(anchor.id, c1.id, 1, requestedStereo);
      const c2 = addAtom('C', offset(c1, normalizeVec({ x: dir.x * 0.866 + u.x * 0.5, y: dir.y * 0.866 + u.y * 0.5, z: dir.z * 0.866 + u.z * 0.5 }), 1.47));
      const ox = addAtom('O', offset(c1, normalizeVec({ x: dir.x * 0.866 - u.x * 0.5, y: dir.y * 0.866 - u.y * 0.5, z: dir.z * 0.866 - u.z * 0.5 }), 1.44));
      addBond(c1.id, c2.id, 1);
      addBond(c1.id, ox.id, 1);
      addBond(c2.id, ox.id, 1);
      addBond(c1.id, addAtom('H', offset(c1, v, 1.09)).id, 1);
      addImplicitH(c2, u, 2);
      break;
    }
    case 'CF3': {
      const c = addAtom('C', offset(anchor, dir, 1.52));
      addBond(anchor.id, c.id, 1, requestedStereo);
      for (let i = 0; i < 3; i++) {
        const phi = (i * 2 * Math.PI) / 3 + 0.3;
        const fDir = normalizeVec({
          x: dir.x * 0.34 + (u.x * Math.cos(phi) + v.x * Math.sin(phi)) * 0.94,
          y: dir.y * 0.34 + (u.y * Math.cos(phi) + v.y * Math.sin(phi)) * 0.94,
          z: dir.z * 0.34 + (u.z * Math.cos(phi) + v.z * Math.sin(phi)) * 0.94,
        });
        addBond(c.id, addAtom('F', offset(c, fDir, 1.35)).id, 1);
      }
      break;
    }
    case 'SO3H': {
      const s = addAtom('S', offset(anchor, dir, 1.78));
      addBond(anchor.id, s.id, 1, requestedStereo);
      const o1Dir = normalizeVec({ x: dir.x * 0.34 + u.x * 0.94, y: dir.y * 0.34 + u.y * 0.94, z: dir.z * 0.34 + u.z * 0.94 });
      const o2Dir = normalizeVec({ x: dir.x * 0.34 - u.x * 0.47 + v.x * 0.81, y: dir.y * 0.34 - u.y * 0.47 + v.y * 0.81, z: dir.z * 0.34 - u.z * 0.47 + v.z * 0.81 });
      const o3Dir = normalizeVec({ x: dir.x * 0.34 - u.x * 0.47 - v.x * 0.81, y: dir.y * 0.34 - u.y * 0.47 - v.y * 0.81, z: dir.z * 0.34 - u.z * 0.47 - v.z * 0.81 });
      addBond(s.id, addAtom('O', offset(s, o1Dir, 1.44)).id, 2);
      addBond(s.id, addAtom('O', offset(s, o2Dir, 1.44)).id, 2);
      const o3 = addAtom('O', offset(s, o3Dir, 1.56));
      addBond(s.id, o3.id, 1);
      addBond(o3.id, addAtom('H', offset(o3, dir, 0.97)).id, 1);
      break;
    }
    case 'NME2': {
      const n = addAtom('N', offset(anchor, dir, 1.47));
      addBond(anchor.id, n.id, 1, requestedStereo);
      const m1Dir = normalizeVec({ x: dir.x * 0.35 + u.x * 0.82 + v.x * 0.45, y: dir.y * 0.35 + u.y * 0.82 + v.y * 0.45, z: dir.z * 0.35 + u.z * 0.82 + v.z * 0.45 });
      const m2Dir = normalizeVec({ x: dir.x * 0.35 - u.x * 0.82 + v.x * 0.45, y: dir.y * 0.35 - u.y * 0.82 + v.y * 0.45, z: dir.z * 0.35 - u.z * 0.82 + v.z * 0.45 });
      const c1 = addAtom('C', offset(n, m1Dir, 1.46));
      const c2 = addAtom('C', offset(n, m2Dir, 1.46));
      addBond(n.id, c1.id, 1);
      addBond(n.id, c2.id, 1);
      addImplicitH(c1, m1Dir, 3);
      addImplicitH(c2, m2Dir, 3);
      break;
    }
    case 'ISOBUTYL': {
      const c1 = addAtom('C', offset(anchor, dir, 1.54));
      addBond(anchor.id, c1.id, 1, requestedStereo);
      const d2 = normalizeVec({ x: dir.x * 0.35 + u.x * 0.93, y: dir.y * 0.35 + u.y * 0.93, z: dir.z * 0.35 + u.z * 0.93 });
      const c2 = addAtom('C', offset(c1, d2, 1.54));
      addBond(c1.id, c2.id, 1);
      addImplicitH(c1, dir, 2);
      const m1Dir = normalizeVec({ x: d2.x * 0.34 + v.x * 0.82 + u.x * 0.45, y: d2.y * 0.34 + v.y * 0.82 + u.y * 0.45, z: d2.z * 0.34 + v.z * 0.82 + u.z * 0.45 });
      const m2Dir = normalizeVec({ x: d2.x * 0.34 - v.x * 0.82 + u.x * 0.45, y: d2.y * 0.34 - v.y * 0.82 + u.y * 0.45, z: d2.z * 0.34 - v.z * 0.82 + u.z * 0.45 });
      const m1 = addAtom('C', offset(c2, m1Dir, 1.54));
      const m2 = addAtom('C', offset(c2, m2Dir, 1.54));
      addBond(c2.id, m1.id, 1);
      addBond(c2.id, m2.id, 1);
      addBond(c2.id, addAtom('H', offset(c2, dir, 1.09)).id, 1);
      addImplicitH(m1, m1Dir, 3);
      addImplicitH(m2, m2Dir, 3);
      break;
    }
    case 'ALLYL': {
      const c1 = addAtom('C', offset(anchor, dir, 1.54));
      addBond(anchor.id, c1.id, 1, requestedStereo);
      addImplicitH(c1, dir, 2);
      const c2Dir = normalizeVec({ x: dir.x * 0.35 + u.x * 0.93, y: dir.y * 0.35 + u.y * 0.93, z: dir.z * 0.35 + u.z * 0.93 });
      const c2 = addAtom('C', offset(c1, c2Dir, 1.5));
      addBond(c1.id, c2.id, 1);
      const c3Dir = normalizeVec({ x: dir.x * 0.9 - u.x * 0.42, y: dir.y * 0.9 - u.y * 0.42, z: dir.z * 0.9 - u.z * 0.42 });
      const c3 = addAtom('C', offset(c2, c3Dir, 1.34));
      addBond(c2.id, c3.id, 2);
      addBond(c2.id, addAtom('H', offset(c2, u, 1.09)).id, 1);
      addImplicitH(c3, c3Dir, 2);
      break;
    }
    case 'CYCLOBUTYL': {
      const r = 1.09;
      const centerPos = offset(anchor, dir, 1.54 + r);
      const ringCarbons: Atom3D[] = [];
      for (let i = 0; i < 4; i++) {
        const angle = (i * Math.PI) / 2 + Math.PI;
        const pucker = i % 2 === 0 ? 0.16 : -0.16;
        const radial = {
          x: dir.x * Math.cos(angle) + u.x * Math.sin(angle),
          y: dir.y * Math.cos(angle) + u.y * Math.sin(angle),
          z: dir.z * Math.cos(angle) + u.z * Math.sin(angle),
        };
        const pos = {
          x: centerPos.x + radial.x * r + v.x * pucker,
          y: centerPos.y + radial.y * r + v.y * pucker,
          z: centerPos.z + radial.z * r + v.z * pucker,
        };
        const c = addAtom('C', pos);
        ringCarbons.push(c);
        if (i === 0) {
          addBond(c.id, addAtom('H', offset(c, v, 1.09)).id, 1);
        } else {
          addImplicitH(c, radial, 2);
        }
      }
      addBond(anchor.id, ringCarbons[0].id, 1, requestedStereo);
      for (let i = 0; i < 4; i++) {
        addBond(ringCarbons[i].id, ringCarbons[(i + 1) % 4].id, 1);
      }
      break;
    }
    case 'FURYL': {
      const r = 1.18;
      const centerPos = offset(anchor, dir, 1.48 + r);
      const ringAtoms: Atom3D[] = [];
      for (let i = 0; i < 5; i++) {
        const angle = (i * 2 * Math.PI) / 5 + Math.PI;
        const radial = {
          x: dir.x * Math.cos(angle) + u.x * Math.sin(angle),
          y: dir.y * Math.cos(angle) + u.y * Math.sin(angle),
          z: dir.z * Math.cos(angle) + u.z * Math.sin(angle),
        };
        const el = i === 1 ? 'O' : 'C';
        const atom = addAtom(el, offset(centerPos, radial, r));
        ringAtoms.push(atom);
        if (i > 0 && el === 'C') {
          addBond(atom.id, addAtom('H', offset(atom, radial, 1.09)).id, 1);
        }
      }
      addBond(anchor.id, ringAtoms[0].id, 1, requestedStereo);
      // C0-O1(1), O1-C2(1), C2=C3(2), C3-C4(1), C4=C0(2)
      addBond(ringAtoms[0].id, ringAtoms[1].id, 1);
      addBond(ringAtoms[1].id, ringAtoms[2].id, 1);
      addBond(ringAtoms[2].id, ringAtoms[3].id, 2);
      addBond(ringAtoms[3].id, ringAtoms[4].id, 1);
      addBond(ringAtoms[4].id, ringAtoms[0].id, 2);
      break;
    }
    case 'THIENYL': {
      const r = 1.24;
      const centerPos = offset(anchor, dir, 1.48 + r);
      const ringAtoms: Atom3D[] = [];
      for (let i = 0; i < 5; i++) {
        const angle = (i * 2 * Math.PI) / 5 + Math.PI;
        const radial = {
          x: dir.x * Math.cos(angle) + u.x * Math.sin(angle),
          y: dir.y * Math.cos(angle) + u.y * Math.sin(angle),
          z: dir.z * Math.cos(angle) + u.z * Math.sin(angle),
        };
        const el = i === 1 ? 'S' : 'C';
        const atom = addAtom(el, offset(centerPos, radial, r));
        ringAtoms.push(atom);
        if (i > 0 && el === 'C') {
          addBond(atom.id, addAtom('H', offset(atom, radial, 1.09)).id, 1);
        }
      }
      addBond(anchor.id, ringAtoms[0].id, 1, requestedStereo);
      addBond(ringAtoms[0].id, ringAtoms[1].id, 1);
      addBond(ringAtoms[1].id, ringAtoms[2].id, 1);
      addBond(ringAtoms[2].id, ringAtoms[3].id, 2);
      addBond(ringAtoms[3].id, ringAtoms[4].id, 1);
      addBond(ringAtoms[4].id, ringAtoms[0].id, 2);
      break;
    }
    case 'NAPHTHYL':
    case 'BENZOCYCLOBUTENYL':
    case 'INDANYL':
    case 'INDOLYL':
    case 'BIPHENYL_GRP':
    case 'NORBORNYL':
    case 'NORBORNENYL':
    case 'OXABICYCLO':
    case 'BICYCLO_222':
    case 'BICYCLO_111':
    case 'BICYCLO_110':
    case 'DECALIN':
    case 'HYDRINDANE':
    case 'ADAMANTYL':
    case 'SPIROPENTYL': {
      // Build canonical 3D bicyclic/fused/spiro skeleton in local (dx along dir, dy along u, dz along v), with attachIdx at (0,0,0)
      type SkelNode = { el: string; lx: number; ly: number; lz: number; hCount: number };
      type SkelEdge = [number, number, (1 | 2 | 3)?];
      type SkelSpec = { nodes: SkelNode[]; edges: SkelEdge[]; attachIdx: number };

      const getBicycloSpec = (): SkelSpec => {
        if (pieceId === 'NAPHTHYL') {
          return {
            attachIdx: 0,
            nodes: [
              { el: 'C', lx: 0.0, ly: 0.0, lz: 0.0, hCount: 0 },
              { el: 'C', lx: 0.7, ly: 1.2124, lz: 0.0, hCount: 1 },
              { el: 'C', lx: 2.1, ly: 1.2124, lz: 0.0, hCount: 0 },
              { el: 'C', lx: 2.8, ly: 0.0, lz: 0.0, hCount: 0 },
              { el: 'C', lx: 2.1, ly: -1.2124, lz: 0.0, hCount: 1 },
              { el: 'C', lx: 0.7, ly: -1.2124, lz: 0.0, hCount: 1 },
              { el: 'C', lx: 2.8, ly: 2.4249, lz: 0.0, hCount: 1 },
              { el: 'C', lx: 4.2, ly: 2.4249, lz: 0.0, hCount: 1 },
              { el: 'C', lx: 4.9, ly: 1.2124, lz: 0.0, hCount: 1 },
              { el: 'C', lx: 4.2, ly: 0.0, lz: 0.0, hCount: 1 },
            ],
            edges: [
              [0, 1, 2], [1, 2, 1], [2, 3, 2], [3, 4, 1], [4, 5, 2], [5, 0, 1],
              [2, 6, 1], [6, 7, 2], [7, 8, 1], [8, 9, 2], [9, 3, 1],
            ],
          };
        }
        if (pieceId === 'BENZOCYCLOBUTENYL') {
          return {
            attachIdx: 0,
            nodes: [
              { el: 'C', lx: 0.0, ly: 0.0, lz: 0.0, hCount: 0 },
              { el: 'C', lx: 0.7, ly: 1.2124, lz: 0.0, hCount: 1 },
              { el: 'C', lx: 2.1, ly: 1.2124, lz: 0.0, hCount: 0 },
              { el: 'C', lx: 2.8, ly: 0.0, lz: 0.0, hCount: 0 },
              { el: 'C', lx: 2.1, ly: -1.2124, lz: 0.0, hCount: 1 },
              { el: 'C', lx: 0.7, ly: -1.2124, lz: 0.0, hCount: 1 },
              { el: 'C', lx: 3.44, ly: 1.98, lz: 0.0, hCount: 2 },
              { el: 'C', lx: 4.14, ly: 0.76, lz: 0.0, hCount: 2 },
            ],
            edges: [
              [0, 1, 2], [1, 2, 1], [2, 3, 2], [3, 4, 1], [4, 5, 2], [5, 0, 1],
              [2, 6, 1], [6, 7, 1], [7, 3, 1],
            ],
          };
        }
        if (pieceId === 'INDANYL') {
          return {
            attachIdx: 0,
            nodes: [
              { el: 'C', lx: 0.0, ly: 0.0, lz: 0.0, hCount: 0 },
              { el: 'C', lx: 0.7, ly: 1.2124, lz: 0.0, hCount: 1 },
              { el: 'C', lx: 2.1, ly: 1.2124, lz: 0.0, hCount: 0 },
              { el: 'C', lx: 2.8, ly: 0.0, lz: 0.0, hCount: 0 },
              { el: 'C', lx: 2.1, ly: -1.2124, lz: 0.0, hCount: 1 },
              { el: 'C', lx: 0.7, ly: -1.2124, lz: 0.0, hCount: 1 },
              { el: 'C', lx: 3.35, ly: 2.05, lz: 0.14, hCount: 2 },
              { el: 'C', lx: 4.62, ly: 1.25, lz: -0.22, hCount: 2 },
              { el: 'C', lx: 4.05, ly: -0.14, lz: 0.14, hCount: 2 },
            ],
            edges: [
              [0, 1, 2], [1, 2, 1], [2, 3, 2], [3, 4, 1], [4, 5, 2], [5, 0, 1],
              [2, 6, 1], [6, 7, 1], [7, 8, 1], [8, 3, 1],
            ],
          };
        }
        if (pieceId === 'INDOLYL') {
          return {
            attachIdx: 0,
            nodes: [
              { el: 'C', lx: 0.0, ly: 0.0, lz: 0.0, hCount: 0 },
              { el: 'C', lx: 0.7, ly: 1.2124, lz: 0.0, hCount: 1 },
              { el: 'C', lx: 2.1, ly: 1.2124, lz: 0.0, hCount: 0 },
              { el: 'C', lx: 2.8, ly: 0.0, lz: 0.0, hCount: 0 },
              { el: 'C', lx: 2.1, ly: -1.2124, lz: 0.0, hCount: 1 },
              { el: 'C', lx: 0.7, ly: -1.2124, lz: 0.0, hCount: 1 },
              { el: 'N', lx: 3.28, ly: 1.98, lz: 0.0, hCount: 1 },
              { el: 'C', lx: 4.5, ly: 1.3, lz: 0.0, hCount: 1 },
              { el: 'C', lx: 4.2, ly: -0.04, lz: 0.0, hCount: 1 },
            ],
            edges: [
              [0, 1, 2], [1, 2, 1], [2, 3, 2], [3, 4, 1], [4, 5, 2], [5, 0, 1],
              [2, 6, 1], [6, 7, 1], [7, 8, 2], [8, 3, 1],
            ],
          };
        }
        if (pieceId === 'BIPHENYL_GRP') {
          return {
            attachIdx: 0,
            nodes: [
              { el: 'C', lx: 0.0, ly: 0.0, lz: 0.0, hCount: 0 },
              { el: 'C', lx: 0.7, ly: 1.2124, lz: 0.0, hCount: 1 },
              { el: 'C', lx: 2.1, ly: 1.2124, lz: 0.0, hCount: 1 },
              { el: 'C', lx: 2.8, ly: 0.0, lz: 0.0, hCount: 0 },
              { el: 'C', lx: 2.1, ly: -1.2124, lz: 0.0, hCount: 1 },
              { el: 'C', lx: 0.7, ly: -1.2124, lz: 0.0, hCount: 1 },
              { el: 'C', lx: 4.28, ly: 0.0, lz: 0.0, hCount: 0 },
              { el: 'C', lx: 4.98, ly: 0.901, lz: 0.811, hCount: 1 },
              { el: 'C', lx: 6.38, ly: 0.901, lz: 0.811, hCount: 1 },
              { el: 'C', lx: 7.08, ly: 0.0, lz: 0.0, hCount: 1 },
              { el: 'C', lx: 6.38, ly: -0.901, lz: -0.811, hCount: 1 },
              { el: 'C', lx: 4.98, ly: -0.901, lz: -0.811, hCount: 1 },
            ],
            edges: [
              [0, 1, 2], [1, 2, 1], [2, 3, 2], [3, 4, 1], [4, 5, 2], [5, 0, 1],
              [3, 6, 1],
              [6, 7, 2], [7, 8, 1], [8, 9, 2], [9, 10, 1], [10, 11, 2], [11, 6, 1],
            ],
          };
        }
        if (pieceId === 'ADAMANTYL') {
          return {
            attachIdx: 0,
            nodes: [
              { el: 'C', lx: 0.0, ly: 0.0, lz: 0.0, hCount: 0 }, // 0: A0 bridgehead (attach)
              { el: 'C', lx: 0.51, ly: 1.26, lz: 0.73, hCount: 2 }, // 1: M0
              { el: 'C', lx: 0.51, ly: -1.26, lz: 0.73, hCount: 2 }, // 2: M2
              { el: 'C', lx: 0.51, ly: 0.0, lz: -1.45, hCount: 2 }, // 3: M4
              { el: 'C', lx: 2.06, ly: 1.26, lz: 0.73, hCount: 1 }, // 4: A1
              { el: 'C', lx: 2.06, ly: -1.26, lz: 0.73, hCount: 1 }, // 5: A2
              { el: 'C', lx: 2.06, ly: 0.0, lz: -1.45, hCount: 1 }, // 6: A3
              { el: 'C', lx: 2.57, ly: 0.0, lz: 1.45, hCount: 2 }, // 7: M5
              { el: 'C', lx: 2.57, ly: 1.26, lz: -0.73, hCount: 2 }, // 8: M3
              { el: 'C', lx: 2.57, ly: -1.26, lz: -0.73, hCount: 2 }, // 9: M1
            ],
            edges: [
              [0, 1], [0, 2], [0, 3],
              [1, 4], [2, 5], [3, 6],
              [4, 7], [5, 7],
              [4, 8], [6, 8],
              [5, 9], [6, 9],
            ],
          };
        }
        if (pieceId === 'NORBORNYL' || pieceId === 'NORBORNENYL' || pieceId === 'OXABICYCLO') {
          const apexEl = pieceId === 'OXABICYCLO' ? 'O' : 'C';
          const isAlkene = pieceId === 'NORBORNENYL';
          return {
            attachIdx: 0,
            nodes: [
              { el: 'C', lx: 0.0, ly: 0.0, lz: 0.0, hCount: 1 }, // 0: C2 (attach)
              { el: 'C', lx: 0.0, ly: 0.0, lz: 1.54, hCount: 2 }, // 1: C3
              { el: 'C', lx: 0.92, ly: -1.16, lz: -0.22, hCount: 1 }, // 2: C1 bridgehead
              { el: 'C', lx: 0.92, ly: -1.16, lz: 1.76, hCount: 1 }, // 3: C4 bridgehead
              { el: 'C', lx: 0.25, ly: -2.42, lz: isAlkene ? 0.1 : 0.0, hCount: isAlkene ? 1 : 2 }, // 4: C6
              { el: 'C', lx: 0.25, ly: -2.42, lz: isAlkene ? 1.44 : 1.54, hCount: isAlkene ? 1 : 2 }, // 5: C5
              { el: apexEl, lx: 2.02, ly: -1.16, lz: 0.77, hCount: apexEl === 'O' ? 0 : 2 }, // 6: C7 / O7 apex
            ],
            edges: [
              [0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [4, 5, isAlkene ? 2 : 1], [2, 6], [3, 6],
            ],
          };
        }
        if (pieceId === 'BICYCLO_222') {
          return {
            attachIdx: 0,
            nodes: [
              { el: 'C', lx: 0.0, ly: 0.0, lz: 0.0, hCount: 1 }, // 0: C2 (attach)
              { el: 'C', lx: 0.0, ly: 0.0, lz: 1.54, hCount: 2 }, // 1: C3
              { el: 'C', lx: 0.85, ly: -1.24, lz: -0.35, hCount: 1 }, // 2: C1 bridgehead
              { el: 'C', lx: 0.85, ly: -1.24, lz: 1.89, hCount: 1 }, // 3: C4 bridgehead
              { el: 'C', lx: 0.22, ly: -2.35, lz: 0.0, hCount: 2 }, // 4: C6
              { el: 'C', lx: 0.22, ly: -2.35, lz: 1.54, hCount: 2 }, // 5: C5
              { el: 'C', lx: 2.12, ly: -1.24, lz: 0.0, hCount: 2 }, // 6: C7
              { el: 'C', lx: 2.12, ly: -1.24, lz: 1.54, hCount: 2 }, // 7: C8
            ],
            edges: [
              [0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [4, 5], [2, 6], [3, 7], [6, 7],
            ],
          };
        }
        if (pieceId === 'BICYCLO_111') {
          return {
            attachIdx: 0,
            nodes: [
              { el: 'C', lx: 0.0, ly: 0.0, lz: 0.0, hCount: 0 }, // 0: C1 bridgehead (attach)
              { el: 'C', lx: 1.87, ly: 0.0, lz: 0.0, hCount: 1 }, // 1: C3 bridgehead
              { el: 'C', lx: 0.935, ly: 1.25, lz: 0.0, hCount: 2 }, // 2: C2
              { el: 'C', lx: 0.935, ly: -0.625, lz: 1.08, hCount: 2 }, // 3: C4
              { el: 'C', lx: 0.935, ly: -0.625, lz: -1.08, hCount: 2 }, // 4: C5
            ],
            edges: [
              [0, 2], [2, 1], [0, 3], [3, 1], [0, 4], [4, 1],
            ],
          };
        }
        if (pieceId === 'BICYCLO_110') {
          return {
            attachIdx: 0,
            nodes: [
              { el: 'C', lx: 0.0, ly: 0.0, lz: 0.0, hCount: 0 }, // 0: C1 bridgehead (attach)
              { el: 'C', lx: 1.50, ly: 0.0, lz: 0.0, hCount: 1 }, // 1: C3 bridgehead
              { el: 'C', lx: 0.75, ly: 1.08, lz: 0.72, hCount: 2 }, // 2: C2 wing
              { el: 'C', lx: 0.75, ly: -1.08, lz: 0.72, hCount: 2 }, // 3: C4 wing
            ],
            edges: [
              [0, 1], [0, 2], [1, 2], [0, 3], [1, 3],
            ],
          };
        }
        if (pieceId === 'DECALIN') {
          return {
            attachIdx: 0,
            nodes: [
              { el: 'C', lx: 0.0, ly: 0.0, lz: 0.0, hCount: 1 }, // 0: C2 (attach)
              { el: 'C', lx: 1.26, ly: 0.72, lz: 0.35, hCount: 2 }, // 1: C1
              { el: 'C', lx: 2.52, ly: 0.0, lz: -0.15, hCount: 1 }, // 2: C8a bridgehead
              { el: 'C', lx: 2.52, ly: -1.45, lz: 0.35, hCount: 1 }, // 3: C4a bridgehead
              { el: 'C', lx: 1.26, ly: -2.18, lz: -0.15, hCount: 2 }, // 4: C4
              { el: 'C', lx: 0.0, ly: -1.45, lz: 0.35, hCount: 2 }, // 5: C3
              { el: 'C', lx: 3.78, ly: 0.72, lz: 0.35, hCount: 2 }, // 6: C8
              { el: 'C', lx: 5.04, ly: 0.0, lz: -0.15, hCount: 2 }, // 7: C7
              { el: 'C', lx: 5.04, ly: -1.45, lz: 0.35, hCount: 2 }, // 8: C6
              { el: 'C', lx: 3.78, ly: -2.18, lz: -0.15, hCount: 2 }, // 9: C5
            ],
            edges: [
              [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0],
              [2, 6], [6, 7], [7, 8], [8, 9], [9, 3],
            ],
          };
        }
        if (pieceId === 'HYDRINDANE') {
          return {
            attachIdx: 0,
            nodes: [
              { el: 'C', lx: 0.0, ly: 0.0, lz: 0.0, hCount: 1 }, // 0: C5 (attach)
              { el: 'C', lx: 1.26, ly: 0.72, lz: 0.32, hCount: 2 }, // 1: C4
              { el: 'C', lx: 2.52, ly: 0.0, lz: -0.12, hCount: 1 }, // 2: C3a bridgehead
              { el: 'C', lx: 2.52, ly: -1.45, lz: 0.32, hCount: 1 }, // 3: C7a bridgehead
              { el: 'C', lx: 1.26, ly: -2.18, lz: -0.12, hCount: 2 }, // 4: C7
              { el: 'C', lx: 0.0, ly: -1.45, lz: 0.32, hCount: 2 }, // 5: C6
              { el: 'C', lx: 3.92, ly: 0.42, lz: 0.12, hCount: 2 }, // 6: C3
              { el: 'C', lx: 4.72, ly: -0.72, lz: -0.15, hCount: 2 }, // 7: C2
              { el: 'C', lx: 3.92, ly: -1.88, lz: 0.25, hCount: 2 }, // 8: C1
            ],
            edges: [
              [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0],
              [2, 6], [6, 7], [7, 8], [8, 3],
            ],
          };
        }
        // SPIROPENTYL
        return {
          attachIdx: 0,
          nodes: [
            { el: 'C', lx: 0.0, ly: 0.0, lz: 0.0, hCount: 1 }, // 0: C1 (attach)
            { el: 'C', lx: 1.31, ly: 0.75, lz: 0.0, hCount: 2 }, // 1: C2
            { el: 'C', lx: 1.31, ly: -0.75, lz: 0.0, hCount: 0 }, // 2: C3 spiro atom
            { el: 'C', lx: 2.62, ly: -0.75, lz: 0.75, hCount: 2 }, // 3: C4 (orthogonal ring)
            { el: 'C', lx: 2.62, ly: -0.75, lz: -0.75, hCount: 2 }, // 4: C5 (orthogonal ring)
          ],
          edges: [
            [0, 1], [1, 2], [2, 0], [2, 3], [3, 4], [4, 2],
          ],
        };
      };

      const spec = getBicycloSpec();
      const basePos = offset(anchor, dir, 1.54);
      const cageAtoms = spec.nodes.map((n) =>
        addAtom(n.el, {
          x: basePos.x + dir.x * n.lx + u.x * n.ly + v.x * n.lz,
          y: basePos.y + dir.y * n.lx + u.y * n.ly + v.y * n.lz,
          z: basePos.z + dir.z * n.lx + u.z * n.ly + v.z * n.lz,
        }),
      );
      addBond(anchor.id, cageAtoms[spec.attachIdx].id, 1, requestedStereo);
      for (const [i, j, edgeOrder] of spec.edges) {
        addBond(cageAtoms[i].id, cageAtoms[j].id, edgeOrder ?? 1);
      }

      // Compute cage centroid for clean outward H vector placement
      const centroid = cageAtoms.reduce(
        (acc, a) => ({ x: acc.x + a.x, y: acc.y + a.y, z: acc.z + a.z }),
        { x: 0, y: 0, z: 0 },
      );
      centroid.x /= cageAtoms.length;
      centroid.y /= cageAtoms.length;
      centroid.z /= cageAtoms.length;

      for (let i = 0; i < spec.nodes.length; i++) {
        const hNeed = spec.nodes[i].hCount;
        if (hNeed <= 0) continue;
        const host = cageAtoms[i];
        const outDir = normalizeVec({
          x: host.x - centroid.x,
          y: host.y - centroid.y,
          z: host.z - centroid.z,
        });
        if (hNeed === 1) {
          addBond(host.id, addAtom('H', offset(host, outDir, 1.09)).id, 1);
        } else {
          addImplicitH(host, outDir, hNeed);
        }
      }
      break;
    }
    default: {
      // Individual atom: C, Cl, Br, F, I, O, N, S/SH, P, B, Si, Se, H, D
      const el = pieceId;
      const len = idealBondLength(anchor.element, el, effectiveOrder);
      const atom = addAtom(el, offset(anchor, dir, len));
      addBond(anchor.id, atom.id, effectiveOrder, requestedStereo);
      const remainingH = Math.max(0, getStandardValence(el) - effectiveOrder);
      if (
        el !== 'H' &&
        el !== 'D' &&
        el !== 'Cl' &&
        el !== 'Br' &&
        el !== 'F' &&
        el !== 'I' &&
        remainingH > 0
      ) {
        addImplicitH(atom, dir, remainingH);
      }
      break;
    }
  }

  const centered = centerAtoms(atoms);
  const { annotatedAtoms, summary } = analyzeLocalStereochemistry(centered, bonds);
  const nextConstraints = pruneGeometryConstraints(molecule.constraints, annotatedAtoms, bonds);

  return {
    ...molecule,
    iupacName: `Custom Structure (${summary.formula})`,
    commonName: 'Builder Compound',
    formula: summary.formula,
    molecularWeight: summary.molecularWeight,
    atoms: annotatedAtoms,
    bonds,
    constraints: nextConstraints,
    symmetryPlanes: [],
    source: 'BUILDER',
  };
}

export function cycleBondOrderInMolecule(
  molecule: Molecule3D,
  atomId: number,
): Molecule3D {
  const bondIdx = molecule.bonds.findIndex(
    (b) => b.fromId === atomId || b.toId === atomId,
  );
  if (bondIdx === -1) return molecule;
  const targetBond = molecule.bonds[bondIdx];
  const a = molecule.atoms.find((x) => x.id === targetBond.fromId);
  const b = molecule.atoms.find((x) => x.id === targetBond.toId);
  if (!a || !b || a.element === 'H' || b.element === 'H') {
    // Prefer heavy-atom bond attached to atomId
    const heavyIdx = molecule.bonds.findIndex((bn) => {
      if (bn.fromId !== atomId && bn.toId !== atomId) return false;
      const other = molecule.atoms.find(
        (x) => x.id === (bn.fromId === atomId ? bn.toId : bn.fromId),
      );
      return other && other.element !== 'H';
    });
    if (heavyIdx === -1) return molecule;
    const nextBonds = molecule.bonds.map((bn, i) =>
      i === heavyIdx
        ? { ...bn, order: ((bn.order % 3) + 1) as 1 | 2 | 3 }
        : bn,
    );
    const { annotatedAtoms, summary } = analyzeLocalStereochemistry(
      molecule.atoms,
      nextBonds,
    );
    return {
      ...molecule,
      atoms: annotatedAtoms,
      bonds: nextBonds,
      formula: summary.formula,
      molecularWeight: summary.molecularWeight,
      source: 'BUILDER',
    };
  }

  const nextBonds = molecule.bonds.map((bn, i) =>
    i === bondIdx ? { ...bn, order: ((bn.order % 3) + 1) as 1 | 2 | 3 } : bn,
  );
  const { annotatedAtoms, summary } = analyzeLocalStereochemistry(
    molecule.atoms,
    nextBonds,
  );
  return {
    ...molecule,
    atoms: annotatedAtoms,
    bonds: nextBonds,
    formula: summary.formula,
    molecularWeight: summary.molecularWeight,
    source: 'BUILDER',
  };
}

export function pruneGeometryConstraints(
  constraints: GeometryConstraints | undefined,
  atoms: Atom3D[],
  bonds: Bond3D[],
): GeometryConstraints | undefined {
  if (!constraints) return undefined;
  const atomIds = new Set(atoms.map((a) => a.id));
  const bondPairSet = new Set(
    bonds.map((b) => `${Math.min(b.fromId, b.toId)}-${Math.max(b.fromId, b.toId)}`),
  );

  const bondLengths = constraints.bondLengths.filter((c) => {
    if (!atomIds.has(c.fromId) || !atomIds.has(c.toId) || c.fromId === c.toId) return false;
    return bondPairSet.has(`${Math.min(c.fromId, c.toId)}-${Math.max(c.fromId, c.toId)}`);
  });

  const bondAngles = constraints.bondAngles.filter((c) => {
    if (
      !atomIds.has(c.atomAId) ||
      !atomIds.has(c.vertexId) ||
      !atomIds.has(c.atomCId) ||
      c.atomAId === c.vertexId ||
      c.atomCId === c.vertexId ||
      c.atomAId === c.atomCId
    ) {
      return false;
    }
    const leg1 = `${Math.min(c.atomAId, c.vertexId)}-${Math.max(c.atomAId, c.vertexId)}`;
    const leg2 = `${Math.min(c.atomCId, c.vertexId)}-${Math.max(c.atomCId, c.vertexId)}`;
    return bondPairSet.has(leg1) && bondPairSet.has(leg2);
  });

  if (bondLengths.length === 0 && bondAngles.length === 0) {
    return undefined;
  }
  return { bondLengths, bondAngles };
}

export function deleteAtomFromMolecule(
  molecule: Molecule3D,
  atomId: number,
): Molecule3D {
  return deleteAtomsFromMolecule(molecule, [atomId]);
}

/**
 * Batch-deletes multiple selected atoms in a single undoable step, cleaning up incident bonds and constraints.
 */
export function deleteAtomsFromMolecule(
  molecule: Molecule3D,
  atomIds: number[],
): Molecule3D {
  if (atomIds.length === 0 || molecule.atoms.length <= 1) return molecule;
  const deleteSet = new Set(atomIds);
  const remainingAtoms = molecule.atoms.filter((a) => !deleteSet.has(a.id));
  if (remainingAtoms.length === 0) {
    // Keep at least one atom so the 3D builder stage always has an active nucleus
    return molecule;
  }
  const remainingBonds = molecule.bonds.filter(
    (b) => !deleteSet.has(b.fromId) && !deleteSet.has(b.toId),
  );
  const centered = centerAtoms(remainingAtoms);
  const { annotatedAtoms, summary } = analyzeLocalStereochemistry(
    centered,
    remainingBonds,
  );
  const nextConstraints = pruneGeometryConstraints(
    molecule.constraints,
    annotatedAtoms,
    remainingBonds,
  );
  return {
    ...molecule,
    iupacName: `Custom Structure (${summary.formula})`,
    commonName: 'Builder Compound',
    atoms: annotatedAtoms,
    bonds: remainingBonds,
    constraints: nextConstraints,
    formula: summary.formula,
    molecularWeight: summary.molecularWeight,
    symmetryPlanes: [],
    source: 'BUILDER',
  };
}

export type BridgeMode =
  | 'bond'
  | 'ch2-bridge'
  | 'ch2ch2-bridge'
  | 'o-bridge'
  | 'nh-bridge'
  | 'chch-bridge'
  | 'ch2x3-bridge'
  | 'ch2x4-bridge'
  | 'benzo-fuse';

/**
 * Connects any two selected atoms with a direct covalent bond (forming a ring or fused bicyclic core),
 * inserts a 3D arched bridge (-CH2-, -CH2CH2-, -CH=CH-, -O-, -NH-), or fuses an entire 5-, 6-, or aromatic
 * benzene ring onto two ortho atoms (e.g., Benzene -> Naphthalene / Tetralin / Indane).
 */
export function connectOrBridgeAtoms(
  molecule: Molecule3D,
  atomAId: number,
  atomBId: number,
  mode: BridgeMode = 'bond',
  order: 1 | 2 | 3 = 1,
): Molecule3D {
  if (atomAId === atomBId) return molecule;
  let atoms = molecule.atoms.map((a) => ({ ...a }));
  let bonds = molecule.bonds.map((b) => ({ ...b }));

  const atomA = atoms.find((a) => a.id === atomAId);
  const atomB = atoms.find((a) => a.id === atomBId);
  if (!atomA || !atomB) return molecule;

  const trimHydrogensForBonds = (hostId: number, neededOrder: number) => {
    const usedVal = () =>
      bonds
        .filter((b) => b.fromId === hostId || b.toId === hostId)
        .reduce((sum, b) => sum + b.order, 0);
    const host = atoms.find((a) => a.id === hostId);
    if (!host) return;
    const maxVal = getStandardValence(host.element);
    while (usedVal() + neededOrder > maxVal) {
      const hBond = bonds.find((b) => {
        if (b.fromId !== hostId && b.toId !== hostId) return false;
        const otherId = b.fromId === hostId ? b.toId : b.fromId;
        return atoms.find((a) => a.id === otherId)?.element === 'H';
      });
      if (!hBond) break;
      const hId = hBond.fromId === hostId ? hBond.toId : hBond.fromId;
      atoms = atoms.filter((a) => a.id !== hId);
      bonds = bonds.filter((b) => b.fromId !== hId && b.toId !== hId);
    }
  };

  if (mode === 'bond') {
    const existingIdx = bonds.findIndex(
      (b) =>
        (b.fromId === atomAId && b.toId === atomBId) ||
        (b.fromId === atomBId && b.toId === atomAId),
    );
    if (existingIdx !== -1) {
      bonds[existingIdx] = { ...bonds[existingIdx], order };
    } else {
      trimHydrogensForBonds(atomAId, order);
      trimHydrogensForBonds(atomBId, order);
      bonds.push({ fromId: atomAId, toId: atomBId, order, stereo: 'NONE' });
    }
  } else {
    trimHydrogensForBonds(atomAId, 1);
    trimHydrogensForBonds(atomBId, 1);

    const mid = {
      x: (atomA.x + atomB.x) * 0.5,
      y: (atomA.y + atomB.y) * 0.5,
      z: (atomA.z + atomB.z) * 0.5,
    };
    const spanVec = {
      x: atomB.x - atomA.x,
      y: atomB.y - atomA.y,
      z: atomB.z - atomA.z,
    };
    const spanLen = Math.hypot(spanVec.x, spanVec.y, spanVec.z) || 1;
    const unitSpan = normalizeVec(spanVec);

    // Compute centroid of remaining atoms to arch/fuse cleanly outward (avoiding interior ring clash)
    const molCentroid = atoms.reduce(
      (acc, a) => ({ x: acc.x + a.x, y: acc.y + a.y, z: acc.z + a.z }),
      { x: 0, y: 0, z: 0 },
    );
    molCentroid.x /= Math.max(1, atoms.length);
    molCentroid.y /= Math.max(1, atoms.length);
    molCentroid.z /= Math.max(1, atoms.length);

    let archDir = {
      x: mid.x - molCentroid.x,
      y: mid.y - molCentroid.y,
      z: mid.z - molCentroid.z,
    };
    const par = archDir.x * unitSpan.x + archDir.y * unitSpan.y + archDir.z * unitSpan.z;
    archDir = {
      x: archDir.x - par * unitSpan.x,
      y: archDir.y - par * unitSpan.y,
      z: archDir.z - par * unitSpan.z,
    };
    if (Math.hypot(archDir.x, archDir.y, archDir.z) < 0.15) {
      archDir = orthogonalBasis(unitSpan).v;
    } else {
      archDir = normalizeVec(archDir);
    }

    const perpSide = normalizeVec(crossVec(unitSpan, archDir));
    const archHeight = Math.max(0.95, Math.min(1.55, 2.5 - spanLen * 0.35));
    let nextId = atoms.reduce((m, a) => Math.max(m, a.id), -1) + 1;
    const pushAtom = (el: string, pos: Vec3): Atom3D => {
      const a: Atom3D = {
        id: nextId++,
        element: el,
        x: Number(pos.x.toFixed(4)),
        y: Number(pos.y.toFixed(4)),
        z: Number(pos.z.toFixed(4)),
        hybridization: el === 'H' ? 'NONE' : 'SP3',
      };
      atoms.push(a);
      return a;
    };

    const addSaturatedHs = (node: Atom3D, outDir: Vec3) => {
      const h1Dir = normalizeVec({
        x: outDir.x * 0.72 + perpSide.x * 0.69,
        y: outDir.y * 0.72 + perpSide.y * 0.69,
        z: outDir.z * 0.72 + perpSide.z * 0.69,
      });
      const h2Dir = normalizeVec({
        x: outDir.x * 0.72 - perpSide.x * 0.69,
        y: outDir.y * 0.72 - perpSide.y * 0.69,
        z: outDir.z * 0.72 - perpSide.z * 0.69,
      });
      const h1 = pushAtom('H', {
        x: node.x + h1Dir.x * 1.09,
        y: node.y + h1Dir.y * 1.09,
        z: node.z + h1Dir.z * 1.09,
      });
      const h2 = pushAtom('H', {
        x: node.x + h2Dir.x * 1.09,
        y: node.y + h2Dir.y * 1.09,
        z: node.z + h2Dir.z * 1.09,
      });
      bonds.push({ fromId: node.id, toId: h1.id, order: 1, stereo: 'NONE' });
      bonds.push({ fromId: node.id, toId: h2.id, order: 1, stereo: 'NONE' });
    };

    if (mode === 'benzo-fuse' || mode === 'ch2x4-bridge') {
      const isAromatic = mode === 'benzo-fuse';
      const s = Math.max(1.36, Math.min(1.52, spanLen < 1.9 ? spanLen : spanLen * 0.54));
      const sq3h = Math.sqrt(3) * 0.5 * s;
      const sq3 = Math.sqrt(3) * s;
      const z1 = isAromatic ? 0 : 0.24;
      const z2 = isAromatic ? 0 : -0.24;

      const coords: Vec3[] =
        spanLen < 1.9
          ? [
              {
                x: atomA.x - 0.5 * s * unitSpan.x + sq3h * archDir.x + perpSide.x * z1,
                y: atomA.y - 0.5 * s * unitSpan.y + sq3h * archDir.y + perpSide.y * z1,
                z: atomA.z - 0.5 * s * unitSpan.z + sq3h * archDir.z + perpSide.z * z1,
              },
              {
                x: atomA.x + sq3 * archDir.x + perpSide.x * z2,
                y: atomA.y + sq3 * archDir.y + perpSide.y * z2,
                z: atomA.z + sq3 * archDir.z + perpSide.z * z2,
              },
              {
                x: atomB.x + sq3 * archDir.x + perpSide.x * z1,
                y: atomB.y + sq3 * archDir.y + perpSide.y * z1,
                z: atomB.z + sq3 * archDir.z + perpSide.z * z1,
              },
              {
                x: atomB.x + 0.5 * s * unitSpan.x + sq3h * archDir.x + perpSide.x * z2,
                y: atomB.y + 0.5 * s * unitSpan.y + sq3h * archDir.y + perpSide.y * z2,
                z: atomB.z + 0.5 * s * unitSpan.z + sq3h * archDir.z + perpSide.z * z2,
              },
            ]
          : [
              {
                x: atomA.x + spanVec.x * 0.08 + archDir.x * 1.15 + perpSide.x * z1,
                y: atomA.y + spanVec.y * 0.08 + archDir.y * 1.15 + perpSide.y * z1,
                z: atomA.z + spanVec.z * 0.08 + archDir.z * 1.15 + perpSide.z * z1,
              },
              {
                x: atomA.x + spanVec.x * 0.34 + archDir.x * 1.95 + perpSide.x * z2,
                y: atomA.y + spanVec.y * 0.34 + archDir.y * 1.95 + perpSide.y * z2,
                z: atomA.z + spanVec.z * 0.34 + archDir.z * 1.95 + perpSide.z * z2,
              },
              {
                x: atomA.x + spanVec.x * 0.66 + archDir.x * 1.95 + perpSide.x * z1,
                y: atomA.y + spanVec.y * 0.66 + archDir.y * 1.95 + perpSide.y * z1,
                z: atomA.z + spanVec.z * 0.66 + archDir.z * 1.95 + perpSide.z * z1,
              },
              {
                x: atomA.x + spanVec.x * 0.92 + archDir.x * 1.15 + perpSide.x * z2,
                y: atomA.y + spanVec.y * 0.92 + archDir.y * 1.15 + perpSide.y * z2,
                z: atomA.z + spanVec.z * 0.92 + archDir.z * 1.15 + perpSide.z * z2,
              },
            ];

      const ringCenter = {
        x: mid.x + sq3h * archDir.x,
        y: mid.y + sq3h * archDir.y,
        z: mid.z + sq3h * archDir.z,
      };
      const ringNodes = coords.map((p) => pushAtom('C', p));
      bonds.push({ fromId: atomAId, toId: ringNodes[0].id, order: 1, stereo: 'NONE' });
      bonds.push({
        fromId: ringNodes[0].id,
        toId: ringNodes[1].id,
        order: isAromatic ? 2 : 1,
        stereo: 'NONE',
      });
      bonds.push({ fromId: ringNodes[1].id, toId: ringNodes[2].id, order: 1, stereo: 'NONE' });
      bonds.push({
        fromId: ringNodes[2].id,
        toId: ringNodes[3].id,
        order: isAromatic ? 2 : 1,
        stereo: 'NONE',
      });
      bonds.push({ fromId: ringNodes[3].id, toId: atomBId, order: 1, stereo: 'NONE' });

      for (const rNode of ringNodes) {
        const outDir = normalizeVec({
          x: rNode.x - ringCenter.x,
          y: rNode.y - ringCenter.y,
          z: rNode.z - ringCenter.z,
        });
        if (isAromatic) {
          const h = pushAtom('H', {
            x: rNode.x + outDir.x * 1.09,
            y: rNode.y + outDir.y * 1.09,
            z: rNode.z + outDir.z * 1.09,
          });
          bonds.push({ fromId: rNode.id, toId: h.id, order: 1, stereo: 'NONE' });
        } else {
          addSaturatedHs(rNode, outDir);
        }
      }
    } else if (mode === 'ch2x3-bridge') {
      const s = Math.max(1.42, Math.min(1.56, spanLen < 1.9 ? spanLen : spanLen * 0.58));
      const p1 = {
        x: atomA.x - 0.309 * s * unitSpan.x + 0.951 * s * archDir.x + perpSide.x * 0.1,
        y: atomA.y - 0.309 * s * unitSpan.y + 0.951 * s * archDir.y + perpSide.y * 0.1,
        z: atomA.z - 0.309 * s * unitSpan.z + 0.951 * s * archDir.z + perpSide.z * 0.1,
      };
      const p2 = {
        x: mid.x + 1.539 * s * archDir.x - perpSide.x * 0.28,
        y: mid.y + 1.539 * s * archDir.y - perpSide.y * 0.28,
        z: mid.z + 1.539 * s * archDir.z - perpSide.z * 0.28,
      };
      const p3 = {
        x: atomB.x + 0.309 * s * unitSpan.x + 0.951 * s * archDir.x + perpSide.x * 0.1,
        y: atomB.y + 0.309 * s * unitSpan.y + 0.951 * s * archDir.y + perpSide.y * 0.1,
        z: atomB.z + 0.309 * s * unitSpan.z + 0.951 * s * archDir.z + perpSide.z * 0.1,
      };
      const ringCenter = {
        x: mid.x + 0.688 * s * archDir.x,
        y: mid.y + 0.688 * s * archDir.y,
        z: mid.z + 0.688 * s * archDir.z,
      };
      const ringNodes = [p1, p2, p3].map((p) => pushAtom('C', p));
      bonds.push({ fromId: atomAId, toId: ringNodes[0].id, order: 1, stereo: 'NONE' });
      bonds.push({ fromId: ringNodes[0].id, toId: ringNodes[1].id, order: 1, stereo: 'NONE' });
      bonds.push({ fromId: ringNodes[1].id, toId: ringNodes[2].id, order: 1, stereo: 'NONE' });
      bonds.push({ fromId: ringNodes[2].id, toId: atomBId, order: 1, stereo: 'NONE' });
      for (const rNode of ringNodes) {
        const outDir = normalizeVec({
          x: rNode.x - ringCenter.x,
          y: rNode.y - ringCenter.y,
          z: rNode.z - ringCenter.z,
        });
        addSaturatedHs(rNode, outDir);
      }
    } else if (mode === 'ch2ch2-bridge' || mode === 'chch-bridge') {
      const isDouble = mode === 'chch-bridge';
      const p1 = {
        x: atomA.x + spanVec.x * 0.28 + archDir.x * archHeight,
        y: atomA.y + spanVec.y * 0.28 + archDir.y * archHeight,
        z: atomA.z + spanVec.z * 0.28 + archDir.z * archHeight,
      };
      const p2 = {
        x: atomA.x + spanVec.x * 0.72 + archDir.x * archHeight,
        y: atomA.y + spanVec.y * 0.72 + archDir.y * archHeight,
        z: atomA.z + spanVec.z * 0.72 + archDir.z * archHeight,
      };
      const b1 = pushAtom('C', p1);
      const b2 = pushAtom('C', p2);
      bonds.push({ fromId: atomAId, toId: b1.id, order: 1, stereo: 'NONE' });
      bonds.push({ fromId: b1.id, toId: b2.id, order: isDouble ? 2 : 1, stereo: 'NONE' });
      bonds.push({ fromId: b2.id, toId: atomBId, order: 1, stereo: 'NONE' });

      for (const bNode of [b1, b2]) {
        if (isDouble) {
          const h = pushAtom('H', {
            x: bNode.x + archDir.x * 1.09,
            y: bNode.y + archDir.y * 1.09,
            z: bNode.z + archDir.z * 1.09,
          });
          bonds.push({ fromId: bNode.id, toId: h.id, order: 1, stereo: 'NONE' });
        } else {
          addSaturatedHs(bNode, archDir);
        }
      }
    } else {
      const bridgeEl = mode === 'o-bridge' ? 'O' : mode === 'nh-bridge' ? 'N' : 'C';
      const bridgePos = {
        x: mid.x + archDir.x * archHeight,
        y: mid.y + archDir.y * archHeight,
        z: mid.z + archDir.z * archHeight,
      };
      const bNode = pushAtom(bridgeEl, bridgePos);
      bonds.push({ fromId: atomAId, toId: bNode.id, order: 1, stereo: 'NONE' });
      bonds.push({ fromId: bNode.id, toId: atomBId, order: 1, stereo: 'NONE' });

      if (bridgeEl === 'C') {
        addSaturatedHs(bNode, archDir);
      } else if (bridgeEl === 'N') {
        const h1 = pushAtom('H', {
          x: bNode.x + archDir.x * 1.01,
          y: bNode.y + archDir.y * 1.01,
          z: bNode.z + archDir.z * 1.01,
        });
        bonds.push({ fromId: bNode.id, toId: h1.id, order: 1, stereo: 'NONE' });
      }
    }
  }

  const centered = centerAtoms(atoms);
  const { annotatedAtoms, summary } = analyzeLocalStereochemistry(centered, bonds);
  const nextConstraints = pruneGeometryConstraints(molecule.constraints, annotatedAtoms, bonds);

  return {
    ...molecule,
    iupacName: `Custom Structure (${summary.formula})`,
    commonName: mode === 'bond' ? 'Builder Compound' : 'Bicyclo Structure',
    formula: summary.formula,
    molecularWeight: summary.molecularWeight,
    atoms: annotatedAtoms,
    bonds,
    constraints: nextConstraints,
    symmetryPlanes: [],
    source: 'BUILDER',
  };
}

/**
 * Replaces the chemical element of all selected atoms in a single undoable step.
 */
export function replaceElementOnAtoms(
  molecule: Molecule3D,
  atomIds: number[],
  newElement: string,
): Molecule3D {
  if (atomIds.length === 0) return molecule;
  const targetSet = new Set(atomIds);
  const atomMap = new Map(molecule.atoms.map((a) => [a.id, a]));

  const nextAtoms = molecule.atoms.map((a) => {
    if (!targetSet.has(a.id)) return a;
    let nextX = a.x;
    let nextY = a.y;
    let nextZ = a.z;
    // If leaf atom (1 bond), smoothly rescale bond length to ideal length for the new element
    const incident = molecule.bonds.filter((b) => b.fromId === a.id || b.toId === a.id);
    if (incident.length === 1) {
      const parentId = incident[0].fromId === a.id ? incident[0].toId : incident[0].fromId;
      const parent = atomMap.get(parentId);
      if (parent && !targetSet.has(parent.id)) {
        const vec = { x: a.x - parent.x, y: a.y - parent.y, z: a.z - parent.z };
        const dir = normalizeVec(vec);
        const len = idealBondLength(parent.element, newElement, incident[0].order);
        nextX = Number((parent.x + dir.x * len).toFixed(4));
        nextY = Number((parent.y + dir.y * len).toFixed(4));
        nextZ = Number((parent.z + dir.z * len).toFixed(4));
      }
    }
    return {
      ...a,
      element: newElement,
      x: nextX,
      y: nextY,
      z: nextZ,
    };
  });

  const centered = centerAtoms(nextAtoms);
  const { annotatedAtoms, summary } = analyzeLocalStereochemistry(centered, molecule.bonds);
  const nextConstraints = pruneGeometryConstraints(molecule.constraints, annotatedAtoms, molecule.bonds);

  return {
    ...molecule,
    iupacName: `Custom Structure (${summary.formula})`,
    commonName: 'Builder Compound',
    formula: summary.formula,
    molecularWeight: summary.molecularWeight,
    atoms: annotatedAtoms,
    constraints: nextConstraints,
    symmetryPlanes: [],
    source: 'BUILDER',
  };
}

/**
 * Batch-attaches a builder piece/group/atom onto multiple selected target atoms simultaneously.
 */
export function attachBuilderPieceToAtoms(
  molecule: Molecule3D,
  targetAtomIds: number[],
  pieceId: string,
  requestedOrder: 1 | 2 | 3 = 1,
  requestedStereo: BondStereo = 'NONE',
): Molecule3D {
  const uniqueIds = Array.from(new Set(targetAtomIds));
  if (uniqueIds.length <= 1) {
    return attachBuilderPiece(
      molecule,
      uniqueIds[0] ?? null,
      pieceId,
      requestedOrder,
      requestedStereo,
    );
  }
  let current = molecule;
  for (const id of uniqueIds) {
    if (!current.atoms.some((a) => a.id === id)) continue;
    current = attachBuilderPiece(current, id, pieceId, requestedOrder, requestedStereo);
  }
  return current;
}

/**
 * Caps any under-valent heavy atoms (or only selected heavy atoms) up to standard valence with 3D hydrogens.
 */
export function capOpenValencesWithHydrogen(
  molecule: Molecule3D,
  targetAtomIds?: number[],
): Molecule3D {
  let atoms = molecule.atoms.map((a) => ({ ...a }));
  const bonds = molecule.bonds.map((b) => ({ ...b }));
  const filterSet = targetAtomIds && targetAtomIds.length > 0 ? new Set(targetAtomIds) : null;

  let nextId = atoms.reduce((m, a) => Math.max(m, a.id), -1) + 1;
  let changed = false;

  const snapshotIds = atoms.map((a) => a.id);
  for (const id of snapshotIds) {
    if (filterSet && !filterSet.has(id)) continue;
    const atom = atoms.find((a) => a.id === id);
    if (!atom || atom.element === 'H' || atom.element === 'D') continue;
    const maxVal = getStandardValence(atom.element);
    let usedVal = bonds
      .filter((b) => b.fromId === atom.id || b.toId === atom.id)
      .reduce((sum, b) => sum + b.order, 0);

    while (usedVal < maxVal) {
      const neighbors = bonds
        .filter((b) => b.fromId === atom.id || b.toId === atom.id)
        .map((b) => atoms.find((x) => x.id === (b.fromId === atom.id ? b.toId : b.fromId)))
        .filter((x): x is Atom3D => Boolean(x));
      const hDir = findOptimalVseprDirection(atom, neighbors, 1);
      const hAtom: Atom3D = {
        id: nextId++,
        element: 'H',
        x: Number((atom.x + hDir.x * 1.09).toFixed(4)),
        y: Number((atom.y + hDir.y * 1.09).toFixed(4)),
        z: Number((atom.z + hDir.z * 1.09).toFixed(4)),
        hybridization: 'NONE',
      };
      atoms.push(hAtom);
      bonds.push({ fromId: atom.id, toId: hAtom.id, order: 1, stereo: 'NONE' });
      usedVal += 1;
      changed = true;
    }
  }

  if (!changed) return molecule;
  const centered = centerAtoms(atoms);
  const { annotatedAtoms, summary } = analyzeLocalStereochemistry(centered, bonds);
  return {
    ...molecule,
    iupacName: `Custom Structure (${summary.formula})`,
    commonName: 'Builder Compound',
    formula: summary.formula,
    molecularWeight: summary.molecularWeight,
    atoms: annotatedAtoms,
    bonds,
    symmetryPlanes: [],
    source: 'BUILDER',
  };
}

export function computeOpticalRotationMetrics(params: {
  observedRotationDeg: number;
  pathLengthDm: number;
  concentrationGPerMl: number;
  pureSpecificRotationDeg: number;
}): {
  specificRotation: number;
  enantiomericExcessPct: number;
  majorEnantiomerPct: number;
  minorEnantiomerPct: number;
} {
  const denom = params.pathLengthDm * params.concentrationGPerMl;
  const specificRotation = denom > 0 ? params.observedRotationDeg / denom : 0;
  const pure = Math.abs(params.pureSpecificRotationDeg);
  const ee = pure > 0 ? Math.min(100, (Math.abs(specificRotation) / pure) * 100) : 0;
  const major = 50 + ee / 2;
  const minor = 50 - ee / 2;
  return {
    specificRotation: Number(specificRotation.toFixed(2)),
    enantiomericExcessPct: Number(ee.toFixed(2)),
    majorEnantiomerPct: Number(major.toFixed(2)),
    minorEnantiomerPct: Number(minor.toFixed(2)),
  };
}

/**
 * Flips an alkene C=C bond between cis (Z) and trans (E) by rotating one sp2 carbon's substituents
 * 180 degrees around the C=C bond axis.
 */
export function flipAlkeneCisTrans(molecule: Molecule3D): Molecule3D {
  const { atomById, neighbors } = getAdjacency(molecule.atoms, molecule.bonds);
  const ccBond = molecule.bonds.find((b) => {
    if (b.order !== 2) return false;
    const a = atomById.get(b.fromId);
    const c = atomById.get(b.toId);
    return a?.element === 'C' && c?.element === 'C';
  });
  if (!ccBond) return molecule;

  const pivotA = atomById.get(ccBond.fromId)!;
  const pivotB = atomById.get(ccBond.toId)!;

  // Collect subgraph connected to pivotB without crossing the C=C bond
  const visited = new Set<number>([pivotA.id, pivotB.id]);
  const rotateIds = new Set<number>();
  const queue = (neighbors.get(pivotB.id) || [])
    .map((e) => e.id)
    .filter((id) => id !== pivotA.id);

  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (visited.has(curr)) continue;
    visited.add(curr);
    rotateIds.add(curr);
    for (const n of neighbors.get(curr) || []) {
      if (!visited.has(n.id)) queue.push(n.id);
    }
  }

  // If the double bond is in a ring (subgraph reaches pivotA), skip
  if (rotateIds.size === 0) return molecule;

  const axis = normalizeVec({
    x: pivotB.x - pivotA.x,
    y: pivotB.y - pivotA.y,
    z: pivotB.z - pivotA.z,
  });

  const nextAtoms = molecule.atoms.map((a) => {
    if (!rotateIds.has(a.id)) return a;
    const rx = a.x - pivotB.x;
    const ry = a.y - pivotB.y;
    const rz = a.z - pivotB.z;
    const dot = rx * axis.x + ry * axis.y + rz * axis.z;
    return {
      ...a,
      x: Number((pivotB.x + 2 * dot * axis.x - rx).toFixed(4)),
      y: Number((pivotB.y + 2 * dot * axis.y - ry).toFixed(4)),
      z: Number((pivotB.z + 2 * dot * axis.z - rz).toFixed(4)),
    };
  });

  const { annotatedAtoms, summary } = analyzeLocalStereochemistry(
    nextAtoms,
    molecule.bonds,
  );
  const targetGeo = summary.geometricConfig;
  const cleanedIupac = molecule.iupacName.replace(/\s*\(\((E|Z)\)\s*\/\s*(trans|cis)\)|\s*\((E|Z)\s*\/\s*(trans|cis)\)/g, '').trim();
  let nextIupac = cleanedIupac;
  let nextCommon = molecule.commonName;

  if (targetGeo === 'E') {
    if (/\((\d*)Z\)/.test(cleanedIupac)) {
      nextIupac = cleanedIupac.replace(/\((\d*)Z\)/, '($1E)');
    } else if (!/\((\d*)E\)/.test(cleanedIupac)) {
      nextIupac = `${cleanedIupac} ((E) / trans)`;
    }
    if (/\bcis\b/i.test(molecule.commonName)) {
      nextCommon = molecule.commonName.replace(/\bcis\b/i, (m) => (m[0] === 'C' ? 'Trans' : 'trans'));
    } else if (!/\btrans\b/i.test(molecule.commonName)) {
      nextCommon = '(E) / trans Isomer';
    }
  } else if (targetGeo === 'Z') {
    if (/\((\d*)E\)/.test(cleanedIupac)) {
      nextIupac = cleanedIupac.replace(/\((\d*)E\)/, '($1Z)');
    } else if (!/\((\d*)Z\)/.test(cleanedIupac)) {
      nextIupac = `${cleanedIupac} ((Z) / cis)`;
    }
    if (/\btrans\b/i.test(molecule.commonName)) {
      nextCommon = molecule.commonName.replace(/\btrans\b/i, (m) => (m[0] === 'T' ? 'Cis' : 'cis'));
    } else if (!/\bcis\b/i.test(molecule.commonName)) {
      nextCommon = '(Z) / cis Isomer';
    }
  }

  const nextDescription =
    targetGeo === 'E'
      ? 'Flipped to (E) / trans configuration: higher-priority substituents sit on opposite sides of the emerald C=C dividing axis, reducing steric hindrance and dipole moment.'
      : targetGeo === 'Z'
        ? 'Flipped to (Z) / cis configuration: higher-priority substituents sit on the same side of the emerald C=C dividing axis, increasing net dipole moment and steric interaction.'
        : molecule.description;

  return {
    ...molecule,
    id: `flipped_${Date.now()}`,
    iupacName: nextIupac,
    commonName: nextCommon,
    atoms: annotatedAtoms,
    formula: summary.formula,
    molecularWeight: summary.molecularWeight,
    geometricHint: summary.geometricConfig !== 'None' ? summary.geometricConfig : undefined,
    description: nextDescription,
    source: 'BUILDER',
  };
}

/**
 * Computes torsional + steric potential energy (kJ/mol) vs dihedral angle for Newman Projection Lab.
 */
export function computeNewmanPotentialEnergy(
  dihedralDeg: number,
  system: 'ethane' | 'butane',
): {
  energyKjMol: number;
  conformationName: string;
  stabilityNote: string;
} {
  const norm = ((dihedralDeg % 360) + 360) % 360;
  const rad = (norm * Math.PI) / 180;

  if (system === 'ethane') {
    // Pure 3-fold torsional barrier: 0 kJ/mol staggered (60, 180, 300), 12.0 kJ/mol eclipsed (0, 120, 240)
    const energy = 6.0 * (1 + Math.cos(3 * rad));
    const mod120 = norm % 120;
    const isEclipsed = mod120 < 20 || mod120 > 100;
    const isStaggered = mod120 > 40 && mod120 < 80;
    return {
      energyKjMol: Number(energy.toFixed(2)),
      conformationName: isEclipsed
        ? 'Eclipsed (High Torsional Strain)'
        : isStaggered
          ? 'Staggered (Lowest Energy)'
          : 'Skew / Intermediate',
      stabilityNote: isStaggered
        ? 'C–H bonding orbitals align anti-periplanar to adjacent C–H σ* orbitals (hyperconjugative stabilization).'
        : 'Adjacent C–H electron clouds directly overlap, creating 12.0 kJ/mol of torsional strain.',
    };
  }

  // n-Butane (C2–C3 rotation): Anti=0 (180°), Gauche=3.8 (60°/300°), Eclipsed=16 (120°/240°), Fully Eclipsed=19 (0°)
  const energy =
    8.9 +
    2.6 * Math.cos(rad) +
    1.1 * Math.cos(2 * rad) +
    6.4 * Math.cos(3 * rad);
  const clamped = Math.max(0, energy);

  if (norm <= 20 || norm >= 340) {
    return {
      energyKjMol: Number(clamped.toFixed(2)),
      conformationName: 'Fully Eclipsed (Syn-Periplanar)',
      stabilityNote:
        'Two bulky -CH₃ groups directly collide (steric + torsional strain ≈ 19 kJ/mol maximum).',
    };
  }
  if (norm >= 160 && norm <= 200) {
    return {
      energyKjMol: Number(clamped.toFixed(2)),
      conformationName: 'Anti-Staggered (Global Minimum)',
      stabilityNote:
        'Bulky -CH₃ groups are 180° apart — zero steric clash and zero torsional strain (0 kJ/mol).',
    };
  }
  if ((norm >= 40 && norm <= 80) || (norm >= 280 && norm <= 320)) {
    return {
      energyKjMol: Number(clamped.toFixed(2)),
      conformationName: 'Gauche-Staggered (Local Minimum)',
      stabilityNote:
        'Staggered bonds minimize torsional strain, with slight 3.8 kJ/mol van der Waals repulsion between 60° methyls.',
    };
  }
  if ((norm >= 100 && norm <= 140) || (norm >= 220 && norm <= 260)) {
    return {
      energyKjMol: Number(clamped.toFixed(2)),
      conformationName: 'Partially Eclipsed (CH₃ / H)',
      stabilityNote:
        'Two CH₃–H eclipsing interactions plus one H–H overlap raise energy to ~16 kJ/mol.',
    };
  }
  return {
    energyKjMol: Number(clamped.toFixed(2)),
    conformationName: 'Skew Conformer',
    stabilityNote:
      'Transitioning freely across C–C σ-bond rotation (room-temperature thermal energy easily overcomes 19 kJ/mol).',
  };
}

export type CyclohexaneSubstituent = 'H' | 'CH3' | 'tBu';

export interface CyclohexaneSubstituentInfo {
  id: CyclohexaneSubstituent;
  label: string;
  formula: string;
  aValueKjMol: number;
  summary: string;
}

export const CYCLOHEXANE_SUBSTITUENTS: Record<
  CyclohexaneSubstituent,
  CyclohexaneSubstituentInfo
> = {
  H: {
    id: 'H',
    label: 'Cyclohexane (-H)',
    formula: 'H',
    aValueKjMol: 0,
    summary: 'Degenerate chair flip: Chair 1 and Chair 2 have identical 0.0 kJ/mol energy (50:50).',
  },
  CH3: {
    id: 'CH3',
    label: 'Methyl (-CH₃)',
    formula: 'CH₃',
    aValueKjMol: 7.3,
    summary: 'Two 1,3-diaxial CH₃···H clashes add 7.3 kJ/mol in Chair 1 → ~95% equatorial at 298 K.',
  },
  tBu: {
    id: 'tBu',
    label: 'tert-Butyl (-tBu)',
    formula: 't-Bu',
    aValueKjMol: 22.8,
    summary: 'Massive 22.8 kJ/mol 1,3-diaxial penalty locks >99.99% in equatorial Chair 2.',
  },
};

export interface CyclohexaneFlipState {
  progress: number;
  energyKjMol: number;
  conformerName: string;
  shortLabel: string;
  substituentPosition: 'Axial' | 'Transitional' | 'Equatorial';
  aValueKjMol: number;
  equatorialPercentAt298K: number;
  strainBreakdown: string;
}

/**
 * Computes exact potential energy (kJ/mol) along the cyclohexane chair-flip reaction coordinate (0..100).
 * Canonical stationary points:
 *   0   = Chair 1 (substituent R is Axial -> +A-value kJ/mol)
 *   16  = Half-Chair TS 1 (~45.0 + 0.65*A kJ/mol)
 *   33  = Twist-Boat 1 (~23.0 + 0.35*A kJ/mol)
 *   50  = Boat (Flagpole TS, ~29.0 + 0.45*A kJ/mol)
 *   67  = Twist-Boat 2 (~23.0 + 0.15*A kJ/mol)
 *   84  = Half-Chair TS 2 (~45.0 + 0.25*A kJ/mol)
 *   100 = Chair 2 (substituent R is Equatorial -> 0.0 kJ/mol global minimum)
 */
export function computeCyclohexaneChairFlip(
  progressInput: number,
  substituent: CyclohexaneSubstituent = 'H',
): CyclohexaneFlipState {
  const p = Math.max(0, Math.min(100, progressInput));
  const info = CYCLOHEXANE_SUBSTITUENTS[substituent];
  const aVal = info.aValueKjMol;

  const knots: Array<[number, number]> = [
    [0, aVal],
    [16, 45.0 + aVal * 0.55],
    [33, 23.0 + aVal * 0.3],
    [50, 29.0 + aVal * 0.4],
    [67, 23.0 + aVal * 0.12],
    [84, 45.0 + aVal * 0.2],
    [100, 0.0],
  ];

  // Smooth cosine interpolation between stationary knots (zero derivative at every peak/valley)
  let energy = 0;
  for (let i = 0; i < knots.length - 1; i++) {
    const [x0, y0] = knots[i];
    const [x1, y1] = knots[i + 1];
    if (p >= x0 && p <= x1) {
      const t = (p - x0) / (x1 - x0);
      const ease = 0.5 * (1 - Math.cos(Math.PI * t));
      energy = y0 + (y1 - y0) * ease;
      break;
    }
  }

  // Boltzmann equilibrium at 298 K (RT = 2.479 kJ/mol): %eq = 100 / (1 + exp(-ΔG / RT))
  const eqPct = 100 / (1 + Math.exp(-aVal / 2.479));

  let conformerName = 'Interconverting Ring';
  let shortLabel = 'Transition';
  let strainBreakdown =
    'Ring puckering passes through high-energy torsional & angle-strain transition states.';
  let substituentPosition: 'Axial' | 'Transitional' | 'Equatorial' = 'Transitional';

  if (p <= 8) {
    substituentPosition = 'Axial';
    conformerName =
      substituent === 'H'
        ? 'Chair 1 (Strain-Free Minimum)'
        : `Chair 1 (${info.formula} Axial · Higher Energy)`;
    shortLabel = 'Chair 1';
    strainBreakdown =
      substituent === 'H'
        ? 'All C–C–C angles are 109.5° and every C–H bond is perfectly staggered (0 kJ/mol strain).'
        : `All ring bonds are staggered, but axial ${info.formula} on C1 clashes with C3 & C5 axial hydrogens (two 1,3-diaxial interactions = +${aVal.toFixed(1)} kJ/mol).`;
  } else if (p < 25) {
    conformerName = 'Half-Chair 1 (Highest Transition State)';
    shortLabel = 'Half-Chair';
    strainBreakdown =
      'Five carbons are forced nearly coplanar, creating severe angle distortion + eclipsed torsional strain (~45 kJ/mol barrier).';
  } else if (p < 42) {
    conformerName = 'Twist-Boat 1 (Local Minimum)';
    shortLabel = 'Twist-Boat';
    strainBreakdown =
      'Twisting relieves flagpole H···H clash and reduces eclipsing compared to the pure Boat (~23 kJ/mol above Chair).';
  } else if (p <= 58) {
    conformerName = 'Boat Conformation (Flagpole Strain)';
    shortLabel = 'Boat';
    strainBreakdown =
      'Four pairs of eclipsed C–H bonds along the sides plus transannular C1–C4 flagpole H···H repulsion (~29 kJ/mol).';
  } else if (p < 75) {
    conformerName = 'Twist-Boat 2 (Local Minimum)';
    shortLabel = 'Twist-Boat';
    strainBreakdown =
      'Second twist-boat valley on the way down toward the inverted chair (~23 kJ/mol above Chair).';
  } else if (p < 92) {
    conformerName = 'Half-Chair 2 (Transition State)';
    shortLabel = 'Half-Chair';
    strainBreakdown =
      'Second planarized transition state (~45 kJ/mol) as the opposite flap drops into the inverted chair.';
  } else {
    substituentPosition = 'Equatorial';
    conformerName =
      substituent === 'H'
        ? 'Chair 2 (Inverted Minimum)'
        : `Chair 2 (${info.formula} Equatorial · Global Min)`;
    shortLabel = 'Chair 2';
    strainBreakdown =
      substituent === 'H'
        ? 'Ring flip complete: every former axial bond is now equatorial and vice-versa (0 kJ/mol strain).'
        : `Ring flip moved ${info.formula} from Axial to Equatorial! Zero 1,3-diaxial clashes — stabilized by ΔG = −${aVal.toFixed(1)} kJ/mol (${eqPct > 99.9 ? '>99.9%' : `${eqPct.toFixed(1)}%`} at 298 K).`;
  }

  return {
    progress: Number(p.toFixed(1)),
    energyKjMol: Number(energy.toFixed(2)),
    conformerName,
    shortLabel,
    substituentPosition,
    aValueKjMol: aVal,
    equatorialPercentAt298K: Number(eqPct.toFixed(2)),
    strainBreakdown,
  };
}


