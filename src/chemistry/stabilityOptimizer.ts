import type { Atom3D, Bond3D, GeometryConstraints, Molecule3D } from '../types/chemistry';
import { getAtomRadius } from './elements';
import { analyzeLocalStereochemistry, centerAtoms } from './engine';
import {
  applyConstraintProjections,
  hasActiveLockedConstraints,
} from './geometryConstraints';

export interface MostStableResult {
  optimizedMolecule: Molecule3D;
  changed: boolean;
  targetLabel: string;
  energyGainKjMol: number;
  reason: string;
  isJeeException: boolean;
}

const IDEAL_BOND_LEN: Record<string, number> = {
  'C-C-1': 1.53,
  'C-C-2': 1.34,
  'C-C-3': 1.2,
  'C-H-1': 1.09,
  'C-O-1': 1.43,
  'C-O-2': 1.23,
  'C-N-1': 1.47,
  'C-N-2': 1.28,
  'C-N-3': 1.16,
  'C-Cl-1': 1.77,
  'C-Br-1': 1.94,
  'C-F-1': 1.35,
  'O-H-1': 0.97,
  'N-H-1': 1.01,
  'B-H-1': 1.2,
  'B-F-1': 1.38,
  'B-N-1': 1.62,
  'N-O-1': 1.3,
  'N-O-2': 1.22,
};

function getIdealBondLength(elA: string, elB: string, order: 1 | 2 | 3): number {
  const k1 = `${elA}-${elB}-${order}`;
  const k2 = `${elB}-${elA}-${order}`;
  if (IDEAL_BOND_LEN[k1]) return IDEAL_BOND_LEN[k1];
  if (IDEAL_BOND_LEN[k2]) return IDEAL_BOND_LEN[k2];
  const base = (getAtomRadius(elA) + getAtomRadius(elB)) * 1.68;
  return order === 3 ? base * 0.8 : order === 2 ? base * 0.88 : base;
}

/**
 * Computes a lightweight 3D steric + bond-stretch strain score (kJ/mol)
 * for comparing geometry before and after molecular-mechanics relaxation.
 */
export function estimateMolecularStrainKjMol(
  atoms: Atom3D[],
  bonds: Bond3D[],
  constraints?: GeometryConstraints,
): number {
  const atomById = new Map<number, Atom3D>();
  for (const a of atoms) atomById.set(a.id, a);

  const lockedLengthMap = new Map<string, number>();
  if (constraints) {
    for (const c of constraints.bondLengths) {
      if (c.locked) {
        lockedLengthMap.set(`${Math.min(c.fromId, c.toId)}-${Math.max(c.fromId, c.toId)}`, c.targetAngstrom);
      }
    }
  }

  const bondedPairs = new Set<string>();
  let strain = 0;

  for (const b of bonds) {
    const a = atomById.get(b.fromId);
    const c = atomById.get(b.toId);
    if (!a || !c) continue;
    const key = `${Math.min(a.id, c.id)}-${Math.max(a.id, c.id)}`;
    bondedPairs.add(key);
    const d = Math.hypot(a.x - c.x, a.y - c.y, a.z - c.z);
    const target = lockedLengthMap.get(key) ?? getIdealBondLength(a.element, c.element, b.order);
    const err = d - target;
    strain += 180 * err * err;
  }

  for (let i = 0; i < atoms.length; i++) {
    for (let j = i + 1; j < atoms.length; j++) {
      const a = atoms[i];
      const b = atoms[j];
      const key = `${Math.min(a.id, b.id)}-${Math.max(a.id, b.id)}`;
      if (bondedPairs.has(key)) continue;
      const d = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
      const minComfort = (getAtomRadius(a.element) + getAtomRadius(b.element)) * 2.35;
      if (d < minComfort && d > 0.1) {
        const overlap = minComfort - d;
        strain += 28 * overlap * overlap;
      }
    }
  }

  return Number(strain.toFixed(1));
}

/**
 * Deterministic 3D steepest-descent Molecular Mechanics minimizer.
 * Relaxes stretched bonds, VSEPR 1–3 angle crowding, and non-bonded steric clashes
 * while gently pulling intramolecular O/N–H···O/N H-bond pairs into stabilizing distance.
 */
