import type { Atom3D, Bond3D, Molecule3D } from '../types/chemistry';

export interface HydrogenBondEffect3D {
  id: string;
  donorId: number;
  hydrogenId: number;
  acceptorId: number;
  distanceAngstrom: number;
  angleDeg: number;
  label: string;
  isChelateRing: boolean;
}

export interface CoordinateBondEffect3D {
  id: string;
  donorId: number;
  acceptorId: number;
  label: string;
  reason: string;
}

export interface BananaBondEffect3D {
  id: string;
  centerAId: number;
  bridgeId: number;
  centerBId: number;
  label: string;
}

export interface StericClashEffect3D {
  id: string;
  atomAId: number;
  atomBId: number;
  distanceAngstrom: number;
  label: string;
}

export type ChemicalExceptionCategory =
  | 'H-Bonding'
  | 'Coordinate Bond'
  | '3c-2e Banana Bond'
  | 'Back-Bonding'
  | 'Gauche Effect'
  | 'Steric / Conformational'
  | 'Aromatic / Resonance';

export interface ChemicalExceptionInsight {
  id: string;
  category: ChemicalExceptionCategory;
  title: string;
  summary: string;
  isException: boolean;
}

export interface MolecularEffectsReport3D {
  hydrogenBonds: HydrogenBondEffect3D[];
  coordinateBonds: CoordinateBondEffect3D[];
  bananaBonds: BananaBondEffect3D[];
  stericClashes: StericClashEffect3D[];
  exceptions: ChemicalExceptionInsight[];
}

const H_BOND_ELEMENTS = new Set(['O', 'N', 'F']);
const TRANSITION_METALS = new Set([
  'Pt', 'Pd', 'Ni', 'Fe', 'Co', 'Cu', 'Cr', 'Mn', 'Zn', 'Ag', 'Au', 'Rh', 'Ir', 'Ru', 'Ti', 'V',
]);
const LEWIS_ACID_CENTERS = new Set(['B', 'Al', 'Be', ...TRANSITION_METALS]);

function dist3D(a: Atom3D, b: Atom3D): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

function angleDeg3D(a: Atom3D, vertex: Atom3D, b: Atom3D): number {
  const v1x = a.x - vertex.x;
  const v1y = a.y - vertex.y;
  const v1z = a.z - vertex.z;
  const v2x = b.x - vertex.x;
  const v2y = b.y - vertex.y;
  const v2z = b.z - vertex.z;
  const l1 = Math.hypot(v1x, v1y, v1z);
  const l2 = Math.hypot(v2x, v2y, v2z);
  if (l1 < 1e-5 || l2 < 1e-5) return 0;
  const cos = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y + v1z * v2z) / (l1 * l2)));
  return (Math.acos(cos) * 180) / Math.PI;
}

function buildAdjacency(atoms: Atom3D[], bonds: Bond3D[]): Map<number, Array<{ neighborId: number; bond: Bond3D }>> {
  const map = new Map<number, Array<{ neighborId: number; bond: Bond3D }>>();
  for (const a of atoms) map.set(a.id, []);
  for (const b of bonds) {
    map.get(b.fromId)?.push({ neighborId: b.toId, bond: b });
    map.get(b.toId)?.push({ neighborId: b.fromId, bond: b });
  }
  return map;
}

function shortestBondPathLength(
  startId: number,
  endId: number,
  adj: Map<number, Array<{ neighborId: number; bond: Bond3D }>>,
  maxDepth = 7,
): number {
  if (startId === endId) return 0;
  const visited = new Set<number>([startId]);
  const queue: Array<{ id: number; depth: number }> = [{ id: startId, depth: 0 }];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.depth >= maxDepth) continue;
    for (const edge of adj.get(cur.id) ?? []) {
      if (edge.neighborId === endId) return cur.depth + 1;
      if (!visited.has(edge.neighborId)) {
        visited.add(edge.neighborId);
        queue.push({ id: edge.neighborId, depth: cur.depth + 1 });
      }
    }
  }
  return Infinity;
}

