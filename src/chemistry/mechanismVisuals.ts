import { JEE_MECHANISM_BREAKDOWNS } from '../data/jeeMechanismBreakdowns';

export type MechanismArchetype =
  | 'sn2-backside'
  | 'sn1-ionpair'
  | 'ngp-bridged'
  | 'syn-cycloaddition'
  | 'e2-antiperiplanar'
  | 'ei-syn-cyclic'
  | 'rearrangement-12'
  | 'carbonyl-enolate'
  | 'radical-fishhook'
  | 'aromatic-eas-benzyne';

export type ArrowStyle = 'full' | 'fishhook';

export interface VisualAtomNode {
  id: string;
  label: string;
  sublabel?: string;
  x: number;
  y: number;
  role: 'substrate' | 'nucleophile' | 'electrophile' | 'leaving' | 'catalyst' | 'product';
  charge?: string;
}

export interface VisualBond {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  order: 1 | 2 | 3;
  state: 'solid' | 'forming' | 'breaking' | 'partial';
}

export interface CurvedPushArrow {
  id: string;
  pathD: string;
  style: ArrowStyle;
  label: string;
  delayMs: number;
  tone: 'primary' | 'secondary' | 'amber';
}

export interface OrbitalLobeVisual {
  id: string;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  angleDeg: number;
  phase: 'positive' | 'negative' | 'empty' | 'radical';
  kind: 'homo' | 'lumo' | 'overlap';
  label: string;
}

export interface OverlapHighlightZone {
  cx: number;
  cy: number;
  r: number;
  label: string;
}

export interface MechanismStepVisual {
  cardId: string;
  stepIndex: number;
  archetype: MechanismArchetype;
  viewBoxWidth: number;
  viewBoxHeight: number;
  electronMode: '2e⁻ Heterolytic / Concerted' | '1e⁻ Homolytic / SET';
  homoLabel: string;
  lumoLabel: string;
  overlapSummary: string;
  geometryBadge: string;
  atoms: VisualAtomNode[];
  bonds: VisualBond[];
  arrows: CurvedPushArrow[];
  orbitals: OrbitalLobeVisual[];
  overlapZones: OverlapHighlightZone[];
}

interface CardVisualSpec {
  archetype: MechanismArchetype;
  nuc: string;
  center: string;
  leaving: string;
  groupA: string;
  groupB: string;
  bridge?: string;
  electrophile?: string;
  geometryBadge: string;
  homo: string;
  lumo: string;
}