export function relaxMolecule3DGeometry(
  atoms: Atom3D[],
  bonds: Bond3D[],
  iterations = 48,
  constraints?: GeometryConstraints,
): Atom3D[] {
  let pts = atoms.map((a) => ({ ...a }));
  const idxById = new Map<number, number>();
  pts.forEach((a, i) => idxById.set(a.id, i));

  const lockedLengthMap = new Map<string, number>();
  const lockedAngleMap = new Map<string, number>();
  if (constraints) {
    for (const c of constraints.bondLengths) {
      if (c.locked) {
        lockedLengthMap.set(`${Math.min(c.fromId, c.toId)}-${Math.max(c.fromId, c.toId)}`, c.targetAngstrom);
      }
    }
    for (const c of constraints.bondAngles) {
      if (c.locked) {
        lockedAngleMap.set(
          `${Math.min(c.atomAId, c.atomCId)}-${c.vertexId}-${Math.max(c.atomAId, c.atomCId)}`,
          (c.targetDeg * Math.PI) / 180,
        );
      }
    }
  }

  const bondedPairs = new Set<string>();
  const bondOrderMap = new Map<string, 1 | 2 | 3>();
  const adj: number[][] = pts.map(() => []);
  for (const b of bonds) {
    const ia = idxById.get(b.fromId);
    const ib = idxById.get(b.toId);
    if (ia === undefined || ib === undefined) continue;
    bondedPairs.add(`${Math.min(ia, ib)}-${Math.max(ia, ib)}`);
    bondOrderMap.set(`${Math.min(b.fromId, b.toId)}-${Math.max(b.fromId, b.toId)}`, b.order);
    adj[ia].push(ib);
    adj[ib].push(ia);
  }

  const resolveLegLength = (id1: number, id2: number, fallbackEl1: string, fallbackEl2: string): number => {
    const k = `${Math.min(id1, id2)}-${Math.max(id1, id2)}`;
    const locked = lockedLengthMap.get(k);
    if (locked !== undefined) return locked;
    const ord = bondOrderMap.get(k) ?? 1;
    return getIdealBondLength(fallbackEl1, fallbackEl2, ord);
  };

  // Build 1-3 angle neighbor pairs (two atoms bonded to the same central atom)
  const anglePairs: Array<{ i: number; j: number; idealDist: number; stiffness: number }> = [];
  for (let center = 0; center < pts.length; center++) {
    const nbs = adj[center];
    if (nbs.length < 2) continue;
    const hyb = pts[center].hybridization;
    const defaultRad =
      hyb === 'SP'
        ? Math.PI
        : hyb === 'SP2'
          ? (120 * Math.PI) / 180
          : (109.47 * Math.PI) / 180;

    for (let a = 0; a < nbs.length; a++) {
      for (let b = a + 1; b < nbs.length; b++) {
        const ia = nbs[a];
        const ib = nbs[b];
        const angleKey = `${Math.min(pts[ia].id, pts[ib].id)}-${pts[center].id}-${Math.max(pts[ia].id, pts[ib].id)}`;
        const lockedRad = lockedAngleMap.get(angleKey);
        const idealRad = lockedRad ?? defaultRad;
        const r1 = resolveLegLength(pts[center].id, pts[ia].id, pts[center].element, pts[ia].element);
        const r2 = resolveLegLength(pts[center].id, pts[ib].id, pts[center].element, pts[ib].element);
        const idealDist = Math.sqrt(Math.max(0.01, r1 * r1 + r2 * r2 - 2 * r1 * r2 * Math.cos(idealRad)));
        anglePairs.push({ i: ia, j: ib, idealDist, stiffness: lockedRad !== undefined ? 0.36 : 0.08 });
      }
    }
  }

  const hBondElems = new Set(['O', 'N', 'F']);
  const forces = pts.map(() => ({ x: 0, y: 0, z: 0 }));

  for (let step = 0; step < iterations; step++) {
    for (const f of forces) {
      f.x = 0;
      f.y = 0;
      f.z = 0;
    }

    // 1. Bond length harmonic springs
    for (const b of bonds) {
      const ia = idxById.get(b.fromId);
      const ib = idxById.get(b.toId);
      if (ia === undefined || ib === undefined) continue;
      const a = pts[ia];
      const c = pts[ib];
      const dx = c.x - a.x;
      const dy = c.y - a.y;
      const dz = c.z - a.z;
      const d = Math.hypot(dx, dy, dz) || 1e-4;
      const pairKey = `${Math.min(a.id, c.id)}-${Math.max(a.id, c.id)}`;
      const lockedTarget = lockedLengthMap.get(pairKey);
      const target = lockedTarget ?? getIdealBondLength(a.element, c.element, b.order);
      const k = (lockedTarget !== undefined ? 0.68 : 0.24) * (d - target);
      const fx = (dx / d) * k;
      const fy = (dy / d) * k;
      const fz = (dz / d) * k;
      forces[ia].x += fx;
      forces[ia].y += fy;
      forces[ia].z += fz;
      forces[ib].x -= fx;
      forces[ib].y -= fy;
      forces[ib].z -= fz;
    }

    // 2. VSEPR & Locked 1-3 angle-distance springs
    for (const pair of anglePairs) {
      const a = pts[pair.i];
      const c = pts[pair.j];
      const dx = c.x - a.x;
      const dy = c.y - a.y;
      const dz = c.z - a.z;
      const d = Math.hypot(dx, dy, dz) || 1e-4;
      const k = pair.stiffness * (d - pair.idealDist);
      const fx = (dx / d) * k;
      const fy = (dy / d) * k;
      const fz = (dz / d) * k;
      forces[pair.i].x += fx;
      forces[pair.i].y += fy;
      forces[pair.i].z += fz;
      forces[pair.j].x -= fx;
      forces[pair.j].y -= fy;
      forces[pair.j].z -= fz;
    }

    // 3. Non-bonded steric clash relief + gentle H-bond attraction
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        if (bondedPairs.has(`${i}-${j}`)) continue;
        const a = pts[i];
        const c = pts[j];
        const dx = c.x - a.x;
        const dy = c.y - a.y;
        const dz = c.z - a.z;
        const d = Math.hypot(dx, dy, dz) || 1e-4;

        // Check if potential intramolecular H-bond (polar H <-> O/N/F acceptor)
        const aIsPolarH =
          a.element === 'H' && adj[i].length === 1 && hBondElems.has(pts[adj[i][0]].element);
        const cIsPolarH =
          c.element === 'H' && adj[j].length === 1 && hBondElems.has(pts[adj[j][0]].element);
        const isHBondPair =
          (aIsPolarH && hBondElems.has(c.element) && adj[i][0] !== j) ||
          (cIsPolarH && hBondElems.has(a.element) && adj[j][0] !== i);

        if (isHBondPair && d > 1.85 && d < 3.1) {
          const pull = 0.03 * (d - 1.9);
          const fx = (dx / d) * pull;
          const fy = (dy / d) * pull;
          const fz = (dz / d) * pull;
          forces[i].x += fx;
          forces[i].y += fy;
          forces[i].z += fz;
          forces[j].x -= fx;
          forces[j].y -= fy;
          forces[j].z -= fz;
          continue;
        }

        const minComfort = (getAtomRadius(a.element) + getAtomRadius(c.element)) * 2.35;
        if (d < minComfort) {
          const push = 0.14 * (minComfort - d);
          const fx = (dx / d) * push;
          const fy = (dy / d) * push;
          const fz = (dz / d) * push;
          forces[i].x -= fx;
          forces[i].y -= fy;
          forces[i].z -= fz;
          forces[j].x += fx;
          forces[j].y += fy;
          forces[j].z += fz;
        }
      }
    }

    // Apply clamped displacement per step so solver never diverges
    for (let i = 0; i < pts.length; i++) {
      const f = forces[i];
      const mag = Math.hypot(f.x, f.y, f.z);
      const maxStep = 0.08;
      const scale = mag > maxStep ? maxStep / mag : 1;
      pts[i].x += f.x * scale;
      pts[i].y += f.y * scale;
      pts[i].z += f.z * scale;
    }
  }

  if (hasActiveLockedConstraints(constraints)) {
    pts = applyConstraintProjections(pts, bonds, constraints, 6);
  }

  return centerAtoms(pts);
}