/**
 * Automatically detects intramolecular Hydrogen Bonds, Coordinate (Dative) Bonds,
 * 3c–2e Banana Bonds, Steric Clashes, and JEE Chemical Exceptions on any 3D molecule.
 */
export function analyzeMolecularEffects3D(molecule: Molecule3D): MolecularEffectsReport3D {
  const { atoms, bonds } = molecule;
  const atomById = new Map<number, Atom3D>();
  for (const a of atoms) atomById.set(a.id, a);
  const adj = buildAdjacency(atoms, bonds);

  const hydrogenBonds: HydrogenBondEffect3D[] = [];
  const coordinateBonds: CoordinateBondEffect3D[] = [];
  const bananaBonds: BananaBondEffect3D[] = [];
  const stericClashes: StericClashEffect3D[] = [];
  const exceptions: ChemicalExceptionInsight[] = [];

  // 1. Detect Explicit & Inferred Coordinate (Dative) Bonds (Donor -> Acceptor)
  const seenCoord = new Set<string>();
  const pushCoord = (donorId: number, acceptorId: number, reason: string) => {
    const key = `${donorId}->${acceptorId}`;
    if (seenCoord.has(key)) return;
    seenCoord.add(key);
    const donor = atomById.get(donorId);
    const acceptor = atomById.get(acceptorId);
    if (!donor || !acceptor) return;
    coordinateBonds.push({
      id: `coord-${donorId}-${acceptorId}`,
      donorId,
      acceptorId,
      label: `${donor.element}→${acceptor.element}`,
      reason,
    });
  };

  for (const bond of bonds) {
    const a = atomById.get(bond.fromId);
    const b = atomById.get(bond.toId);
    if (!a || !b) continue;

    if (bond.kind === 'coordinate') {
      pushCoord(
        bond.fromId,
        bond.toId,
        `Dative lone-pair donation from ${a.element} to ${b.element}`,
      );
      continue;
    }

    // Auto-detect Lewis base (N/O/P/Cl/F) -> Lewis acid (B/Al/Transition metal) single bonds
    if (bond.order === 1 && bond.kind !== 'banana') {
      const aAdj = adj.get(a.id) ?? [];
      const bAdj = adj.get(b.id) ?? [];

      // Transition metal coordination complexes (e.g. Cisplatin, [Fe(CN)6], etc.)
      if (TRANSITION_METALS.has(a.element) && !TRANSITION_METALS.has(b.element)) {
        pushCoord(b.id, a.id, `Ligand ${b.element} donates lone pair into vacant ${a.element} d-orbital`);
      } else if (TRANSITION_METALS.has(b.element) && !TRANSITION_METALS.has(a.element)) {
        pushCoord(a.id, b.id, `Ligand ${a.element} donates lone pair into vacant ${b.element} d-orbital`);
      }
      // Classic adduct like NH3 -> BF3 or R2O -> BF3 (4-coordinate B/Al bonded to over-coordinated N or O donor, NOT terminal F)
      else if (
        LEWIS_ACID_CENTERS.has(a.element) &&
        aAdj.length >= 4 &&
        ((b.element === 'N' && bAdj.length >= 4) || (b.element === 'O' && bAdj.length >= 3))
      ) {
        pushCoord(b.id, a.id, `Lewis base ${b.element} donates lone pair into vacant 2p orbital of ${a.element}`);
      } else if (
        LEWIS_ACID_CENTERS.has(b.element) &&
        bAdj.length >= 4 &&
        ((a.element === 'N' && aAdj.length >= 4) || (a.element === 'O' && aAdj.length >= 3))
      ) {
        pushCoord(a.id, b.id, `Lewis base ${a.element} donates lone pair into vacant 2p orbital of ${b.element}`);
      }
      // Nitro group -NO2 dative N->O bond (N has total bond order >= 4 with one N=O and one N-O terminal O)
      else if (a.element === 'N' && b.element === 'O' && bAdj.length === 1) {
        const nTotalOrder = aAdj.reduce((sum, e) => sum + e.bond.order, 0);
        const hasDoubleO = aAdj.some(
          (e) => e.bond.order === 2 && atomById.get(e.neighborId)?.element === 'O',
        );
        if (nTotalOrder >= 4 && hasDoubleO) {
          pushCoord(a.id, b.id, 'Nitro group (–NO₂) resonance-delocalized N→O coordinate bond');
        }
      } else if (b.element === 'N' && a.element === 'O' && aAdj.length === 1) {
        const nTotalOrder = bAdj.reduce((sum, e) => sum + e.bond.order, 0);
        const hasDoubleO = bAdj.some(
          (e) => e.bond.order === 2 && atomById.get(e.neighborId)?.element === 'O',
        );
        if (nTotalOrder >= 4 && hasDoubleO) {
          pushCoord(b.id, a.id, 'Nitro group (–NO₂) resonance-delocalized N→O coordinate bond');
        }
      }
    }
  }

  // 2. Detect 3-Center 2-Electron (3c-2e) Banana Bonds (e.g., Diborane B2H6)
  const seenBanana = new Set<number>();
  for (const atom of atoms) {
    if (atom.element !== 'H') continue;
    const neighbors = adj.get(atom.id) ?? [];
    const boronNeighbors = neighbors.filter((e) => {
      const nb = atomById.get(e.neighborId);
      return nb && (nb.element === 'B' || nb.element === 'Al' || e.bond.kind === 'banana');
    });
    if (boronNeighbors.length === 2 && !seenBanana.has(atom.id)) {
      seenBanana.add(atom.id);
      bananaBonds.push({
        id: `banana-${atom.id}`,
        centerAId: boronNeighbors[0].neighborId,
        bridgeId: atom.id,
        centerBId: boronNeighbors[1].neighborId,
        label: '3c–2e Banana',
      });
    }
  }

  // 3. Detect Intramolecular Hydrogen Bonds (D–H···A)
  const usedAcceptorsForH = new Set<string>();
  for (const hAtom of atoms) {
    if (hAtom.element !== 'H') continue;
    const hNeighbors = adj.get(hAtom.id) ?? [];
    if (hNeighbors.length !== 1) continue;
    const donor = atomById.get(hNeighbors[0].neighborId);
    if (!donor || !H_BOND_ELEMENTS.has(donor.element)) continue;

    let bestAcceptor: { acceptor: Atom3D; dist: number; angle: number; pathLen: number } | null = null;
    for (const candidate of atoms) {
      if (candidate.id === donor.id || candidate.id === hAtom.id) continue;
      if (!H_BOND_ELEMENTS.has(candidate.element)) continue;

      const dHA = dist3D(hAtom, candidate);
      if (dHA < 1.25 || dHA > 2.95) continue;

      // Require acceptor not directly covalently bonded to donor (path >= 3 bonds from H -> D -> ... -> A)
      const pathLen = shortestBondPathLength(donor.id, candidate.id, adj, 7);
      if (pathLen < 2 || pathLen > 6) continue;

      const ang = angleDeg3D(donor, hAtom, candidate);
      if (ang < 88) continue;

      if (!bestAcceptor || dHA < bestAcceptor.dist) {
        bestAcceptor = { acceptor: candidate, dist: dHA, angle: ang, pathLen };
      }
    }

    if (bestAcceptor) {
      const key = `${hAtom.id}-${bestAcceptor.acceptor.id}`;
      if (!usedAcceptorsForH.has(key)) {
        usedAcceptorsForH.add(key);
        const ringSize = bestAcceptor.pathLen + 2; // D-H···A + covalent backbone
        const isChelateRing = ringSize === 5 || ringSize === 6;
        hydrogenBonds.push({
          id: `hbond-${donor.id}-${hAtom.id}-${bestAcceptor.acceptor.id}`,
          donorId: donor.id,
          hydrogenId: hAtom.id,
          acceptorId: bestAcceptor.acceptor.id,
          distanceAngstrom: Number(bestAcceptor.dist.toFixed(2)),
          angleDeg: Math.round(bestAcceptor.angle),
          label: `H-Bond ${bestAcceptor.dist.toFixed(2)} Å`,
          isChelateRing,
        });
      }
    }
  }

  // 4. Detect Notable Non-Bonded Steric Clashes (e.g. cis-2-Butene methyl clash, Boat flagpole H···H)
  const clashPairs = new Set<string>();
  for (let i = 0; i < atoms.length; i++) {
    for (let j = i + 1; j < atoms.length; j++) {
      const a = atoms[i];
      const b = atoms[j];
      const d = dist3D(a, b);
      // Only flag genuine close non-bonded contacts (path >= 3 bonds)
      const isBothH = a.element === 'H' && b.element === 'H';
      const isHeavyClash = a.element !== 'H' && b.element !== 'H';
      const threshold = isBothH ? 2.15 : isHeavyClash ? 3.15 : 0;
      if (threshold === 0 || d > threshold || d < 0.8) continue;

      const path = shortestBondPathLength(a.id, b.id, adj, 6);
      if (path < 3 || path > 5) continue;
      // Exclude planar 6-membered aromatic / ring 1,4 diagonal carbons (e.g. Benzene C1-C4 at ~2.78 Å)
      if (isHeavyClash && a.hybridization === 'SP2' && b.hybridization === 'SP2' && path === 3) {
        continue;
      }

      // Skip if this H is already participating in an H-bond
      if (
        hydrogenBonds.some(
          (hb) =>
            hb.hydrogenId === a.id ||
            hb.hydrogenId === b.id ||
            (hb.donorId === a.id && hb.acceptorId === b.id) ||
            (hb.donorId === b.id && hb.acceptorId === a.id),
        )
      ) {
        continue;
      }

      const key = `${Math.min(a.id, b.id)}-${Math.max(a.id, b.id)}`;
      if (!clashPairs.has(key) && stericClashes.length < 3) {
        clashPairs.add(key);
        stericClashes.push({
          id: `clash-${key}`,
          atomAId: a.id,
          atomBId: b.id,
          distanceAngstrom: Number(d.toFixed(2)),
          label: isBothH ? 'Flagpole / H···H Clash' : 'Steric Repulsion',
        });
      }
    }
  }

  // 5. Synthesize JEE Chemical Exception & Electronic Effect Readouts
  if (hydrogenBonds.length > 0) {
    const hasChelate = hydrogenBonds.some((h) => h.isChelateRing);
    exceptions.push({
      id: 'ex-hbond',
      category: 'H-Bonding',
      title: hasChelate
        ? 'Intramolecular Chelation H-Bond'
        : 'Intramolecular Hydrogen Bonding',
      summary:
        molecule.id === 'o-nitrophenol'
          ? 'JEE Exception: 6-membered O–H···O chelate ring prevents intermolecular association, making o-nitrophenol steam-volatile (lower BP than p-nitrophenol).'
          : molecule.id === 'acetylacetone-enol'
            ? 'JEE Exception: Intramolecular O–H···O H-bond + resonance conjugation makes the Enol tautomer (~80%) dominate over the Diketone form.'
            : molecule.id === 'ethylene-glycol-gauche'
              ? 'JEE Exception: Intramolecular O–H···O H-bond stabilizes the Gauche (60°) conformer over Anti (180°).'
              : `Detected ${hydrogenBonds.length} intramolecular H-bond${hydrogenBonds.length > 1 ? 's' : ''} (${hydrogenBonds[0].distanceAngstrom} Å), lowering potential energy by ~12–25 kJ/mol.`,
      isException: true,
    });
  }

  if (coordinateBonds.length > 0) {
    const isPt = coordinateBonds.some((c) => c.label.endsWith('→Pt'));
    const isBoron = coordinateBonds.some((c) => c.label.endsWith('→B'));
    exceptions.push({
      id: 'ex-coord',
      category: 'Coordinate Bond',
      title: isPt
        ? 'Square-Planar dsp² Coordination (L→Pt)'
        : isBoron
          ? 'Lewis Acid–Base Adduct (N→B)'
          : 'Coordinate (Dative) Bond (→)',
      summary: isPt
        ? 'Cisplatin cis-[Pt(NH₃)₂Cl₂]: Pt²⁺ (5d⁸) undergoes strong-field dsp² hybridization, locking ligands in a planar square rather than tetrahedral geometry.'
        : isBoron
          ? 'JEE Classic: Lone-pair donation N→B converts planar sp² BF₃ (120°) into tetrahedral sp³ (109.5°) and lengthens B–F bonds.'
          : `${coordinateBonds.length} coordinate dative bond${coordinateBonds.length > 1 ? 's' : ''} (${coordinateBonds[0].label}) where both shared electrons originate from the donor lone pair.`,
      isException: isPt || isBoron,
    });
  }

  if (bananaBonds.length > 0) {
    exceptions.push({
      id: 'ex-banana',
      category: '3c-2e Banana Bond',
      title: 'Electron-Deficient 3c–2e Banana Bonds',
      summary:
        'JEE High-Yield Exception (B₂H₆): Each bridging B–H–B shares only 2 electrons across 3 nuclei (longer 1.33 Å vs terminal 1.19 Å), locking 4 terminal H in one plane and 2 bridge H perpendicular.',
      isException: true,
    });
  }

  if (stericClashes.length > 0) {
    exceptions.push({
      id: 'ex-steric',
      category: 'Steric / Conformational',
      title:
        molecule.id === 'cyclohexane-boat'
          ? 'Boat Flagpole H···H Steric Clash'
          : 'Steric Van der Waals Repulsion',
      summary:
        molecule.id === 'cyclohexane-boat'
          ? 'C1 & C4 flagpole hydrogens clash (~1.8 Å) plus eclipsed C–C bonds destabilize Boat by +30 kJ/mol vs Chair. Tap Most Stable to relax.'
          : molecule.id === 'cis-2-butene'
            ? 'Same-side methyl groups create steric crowding (+4.2 kJ/mol vs trans-2-butene). Tap Most Stable to isomerize to trans (E).'
            : 'Close non-bonded repulsion raises torsional/steric energy. Tap Most Stable to minimize strain.',
      isException: false,
    });
  }

  if (molecule.id === 'benzene') {
    exceptions.push({
      id: 'ex-aromatic',
      category: 'Aromatic / Resonance',
      title: '6π Hückel Aromatic Delocalization',
      summary:
        'Resonance energy (~150 kJ/mol) equalizes all six C–C bonds to 1.39 Å (bond order 1.5), resisting addition in favor of electrophilic substitution.',
      isException: true,
    });
  }

  if (molecule.id === '1-3-dimethylallene') {
    exceptions.push({
      id: 'ex-axial',
      category: 'Steric / Conformational',
      title: 'Axial Chirality Without Chiral Carbon',
      summary:
        'JEE Advanced Exception: Orthogonal cumulated π-bonds lock terminal groups into perpendicular planes, creating non-superimposable (aR)/(aS) enantiomers with zero sp³ stereocenters.',
      isException: true,
    });
  }

  if (molecule.id === 'meso-tartaric-acid') {
    exceptions.push({
      id: 'ex-meso',
      category: 'Steric / Conformational',
      title: 'Meso Internal Compensation (σ Plane)',
      summary:
        'JEE Exception: Possesses 2 chiral centers (2R,3S) yet is optically INACTIVE because an internal mirror plane cancels optical rotation.',
      isException: true,
    });
  }

  return {
    hydrogenBonds,
    coordinateBonds,
    bananaBonds,
    stericClashes,
    exceptions,
  };
}
