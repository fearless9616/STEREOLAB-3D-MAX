/**
 * JEE Class 11 & 12 Organic Qualitative Analysis & Functional Group Lab Test Engine.
 * Allows students to pick any two organic compound classes and immediately see
 * which textbook wet-lab tests distinguish them, with observations and JEE traps.
 */

export type OrganicClassId =
  | 'aliphatic-aldehyde'
  | 'aromatic-aldehyde'
  | 'methyl-ketone'
  | 'other-ketone'
  | 'alcohol-1'
  | 'alcohol-2'
  | 'alcohol-3'
  | 'phenol'
  | 'carboxylic-acid'
  | 'formic-acid'
  | 'amine-1-aliphatic'
  | 'amine-1-aromatic'
  | 'amine-2'
  | 'amine-3'
  | 'terminal-alkyne'
  | 'alkene';

export interface OrganicClassMeta {
  id: OrganicClassId;
  label: string;
  example: string;
  formula: string;
}

export const ORGANIC_TEST_CLASSES: OrganicClassMeta[] = [
  { id: 'aliphatic-aldehyde', label: 'Aliphatic Aldehyde', example: 'Acetaldehyde (CH₃CHO)', formula: 'R-CHO' },
  { id: 'aromatic-aldehyde', label: 'Aromatic Aldehyde', example: 'Benzaldehyde (PhCHO)', formula: 'Ar-CHO' },
  { id: 'methyl-ketone', label: 'Methyl Ketone', example: 'Acetone (CH₃COCH₃)', formula: 'R-CO-CH₃' },
  { id: 'other-ketone', label: 'Non-Methyl Ketone', example: 'Pentan-3-one', formula: 'R-CO-R′' },
  { id: 'alcohol-1', label: '1° Alcohol (Ethanol)', example: 'Ethanol (CH₃CH₂OH)', formula: 'R-CH₂OH' },
  { id: 'alcohol-2', label: '2° Alcohol', example: 'Propan-2-ol', formula: 'R₂CH-OH' },
  { id: 'alcohol-3', label: '3° Alcohol', example: 'tert-Butyl alcohol', formula: 'R₃C-OH' },
  { id: 'phenol', label: 'Phenol', example: 'Phenol (C₆H₅OH)', formula: 'Ar-OH' },
  { id: 'carboxylic-acid', label: 'Carboxylic Acid', example: 'Acetic / Benzoic acid', formula: 'R-COOH' },
  { id: 'formic-acid', label: 'Formic Acid', example: 'Methanoic acid (HCOOH)', formula: 'H-COOH' },
  { id: 'amine-1-aliphatic', label: '1° Aliphatic Amine', example: 'Ethanamine (EtNH₂)', formula: 'R-NH₂' },
  { id: 'amine-1-aromatic', label: '1° Aromatic Amine', example: 'Aniline (PhNH₂)', formula: 'Ar-NH₂' },
  { id: 'amine-2', label: '2° Amine', example: 'Diethylamine (Et₂NH)', formula: 'R₂NH' },
  { id: 'amine-3', label: '3° Amine', example: 'Triethylamine (Et₃N)', formula: 'R₃N' },
  { id: 'terminal-alkyne', label: 'Terminal Alkyne', example: 'Propyne (CH₃C≡CH)', formula: 'R-C≡CH' },
  { id: 'alkene', label: 'Alkene', example: 'Propene (CH₃CH=CH₂)', formula: 'R-CH=CH₂' },
];

export interface OrganicLabTest {
  id: string;
  name: string;
  reagent: string;
  positiveObservation: string;
  positiveClasses: OrganicClassId[];
  jeeExceptionNote: string;
  classLevel: 'Class 11' | 'Class 12';
}