const CARD_SPECS: Record<string, CardVisualSpec> = {
  'nrx-sn2-finkelstein': {
    archetype: 'sn2-backside',
    nuc: 'I⁻ / RO⁻',
    center: 'C*',
    leaving: 'Cl / Br',
    groupA: 'CH₃',
    groupB: 'Et',
    geometryBadge: '180° Backside σ* Attack',
    homo: 'n (I⁻ / RO⁻)',
    lumo: 'σ* (C–X)',
  },
  'nrx-sn1-solvolysis': {
    archetype: 'sn1-ionpair',
    nuc: 'H₂O / EtOH',
    center: 'C⁺',
    leaving: 'Br⁻',
    groupA: 'R¹',
    groupB: 'R²',
    geometryBadge: 'sp² Planar + Tight Ion Pair',
    homo: 'n (H₂O)',
    lumo: 'Empty 2p (C⁺)',
  },
  'nrx-darzens-sni': {
    archetype: 'sn1-ionpair',
    nuc: 'Cl⁻ (Internal / Py)',
    center: 'C*',
    leaving: 'O–SOCl',
    groupA: 'Ph',
    groupB: 'Me',
    geometryBadge: 'Frontside SNi vs. Backside SN2',
    homo: 'n (Cl⁻)',
    lumo: '2p / σ* (C–O)',
  },
  'nrx-ngp-anchimeric': {
    archetype: 'ngp-bridged',
    nuc: 'H₂O / OH⁻',
    center: 'C*',
    leaving: 'Br',
    groupA: 'Me',
    groupB: 'H',
    bridge: '–COO⁻',
    geometryBadge: 'Double Inversion (180° + 180°)',
    homo: 'n (Internal –COO⁻)',
    lumo: 'σ* (C–Br → Ring)',
  },
  'nrx-bromination-alkene': {
    archetype: 'ngp-bridged',
    nuc: 'Br⁻ (Anti)',
    center: 'C=C',
    leaving: 'Br⁻',
    groupA: 'Me',
    groupB: 'Me',
    bridge: 'Br⁺',
    geometryBadge: 'Cyclic Bromonium · Anti (CAR/TAM)',
    homo: 'π (C=C) → n (Br⁻)',
    lumo: 'σ* (Br–Br / C–Br⁺)',
  },
  'nrx-baeyer-oso4': {
    archetype: 'syn-cycloaddition',
    nuc: 'OsO₄ / MnO₄⁻',
    center: 'C=C',
    leaving: 'M–O',
    groupA: 'O=M',
    groupB: 'O=M',
    geometryBadge: 'Concerted [3+2] Syn-Face',
    homo: 'π (Alkene)',
    lumo: 'π* (O=Os / O=Mn)',
  },
  'nrx-epoxidation-anti-diol': {
    archetype: 'ngp-bridged',
    nuc: 'H₂O / OH⁻',
    center: 'C–C',
    leaving: 'ArCO₂H',
    groupA: 'Me',
    groupB: 'Me',
    bridge: 'O (Epoxide)',
    geometryBadge: 'Syn Butterfly → Anti SN2 Open',
    homo: 'π (C=C) → n (H₂O)',
    lumo: 'σ* (O–O → C–O⁺H)',
  },
  'nrx-prevost-woodward': {
    archetype: 'ngp-bridged',
    nuc: 'PhCO₂⁻ / H₂O',
    center: 'C–C',
    leaving: 'I⁻ (AgI↓)',
    groupA: 'Ring',
    groupB: 'O=C–R',
    bridge: 'Dioxolanium⁺',
    geometryBadge: 'Dry Anti (C) vs. Wet Syn (C=O⁺)',
    homo: 'n (C=O / H₂O)',
    lumo: 'σ* (C–I) / π* (C=O⁺)',
  },
  'nrx-hbo-hydroboration': {
    archetype: 'syn-cycloaddition',
    nuc: 'BH₃ · THF',
    center: 'C=C',
    leaving: 'OH⁻',
    groupA: 'H^δ⁻',
    groupB: 'BH₂^δ⁺',
    geometryBadge: '4-Center Syn TS + Retention B→O',
    homo: 'π (C=C) & σ (B–H)',
    lumo: 'Empty 2p (B) & π* (C=C)',
  },
  'nrx-omdm': {
    archetype: 'ngp-bridged',
    nuc: 'H₂O (Markovnikov)',
    center: 'C–C',
    leaving: 'Hg⁰↓',
    groupA: 't-Bu',
    groupB: 'H',
    bridge: '⁺HgOAc',
    geometryBadge: 'Cyclic Mercurinium · Zero C⁺ Shift',
    homo: 'n (H₂O)',
    lumo: 'σ* (More-sub C–Hg⁺)',
  },
  'nrx-lindlar-vs-birch-alkyne': {
    archetype: 'radical-fishhook',
    nuc: 'e⁻ (Na/NH₃) / Pd–H',
    center: 'C≡C',
    leaving: 'NH₂⁻',
    groupA: 'Me',
    groupB: 'Me',
    geometryBadge: 'Syn Surface (Z) vs. Trans Vinyl·⁻ (E)',
    homo: 'Solvated e⁻ / Pd–H',
    lumo: 'π* (C≡C Alkyne)',
  },
  'nrx-e2-antiperiplanar': {
    archetype: 'e2-antiperiplanar',
    nuc: 'EtO⁻ / KOH',
    center: 'C–C',
    leaving: 'Br / Cl',
    groupA: 'H (Axial)',
    groupB: 'R',
    geometryBadge: '180° Trans-Diaxial Anti-Periplanar',
    homo: 'σ (C–H)',
    lumo: 'σ* (C–X)',
  },
  'nrx-cope-chugaev-ei': {
    archetype: 'ei-syn-cyclic',
    nuc: 'Internal O⁻ / C=S',
    center: 'C–C',
    leaving: 'R₂NOH / AcOH',
    groupA: 'β-H (Syn)',
    groupB: 'R',
    geometryBadge: '0° Syn-Coplanar 5/6-Membered TS',
    homo: 'n (Tethered O/S)',
    lumo: 'σ* (β C–H) → π (C=C)',
  },
  'nrx-wittig-olefination': {
    archetype: 'carbonyl-enolate',
    nuc: 'Ph₃P⁺–⁻CHR′',
    center: 'C=O',
    leaving: 'Ph₃P=O',
    groupA: 'R',
    groupB: 'H',
    geometryBadge: 'Puckered [2+2] → Oxaphosphetane',
    homo: 'n (Ylide Carbanion)',
    lumo: 'π* (C=O) + d/σ* (P⁺)',
  },
  'nrx-hofmann-bromamide': {
    archetype: 'rearrangement-12',
    nuc: 'OH⁻',
    center: 'C=O',
    leaving: 'Br⁻',
    groupA: 'R* (Migrating)',
    groupB: 'N⁻',
    geometryBadge: '3-Center 1,2-Shift · 100% Retention',
    homo: 'σ (C–R*)',
    lumo: 'σ* (N–Br)',
  },
  'nrx-curtius-schmidt-lossen': {
    archetype: 'rearrangement-12',
    nuc: 'Δ / H₂O',
    center: 'C=O',
    leaving: 'N₂↑',
    groupA: 'R* (Migrating)',
    groupB: 'N',
    geometryBadge: 'Synchronous N₂ Loss · 100% Retention',
    homo: 'σ (C–R*)',
    lumo: 'σ* (N–N₂⁺)',
  },
  'nrx-baeyer-villiger': {
    archetype: 'rearrangement-12',
    nuc: 'mCPBA',
    center: 'C(OH)',
    leaving: 'ArCO₂⁻',
    groupA: 'R* (e⁻-rich)',
    groupB: 'O',
    geometryBadge: 'Criegee Anti-O–O Shift · 100% Retention',
    homo: 'σ (C–R*)',
    lumo: 'σ* (O–O Peroxide)',
  },
  'nrx-beckmann-rearrangement': {
    archetype: 'rearrangement-12',
    nuc: 'H₂O',
    center: 'C=N',
    leaving: 'OH₂⁺',
    groupA: 'R_anti (180°)',
    groupB: 'N',
    geometryBadge: 'Strict 180° Anti-to-OH Migration',
    homo: 'σ (C–R_anti)',
    lumo: 'σ* (N–OH₂⁺)',
  },
  'nrx-pinacol-pinacolone': {
    archetype: 'rearrangement-12',
    nuc: 'H⁺ / Δ',
    center: 'C–C⁺',
    leaving: 'H₂O',
    groupA: 'Ring C–C / Me',
    groupB: 'C⁺',
    geometryBadge: 'Anti-Periplanar 1,2-Shift → Oxonium',
    homo: 'σ (Anti C–C / Me)',
    lumo: 'Empty 2p (C⁺)',
  },
  'nrx-diels-alder': {
    archetype: 'syn-cycloaddition',
    nuc: 's-cis Diene (4π)',
    center: 'C=C (2π)',
    leaving: 'None',
    groupA: 'Diene HOMO',
    groupB: 'EWG (Endo)',
    geometryBadge: 'Concerted [4πs + 2πs] Endo Overlap',
    homo: 'ψ₂ HOMO (Diene)',
    lumo: 'π* LUMO (Dienophile)',
  },
  'nrx-simmons-smith': {
    archetype: 'syn-cycloaddition',
    nuc: 'IZnCH₂I / :CCl₂',
    center: 'C=C',
    leaving: 'ZnI₂',
    groupA: 'Singlet sp²',
    groupB: 'Empty 2p',
    geometryBadge: 'Cheletropic Syn Butterfly (100% E/Z)',
    homo: 'π (C=C) & sp² (Carbene)',
    lumo: 'Empty 2p (:C) & π* (C=C)',
  },
  'nrx-aldol-condensation': {
    archetype: 'carbonyl-enolate',
    nuc: 'Enolate (⁻CH₂CHO)',
    center: 'C=O',
    leaving: 'OH⁻ (E1cb)',
    groupA: 'R',
    groupB: 'H',
    geometryBadge: 'Enolate Addition → E1cb (E)-Enone',
    homo: 'π (Enolate α-C)',
    lumo: 'π* (C=O) → E1cb',
  },
  'nrx-perkin-knoevenagel': {
    archetype: 'carbonyl-enolate',
    nuc: 'Anhydride Enolate',
    center: 'Ph–C=O',
    leaving: 'AcO⁻',
    groupA: 'Ph',
    groupB: 'H',
    geometryBadge: 'Trans Elimination → (E)-Cinnamic',
    homo: 'π (Anhydride Enolate)',
    lumo: 'π* (Ar–CHO)',
  },
  'nrx-cram-felkin-anh': {
    archetype: 'carbonyl-enolate',
    nuc: 'RMgBr / H⁻',
    center: 'C=O',
    leaving: 'None',
    groupA: 'L ⊥ C=O',
    groupB: 'S (Small H)',
    geometryBadge: '107° Bürgi–Dunitz Past Small Group',
    homo: 'n / σ (RMgBr)',
    lumo: 'π* (C=O) + σ*(C–L)',
  },
  'nrx-cyclohexanone-hydride': {
    archetype: 'carbonyl-enolate',
    nuc: 'NaBH₄ (Ax) vs. Bulky (Eq)',
    center: 'C1=O',
    leaving: 'None',
    groupA: '4-t-Bu Lock',
    groupB: 'C2/C6 H_ax',
    geometryBadge: 'Axial H⁻ → eq-OH · Bulky → ax-OH',
    homo: 'σ (B–H⁻)',
    lumo: 'π* (Chair C=O)',
  },
  'nrx-favorskii': {
    archetype: 'rearrangement-12',
    nuc: 'MeO⁻',
    center: 'C2–C1=O',
    leaving: 'Cl⁻',
    groupA: 'C6 Enolate',
    groupB: 'C2',
    geometryBadge: 'Backside SN2 → Sym. Cyclopropanone',
    homo: 'π (α′-Enolate C6)',
    lumo: 'σ* (C2–Cl) → C=O π*',
  },
  'nrx-radical-chlorination-chiral': {
    archetype: 'radical-fishhook',
    nuc: 'Cl· / Cl₂',
    center: 'C· (sp²)',
    leaving: 'HCl',
    groupA: 'R¹',
    groupB: 'R²',
    geometryBadge: 'Fishhook 1e⁻ · Planar 2p Radical',
    homo: 'SOMO 2p (C·)',
    lumo: 'σ* (Cl–Cl)',
  },
  'nrx-birch-aromatic': {
    archetype: 'radical-fishhook',
    nuc: 'e⁻ (Na/NH₃) + EtOH',
    center: 'Ar Ring',
    leaving: 'EtO⁻',
    groupA: 'EDG / EWG',
    groupB: 'Central C3',
    geometryBadge: '1e⁻ SET → Pentadienyl Central-C H⁺',
    homo: 'Solvated e⁻ / Central C3',
    lumo: 'π* LUMO (Benzene)',
  },
  'nrx-cannizzaro-hydride': {
    archetype: 'carbonyl-enolate',
    nuc: 'OH⁻ / H⁻ Donor',
    center: 'C=O',
    leaving: 'RCOO⁻',
    groupA: 'Ph / H',
    groupB: 'Direct H⁻',
    geometryBadge: 'Direct C→C Hydride Transfer (0 C–D)',
    homo: 'σ (C–H Hydride)',
    lumo: 'π* (2nd RCHO)',
  },
  'nrx-reimer-tiemann-carbene': {
    archetype: 'aromatic-eas-benzyne',
    nuc: 'Phenoxide (Ortho π)',
    center: 'Ar–O⁻',
    leaving: 'Cl⁻',
    groupA: 'O⁻ (Ortho)',
    groupB: ':CCl₂',
    electrophile: 'Singlet :CCl₂',
    geometryBadge: 'α-Elimination → Ortho :CCl₂ Attack',
    homo: 'π (Phenoxide Ortho)',
    lumo: 'Empty 2p (Singlet :CCl₂)',
  },
  'nrx-friedel-crafts-shift': {
    archetype: 'aromatic-eas-benzyne',
    nuc: 'Benzene 6π',
    center: 'Wheland σ⁺',
    leaving: 'H⁺ (Fast)',
    groupA: '2°/3° R⁺',
    groupB: 'AlCl₄⁻',
    electrophile: 'Rearranged R⁺',
    geometryBadge: '1,2-Shift → Wheland σ-Complex (RDS)',
    homo: 'π (Benzene 6π)',
    lumo: 'Empty 2p (Rearranged C⁺)',
  },
  'nrx-benzyne-cine': {
    archetype: 'aromatic-eas-benzyne',
    nuc: 'NH₂⁻ (50:50 Ipso/Cine)',
    center: 'Benzyne',
    leaving: 'Cl⁻ / Br⁻',
    groupA: 'Ortho-H',
    groupB: 'sp²–sp² Bond',
    electrophile: 'Ortho-Benzyne',
    geometryBadge: 'In-Plane sp²–sp² Aryne Overlap',
    homo: 'n (NH₂⁻)',
    lumo: 'In-plane π* (sp²–sp²)',
  },
};