export interface StableCatalogLookup {
  trans2Butene?: Molecule3D;
  cyclohexaneChair?: Molecule3D;
  acetoneKeto?: Molecule3D;
  acetylacetoneEnol?: Molecule3D;
  ethyleneGlycolGauche?: Molecule3D;
  oNitrophenol?: Molecule3D;
}

/**
 * Given any 3D compound, returns its thermodynamically most stable structure
 * (applying JEE conformational/tautomeric/geometric/H-bonding exception rules first,
 * and falling back to 3D molecular mechanics energy minimization for custom molecules).
 */
export function computeMostStableStructure(
  molecule: Molecule3D,
  catalog: StableCatalogLookup = {},
): MostStableResult {
  const hasLocks = hasActiveLockedConstraints(molecule.constraints);

  // 1. Curated JEE Isomer / Conformer / Tautomer / Exception Transitions (skipped if user locked geometry)
  if (!hasLocks && molecule.id === 'cis-2-butene' && catalog.trans2Butene) {
    return {
      optimizedMolecule: { ...catalog.trans2Butene },
      changed: true,
      targetLabel: 'trans-2-Butene (E)',
      energyGainKjMol: -4.2,
      reason:
        'Placing both –CH₃ groups anti across the C=C bond eliminates cis steric crowding and lowers heat of hydrogenation by 4.2 kJ/mol.',
      isJeeException: false,
    };
  }

  if (!hasLocks && molecule.id === 'cyclohexane-boat' && catalog.cyclohexaneChair) {
    return {
      optimizedMolecule: { ...catalog.cyclohexaneChair },
      changed: true,
      targetLabel: 'Cyclohexane (Chair)',
      energyGainKjMol: -30.0,
      reason:
        'Chair conformation relieves C1–C4 flagpole H···H repulsion and eclipsing torsional strain (−30.0 kJ/mol).',
      isJeeException: false,
    };
  }

  if (!hasLocks && molecule.id === 'acetone-enol' && catalog.acetoneKeto) {
    return {
      optimizedMolecule: { ...catalog.acetoneKeto },
      changed: true,
      targetLabel: 'Acetone (Keto Tautomer)',
      energyGainKjMol: -46.8,
      reason:
        'Simple monocarbonyls favor the Keto tautomer (>99.99%) because the C=O π-bond is much stronger than C=C.',
      isJeeException: false,
    };
  }

  if (!hasLocks && molecule.id === 'acetylacetone-keto' && catalog.acetylacetoneEnol) {
    return {
      optimizedMolecule: { ...catalog.acetylacetoneEnol },
      changed: true,
      targetLabel: 'Acetylacetone (Enol Chelate)',
      energyGainKjMol: -14.5,
      reason:
        'JEE Exception: 6-membered intramolecular O–H···O hydrogen bonding + conjugated C=C–C=O resonance stabilizes the Enol (~80%) over the Diketone.',
      isJeeException: true,
    };
  }

  if (!hasLocks && molecule.id === 'ethylene-glycol-anti' && catalog.ethyleneGlycolGauche) {
    return {
      optimizedMolecule: { ...catalog.ethyleneGlycolGauche },
      changed: true,
      targetLabel: 'Ethylene Glycol (Gauche 60°)',
      energyGainKjMol: -6.2,
      reason:
        'JEE Exception: Intramolecular O–H···O hydrogen bonding makes the Gauche (60°) conformer MORE stable than Anti (180°).',
      isJeeException: true,
    };
  }

  // Skip static preset shortcuts if user actively constrained bond lengths/angles
  if (!hasLocks) {
    if (molecule.id === 'o-nitrophenol') {
      return {
        optimizedMolecule: molecule,
        changed: false,
        targetLabel: 'o-Nitrophenol (6-Ring H-Bond Chelate)',
        energyGainKjMol: 0,
        reason:
          'Already in its most stable planar chelated conformation: intramolecular O–H···O H-bond locks the –OH proton toward the –NO₂ oxygen.',
        isJeeException: true,
      };
    }

    if (molecule.id === 'acetylacetone-enol') {
      return {
        optimizedMolecule: molecule,
        changed: false,
        targetLabel: 'Acetylacetone (Enol Chelate)',
        energyGainKjMol: 0,
        reason:
          'Already in its most stable Enol chelate form (~80% equilibrium): intramolecular O–H···O H-bond + resonance conjugation.',
        isJeeException: true,
      };
    }

    if (molecule.id === 'ethylene-glycol-gauche') {
      return {
        optimizedMolecule: molecule,
        changed: false,
        targetLabel: 'Ethylene Glycol (Gauche 60° H-Bond)',
        energyGainKjMol: 0,
        reason:
          'Already in its most stable Gauche (60°) conformer stabilized by an intramolecular O–H···O hydrogen bond (JEE exception).',
        isJeeException: true,
      };
    }

    if (molecule.id === 'nh3-bf3') {
      return {
        optimizedMolecule: molecule,
        changed: false,
        targetLabel: 'NH₃→BF₃ Staggered Tetrahedral Adduct',
        energyGainKjMol: 0,
        reason:
          'Already in its lowest-energy staggered sp³–sp³ Lewis adduct geometry after N→B coordinate bond formation.',
        isJeeException: true,
      };
    }

    if (molecule.id === 'cisplatin') {
      return {
        optimizedMolecule: molecule,
        changed: false,
        targetLabel: 'Cisplatin Square-Planar dsp² Complex',
        energyGainKjMol: 0,
        reason:
          'Pt²⁺ (5d⁸) strong-field dsp² square-planar coordination maximizes CFSE stabilization for all 4 L→Pt coordinate bonds.',
        isJeeException: true,
      };
    }

    if (molecule.id === 'diborane') {
      return {
        optimizedMolecule: molecule,
        changed: false,
        targetLabel: 'Diborane (D₂h 3c–2e Bridged Structure)',
        energyGainKjMol: 0,
        reason:
          'Already in its minimum-energy D₂h bridged dimer with two 3c–2e B–H–B banana bonds relieving boron electron deficiency.',
        isJeeException: true,
      };
    }

    if (molecule.id === 'trans-2-butene') {
      return {
        optimizedMolecule: molecule,
        changed: false,
        targetLabel: 'trans-2-Butene (E)',
        energyGainKjMol: 0,
        reason:
          'Already the most stable geometric stereoisomer of 2-butene (anti methyls, zero steric clash, μ = 0 D).',
        isJeeException: false,
      };
    }

    if (molecule.id === 'cyclohexane-chair') {
      return {
        optimizedMolecule: molecule,
        changed: false,
        targetLabel: 'Cyclohexane (Chair)',
        energyGainKjMol: 0,
        reason:
          'Already in the strain-free Chair conformation (ideal 109.5° tetrahedral angles, fully staggered C–H bonds).',
        isJeeException: false,
      };
    }

    if (molecule.id === 'benzene') {
      return {
        optimizedMolecule: molecule,
        changed: false,
        targetLabel: 'Benzene (Planar 6π Aromatic)',
        energyGainKjMol: 0,
        reason:
          'Already in its aromatic global minimum (~150 kJ/mol resonance stabilization, planar D₆h symmetry).',
        isJeeException: true,
      };
    }
  }

  // 2. General 3D Molecular Mechanics Relaxation (honors any locked bond lengths & angles)
  const beforeStrain = estimateMolecularStrainKjMol(
    molecule.atoms,
    molecule.bonds,
    molecule.constraints,
  );
  const relaxedAtoms = relaxMolecule3DGeometry(
    molecule.atoms,
    molecule.bonds,
    54,
    molecule.constraints,
  );
  const afterStrain = estimateMolecularStrainKjMol(
    relaxedAtoms,
    molecule.bonds,
    molecule.constraints,
  );
  const delta = Number((afterStrain - beforeStrain).toFixed(1));
  const improved = delta < -0.4;

  const { annotatedAtoms, summary } = analyzeLocalStereochemistry(relaxedAtoms, molecule.bonds);

  return {
    optimizedMolecule: improved
      ? {
          ...molecule,
          atoms: annotatedAtoms,
          constraints: molecule.constraints,
          formula: summary.formula,
          molecularWeight: summary.molecularWeight,
        }
      : molecule,
    changed: improved,
    targetLabel: hasLocks
      ? improved
        ? `${molecule.commonName} (Constrained Min)`
        : `${molecule.commonName} (Locked Equilibrium)`
      : improved
        ? `${molecule.commonName} (Minimized)`
        : `${molecule.commonName} (Equilibrium Geometry)`,
    energyGainKjMol: improved ? delta : 0,
    reason: hasLocks
      ? improved
        ? `Relaxed unconstrained atoms (−${Math.abs(delta).toFixed(1)} kJ/mol) while keeping your locked bond lengths and angles fixed.`
        : `Current 3D geometry is at equilibrium under your locked bond length & angle constraints (strain index ${beforeStrain.toFixed(1)} kJ/mol).`
      : improved
        ? `3D molecular-mechanics relaxation relieved ${Math.abs(delta).toFixed(1)} kJ/mol of steric/bond strain and optimized VSEPR angles & H-bond contacts.`
        : `Current 3D geometry is already at a low-strain VSEPR equilibrium (strain index ${beforeStrain.toFixed(1)} kJ/mol).`,
    isJeeException: false,
  };
}
