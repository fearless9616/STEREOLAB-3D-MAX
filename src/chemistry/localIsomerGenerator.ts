/**
 * Deterministic Local 3D Isomer & Stereoisomer Generator.
 *
 * Ensures "Generate AI 3D Isomers" works reliably even offline or on static hosts
 * (such as Cloudflare Workers) without a configured Gemini API key, producing
 * chemically valid 3D coordinates, exact molecular formulas, and real stereochemical
 * transformations (enantiomers, E/Z geometric isomers, chain/position/functional/ring-chain).
 */

import type { Atom3D, Bond3D, Molecule3D } from '../types/chemistry';
import {
  analyzeLocalStereochemistry,
  centerAtoms,
  flipAlkeneCisTrans,
  reflectMoleculeMirror,
} from './engine';
import { ISOMER_FAMILIES } from './presets';
import type { HydratedGeneratedIsomer } from '../services/geminiClient';

const CC_SINGLE = 1.54;
const CC_DOUBLE = 1.34;
const CC_TRIPLE = 1.20;
const CH_BOND = 1.09;
const CO_SINGLE = 1.43;
const CO_DOUBLE = 1.22;
const OH_BOND = 0.96;

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

function addV(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

function subV(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function scaleV(a: Vec3, s: number): Vec3 {
  return { x: a.x * s, y: a.y * s, z: a.z * s };
}

function normV(a: Vec3): Vec3 {
  const len = Math.hypot(a.x, a.y, a.z) || 1;
  return { x: a.x / len, y: a.y / len, z: a.z / len };
}

function crossV(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

/**
 * Completes implicit hydrogens on a heavy-atom skeleton using 3D VSEPR directions
 * so every carbon has valence 4 and every oxygen has valence 2.
 */
function saturateWithHydrogens(
  heavyAtoms: Array<{ id: number; element: string; x: number; y: number; z: number }>,
  heavyBonds: Array<{ fromId: number; toId: number; order: 1 | 2 | 3 }>,
): { atoms: Atom3D[]; bonds: Bond3D[] } {
  const atoms: Atom3D[] = heavyAtoms.map((a) => ({
    id: a.id,
    element: a.element,
    x: a.x,
    y: a.y,
    z: a.z,
    hybridization: 'SP3',
  }));
  const bonds: Bond3D[] = heavyBonds.map((b) => ({
    fromId: b.fromId,
    toId: b.toId,
    order: b.order,
    stereo: 'NONE',
  }));

  let nextId = atoms.reduce((m, a) => Math.max(m, a.id), -1) + 1;

  for (const atom of heavyAtoms) {
    const targetValence = atom.element === 'C' ? 4 : atom.element === 'O' ? 2 : atom.element === 'N' ? 3 : 1;
    const attached = heavyBonds.filter((b) => b.fromId === atom.id || b.toId === atom.id);
    const usedValence = attached.reduce((s, b) => s + b.order, 0);
    const neededH = Math.max(0, targetValence - usedValence);
    if (neededH === 0) continue;

    const bondLen = atom.element === 'O' ? OH_BOND : CH_BOND;
    const neighborDirs = attached.map((b) => {
      const otherId = b.fromId === atom.id ? b.toId : b.fromId;
      const other = heavyAtoms.find((h) => h.id === otherId)!;
      return normV(subV(other, atom));
    });

    const dirs: Vec3[] = [];
    if (neighborDirs.length === 0) {
      dirs.push(
        normV({ x: 1, y: 1, z: 1 }),
        normV({ x: -1, y: -1, z: 1 }),
        normV({ x: -1, y: 1, z: -1 }),
        normV({ x: 1, y: -1, z: -1 }),
      );
    } else if (neighborDirs.length === 1) {
      const u = neighborDirs[0];
      const ref = Math.abs(u.z) < 0.85 ? { x: 0, y: 0, z: 1 } : { x: 0, y: 1, z: 0 };
      const p1 = normV(crossV(u, ref));
      const p2 = normV(crossV(u, p1));
      if (neededH === 1) {
        // Linear sp (e.g. terminal alkyne) or bent OH
        if (usedValence === 3) {
          dirs.push(scaleV(u, -1));
        } else {
          dirs.push(normV(addV(scaleV(u, -0.35), scaleV(p1, 0.93))));
        }
      } else if (neededH === 2) {
        // Trigonal planar (=CH2)
        dirs.push(
          normV(addV(scaleV(u, -0.5), scaleV(p1, 0.866))),
          normV(addV(scaleV(u, -0.5), scaleV(p1, -0.866))),
        );
      } else {
        // Tetrahedral (-CH3)
        for (let k = 0; k < 3; k++) {
          const ang = (k * 2 * Math.PI) / 3 + 0.35;
          const radial = addV(scaleV(p1, Math.cos(ang)), scaleV(p2, Math.sin(ang)));
          dirs.push(normV(addV(scaleV(u, -0.333), scaleV(radial, 0.943))));
        }
      }
    } else if (neighborDirs.length === 2) {
      const avg = normV(addV(neighborDirs[0], neighborDirs[1]));
      const away = scaleV(avg, -1);
      const planeNormal = normV(crossV(neighborDirs[0], neighborDirs[1]));
      const perp =
        Math.hypot(planeNormal.x, planeNormal.y, planeNormal.z) > 0.1
          ? planeNormal
          : { x: 0, y: 0, z: 1 };
      if (neededH === 1) {
        dirs.push(away);
      } else {
        dirs.push(
          normV(addV(scaleV(away, 0.58), scaleV(perp, 0.815))),
          normV(addV(scaleV(away, 0.58), scaleV(perp, -0.815))),
        );
      }
    } else {
      // 3 neighbors -> 1 H pointing opposite their sum
      const sum = neighborDirs.reduce((acc, d) => addV(acc, d), { x: 0, y: 0, z: 0 });
      const away = normV(scaleV(sum, -1));
      dirs.push(away);
    }

    for (let i = 0; i < neededH; i++) {
      const d = dirs[i % dirs.length];
      const pos = addV(atom, scaleV(d, bondLen));
      const hId = nextId++;
      atoms.push({
        id: hId,
        element: 'H',
        x: Number(pos.x.toFixed(3)),
        y: Number(pos.y.toFixed(3)),
        z: Number(pos.z.toFixed(3)),
        hybridization: 'NONE',
      });
      bonds.push({ fromId: atom.id, toId: hId, order: 1, stereo: 'NONE' });
    }
  }

  return { atoms, bonds };
}

function finalizeIsomer(
  idSuffix: string,
  iupacName: string,
  commonName: string,
  category: string,
  keyDifference: string,
  rawAtoms: Atom3D[],
  bonds: Bond3D[],
): HydratedGeneratedIsomer {
  const centered = centerAtoms(rawAtoms);
  const { annotatedAtoms, summary } = analyzeLocalStereochemistry(centered, bonds);
  const molecule: Molecule3D = {
    id: `local_iso_${idSuffix}_${Date.now()}`,
    iupacName,
    commonName,
    formula: summary.formula,
    molecularWeight: summary.molecularWeight,
    atoms: annotatedAtoms,
    bonds,
    opticalActivityHint: summary.opticalActivity,
    source: 'ISOMER',
    description: keyDifference,
  };
  return {
    iupacName,
    commonName,
    category,
    keyDifference,
    molecule,
  };
}

const ALKANE_ROOTS: Record<number, string> = {
  1: 'Meth',
  2: 'Eth',
  3: 'Prop',
  4: 'But',
  5: 'Pent',
  6: 'Hex',
  7: 'Hept',
  8: 'Oct',
};

function buildLinearChain(
  n: number,
  doubleBondAt?: number,
  cisAtDouble?: boolean,
  tripleBondAt?: number,
): { atoms: Atom3D[]; bonds: Bond3D[] } {
  const heavy: Array<{ id: number; element: string; x: number; y: number; z: number }> = [];
  const bonds: Array<{ fromId: number; toId: number; order: 1 | 2 | 3 }> = [];

  let x = 0;
  let y = 0;
  let dirY = 1;

  for (let i = 0; i < n; i++) {
    if (i > 0) {
      const prevIdx = i - 1;
      const isDouble = doubleBondAt === prevIdx;
      const isTriple = tripleBondAt === prevIdx;
      const len = isTriple ? CC_TRIPLE : isDouble ? CC_DOUBLE : CC_SINGLE;

      if (isTriple || tripleBondAt === prevIdx - 1) {
        x += len;
      } else if (doubleBondAt !== undefined && i === doubleBondAt + 2 && cisAtDouble) {
        // Flip y-direction to create a genuine (Z)/cis geometry across the C=C bond
        dirY = -dirY;
        x += len * 0.82;
        y += dirY * len * 0.57;
        dirY = -dirY;
      } else {
        x += len * 0.82;
        y += dirY * len * 0.57;
        dirY = -dirY;
      }
      bonds.push({
        fromId: prevIdx,
        toId: i,
        order: isTriple ? 3 : isDouble ? 2 : 1,
      });
    }
    heavy.push({ id: i, element: 'C', x: Number(x.toFixed(3)), y: Number(y.toFixed(3)), z: 0 });
  }

  return saturateWithHydrogens(heavy, bonds);
}

function buildBranchedChain(
  mainLen: number,
  methylPositions: number[],
  doubleBondAt?: number,
): { atoms: Atom3D[]; bonds: Bond3D[] } {
  const heavy: Array<{ id: number; element: string; x: number; y: number; z: number }> = [];
  const bonds: Array<{ fromId: number; toId: number; order: 1 | 2 | 3 }> = [];

  let x = 0;
  let y = 0;
  let dirY = 1;
  const ySignAt: number[] = [];

  for (let i = 0; i < mainLen; i++) {
    if (i > 0) {
      const prevIdx = i - 1;
      const isDouble = doubleBondAt === prevIdx;
      const len = isDouble ? CC_DOUBLE : CC_SINGLE;
      x += len * 0.82;
      y += dirY * len * 0.57;
      ySignAt.push(dirY);
      dirY = -dirY;
      bonds.push({ fromId: prevIdx, toId: i, order: isDouble ? 2 : 1 });
    } else {
      ySignAt.push(-1);
    }
    heavy.push({ id: i, element: 'C', x: Number(x.toFixed(3)), y: Number(y.toFixed(3)), z: 0 });
  }

  let nextId = mainLen;
  const countsPerPos: Record<number, number> = {};
  for (const pos of methylPositions) {
    const idx = Math.min(Math.max(0, pos), mainLen - 1);
    const parent = heavy[idx];
    const occ = countsPerPos[idx] ?? 0;
    countsPerPos[idx] = occ + 1;
    const branchSign = ySignAt[idx] >= 0 ? 1 : -1;
    const zOffset = occ === 0 ? 0.55 : -0.95;
    const yOffset = occ === 0 ? branchSign * 1.38 : branchSign * 1.15;
    const id = nextId++;
    heavy.push({
      id,
      element: 'C',
      x: Number((parent.x + (occ === 0 ? 0.15 : -0.15)).toFixed(3)),
      y: Number((parent.y + yOffset).toFixed(3)),
      z: Number(zOffset.toFixed(3)),
    });
    bonds.push({ fromId: parent.id, toId: id, order: 1 });
  }

  return saturateWithHydrogens(heavy, bonds);
}

function buildCycloalkane(ringSize: number, methylSubstituents: number = 0): {
  atoms: Atom3D[];
  bonds: Bond3D[];
} {
  const heavy: Array<{ id: number; element: string; x: number; y: number; z: number }> = [];
  const bonds: Array<{ fromId: number; toId: number; order: 1 | 2 | 3 }> = [];
  const radius = CC_SINGLE / (2 * Math.sin(Math.PI / ringSize));

  for (let i = 0; i < ringSize; i++) {
    const theta = (2 * Math.PI * i) / ringSize;
    const pucker = ringSize >= 5 ? (i % 2 === 0 ? 0.26 : -0.26) : 0;
    heavy.push({
      id: i,
      element: 'C',
      x: Number((radius * Math.cos(theta)).toFixed(3)),
      y: Number((radius * Math.sin(theta)).toFixed(3)),
      z: Number(pucker.toFixed(3)),
    });
    bonds.push({ fromId: i, toId: (i + 1) % ringSize, order: 1 });
  }

  let nextId = ringSize;
  for (let m = 0; m < methylSubstituents; m++) {
    const attachIdx = m % ringSize;
    const parent = heavy[attachIdx];
    const radial = normV({ x: parent.x, y: parent.y, z: 0 });
    const id = nextId++;
    heavy.push({
      id,
      element: 'C',
      x: Number((parent.x + radial.x * CC_SINGLE).toFixed(3)),
      y: Number((parent.y + radial.y * CC_SINGLE).toFixed(3)),
      z: Number((parent.z + (m % 2 === 0 ? 0.35 : -0.35)).toFixed(3)),
    });
    bonds.push({ fromId: parent.id, toId: id, order: 1 });
  }

  return saturateWithHydrogens(heavy, bonds);
}

function buildAlcohol(n: number, ohAtCarbonIdx: number): { atoms: Atom3D[]; bonds: Bond3D[] } {
  const heavy: Array<{ id: number; element: string; x: number; y: number; z: number }> = [];
  const bonds: Array<{ fromId: number; toId: number; order: 1 | 2 | 3 }> = [];
  let x = 0;
  let y = 0;
  let dirY = 1;
  for (let i = 0; i < n; i++) {
    if (i > 0) {
      x += CC_SINGLE * 0.82;
      y += dirY * CC_SINGLE * 0.57;
      dirY = -dirY;
      bonds.push({ fromId: i - 1, toId: i, order: 1 });
    }
    heavy.push({ id: i, element: 'C', x: Number(x.toFixed(3)), y: Number(y.toFixed(3)), z: 0 });
  }
  const anchor = heavy[Math.min(ohAtCarbonIdx, n - 1)];
  const oId = n;
  heavy.push({
    id: oId,
    element: 'O',
    x: Number((anchor.x + (ohAtCarbonIdx === 0 ? -1.1 : 0.2)).toFixed(3)),
    y: Number((anchor.y + 1.25).toFixed(3)),
    z: 0.45,
  });
  bonds.push({ fromId: anchor.id, toId: oId, order: 1 });
  return saturateWithHydrogens(heavy, bonds);
}

function buildEther(leftC: number, rightC: number): { atoms: Atom3D[]; bonds: Bond3D[] } {
  const heavy: Array<{ id: number; element: string; x: number; y: number; z: number }> = [];
  const bonds: Array<{ fromId: number; toId: number; order: 1 | 2 | 3 }> = [];
  const total = leftC + 1 + rightC;
  let x = 0;
  let y = 0;
  let dirY = 1;
  for (let i = 0; i < total; i++) {
    const el = i === leftC ? 'O' : 'C';
    if (i > 0) {
      const len = el === 'O' || i - 1 === leftC ? CO_SINGLE : CC_SINGLE;
      x += len * 0.82;
      y += dirY * len * 0.57;
      dirY = -dirY;
      bonds.push({ fromId: i - 1, toId: i, order: 1 });
    }
    heavy.push({ id: i, element: el, x: Number(x.toFixed(3)), y: Number(y.toFixed(3)), z: 0 });
  }
  return saturateWithHydrogens(heavy, bonds);
}

function buildCarbonyl(n: number, carbonylIdx: number): { atoms: Atom3D[]; bonds: Bond3D[] } {
  const heavy: Array<{ id: number; element: string; x: number; y: number; z: number }> = [];
  const bonds: Array<{ fromId: number; toId: number; order: 1 | 2 | 3 }> = [];
  let x = 0;
  let y = 0;
  let dirY = 1;
  for (let i = 0; i < n; i++) {
    if (i > 0) {
      x += CC_SINGLE * 0.82;
      y += dirY * CC_SINGLE * 0.57;
      dirY = -dirY;
      bonds.push({ fromId: i - 1, toId: i, order: 1 });
    }
    heavy.push({ id: i, element: 'C', x: Number(x.toFixed(3)), y: Number(y.toFixed(3)), z: 0 });
  }
  const anchor = heavy[Math.min(carbonylIdx, n - 1)];
  const oId = n;
  heavy.push({
    id: oId,
    element: 'O',
    x: Number(anchor.x.toFixed(3)),
    y: Number((anchor.y + CO_DOUBLE).toFixed(3)),
    z: 0,
  });
  bonds.push({ fromId: anchor.id, toId: oId, order: 2 });
  return saturateWithHydrogens(heavy, bonds);
}

function parseSimpleFormulaCounts(rawFormula: string): Record<string, number> {
  const normalized = rawFormula
    .replace(/[₀₁₂₃₄₅₆₇₈₉]/g, (d) => String('₀₁₂₃₄₅₆₇₈₉'.indexOf(d)))
    .replace(/\s+/g, '');
  const counts: Record<string, number> = {};
  const tokenRegex = /([A-Z][a-z]?)(\d*)/g;
  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(normalized)) !== null) {
    const el = match[1];
    const n = match[2] ? parseInt(match[2], 10) : 1;
    if (Number.isFinite(n) && n > 0) {
      counts[el] = (counts[el] ?? 0) + n;
    }
  }
  return counts;
}

/**
 * Generates up to 6 chemically authentic 3D isomers & stereoisomers offline
 * for any active Molecule3D or molecular formula (including C7H14, C6H12, C5H12,
 * C4H8, C4H10O, C3H6O3, chiral centers, cis/trans alkenes, etc.).
 */
export function generateLocalIsomersForMolecule(
  sourceMol: Molecule3D,
  formulaOverride?: string,
): HydratedGeneratedIsomer[] {
  const results: HydratedGeneratedIsomer[] = [];
  const seenNames = new Set<string>([
    sourceMol.iupacName.trim().toLowerCase(),
    sourceMol.commonName.trim().toLowerCase(),
  ]);
  const pushUnique = (iso: HydratedGeneratedIsomer) => {
    const k1 = iso.iupacName.trim().toLowerCase();
    const k2 = iso.commonName.trim().toLowerCase();
    if (seenNames.has(k1) || seenNames.has(k2)) return;
    seenNames.add(k1);
    seenNames.add(k2);
    results.push(iso);
  };

  const { summary: localAnalysis } = analyzeLocalStereochemistry(sourceMol.atoms, sourceMol.bonds);
  const formula = (formulaOverride || localAnalysis.formula || sourceMol.formula || '').trim();

  // 1. Direct stereoisomer transforms of the active molecule
  if (localAnalysis.chiralCenters.length > 0 && localAnalysis.opticalActivity === 'Optically Active') {
    const mirrorMol = reflectMoleculeMirror(sourceMol);
    const { summary: mirrorStats } = analyzeLocalStereochemistry(mirrorMol.atoms, mirrorMol.bonds);
    const configSummary = mirrorStats.chiralCenters
      .map((c) => `C${c.atomId + 1}(${c.configuration})`)
      .join(', ');
    pushUnique({
      iupacName: `${sourceMol.iupacName} [Mirror Enantiomer]`,
      commonName: `Mirror Enantiomer (${configSummary || 'Inverted'})`,
      category: 'Enantiomer',
      keyDifference:
        'Non-superimposable mirror image with every stereocentre inverted (R ↔ S); identical boiling/melting point, opposite optical rotation (±α).',
      molecule: {
        ...mirrorMol,
        id: `local_enant_${Date.now()}`,
        source: 'ISOMER',
      },
    });
  }

  if (localAnalysis.geometricConfig !== 'None') {
    const flipped = flipAlkeneCisTrans(sourceMol);
    const { summary: flippedStats } = analyzeLocalStereochemistry(flipped.atoms, flipped.bonds);
    if (flippedStats.geometricConfig !== localAnalysis.geometricConfig) {
      pushUnique({
        iupacName: `${flipped.iupacName} (${flippedStats.geometricConfig})`,
        commonName: `${flippedStats.geometricConfig} Geometric Isomer`,
        category: 'E/Z Geometric',
        keyDifference:
          'Diastereomer formed by swapping substituents across the rigid sp² C=C π-bond; differs in dipole moment, packing symmetry, and boiling/melting point.',
        molecule: {
          ...flipped,
          id: `local_ez_${Date.now()}`,
          source: 'ISOMER',
        },
      });
    }
  }

  // 2. Include any curated JEE isomer families matching this exact formula
  for (const fam of ISOMER_FAMILIES) {
    if (fam.formula.replace(/\s+/g, '').toLowerCase() === formula.replace(/\s+/g, '').toLowerCase()) {
      for (const item of fam.isomers) {
        if (item.molecule.id === sourceMol.id) continue;
        pushUnique({
          iupacName: item.molecule.iupacName,
          commonName: item.molecule.commonName,
          category: item.category,
          keyDifference: item.keyDifference,
          molecule: { ...item.molecule },
        });
      }
    }
  }

  // 3. Parse molecular formula and synthesize genuine 3D constitutional + stereoisomers
  const counts = parseSimpleFormulaCounts(formula);

  const C = counts.C ?? 0;
  const H = counts.H ?? 0;
  const O = counts.O ?? 0;
  const otherKeys = Object.keys(counts).filter((k) => k !== 'C' && k !== 'H' && k !== 'O');

  if (otherKeys.length === 0 && C >= 3 && C <= 8) {
    const root = ALKANE_ROOTS[C] ?? `C${C}`;
    const prevRoot = ALKANE_ROOTS[C - 1] ?? `C${C - 1}`;
    const prev2Root = ALKANE_ROOTS[C - 2] ?? `C${C - 2}`;

    // A. Alkenes & Cycloalkanes: CnH2n (e.g., C4H8, C5H10, C6H12, C7H14, C8H16)
    if (O === 0 && H === 2 * C) {
      const term = buildLinearChain(C, 0, false);
      pushUnique(
        finalizeIsomer(
          `alkene1_${C}`,
          `${root}-1-ene`,
          `1-${root}ene`,
          'Position Isomer',
          `Terminal alkene (sp² C1=C2); shows no E/Z isomerism because C1 bears two identical –H atoms. Lower thermodynamic stability than internal alkenes.`,
          term.atoms,
          term.bonds,
        ),
      );

      if (C >= 4) {
        const trans2 = buildLinearChain(C, 1, false);
        pushUnique(
          finalizeIsomer(
            `alkene2e_${C}`,
            `(E)-${root}-2-ene`,
            `trans-2-${root}ene`,
            'E/Z Geometric',
            `Internal trans/(E) alkene with higher-priority alkyl chains opposite across C2=C3; lower steric repulsion and higher stability than (Z)-${root}-2-ene.`,
            trans2.atoms,
            trans2.bonds,
          ),
        );

        const cis2 = buildLinearChain(C, 1, true);
        pushUnique(
          finalizeIsomer(
            `alkene2z_${C}`,
            `(Z)-${root}-2-ene`,
            `cis-2-${root}ene`,
            'E/Z Geometric',
            `Internal cis/(Z) alkene with both alkyl chains on the same face of C2=C3; higher dipole moment and slightly higher heat of hydrogenation than (E).`,
            cis2.atoms,
            cis2.bonds,
          ),
        );
      }

      const ring = buildCycloalkane(C, 0);
      pushUnique(
        finalizeIsomer(
          `cyclo_${C}`,
          `Cyclo${root.toLowerCase()}ane`,
          `Cyclo${root.toLowerCase()}ane`,
          'Functional Isomer',
          `Ring-chain isomer (DBE = 1 from closed sp³ ring instead of a C=C π-bond); does not decolorize Br₂/CCl₄ under dark room-temperature conditions.`,
          ring.atoms,
          ring.bonds,
        ),
      );

      if (C >= 4) {
        const branched = buildBranchedChain(C - 1, [1], 0);
        pushUnique(
          finalizeIsomer(
            `branched_alk_${C}`,
            `2-Methyl${prevRoot.toLowerCase()}-1-ene`,
            `Iso-${root.toLowerCase()}ene`,
            'Chain Isomer',
            `Branched 1,1-disubstituted alkene; extra hyperconjugation (α-H atoms) stabilizes the π-bond compared to unbranched ${root}-1-ene.`,
            branched.atoms,
            branched.bonds,
          ),
        );

        const methylRing = buildCycloalkane(C - 1, 1);
        pushUnique(
          finalizeIsomer(
            `mcyclo_${C}`,
            `Methylcyclo${prevRoot.toLowerCase()}ane`,
            `Methylcyclo${prevRoot.toLowerCase()}ane`,
            'Functional Isomer',
            `Substituted cycloalkane ring-chain isomer (all sp³ carbons); equatorial methyl placement minimizes 1,3-diaxial steric strain.`,
            methylRing.atoms,
            methylRing.bonds,
          ),
        );
      }
    }

    // B. Alkanes: CnH2n+2 (e.g., C4H10, C5H12, C6H14, C7H16)
    if (O === 0 && H === 2 * C + 2 && C >= 4) {
      const straight = buildLinearChain(C);
      pushUnique(
        finalizeIsomer(
          `nalk_${C}`,
          `${root}ane`,
          `n-${root}ane`,
          'Chain Isomer',
          `Unbranched straight chain maximizes surface contact area and London dispersion forces, giving the highest boiling point in the ${formula} family.`,
          straight.atoms,
          straight.bonds,
        ),
      );

      const iso = buildBranchedChain(C - 1, [1]);
      pushUnique(
        finalizeIsomer(
          `isoalk_${C}`,
          `2-Methyl${prevRoot.toLowerCase()}ane`,
          `Iso${root.toLowerCase()}ane`,
          'Chain Isomer',
          `Single-branch chain isomer with lower surface area and lower boiling point than n-${root.toLowerCase()}ane; features a tertiary C–H bond.`,
          iso.atoms,
          iso.bonds,
        ),
      );

      if (C >= 5) {
        const neo = buildBranchedChain(C - 2, [1, 1]);
        pushUnique(
          finalizeIsomer(
            `neoalk_${C}`,
            `2,2-Dimethyl${prev2Root.toLowerCase()}ane`,
            `Neo${root.toLowerCase()}ane`,
            'Chain Isomer',
            `Compact quaternary-carbon chain isomer; minimal surface area lowers boiling point while spherical symmetry increases crystal packing (higher MP).`,
            neo.atoms,
            neo.bonds,
          ),
        );
      }

      if (C >= 6) {
        const pos3 = buildBranchedChain(C - 1, [2]);
        pushUnique(
          finalizeIsomer(
            `pos3alk_${C}`,
            `3-Methyl${prevRoot.toLowerCase()}ane`,
            `3-Methyl${prevRoot.toLowerCase()}ane`,
            'Position Isomer',
            C >= 7
              ? `Position isomer of 2-methyl${prevRoot.toLowerCase()}ane with a genuine sp³ stereocentre at C3 (exists as a chiral R/S enantiomeric pair!).`
              : `Position isomer of 2-methyl${prevRoot.toLowerCase()}ane with the methyl branch shifted to C3.`,
            pos3.atoms,
            pos3.bonds,
          ),
        );
      }
    }

    // C. Alkynes: CnH2n-2 (e.g., C4H6, C5H8, C6H10)
    if (O === 0 && H === 2 * C - 2 && C >= 4) {
      const alk1 = buildLinearChain(C, undefined, false, 0);
      pushUnique(
        finalizeIsomer(
          `alkyne1_${C}`,
          `${root}-1-yne`,
          `1-${root}yne`,
          'Position Isomer',
          `Terminal alkyne with an acidic sp C–H proton (pKa ≈ 25); gives white/red precipitates with ammoniacal AgNO₃ (Tollens) and Cu₂Cl₂.`,
          alk1.atoms,
          alk1.bonds,
        ),
      );

      const alk2 = buildLinearChain(C, undefined, false, 1);
      pushUnique(
        finalizeIsomer(
          `alkyne2_${C}`,
          `${root}-2-yne`,
          `2-${root}yne`,
          'Position Isomer',
          `Internal alkyne lacking an acidic terminal ≡C–H bond; negative Tollens/Cu₂Cl₂ test and thermodynamically more stable than ${root}-1-yne.`,
          alk2.atoms,
          alk2.bonds,
        ),
      );
    }

    // D. Alcohols & Ethers: CnH2n+2O (e.g., C3H8O, C4H10O, C5H12O)
    if (O === 1 && H === 2 * C + 2) {
      const alc1 = buildAlcohol(C, 0);
      pushUnique(
        finalizeIsomer(
          `alc1_${C}`,
          `${root}an-1-ol`,
          `n-${root}yl alcohol`,
          'Position Isomer',
          `Primary (1°) alcohol capable of intermolecular H-bonding (high BP); oxidizes to aldehyde with PCC or carboxylic acid with KMnO₄.`,
          alc1.atoms,
          alc1.bonds,
        ),
      );

      const alc2 = buildAlcohol(C, 1);
      pushUnique(
        finalizeIsomer(
          `alc2_${C}`,
          `${root}an-2-ol`,
          `sec-${root}yl alcohol`,
          'Position Isomer',
          C >= 4
            ? `Secondary (2°) alcohol with a chiral C2 stereocentre (R/S pair); gives positive iodoform test (CH₃CH(OH)–R) and oxidizes to a ketone.`
            : `Secondary (2°) alcohol; gives positive iodoform test and oxidizes cleanly to acetone.`,
          alc2.atoms,
          alc2.bonds,
        ),
      );

      const leftC = Math.floor(C / 2);
      const rightC = C - leftC;
      const ether = buildEther(leftC, rightC);
      const leftName = (ALKANE_ROOTS[leftC] ?? `C${leftC}`).toLowerCase();
      const rightName = (ALKANE_ROOTS[rightC] ?? `C${rightC}`).toLowerCase();
      pushUnique(
        finalizeIsomer(
          `ether_${C}`,
          `${leftName}oxy${rightName}ane`,
          `${leftName} ${rightName} ether`,
          'Functional Isomer',
          `Ether functional isomer with no O–H group (no self H-bonding), resulting in a dramatically lower boiling point than isomeric alcohols.`,
          ether.atoms,
          ether.bonds,
        ),
      );

      if (C >= 4 && leftC !== 1) {
        const metaEther = buildEther(1, C - 1);
        const metaRight = (ALKANE_ROOTS[C - 1] ?? `C${C - 1}`).toLowerCase();
        pushUnique(
          finalizeIsomer(
            `metamer_${C}`,
            `1-Methoxy${metaRight}ane`,
            `Methyl ${metaRight}yl ether`,
            'Metamer',
            `Metamer of ${leftName}oxy${rightName}ane with unequal alkyl chain lengths flanking the divalent –O– bridge.`,
            metaEther.atoms,
            metaEther.bonds,
          ),
        );
      }
    }

    // E. Aldehydes & Ketones: CnH2nO (e.g., C3H6O, C4H8O, C5H10O)
    if (O === 1 && H === 2 * C) {
      const ald = buildCarbonyl(C, 0);
      pushUnique(
        finalizeIsomer(
          `ald_${C}`,
          `${root}anal`,
          `${root}analdehyde`,
          'Functional Isomer',
          `Aldehyde (–CHO); reduces Tollens' reagent (silver mirror) and Fehling's solution (brick-red Cu₂O) and reacts faster with nucleophiles than ketones.`,
          ald.atoms,
          ald.bonds,
        ),
      );

      const ket = buildCarbonyl(C, 1);
      pushUnique(
        finalizeIsomer(
          `ket_${C}`,
          `${root}an-2-one`,
          `Methyl ${(ALKANE_ROOTS[C - 2] ?? 'alkyl').toLowerCase()}yl ketone`,
          'Functional Isomer',
          `Methyl ketone (CH₃CO–R); negative Tollens/Fehling test, positive haloform/iodoform test (yellow CHI₃ precipitate).`,
          ket.atoms,
          ket.bonds,
        ),
      );
    }
  }

  return results.slice(0, 6);
}