function buildVisualForArchetype(
  cardId: string,
  stepIndex: number,
  spec: CardVisualSpec,
): MechanismStepVisual {
  const W = 520;
  const H = 224;
  const stage = Math.min(2, Math.max(0, stepIndex)); // 0 = prep/approach, 1 = RDS/TS/intermediate, 2 = product/collapse

  const base = {
    cardId,
    stepIndex,
    archetype: spec.archetype,
    viewBoxWidth: W,
    viewBoxHeight: H,
    electronMode:
      spec.archetype === 'radical-fishhook'
        ? ('1e⁻ Homolytic / SET' as const)
        : ('2e⁻ Heterolytic / Concerted' as const),
    homoLabel: spec.homo,
    lumoLabel: spec.lumo,
    geometryBadge: spec.geometryBadge,
  };

  switch (spec.archetype) {
    case 'sn2-backside': {
      if (stage === 0) {
        return {
          ...base,
          overlapSummary: `${spec.nuc} aligns 180° opposite ${spec.center}–${spec.leaving} to target the backside σ* lobe.`,
          atoms: [
            { id: 'nu', label: spec.nuc, x: 96, y: 112, role: 'nucleophile', charge: '••' },
            { id: 'c', label: spec.center, x: 266, y: 112, role: 'substrate' },
            { id: 'lg', label: spec.leaving, x: 406, y: 112, role: 'leaving', charge: 'δ⁻' },
            { id: 'ga', label: spec.groupA, x: 234, y: 50, role: 'substrate' },
            { id: 'gb', label: spec.groupB, x: 234, y: 174, role: 'substrate' },
          ],
          bonds: [
            { fromX: 266, fromY: 112, toX: 406, toY: 112, order: 1, state: 'solid' },
            { fromX: 266, fromY: 112, toX: 234, toY: 50, order: 1, state: 'solid' },
            { fromX: 266, fromY: 112, toX: 234, toY: 174, order: 1, state: 'solid' },
          ],
          orbitals: [
            { id: 'o1', cx: 138, cy: 112, rx: 30, ry: 16, angleDeg: 0, phase: 'positive', kind: 'homo', label: 'n (Nu⁻)' },
            { id: 'o2', cx: 214, cy: 112, rx: 32, ry: 17, angleDeg: 0, phase: 'positive', kind: 'lumo', label: 'Backside σ*' },
            { id: 'o3', cx: 342, cy: 112, rx: 28, ry: 14, angleDeg: 0, phase: 'negative', kind: 'lumo', label: 'σ* Node' },
          ],
          overlapZones: [{ cx: 176, cy: 112, r: 22, label: '180° n → σ* Alignment' }],
          arrows: [
            {
              id: 'a1',
              pathD: 'M 122 96 Q 178 60 238 96',
              style: 'full',
              label: 'Approach 180° behind C–X',
              delayMs: 0,
              tone: 'primary',
            },
          ],
        };
      }
      if (stage === 1) {
        return {
          ...base,
          overlapSummary: `RDS: Constructive n → σ* overlap flattens ${spec.center} into a planar sp² pentacoordinate TS while ${spec.leaving} departs.`,
          atoms: [
            { id: 'nu', label: spec.nuc, x: 124, y: 112, role: 'nucleophile', charge: 'δ⁻' },
            { id: 'c', label: `${spec.center}‡`, x: 260, y: 112, role: 'substrate' },
            { id: 'lg', label: spec.leaving, x: 396, y: 112, role: 'leaving', charge: 'δ⁻' },
            { id: 'ga', label: spec.groupA, x: 260, y: 42, role: 'substrate' },
            { id: 'gb', label: spec.groupB, x: 260, y: 182, role: 'substrate' },
          ],
          bonds: [
            { fromX: 124, fromY: 112, toX: 260, toY: 112, order: 1, state: 'forming' },
            { fromX: 260, fromY: 112, toX: 396, toY: 112, order: 1, state: 'breaking' },
            { fromX: 260, fromY: 112, toX: 260, toY: 42, order: 1, state: 'solid' },
            { fromX: 260, fromY: 112, toX: 260, toY: 182, order: 1, state: 'solid' },
          ],
          orbitals: [
            { id: 'o1', cx: 196, cy: 112, rx: 38, ry: 18, angleDeg: 0, phase: 'positive', kind: 'homo', label: 'p-Lobe (+)' },
            { id: 'o2', cx: 324, cy: 112, rx: 38, ry: 18, angleDeg: 0, phase: 'negative', kind: 'lumo', label: 'p-Lobe (−)' },
          ],
          overlapZones: [{ cx: 192, cy: 112, r: 24, label: '3c–4e Bonding TS‡' }],
          arrows: [
            { id: 'a1', pathD: 'M 142 94 Q 198 54 246 96', style: 'full', label: 'n → σ* C–Nu forming', delayMs: 0, tone: 'primary' },
            { id: 'a2', pathD: 'M 318 100 Q 358 66 392 94', style: 'full', label: 'C–X breaking → X⁻', delayMs: 360, tone: 'amber' },
          ],
        };
      }
      return {
        ...base,
        overlapSummary: `Umbrella inversion complete: ${spec.groupA} and ${spec.groupB} flip to the right face, locking 100% Walden inversion.`,
        atoms: [
          { id: 'nu', label: spec.nuc.replace('⁻', ''), x: 146, y: 112, role: 'product' },
          { id: 'c', label: spec.center, x: 256, y: 112, role: 'product' },
          { id: 'ga', label: spec.groupA, x: 304, y: 50, role: 'product' },
          { id: 'gb', label: spec.groupB, x: 304, y: 174, role: 'product' },
          { id: 'lg', label: `${spec.leaving}⁻`, x: 424, y: 112, role: 'leaving' },
        ],
        bonds: [
          { fromX: 146, fromY: 112, toX: 256, toY: 112, order: 1, state: 'solid' },
          { fromX: 256, fromY: 112, toX: 304, toY: 50, order: 1, state: 'solid' },
          { fromX: 256, fromY: 112, toX: 304, toY: 174, order: 1, state: 'solid' },
        ],
        orbitals: [
          { id: 'o1', cx: 202, cy: 112, rx: 42, ry: 15, angleDeg: 0, phase: 'positive', kind: 'overlap', label: 'New σ(C–Nu)' },
        ],
        overlapZones: [{ cx: 202, cy: 112, r: 22, label: 'Inverted σ Bond' }],
        arrows: [
          { id: 'a1', pathD: 'M 278 66 Q 312 88 296 154', style: 'full', label: 'Umbrella Flip Completed', delayMs: 0, tone: 'secondary' },
        ],
      };
    }

    case 'sn1-ionpair': {
      if (stage === 0) {
        return {
          ...base,
          overlapSummary: `Heterolytic C–${spec.leaving} ionization breaks the σ-bond into an intimate tight ion pair.`,
          atoms: [
            { id: 'c', label: spec.center, x: 210, y: 114, role: 'substrate' },
            { id: 'lg', label: spec.leaving, x: 356, y: 114, role: 'leaving' },
            { id: 'ga', label: spec.groupA, x: 162, y: 54, role: 'substrate' },
            { id: 'gb', label: spec.groupB, x: 162, y: 174, role: 'substrate' },
          ],
          bonds: [
            { fromX: 210, fromY: 114, toX: 356, toY: 114, order: 1, state: 'breaking' },
            { fromX: 210, fromY: 114, toX: 162, toY: 54, order: 1, state: 'solid' },
            { fromX: 210, fromY: 114, toX: 162, toY: 174, order: 1, state: 'solid' },
          ],
          orbitals: [
            { id: 'o1', cx: 280, cy: 114, rx: 40, ry: 16, angleDeg: 0, phase: 'negative', kind: 'lumo', label: 'Breaking σ' },
          ],
          overlapZones: [{ cx: 280, cy: 114, r: 22, label: 'Heterolysis RDS' }],
          arrows: [
            { id: 'a1', pathD: 'M 274 102 Q 314 66 350 96', style: 'full', label: 'C–X e⁻ pair → X⁻', delayMs: 0, tone: 'amber' },
          ],
        };
      }
      return {
        ...base,
        overlapSummary: `Planar sp² carbocation exposes both lobes of the vacant 2p orbital; departing ${spec.leaving} momentarily shields the front lobe.`,
        atoms: [
          { id: 'nu1', label: spec.nuc, x: 102, y: 112, role: 'nucleophile', charge: 'Backside' },
          { id: 'c', label: 'C⁺ (sp²)', x: 260, y: 112, role: 'electrophile' },
          { id: 'lg', label: spec.leaving, x: 392, y: 112, role: 'leaving', charge: 'Front Shield' },
          { id: 'ga', label: spec.groupA, x: 260, y: 40, role: 'substrate' },
          { id: 'gb', label: spec.groupB, x: 260, y: 184, role: 'substrate' },
        ],
        bonds: [
          { fromX: 260, fromY: 112, toX: 260, toY: 40, order: 1, state: 'solid' },
          { fromX: 260, fromY: 112, toX: 260, toY: 184, order: 1, state: 'solid' },
          { fromX: 102, fromY: 112, toX: 260, toY: 112, order: 1, state: 'forming' },
        ],
        orbitals: [
          { id: 'o1', cx: 210, cy: 112, rx: 36, ry: 18, angleDeg: 0, phase: 'empty', kind: 'lumo', label: 'Open 2p Lobe' },
          { id: 'o2', cx: 310, cy: 112, rx: 36, ry: 18, angleDeg: 0, phase: 'negative', kind: 'lumo', label: 'Shielded 2p' },
        ],
        overlapZones: [{ cx: 184, cy: 112, r: 24, label: 'n → Empty 2p Capture' }],
        arrows: [
          { id: 'a1', pathD: 'M 134 94 Q 190 56 244 96', style: 'full', label: 'Favored Backside Attack', delayMs: 0, tone: 'primary' },
          { id: 'a2', pathD: 'M 374 134 Q 326 168 276 130', style: 'full', label: 'Frontside / Internal Collapse', delayMs: 400, tone: 'secondary' },
        ],
      };
    }

    case 'ngp-bridged': {
      const bridgeLabel = spec.bridge ?? 'Bridged⁺';
      if (stage === 0) {
        return {
          ...base,
          overlapSummary: `Bridging group (${bridgeLabel}) attacks the C–C π or C–X σ* orbital to form a locked 3-membered cyclic intermediate.`,
          atoms: [
            { id: 'br', label: bridgeLabel, x: 260, y: 50, role: 'electrophile' },
            { id: 'c1', label: 'C₁', x: 184, y: 142, role: 'substrate' },
            { id: 'c2', label: 'C₂', x: 336, y: 142, role: 'substrate' },
            { id: 'lg', label: spec.leaving, x: 434, y: 142, role: 'leaving' },
          ],
          bonds: [
            { fromX: 184, fromY: 142, toX: 336, toY: 142, order: 2, state: 'solid' },
            { fromX: 260, fromY: 50, toX: 184, toY: 142, order: 1, state: 'forming' },
            { fromX: 260, fromY: 50, toX: 336, toY: 142, order: 1, state: 'forming' },
            { fromX: 336, fromY: 142, toX: 434, toY: 142, order: 1, state: 'breaking' },
          ],
          orbitals: [
            { id: 'o1', cx: 260, cy: 112, rx: 46, ry: 20, angleDeg: 0, phase: 'positive', kind: 'homo', label: 'π / Internal n' },
            { id: 'o2', cx: 260, cy: 74, rx: 28, ry: 18, angleDeg: 90, phase: 'empty', kind: 'lumo', label: '3-Center Bridge' },
          ],
          overlapZones: [{ cx: 260, cy: 96, r: 24, label: 'Bridged Ring Closure' }],
          arrows: [
            { id: 'a1', pathD: 'M 232 128 Q 214 82 246 62', style: 'full', label: 'Donation into Bridge', delayMs: 0, tone: 'primary' },
            { id: 'a2', pathD: 'M 278 62 Q 318 82 324 124', style: 'full', label: 'Back-donation locks face', delayMs: 320, tone: 'secondary' },
          ],
        };
      }
      return {
        ...base,
        overlapSummary: `${bridgeLabel} shields the top face completely, enforcing strict 180° ANTI ring-opening by ${spec.nuc}.`,
        atoms: [
          { id: 'br', label: bridgeLabel, x: 260, y: 54, role: 'electrophile', charge: 'Blocks Top' },
          { id: 'c1', label: 'C₁', x: 188, y: 122, role: 'substrate' },
          { id: 'c2', label: 'C₂', x: 332, y: 122, role: 'substrate', charge: 'δ⁺' },
          { id: 'nu', label: spec.nuc, x: 382, y: 192, role: 'nucleophile', charge: '••' },
        ],
        bonds: [
          { fromX: 188, fromY: 122, toX: 332, toY: 122, order: 1, state: 'solid' },
          { fromX: 260, fromY: 54, toX: 188, toY: 122, order: 1, state: 'solid' },
          { fromX: 260, fromY: 54, toX: 332, toY: 122, order: 1, state: 'breaking' },
          { fromX: 382, fromY: 192, toX: 332, toY: 122, order: 1, state: 'forming' },
        ],
        orbitals: [
          { id: 'o1', cx: 358, cy: 158, rx: 28, ry: 15, angleDeg: -54, phase: 'positive', kind: 'homo', label: 'n (Anti Nu⁻)' },
          { id: 'o2', cx: 312, cy: 142, rx: 26, ry: 14, angleDeg: -54, phase: 'positive', kind: 'lumo', label: 'C–Bridge σ*' },
        ],
        overlapZones: [{ cx: 344, cy: 152, r: 22, label: '180° Anti Ring Opening' }],
        arrows: [
          { id: 'a1', pathD: 'M 368 178 Q 362 150 340 134', style: 'full', label: 'Backside Anti Attack', delayMs: 0, tone: 'primary' },
          { id: 'a2', pathD: 'M 304 94 Q 294 74 274 62', style: 'full', label: 'Bridge Bond Opens', delayMs: 360, tone: 'amber' },
        ],
      };
    }

    case 'syn-cycloaddition': {
      return {
        ...base,
        overlapSummary:
          stage < 2
            ? `Concerted suprafacial overlap: ${spec.homo} donates into ${spec.lumo} across the SAME face simultaneously (zero C–C rotation).`
            : `Both new bonds lock on the exact same face (100% Syn / Suprafacial retention of substrate geometry).`,
        atoms: [
          { id: 't1', label: spec.groupA, x: 180, y: 58, role: 'electrophile' },
          { id: 't2', label: spec.groupB, x: 340, y: 58, role: 'electrophile' },
          { id: 'b1', label: 'C₁', x: 180, y: 162, role: 'substrate' },
          { id: 'b2', label: 'C₂', x: 340, y: 162, role: 'substrate' },
        ],
        bonds: [
          { fromX: 180, fromY: 58, toX: 340, toY: 58, order: 1, state: stage === 2 ? 'solid' : 'partial' },
          { fromX: 180, fromY: 162, toX: 340, toY: 162, order: stage === 2 ? 1 : 2, state: 'solid' },
          { fromX: 180, fromY: 58, toX: 180, toY: 162, order: 1, state: stage === 2 ? 'solid' : 'forming' },
          { fromX: 340, fromY: 58, toX: 340, toY: 162, order: 1, state: stage === 2 ? 'solid' : 'forming' },
        ],
        orbitals: [
          { id: 'o1', cx: 180, cy: 110, rx: 22, ry: 36, angleDeg: 0, phase: 'positive', kind: 'homo', label: 'Phase (+/+)' },
          { id: 'o2', cx: 340, cy: 110, rx: 22, ry: 36, angleDeg: 0, phase: 'negative', kind: 'lumo', label: 'Phase (−/−)' },
        ],
        overlapZones: [
          { cx: 180, cy: 110, r: 22, label: 'Syn σ₁' },
          { cx: 340, cy: 110, r: 22, label: 'Syn σ₂' },
        ],
        arrows: [
          { id: 'a1', pathD: 'M 256 154 Q 202 138 186 80', style: 'full', label: 'Concerted π → σ₁', delayMs: 0, tone: 'primary' },
          { id: 'a2', pathD: 'M 264 66 Q 318 82 334 142', style: 'full', label: 'Concerted Flow → σ₂', delayMs: 240, tone: 'secondary' },
        ],
      };
    }

    case 'e2-antiperiplanar': {
      return {
        ...base,
        overlapSummary: `Strict 180° anti-periplanar geometry aligns the breaking C–H σ-bond parallel to the backside lobe of C–${spec.leaving} σ*.`,
        atoms: [
          { id: 'base', label: spec.nuc, x: 96, y: 46, role: 'nucleophile', charge: '••' },
          { id: 'h', label: spec.groupA, x: 196, y: 46, role: 'substrate' },
          { id: 'c1', label: 'C_β', x: 196, y: 116, role: 'substrate' },
          { id: 'c2', label: 'C_α', x: 324, y: 116, role: 'substrate' },
          { id: 'lg', label: spec.leaving, x: 324, y: 186, role: 'leaving' },
        ],
        bonds: [
          { fromX: 96, fromY: 46, toX: 196, toY: 46, order: 1, state: 'forming' },
          { fromX: 196, fromY: 46, toX: 196, toY: 116, order: 1, state: 'breaking' },
          { fromX: 196, fromY: 116, toX: 324, toY: 116, order: stage === 2 ? 2 : 1, state: stage === 2 ? 'solid' : 'forming' },
          { fromX: 324, fromY: 116, toX: 324, toY: 186, order: 1, state: 'breaking' },
        ],
        orbitals: [
          { id: 'o1', cx: 196, cy: 84, rx: 16, ry: 32, angleDeg: 0, phase: 'positive', kind: 'homo', label: 'σ (C–H)' },
          { id: 'o2', cx: 324, cy: 84, rx: 16, ry: 30, angleDeg: 0, phase: 'positive', kind: 'lumo', label: 'Backside σ*' },
          { id: 'o3', cx: 324, cy: 152, rx: 15, ry: 26, angleDeg: 0, phase: 'negative', kind: 'lumo', label: 'C–X σ*' },
        ],
        overlapZones: [{ cx: 260, cy: 96, r: 24, label: '180° σ → σ* π-Forming' }],
        arrows: [
          { id: 'a1', pathD: 'M 118 42 Q 152 16 184 40', style: 'full', label: 'Base abstracts β-H', delayMs: 0, tone: 'primary' },
          { id: 'a2', pathD: 'M 206 78 Q 254 88 264 110', style: 'full', label: 'C–H σ → C=C π', delayMs: 280, tone: 'secondary' },
          { id: 'a3', pathD: 'M 332 142 Q 360 162 340 182', style: 'full', label: 'X⁻ departs anti', delayMs: 520, tone: 'amber' },
        ],
      };
    }

    case 'ei-syn-cyclic': {
      return {
        ...base,
        overlapSummary: `Tethered internal base eclipses β-H at 0° dihedral, closing a planar cyclic transition state for strict SYN elimination.`,
        atoms: [
          { id: 'h', label: spec.groupA, x: 188, y: 54, role: 'substrate' },
          { id: 'base', label: spec.nuc, x: 332, y: 54, role: 'nucleophile' },
          { id: 'c1', label: 'C_β', x: 188, y: 158, role: 'substrate' },
          { id: 'c2', label: 'C_α', x: 332, y: 158, role: 'substrate' },
        ],
        bonds: [
          { fromX: 188, fromY: 54, toX: 332, toY: 54, order: 1, state: 'forming' },
          { fromX: 188, fromY: 54, toX: 188, toY: 158, order: 1, state: 'breaking' },
          { fromX: 332, fromY: 54, toX: 332, toY: 158, order: 1, state: 'breaking' },
          { fromX: 188, fromY: 158, toX: 332, toY: 158, order: stage === 2 ? 2 : 1, state: stage === 2 ? 'solid' : 'forming' },
        ],
        orbitals: [
          { id: 'o1', cx: 260, cy: 54, rx: 42, ry: 16, angleDeg: 0, phase: 'positive', kind: 'homo', label: '0° Syn H-Transfer' },
          { id: 'o2', cx: 260, cy: 158, rx: 46, ry: 16, angleDeg: 0, phase: 'positive', kind: 'overlap', label: 'Nascent C=C π' },
        ],
        overlapZones: [{ cx: 260, cy: 106, r: 26, label: '0° Cyclic Ei TS‡' }],
        arrows: [
          { id: 'a1', pathD: 'M 304 46 Q 260 20 212 46', style: 'full', label: 'Internal O/S → β-H', delayMs: 0, tone: 'primary' },
          { id: 'a2', pathD: 'M 180 102 Q 198 142 252 152', style: 'full', label: 'C–H → C=C π', delayMs: 280, tone: 'secondary' },
          { id: 'a3', pathD: 'M 338 118 Q 368 92 346 66', style: 'full', label: 'C–X cleaves syn', delayMs: 520, tone: 'amber' },
        ],
      };
    }

    case 'rearrangement-12': {
      return {
        ...base,
        overlapSummary:
          stage === 1
            ? `RDS: ${spec.groupA} slides intramolecularly with its σ-bonding orbital lobe into the adjacent ${spec.lumo} (100% retention!) as ${spec.leaving} departs.`
            : `${spec.groupA} migrates without detaching, locking stereochemical retention in the rearranged product.`,
        atoms: [
          { id: 'mig', label: spec.groupA, x: stage === 2 ? 304 : 180, y: 54, role: 'nucleophile' },
          { id: 'c1', label: spec.center, x: 180, y: 146, role: 'substrate' },
          { id: 'c2', label: spec.groupB, x: 304, y: 146, role: 'electrophile' },
          { id: 'lg', label: spec.leaving, x: 424, y: 146, role: 'leaving' },
        ],
        bonds: [
          { fromX: 180, fromY: 146, toX: 304, toY: 146, order: stage === 2 ? 2 : 1, state: 'solid' },
          { fromX: 180, fromY: 54, toX: 180, toY: 146, order: 1, state: stage === 2 ? 'breaking' : 'partial' },
          { fromX: stage === 2 ? 304 : 180, fromY: 54, toX: 304, toY: 146, order: 1, state: stage === 2 ? 'solid' : 'forming' },
          { fromX: 304, fromY: 146, toX: 424, toY: 146, order: 1, state: 'breaking' },
        ],
        orbitals: [
          { id: 'o1', cx: 218, cy: 96, rx: 32, ry: 18, angleDeg: -32, phase: 'positive', kind: 'homo', label: 'Migrating σ Lobe' },
          { id: 'o2', cx: 288, cy: 112, rx: 28, ry: 16, angleDeg: -32, phase: 'positive', kind: 'lumo', label: spec.lumo },
        ],
        overlapZones: [{ cx: 248, cy: 102, r: 24, label: '3-Center Retention Shift' }],
        arrows: [
          { id: 'a1', pathD: 'M 192 78 Q 246 48 294 128', style: 'full', label: 'Intramolecular 1,2-Shift', delayMs: 0, tone: 'primary' },
          { id: 'a2', pathD: 'M 352 138 Q 386 108 416 132', style: 'full', label: `${spec.leaving} leaves`, delayMs: 360, tone: 'amber' },
        ],
      };
    }

    case 'carbonyl-enolate': {
      return {
        ...base,
        overlapSummary: `${spec.nuc} approaches the electrophilic ${spec.center} π* antibonding lobe along the 107° Bürgi–Dunitz trajectory.`,
        atoms: [
          { id: 'nu', label: spec.nuc, x: 112, y: 66, role: 'nucleophile', charge: '••' },
          { id: 'c', label: spec.center, x: 256, y: 124, role: 'electrophile', charge: 'δ⁺' },
          { id: 'o', label: 'O', x: 378, y: 124, role: 'leaving', charge: stage === 0 ? 'δ⁻' : '⁻' },
          { id: 'ga', label: spec.groupA, x: 214, y: 186, role: 'substrate' },
          { id: 'gb', label: spec.groupB, x: 300, y: 186, role: 'substrate' },
        ],
        bonds: [
          { fromX: 112, fromY: 66, toX: 256, toY: 124, order: 1, state: stage === 2 ? 'solid' : 'forming' },
          { fromX: 256, fromY: 124, toX: 378, toY: 124, order: stage === 0 ? 2 : 1, state: stage === 0 ? 'solid' : 'partial' },
          { fromX: 256, fromY: 124, toX: 214, toY: 186, order: 1, state: 'solid' },
          { fromX: 256, fromY: 124, toX: 300, toY: 186, order: 1, state: 'solid' },
        ],
        orbitals: [
          { id: 'o1', cx: 162, cy: 86, rx: 32, ry: 15, angleDeg: 22, phase: 'positive', kind: 'homo', label: spec.homo },
          { id: 'o2', cx: 242, cy: 92, rx: 24, ry: 34, angleDeg: -18, phase: 'positive', kind: 'lumo', label: 'C=O π* (107°)' },
          { id: 'o3', cx: 372, cy: 96, rx: 20, ry: 26, angleDeg: 14, phase: 'negative', kind: 'lumo', label: 'O π* Node' },
        ],
        overlapZones: [{ cx: 204, cy: 96, r: 23, label: '107° Bürgi–Dunitz' }],
        arrows: [
          { id: 'a1', pathD: 'M 146 68 Q 202 48 242 106', style: 'full', label: '107° Attack on π*', delayMs: 0, tone: 'primary' },
          { id: 'a2', pathD: 'M 316 112 Q 350 76 378 106', style: 'full', label: 'C=O π → O⁻', delayMs: 360, tone: 'amber' },
        ],
      };
    }

    case 'radical-fishhook': {
      return {
        ...base,
        overlapSummary: `Single-electron (1e⁻) fishhook flow through a planar sp² SOMO 2p orbital / π* radical anion.`,
        atoms: [
          { id: 'r1', label: spec.nuc, x: 110, y: 112, role: 'nucleophile', charge: '•' },
          { id: 'c', label: spec.center, x: 260, y: 112, role: 'electrophile', charge: '•' },
          { id: 'r2', label: spec.groupA, x: 260, y: 42, role: 'substrate' },
          { id: 'r3', label: spec.groupB, x: 260, y: 182, role: 'substrate' },
          { id: 'lg', label: spec.leaving, x: 408, y: 112, role: 'leaving' },
        ],
        bonds: [
          { fromX: 260, fromY: 112, toX: 260, toY: 42, order: 1, state: 'solid' },
          { fromX: 260, fromY: 112, toX: 260, toY: 182, order: 1, state: 'solid' },
          { fromX: 110, fromY: 112, toX: 260, toY: 112, order: 1, state: 'forming' },
          { fromX: 260, fromY: 112, toX: 408, toY: 112, order: 1, state: 'breaking' },
        ],
        orbitals: [
          { id: 'o1', cx: 214, cy: 112, rx: 32, ry: 18, angleDeg: 0, phase: 'radical', kind: 'homo', label: 'SOMO 2p (•)' },
          { id: 'o2', cx: 306, cy: 112, rx: 32, ry: 18, angleDeg: 0, phase: 'negative', kind: 'lumo', label: 'Opposite 2p Lobe' },
        ],
        overlapZones: [{ cx: 184, cy: 112, r: 22, label: '1e⁻ Fishhook Coupling' }],
        arrows: [
          { id: 'a1', pathD: 'M 134 96 Q 178 60 222 96', style: 'fishhook', label: '1e⁻ Donation (Fishhook)', delayMs: 0, tone: 'primary' },
          { id: 'a2', pathD: 'M 310 96 Q 354 60 396 96', style: 'fishhook', label: '1e⁻ Homolysis', delayMs: 360, tone: 'amber' },
        ],
      };
    }

    case 'aromatic-eas-benzyne':
    default: {
      const isBenzyne = cardId === 'nrx-benzyne-cine';
      return {
        ...base,
        overlapSummary: isBenzyne
          ? `In-plane sideways overlap of two coplanar sp² orbitals creates strained benzyne perpendicular to the intact 6π aromatic ring.`
          : `Aromatic 6π HOMO attacks ${spec.electrophile ?? 'Electrophile'} LUMO to form a resonance-delocalized σ-complex before rearomatization.`,
        atoms: [
          { id: 'c1', label: 'C₁', x: 162, y: 74, role: 'substrate' },
          { id: 'c2', label: 'C₂', x: 232, y: 74, role: 'substrate' },
          { id: 'c3', label: 'C₃', x: 264, y: 116, role: 'substrate' },
          { id: 'c4', label: 'C₄', x: 232, y: 158, role: 'substrate' },
          { id: 'c5', label: 'C₅', x: 162, y: 158, role: 'substrate' },
          { id: 'c6', label: 'C₆', x: 130, y: 116, role: 'substrate' },
          { id: 'el', label: isBenzyne ? 'NH₂⁻ (Ipso/Cine)' : (spec.electrophile ?? 'E⁺'), x: 394, y: 94, role: isBenzyne ? 'nucleophile' : 'electrophile' },
        ],
        bonds: [
          { fromX: 162, fromY: 74, toX: 232, toY: 74, order: 2, state: 'solid' },
          { fromX: 232, fromY: 74, toX: 264, toY: 116, order: isBenzyne ? 3 : 1, state: 'solid' },
          { fromX: 264, fromY: 116, toX: 232, toY: 158, order: 2, state: 'solid' },
          { fromX: 232, fromY: 158, toX: 162, toY: 158, order: 1, state: 'solid' },
          { fromX: 162, fromY: 158, toX: 130, toY: 116, order: 2, state: 'solid' },
          { fromX: 130, fromY: 116, toX: 162, toY: 74, order: 1, state: 'solid' },
          { fromX: 264, fromY: 116, toX: 394, toY: 94, order: 1, state: 'forming' },
        ],
        orbitals: [
          { id: 'o1', cx: 264, cy: 90, rx: 28, ry: 15, angleDeg: -16, phase: 'positive', kind: 'homo', label: isBenzyne ? 'sp² Aryne Lobe 1' : 'Ring 6π HOMO' },
          { id: 'o2', cx: 284, cy: 116, rx: 28, ry: 15, angleDeg: -16, phase: 'positive', kind: 'lumo', label: isBenzyne ? 'sp² Aryne Lobe 2' : 'Empty 2p LUMO' },
        ],
        overlapZones: [{ cx: 314, cy: 102, r: 24, label: isBenzyne ? 'Sideways sp²–sp²' : 'Wheland σ-Complex' }],
        arrows: isBenzyne
          ? [
              { id: 'a1', pathD: 'M 362 84 Q 324 52 266 78', style: 'full', label: 'Ipso (50%) Attack', delayMs: 0, tone: 'primary' },
              { id: 'a2', pathD: 'M 366 108 Q 332 146 278 124', style: 'full', label: 'Cine (50%) Attack', delayMs: 360, tone: 'secondary' },
            ]
          : [
              { id: 'a1', pathD: 'M 250 96 Q 312 52 372 86', style: 'full', label: '6π → Electrophile LUMO', delayMs: 0, tone: 'primary' },
            ],
      };
    }
  }
}

export function getMechanismStepVisual(
  cardId: string,
  stepIndex: number,
): MechanismStepVisual {
  const spec = CARD_SPECS[cardId] ?? {
    archetype: 'carbonyl-enolate',
    nuc: 'Nu⁻',
    center: 'C',
    leaving: 'X⁻',
    groupA: 'R¹',
    groupB: 'R²',
    geometryBadge: 'Orbital-Controlled Step',
    homo: 'HOMO Donor',
    lumo: 'LUMO Acceptor',
  };
  const breakdown = JEE_MECHANISM_BREAKDOWNS[cardId];
  const clampedStep = breakdown
    ? Math.max(0, Math.min(breakdown.steps.length - 1, stepIndex))
    : Math.max(0, stepIndex);
  return buildVisualForArchetype(cardId, clampedStep, spec);
}