export const ORGANIC_LAB_TESTS: OrganicLabTest[] = [
  {
    id: 'tollens',
    name: "Tollens' Silver Mirror Test",
    reagent: '[Ag(NH₃)₂]⁺ OH⁻ (Ammoniacal AgNO₃), warm',
    positiveObservation: 'Bright silver mirror deposited on test-tube wall',
    positiveClasses: ['aliphatic-aldehyde', 'aromatic-aldehyde', 'formic-acid', 'terminal-alkyne'],
    jeeExceptionNote:
      'Formic acid (HCOOH), α-hydroxy ketones (fructose via enediol), and hemiacetals also give positive Tollens’. Terminal alkynes give white Ag-acetylide ppt (not silver mirror).',
    classLevel: 'Class 12',
  },
  {
    id: 'fehling',
    name: "Fehling's Solution Test",
    reagent: 'CuSO₄ (Fehling A) + Rochelle salt / NaOH (Fehling B), heat',
    positiveObservation: 'Reddish-brown precipitate of Cu₂O',
    positiveClasses: ['aliphatic-aldehyde', 'formic-acid'],
    jeeExceptionNote:
      'Classic JEE trap: Aromatic aldehydes (Benzaldehyde) FAIL Fehling’s test because the carbonyl carbon is stabilized by benzene resonance (+R), whereas aliphatic aldehydes and HCOOH pass.',
    classLevel: 'Class 12',
  },
  {
    id: 'iodoform',
    name: 'Iodoform Test (Haloform)',
    reagent: 'I₂ + NaOH (or NaOI), warm',
    positiveObservation: 'Pale yellow crystalline CHI₃ precipitate with antiseptic smell',
    positiveClasses: ['aliphatic-aldehyde', 'methyl-ketone', 'alcohol-1', 'alcohol-2'],
    jeeExceptionNote:
      'Requires CH₃–CO– or CH₃–CH(OH)– group! Among 1° alcohols ONLY Ethanol passes; among aldehydes ONLY Acetaldehyde passes. Acetic acid, esters, and amides fail due to resonance.',
    classLevel: 'Class 12',
  },
  {
    id: 'dnp',
    name: "2,4-DNP (Brady's) Test",
    reagent: '2,4-Dinitrophenylhydrazine in acidic methanol',
    positiveObservation: 'Yellow, orange, or red crystalline hydrazone precipitate',
    positiveClasses: ['aliphatic-aldehyde', 'aromatic-aldehyde', 'methyl-ketone', 'other-ketone'],
    jeeExceptionNote:
      'Detects ALL aldehydes and ketones (C=O), but carboxylic acids, esters, and amides do NOT respond because lone-pair resonance deactivates the carbonyl.',
    classLevel: 'Class 12',
  },
  {
    id: 'lucas',
    name: 'Lucas Reagent Test',
    reagent: 'Anhydrous ZnCl₂ + Conc. HCl (room temp)',
    positiveObservation: '3°: immediate turbidity · 2°: 5–10 min · 1°: no turbidity at RT',
    positiveClasses: ['alcohol-2', 'alcohol-3'],
    jeeExceptionNote:
      'Proceeds via SN1 carbocation stability! Benzyl alcohol and allyl alcohol are 1° alcohols yet give IMMEDIATE turbidity because their carbocations are resonance-stabilized.',
    classLevel: 'Class 12',
  },
  {
    id: 'nahco3',
    name: 'Sodium Bicarbonate Test',
    reagent: 'Aqueous NaHCO₃ (saturated)',
    positiveObservation: 'Brisk effervescence of colourless CO₂ gas',
    positiveClasses: ['carboxylic-acid', 'formic-acid'],
    jeeExceptionNote:
      'Distinguishes carboxylic acids (pKa ~4–5) from phenol (pKa ~10, weaker than H₂CO₃). Exception: Picric acid (2,4,6-trinitrophenol) and squaric acid DO give CO₂ effervescence!',
    classLevel: 'Class 12',
  },
  {
    id: 'fecl3',
    name: 'Neutral FeCl₃ Test',
    reagent: 'Neutral aqueous FeCl₃ solution',
    positiveObservation: 'Violet, blue, or green coloration (phenoxide–Fe³⁺ complex)',
    positiveClasses: ['phenol'],
    jeeExceptionNote:
      'Enols (like ethyl acetoacetate / acetylacetone) also give violet/red color with neutral FeCl₃, while simple aliphatic alcohols give no color.',
    classLevel: 'Class 12',
  },
  {
    id: 'hinsberg',
    name: "Hinsberg's Amine Test",
    reagent: 'PhSO₂Cl (Benzenesulfonyl chloride) + aq. KOH',
    positiveObservation:
      '1°: clear soluble salt (ppt on H⁺) · 2°: insoluble sulfonamide · 3°: no reaction',
    positiveClasses: ['amine-1-aliphatic', 'amine-1-aromatic', 'amine-2'],
    jeeExceptionNote:
      'Only 1° amines yield an N-H sulfonamide acidic enough to dissolve in excess KOH. 2° sulfonamides lack N-H and stay insoluble; 3° amines do not react with PhSO₂Cl.',
    classLevel: 'Class 12',
  },
  {
    id: 'carbylamine',
    name: 'Carbylamine (Isocyanide) Test',
    reagent: 'CHCl₃ + alcoholic KOH, warm',
    positiveObservation: 'Unmistakable foul-smelling isocyanide (R–NC) vapor',
    positiveClasses: ['amine-1-aliphatic', 'amine-1-aromatic'],
    jeeExceptionNote:
      'Strictly selective for PRIMARY amines (both aliphatic and aromatic like Aniline). Neither 2° nor 3° amines respond. Intermediate is dichlorocarbene (:CCl₂).',
    classLevel: 'Class 12',
  },
  {
    id: 'azo-dye',
    name: 'Diazotization & Azo-Dye Test',
    reagent: 'NaNO₂ + HCl (0–5°C), then alkaline β-naphthol',
    positiveObservation: 'Brilliant scarlet-orange / red azo dye precipitate',
    positiveClasses: ['amine-1-aromatic'],
    jeeExceptionNote:
      'Cleanly distinguishes 1° aromatic amines (Aniline) from 1° aliphatic amines (which liberate N₂ gas + alcohols even at 0°C because aliphatic diazonium salts are unstable).',
    classLevel: 'Class 12',
  },
  {
    id: 'baeyer',
    name: "Baeyer's Unsaturation Test",
    reagent: 'Cold dilute alkaline 1% KMnO₄',
    positiveObservation: 'Purple pink KMnO₄ decolorizes with brown MnO₂ precipitate',
    positiveClasses: ['alkene', 'terminal-alkyne'],
    jeeExceptionNote:
      'Benzene does NOT decolorize cold dilute KMnO₄ due to aromatic stabilization. Gives syn-dihydroxylation with alkenes (cis-alkene → meso diol).',
    classLevel: 'Class 11',
  },
  {
    id: 'cucl-alkyne',
    name: 'Ammoniacal Cu₂Cl₂ Test',
    reagent: 'Cu₂Cl₂ + NH₄OH',
    positiveObservation: 'Reddish-brown copper(I) acetylide precipitate (R–C≡C–Cu)',
    positiveClasses: ['terminal-alkyne'],
    jeeExceptionNote:
      'Distinguishes terminal alkynes (acidic sp C–H, pKa ≈ 25) from internal alkynes (like but-2-yne) and alkenes.',
    classLevel: 'Class 11',
  },
];

export interface PairDistinctionResult {
  test: OrganicLabTest;
  positiveForA: boolean;
  positiveForB: boolean;
}

/**
 * Returns every JEE lab test that gives a clean positive/negative distinction
 * between two selected organic compound classes.
 */
export function findDistinguishingTests(
  classA: OrganicClassId,
  classB: OrganicClassId,
): PairDistinctionResult[] {
  if (classA === classB) return [];
  const results: PairDistinctionResult[] = [];
  for (const test of ORGANIC_LAB_TESTS) {
    const posA = test.positiveClasses.includes(classA);
    const posB = test.positiveClasses.includes(classB);
    if (posA !== posB) {
      results.push({ test, positiveForA: posA, positiveForB: posB });
    }
  }
  return results;
}
