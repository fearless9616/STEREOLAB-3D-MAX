export type MechanismFamily =
  | 'Nucleophilic Substitution'
  | 'Electrophilic Addition'
  | 'Elimination'
  | '1,2-Rearrangement'
  | 'Carbonyl & Enolate'
  | 'Pericyclic & Carbene'
  | 'Aromatic & Radical';

export const MECHANISM_FAMILIES: MechanismFamily[] = [
  'Nucleophilic Substitution',
  'Electrophilic Addition',
  'Elimination',
  '1,2-Rearrangement',
  'Carbonyl & Enolate',
  'Pericyclic & Carbene',
  'Aromatic & Radical',
];

export interface MechanismStep {
  stepNumber: number;
  title: string;
  arrowPush: string;
  species: string;
  orbitalNote: string;
  /** Relative potential energy on reaction coordinate (12 = stable ground, 92 = high-barrier TS peak) */
  energyLevel: number;
  isRds?: boolean;
}

export interface MechanismQuizItem {
  prompt: string;
  choices: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface ReactionMechanismBreakdown {
  mechanismFamily: MechanismFamily;
  keyIntermediate: string;
  rateLaw: string;
  steps: MechanismStep[];
  mechanismQuiz: MechanismQuizItem;
}

export const JEE_MECHANISM_BREAKDOWNS: Record<string, ReactionMechanismBreakdown> = {
  'nrx-sn2-finkelstein': {
    mechanismFamily: 'Nucleophilic Substitution',
    keyIntermediate: 'None (single pentacoordinate sp² trigonal bipyramidal TS)',
    rateLaw: 'Rate = k [R–X][Nu⁻] (2nd order · concerted)',
    steps: [
      {
        stepNumber: 1,
        title: 'Polar Aprotic Desolvation & Backside Alignment',
        arrowPush: 'Acetone/DMSO solvates Na⁺, leaving naked I⁻ / R′O⁻ aligned 180° behind C–X',
        species: 'Nu⁻ ··· C(R¹R²R³)–X',
        orbitalNote: 'Aprotic solvents avoid H-bonding to Nu⁻, lowering activation energy dramatically.',
        energyLevel: 34,
      },
      {
        stepNumber: 2,
        title: 'Concerted σ* Attack & Pentacoordinate TS',
        arrowPush: 'Nu⁻ lone pair (n) → C–X (σ*) while C–X σ-bond electrons → X⁻',
        species: '[Nu^δ⁻ ··· C(sp², planar) ··· X^δ⁻]‡',
        orbitalNote: 'Three non-reacting groups flatten to 120° in a trigonal bipyramid; bulky 3° carbons block this trajectory.',
        energyLevel: 88,
        isRds: true,
      },
      {
        stepNumber: 3,
        title: 'Umbrella Inversion & NaX Precipitation',
        arrowPush: 'C–Nu bond completes; NaCl/NaBr precipitates in dry acetone driving Le Chatelier forward',
        species: 'Inverted Nu–C(R¹R²R³) + NaX↓',
        orbitalNote: 'Strict 100% Walden inversion at the stereocenter (watch out for excess I⁻ causing re-racemization).',
        energyLevel: 18,
      },
    ],
    mechanismQuiz: {
      prompt: 'In Finkelstein SN2 (R–Cl + NaI / dry acetone), why does the equilibrium shift strongly toward R–I even though Cl⁻ is a poorer leaving group than I⁻?',
      choices: [
        'NaCl is insoluble in dry acetone and precipitates out, driving the equilibrium forward',
        'I⁻ is a much stronger base than Cl⁻ in protic water',
        'A planar carbocation intermediate traps I⁻ irreversibly',
        'Acetone protonates Cl⁻ to form gaseous HCl',
      ],
      correctIndex: 0,
      explanation: 'In dry acetone, NaI dissolves cleanly while NaCl and NaBr precipitate out (Le Chatelier principle), pulling the concerted SN2 reaction to completion.',
    },
  },

  'nrx-sn1-solvolysis': {
    mechanismFamily: 'Nucleophilic Substitution',
    keyIntermediate: 'Planar sp² Carbocation (via intimate tight ion pair [R⁺ X⁻])',
    rateLaw: 'Rate = k [R–X] (1st order · independent of [Nu])',
    steps: [
      {
        stepNumber: 1,
        title: 'Heterolytic C–X Ionization (Tight Ion Pair)',
        arrowPush: 'Polar protic solvent H-bonds to X⁻; C–X bond breaks → [R⁺ ··· X⁻]',
        species: '[R₃C⁺ (sp² planar) ··· X⁻] tight ion pair',
        orbitalNote: 'Highest activation barrier (RDS); stabilized by 3° hyperconjugation, resonance (benzylic/allylic), and high dielectric constant.',
        energyLevel: 90,
        isRds: true,
      },
      {
        stepNumber: 2,
        title: 'Ion-Pair Separation & Front-Face Shielding',
        arrowPush: 'Solvent molecules wedge between R⁺ and X⁻; departing X⁻ briefly shields front lobe',
        species: 'Solvent-separated R₃C⁺ (empty 2p orbital)',
        orbitalNote: 'If nucleophile attacks before full dissociation, backside attack slightly exceeds frontside (5–20% excess inversion).',
        energyLevel: 60,
      },
      {
        stepNumber: 3,
        title: 'Dual-Face Nucleophilic Capture & Deprotonation',
        arrowPush: 'H₂O / EtOH lone pair → either lobe of empty 2p orbital, then –H⁺',
        species: '(±)-R₃C–OH (slight excess inverted enantiomer)',
        orbitalNote: 'Yields partial racemization; hydride/methyl shifts occur here if a more stable carbocation is accessible.',
        energyLevel: 20,
      },
    ],
    mechanismQuiz: {
      prompt: 'Why does SN1 solvolysis of an optically active 3° alkyl halide typically give 55–65% inversion instead of an exact 50:50 racemate?',
      choices: [
        'The departing halide forms an intimate ion pair that momentarily shields the front face',
        'The carbocation is sp³ pyramidal and cannot flatten',
        'Polar protic solvents force a purely concerted SN2 transition state',
        'The leaving group re-attaches via NGP double inversion',
      ],
      correctIndex: 0,
      explanation: 'Before full solvent separation, the departing X⁻ sits on the front lobe of the carbocation (tight ion pair), biasing nucleophilic capture slightly toward the backside.',
    },
  },

  'nrx-darzens-sni': {
    mechanismFamily: 'Nucleophilic Substitution',
    keyIntermediate: 'Alkyl Chlorosulfite Ester (R–O–SOCl) & Intimate Ion Pair',
    rateLaw: 'Rate = k [R–O–SOCl] (SNi neat) vs. k [R–O–SOCl][Cl⁻] (+ Pyridine)',
    steps: [
      {
        stepNumber: 1,
        title: 'Chlorosulfite Ester Formation',
        arrowPush: 'R*–OH oxygen lone pair → S=O of SOCl₂, expelling Cl⁻ + HCl',
        species: 'R*–O–S(=O)–Cl (configuration untouched)',
        orbitalNote: 'C*–O bond is NOT broken in step 1, so the stereocenter remains completely intact.',
        energyLevel: 44,
      },
      {
        stepNumber: 2,
        title: 'Tight Ion-Pair Cleavage & Frontside Collapse (SNi)',
        arrowPush: 'C–O bond ionizes to [R*⁺ ··· ⁻O–SOCl]; internal Cl⁻ transfers on SAME face as SO₂↑ leaves',
        species: '[R*⁺ ··· Cl⁻–SO₂] tight ion pair → 4-center collapse',
        orbitalNote: 'Because SO₂ is a neutral gas and Cl⁻ is already sitting on the front face, collapse gives 100% retention.',
        energyLevel: 88,
        isRds: true,
      },
      {
        stepNumber: 3,
        title: 'Pyridine Switch to Backside SN2',
        arrowPush: 'If Pyridine is present: Py + HCl → PyH⁺ + free Cl⁻ → backside attack on C–O σ*',
        species: 'Neat: R*–Cl (Retention) · +Pyridine: Inverted R*–Cl',
        orbitalNote: 'Free external Cl⁻ attacks 180° opposite to the leaving –OSOCl group, flipping outcome cleanly to Walden inversion.',
        energyLevel: 18,
      },
    ],
    mechanismQuiz: {
      prompt: 'What exact mechanistic role does adding 1 equivalent of Pyridine play in the Darzens reaction (R*–OH + SOCl₂)?',
      choices: [
        'It traps HCl as PyH⁺Cl⁻, releasing free Cl⁻ that attacks the chlorosulfite backside (SN2 inversion)',
        'It oxidizes SOCl₂ to SO₂Cl₂ to force radical chlorination',
        'It stabilizes a free planar carbocation to cause complete racemization',
        'It blocks backside attack to guarantee 100% frontside retention',
      ],
      correctIndex: 0,
      explanation: 'Pyridine neutralizes HCl to generate free nucleophilic Cl⁻ ions, switching the pathway from intramolecular frontside SNi (retention) to bimolecular backside SN2 (inversion).',
    },
  },

  'nrx-ngp-anchimeric': {
    mechanismFamily: 'Nucleophilic Substitution',
    keyIntermediate: 'Cyclic 3-Membered Bridged Ion (α-Lactone / Episulfonium / Aziridinium)',
    rateLaw: 'Rate = k [Substrate] (1st order, 10³–10⁶× anchimeric acceleration)',
    steps: [
      {
        stepNumber: 1,
        title: 'Intramolecular Backside Attack (1st Inversion)',
        arrowPush: 'Internal –COO⁻ / –SR / –NH₂ lone pair → C–X (σ*) at 180°, expelling X⁻',
        species: 'Strained 3-membered α-lactone or episulfonium ion',
        orbitalNote: 'Intramolecular entropy advantage boosts rate up to 10⁶× (anchimeric assistance); RDS of the sequence.',
        energyLevel: 84,
        isRds: true,
      },
      {
        stepNumber: 2,
        title: 'Bridged Cyclic Intermediate Stabilization',
        arrowPush: 'Ring locks geometry and shields the backside face from re-attack',
        species: 'Cyclic bridged intermediate (1st inversion locked)',
        orbitalNote: 'Only the face opposite to the internal tether remains open to external nucleophiles.',
        energyLevel: 52,
      },
      {
        stepNumber: 3,
        title: 'External Ring Opening (2nd Inversion = Net Retention)',
        arrowPush: 'H₂O / low [OH⁻] attacks C–O⁺/S⁺ ring bond backside → opens 3-membered ring',
        species: 'Substituted product with 100% Net Retention',
        orbitalNote: 'Two consecutive SN2 inversions (180° + 180°) restore the exact original spatial configuration!',
        energyLevel: 18,
      },
    ],
    mechanismQuiz: {
      prompt: 'In hydrolysis of (S)-2-bromopropanoate via NGP, why does switching from very dilute OH⁻ to very concentrated OH⁻ invert the final product?',
      choices: [
        'High [OH⁻] makes direct bimolecular SN2 faster than intramolecular α-lactone closure',
        'High [OH⁻] destroys the carboxylate group by decarboxylation',
        'Concentrated OH⁻ enforces an E1 carbocation pathway',
        'Dilute OH⁻ cannot open the α-lactone intermediate',
      ],
      correctIndex: 0,
      explanation: 'Intramolecular NGP (rate = k₁[sub]) dominates at low [OH⁻], giving double-inversion retention. At high [OH⁻], bimolecular SN2 (rate = k₂[sub][OH⁻]) outcompetes ring closure, giving single inversion.',
    },
  },

  'nrx-bromination-alkene': {
    mechanismFamily: 'Electrophilic Addition',
    keyIntermediate: 'Bridged 3-Membered Cyclic Bromonium Ion',
    rateLaw: 'Rate = k [Alkene][Br₂] (electrophilic π-attack RDS)',
    steps: [
      {
        stepNumber: 1,
        title: 'Induced Dipole & Cyclic Bromonium Formation',
        arrowPush: 'Alkene π-electrons → Br–Br (σ*) while Br lone pair simultaneously donates back to C=C (π*)',
        species: 'Bridged 3-membered cyclic bromonium ion + Br⁻',
        orbitalNote: 'Concerted 3-center bonding prevents C–C rotation and blocks one entire face of the former double bond.',
        energyLevel: 88,
        isRds: true,
      },
      {
        stepNumber: 2,
        title: 'Ion-Pair Positioning of Nucleophilic Br⁻',
        arrowPush: 'Br⁻ approaches exclusively from the unhindered ANTI (180°) face of the bridged ring',
        species: 'Br⁻ ··· [Cyclic Bromonium⁺]',
        orbitalNote: 'In unsymmetrical alkenes, Br⁻ attacks the more substituted carbon (greater δ⁺ character in the bridged ring).',
        energyLevel: 54,
      },
      {
        stepNumber: 3,
        title: 'Anti SN2 Ring Opening (CAR / TAM Rule)',
        arrowPush: 'Br⁻ → C–Br⁺ (σ*) backside, breaking C–Br⁺ bond → neutral vic-dibromide',
        species: 'trans-2-Butene → meso · cis-2-Butene → (±)-Racemic',
        orbitalNote: 'Locks strict stereospecific anti-addition unless an aryl ring stabilizes an open benzylic carbocation.',
        energyLevel: 18,
      },
    ],
    mechanismQuiz: {
      prompt: 'Why does Br₂/CCl₄ addition to trans-2-butene produce optically inactive meso-2,3-dibromobutane while cis-2-butene gives a racemic (±) pair?',
      choices: [
        'Bridged bromonium ion enforces strict anti-addition without C–C bond rotation (TAM / CAR)',
        'Br₂ adds syn from one face via a 4-membered cyclic transition state',
        'An open secondary carbocation rotates freely before trapping Br⁻',
        'trans-2-Butene reacts via free radicals in the dark',
      ],
      correctIndex: 0,
      explanation: 'The cyclic bromonium ion blocks one face and prevents C–C rotation, forcing Br⁻ to attack anti (180°). Trans + Anti → Meso (TAM); Cis + Anti → Racemic (CAR).',
    },
  },

  'nrx-baeyer-oso4': {
    mechanismFamily: 'Electrophilic Addition',
    keyIntermediate: '5-Membered Cyclic Osmate / Manganate Diester',
    rateLaw: 'Rate = k [Alkene][OsO₄] (concerted [3+2] cycloaddition RDS)',
    steps: [
      {
        stepNumber: 1,
        title: 'Concerted [3+2] Syn-Cycloaddition',
        arrowPush: 'Alkene π → O=M, M=O π → other alkene C, reducing Os(VIII)→Os(VI) / Mn(VII)→Mn(V)',
        species: '5-Membered cyclic osmate / manganate ester TS',
        orbitalNote: 'Both C–O bonds form simultaneously on the EXACT same face (suprafacial syn delivery).',
        energyLevel: 86,
        isRds: true,
      },
      {
        stepNumber: 2,
        title: 'Cyclic Diester Intermediate',
        arrowPush: 'C–C bond rotation is locked inside the 5-membered O–M–O ring',
        species: 'Cyclic cis-fused M(O)₂(OR)₂ diester',
        orbitalNote: 'Relative cis/trans geometry of the alkene substituents is preserved completely.',
        energyLevel: 44,
      },
      {
        stepNumber: 3,
        title: 'Reductive / Alkaline M–O Bond Hydrolysis',
        arrowPush: 'NaHSO₃/H₂O or OH⁻ cleaves ONLY the M–O bonds (C–O bonds untouched)',
        species: 'Maleic (cis) → meso-Tartaric · Fumaric (trans) → (±)-Tartaric',
        orbitalNote: 'Because neither C–O bond breaks during hydrolysis, strict syn stereochemistry is retained (CSM / TAR).',
        energyLevel: 18,
      },
    ],
    mechanismQuiz: {
      prompt: 'During hydrolysis of the cyclic osmate ester with NaHSO₃/H₂O, which bonds break to preserve syn-dihydroxylation stereochemistry?',
      choices: [
        'Only the Os–O bonds break, leaving both newly formed C–O bonds untouched',
        'One C–O bond breaks via SN2 inversion',
        'Both C–O bonds break to form a carbocation intermediate',
        'The central C–C bond cleaves oxidatively to two aldehydes',
      ],
      correctIndex: 0,
      explanation: 'Hydrolysis cleaves solely the metal–oxygen (Os–O or Mn–O) bonds, keeping both syn C–O stereocenters completely intact.',
    },
  },

  'nrx-epoxidation-anti-diol': {
    mechanismFamily: 'Electrophilic Addition',
    keyIntermediate: 'Stereospecific Cis/Trans Epoxide (Oxirane)',
    rateLaw: 'Step 1: Rate = k [Alkene][mCPBA] (concerted butterfly TS)',
    steps: [
      {
        stepNumber: 1,
        title: 'Concerted Butterfly TS Epoxidation (Syn)',
        arrowPush: 'Alkene π → distal O of peracid; O–O breaks → internal H-bonded C=O while O lone pair closes ring',
        species: 'Spiro "Butterfly" cyclic transition state',
        orbitalNote: 'Single-step concerted syn oxygen delivery: cis-alkene → cis-epoxide; trans-alkene → trans-epoxide.',
        energyLevel: 86,
        isRds: true,
      },
      {
        stepNumber: 2,
        title: 'Epoxide Protonation (Acid) or Direct Approach (Base)',
        arrowPush: 'H₃O⁺ protonates ring O⁺–H (activating C–O cleavage) or OH⁻ aligns behind less hindered C',
        species: 'Protonated oxirane (acidic) or neutral epoxide (basic)',
        orbitalNote: 'Acidic conditions build δ⁺ at the MORE substituted carbon; basic conditions favor the LESS hindered carbon.',
        energyLevel: 50,
      },
      {
        stepNumber: 3,
        title: 'Backside SN2 Ring Opening (Net Anti-Diol)',
        arrowPush: 'H₂O / OH⁻ attacks 180° opposite the C–O ring bond → inversion at attacked carbon',
        species: 'cis-2-Butene → (±)-Racemic diol · trans-2-Butene → meso-Diol',
        orbitalNote: 'Syn epoxidation + Anti ring opening yields net Anti-1,2-dihydroxylation (CAR / TAM).',
        energyLevel: 18,
      },
    ],
    mechanismQuiz: {
      prompt: 'When an unsymmetrical epoxide (e.g. 2,2-dimethyloxirane) is opened with CH₃OH / H⁺ (acidic catalysis), where and how does CH₃OH attack?',
      choices: [
        'At the MORE substituted carbon (larger δ⁺) with strict backside SN2 inversion',
        'At the LESS substituted carbon with retention of configuration',
        'At the MORE substituted carbon with 100% retention via open carbocation',
        'Equally at both carbons with zero regioselectivity',
      ],
      correctIndex: 0,
      explanation: 'Acidic epoxide opening is a classic JEE hybrid mechanism: electronic δ⁺ directs regioselectivity to the more substituted carbon, while the bridged C–O⁺H still enforces backside inversion!',
    },
  },

  'nrx-prevost-woodward': {
    mechanismFamily: 'Electrophilic Addition',
    keyIntermediate: 'Cis-Fused Cyclic Dioxolanium (Acetoxonium) Ion via NGP',
    rateLaw: 'Multi-step iodonium → NGP dioxolanium → Dry (C-attack) vs. Wet (carbonyl-attack)',
    steps: [
      {
        stepNumber: 1,
        title: 'Cyclic Iodonium & Anti Carboxylate Opening',
        arrowPush: 'Alkene + I₂ → cyclic iodonium; RCOO⁻ attacks backside → trans-β-iodocarboxylate',
        species: 'trans-2-Iodocyclohexyl benzoate / acetate',
        orbitalNote: 'First substitution places the ester group strictly ANTI (trans) to the remaining C–I bond.',
        energyLevel: 66,
      },
      {
        stepNumber: 2,
        title: 'Ag⁺-Assisted NGP → Cis-Fused Dioxolanium Ion',
        arrowPush: 'Ag⁺ pulls I⁻ as AgI↓; carbonyl O=C attacks C–I backside (intramolecular NGP)',
        species: 'Bridged cis-fused 5-membered dioxolanium cation',
        orbitalNote: 'Key branching intermediate! Both ring C–O bonds are now locked CIS (syn) on the same face.',
        energyLevel: 88,
        isRds: true,
      },
      {
        stepNumber: 3,
        title: 'Dry Prévost (Anti) vs. Wet Woodward (Syn)',
        arrowPush: 'Dry: PhCOO⁻ attacks ring C backside (inversion → trans/anti) · Wet: H₂O attacks C=O⁺ carbon (no C–O break → cis/syn)',
        species: 'Prévost → trans-Diol · Woodward → cis-Diol',
        orbitalNote: 'Remember: W in Woodward = Water = Wet = Syn-diol (H₂O intercepts the acetal carbon, keeping both C–O bonds intact).',
        energyLevel: 18,
      },
    ],
    mechanismQuiz: {
      prompt: 'Why does adding water (Woodward conditions) flip the Prévost product from an anti-diol to a syn-diol?',
      choices: [
        'H₂O attacks the positively charged acetal carbonyl carbon of the cis-dioxolanium ion without breaking either C–O bond',
        'Water prevents cyclic iodonium ion formation completely',
        'Water precipitates AgOH and converts the reaction into OsO₄ syn-addition',
        'Water attacks the ring carbon from the front face via SNi',
      ],
      correctIndex: 0,
      explanation: 'In wet Woodward conditions, H₂O traps the cis-fused dioxolanium ion at its central C=O⁺ carbon (forming a tetrahedral ortho-ester that collapses cleanly), leaving both syn C–O bonds unbroken.',
    },
  },

  'nrx-hbo-hydroboration': {
    mechanismFamily: 'Electrophilic Addition',
    keyIntermediate: '4-Membered Cyclic TS → Trialkylborane → Hydroperoxide Ate-Complex',
    rateLaw: 'Rate = k [Alkene][BH₃] (concerted 4-center syn-addition RDS)',
    steps: [
      {
        stepNumber: 1,
        title: '4-Center Concerted Syn-Hydroboration',
        arrowPush: 'Alkene π → empty 2p orbital of B^δ⁺ while B–H^δ⁻ transfers hydride to more substituted C',
        species: '4-Membered cyclic TS [C=C ··· H–BH₂]‡ (zero carbocation!)',
        orbitalNote: 'Both sterics and polarity place B on the LESS substituted carbon and H on the MORE substituted carbon from the same face.',
        energyLevel: 88,
        isRds: true,
      },
      {
        stepNumber: 2,
        title: 'Hydroperoxide Attack on Boron',
        arrowPush: 'HOO⁻ (from H₂O₂ + NaOH) → empty p-orbital of R₃B forming tetrahedral borate complex',
        species: '[R₃B⁻–O–OH]',
        orbitalNote: 'Prepares the weak O–O bond for intramolecular 1,2-alkyl migration.',
        energyLevel: 48,
      },
      {
        stepNumber: 3,
        title: '1,2-Alkyl Shift B→O with 100% Retention',
        arrowPush: 'R group migrates with its bonding pair from B to O, expelling OH⁻ → borate ester → ROH',
        species: 'Anti-Markovnikov Syn-Alcohol (e.g., trans-2-methylcyclohexanol)',
        orbitalNote: 'Front-side 1,2-migration replaces C–B with C–OH at 100% retention, so H and OH stay strictly SYN!',
        energyLevel: 18,
      },
    ],
    mechanismQuiz: {
      prompt: 'When 1-methylcyclohexene undergoes Hydroboration–Oxidation (BH₃·THF, then H₂O₂/OH⁻), why is the product trans-2-methylcyclohexanol?',
      choices: [
        'H and OH add SYN to the same face, forcing the existing –CH₃ group to the opposite (trans) face of –OH',
        'Hydroboration is an anti-addition mechanism like bromination',
        'B→O migration proceeds with 100% Walden inversion',
        'A planar tertiary carbocation allows trans attack by OH⁻',
      ],
      correctIndex: 0,
      explanation: 'H and B add SYN to the same face (placing B on C2 and H on C1, pushing C1-Me onto the opposite face); B→O oxidation retains configuration, leaving –OH and –Me TRANS.',
    },
  },

  'nrx-omdm': {
    mechanismFamily: 'Electrophilic Addition',
    keyIntermediate: 'Cyclic Mercurinium Ion (Step 1) + Carbon Free Radical (Step 2)',
    rateLaw: 'Step 1: Rate = k [Alkene][Hg(OAc)₂] (anti-opening without C⁺ shift)',
    steps: [
      {
        stepNumber: 1,
        title: 'Bridged Cyclic Mercurinium Ion Formation',
        arrowPush: 'Alkene π → ⁺HgOAc while Hg d-electrons back-donate → 3-membered bridged ring',
        species: 'Cyclic bridged mercurinium ion (no free carbocation)',
        orbitalNote: 'Bridging suppresses hydride/methyl shifts completely even in 3,3-dimethylbut-1-ene!',
        energyLevel: 84,
        isRds: true,
      },
      {
        stepNumber: 2,
        title: 'Markovnikov Anti Nucleophilic Attack by H₂O',
        arrowPush: 'H₂O lone pair → more substituted carbon (largest δ⁺) from the ANTI face',
        species: 'trans-β-Hydroxyalkylmercury(II) acetate',
        orbitalNote: 'Step 1 (oxymercuration) is both regioselectively Markovnikov and stereospecifically ANTI.',
        energyLevel: 48,
      },
      {
        stepNumber: 3,
        title: 'Reductive Radical Demercuration (NaBH₄)',
        arrowPush: 'R–HgOAc + BH₄⁻ → R–Hg–H → homolysis → R· + Hg⁰↓ → R–H',
        species: 'Markovnikov alcohol (C–Hg stereocenter scrambled via radical)',
        orbitalNote: 'Radical cleavage erases stereospecificity at the C–Hg carbon while preserving zero rearrangement.',
        energyLevel: 18,
      },
    ],
    mechanismQuiz: {
      prompt: 'Why is 3,3-dimethylbut-1-ene converted to 3,3-dimethylbutan-2-ol (without methyl shift) by OMDM, whereas H₃O⁺ hydration rearranges it?',
      choices: [
        'Oxymercuration proceeds via a bridged cyclic mercurinium ion rather than a free carbocation',
        'NaBH₄ reverses any carbocation rearrangement in step 2',
        'Hg(OAc)₂ adds via a 4-center concerted syn-mechanism like BH₃',
        'Water attacks the terminal primary carbon in OMDM',
      ],
      correctIndex: 0,
      explanation: 'The bridged cyclic mercurinium ion prevents free carbocation formation, eliminating 1,2-methyl shifts while still placing δ⁺ on the more substituted C2 for Markovnikov attack.',
    },
  },

  'nrx-lindlar-vs-birch-alkyne': {
    mechanismFamily: 'Aromatic & Radical',
    keyIntermediate: 'Pd-Surface Adsorbed Alkyne (Lindlar) vs. Trans-Vinyl Radical Anion (Na/NH₃)',
    rateLaw: 'Heterogeneous surface syn-delivery vs. Sequential SET + NH₃ protonation',
    steps: [
      {
        stepNumber: 1,
        title: 'Lindlar Path: Poisoned Surface Adsorption',
        arrowPush: 'Alkyne π-bonds coordinate flat on quinoline-poisoned Pd/BaSO₄; H₂ dissociates on Pd',
        species: 'Surface-bound alkyne + 2 Pd–H on same face',
        orbitalNote: 'Poisoning (Pb(OAc)₂ / quinoline) lowers Pd activity so reduction stops cleanly at the alkene stage.',
        energyLevel: 68,
      },
      {
        stepNumber: 2,
        title: 'Birch Path: Single Electron Transfer → Trans Radical Anion',
        arrowPush: 'Solvated e⁻ (Na/liq. NH₃) → alkyne π* forming vinyl radical anion; R groups flip TRANS',
        species: 'trans-[R–C(·)=C(⁻)–R] (minimizes steric & lone-pair repulsion)',
        orbitalNote: 'Electrostatic and steric repulsion locks the radical anion in the trans (E) geometry before protonation (RDS).',
        energyLevel: 86,
        isRds: true,
      },
      {
        stepNumber: 3,
        title: 'Protonation & Second SET → (Z) vs. (E) Alkene',
        arrowPush: 'Lindlar delivers both H syn → (Z)-alkene; Birch protonates trans vinyl anion twice → (E)-alkene',
        species: 'Lindlar: (Z)-But-2-ene · Na/NH₃: (E)-But-2-ene',
        orbitalNote: 'Terminal alkynes (RC≡CH) fail Birch alkene reduction because Na simply deprotonates acidic ≡C–H to RC≡C⁻Na⁺!',
        energyLevel: 18,
      },
    ],
    mechanismQuiz: {
      prompt: 'In dissolving-metal reduction of an internal alkyne (Na / liq. NH₃), what intermediate locks the (E)-trans alkene geometry?',
      choices: [
        'A trans-vinyl radical anion / trans-vinyl carbanion minimizing lone-pair and steric repulsion',
        'A cyclic 3-membered sodium-bridged alkynium ion',
        'A cis-adsorbed metal surface complex',
        'A planar vinyl carbocation intermediate',
      ],
      correctIndex: 0,
      explanation: 'Single-electron transfer creates a vinyl radical anion whose filled sp² orbital and bulky R groups adopt the anti/trans geometry to minimize electrostatic and steric repulsion.',
    },
  },

  'nrx-e2-antiperiplanar': {
    mechanismFamily: 'Elimination',
    keyIntermediate: 'None (single concerted 180° anti-periplanar E2 TS)',
    rateLaw: 'Rate = k [R–X][Base] (2nd order · primary kinetic isotope effect k_H/k_D ≈ 4–7)',
    steps: [
      {
        stepNumber: 1,
        title: 'Conformational Rotation to 180° Anti-Periplanar',
        arrowPush: 'C–C bond rotates (or cyclohexane ring flips) until β-H and leaving X sit strictly 180° trans-diaxial',
        species: 'Anti-periplanar conformer (H–C–C–X dihedral = 180°)',
        orbitalNote: 'In menthyl chloride, the chair must ring-flip to put Cl axial (making i-Pr & Me axial too), slowing E2 ~200×.',
        energyLevel: 44,
      },
      {
        stepNumber: 2,
        title: 'Concerted Proton Abstraction, π-Bonding & C–X Cleavage',
        arrowPush: 'B⁻ → β-H; C–H σ-electrons flow into C=C π while pushing out X⁻ from anti C–X σ*',
        species: '[B^δ⁻···H···C═C···X^δ⁻]‡ concerted E2 TS',
        orbitalNote: 'Simultaneous C–H breaking in the RDS yields a large deuterium isotope effect (k_H/k_D ≈ 5–7).',
        energyLevel: 90,
        isRds: true,
      },
      {
        stepNumber: 3,
        title: 'Stereospecific Alkene Release',
        arrowPush: 'Substituents locked on the two carbons flatten directly into fixed E or Z positions',
        species: 'meso-2,3-Dibromobutane + I⁻ → (E)-2-Butene exclusively',
        orbitalNote: 'No bond rotation during cleavage guarantees 100% stereospecificity.',
        energyLevel: 18,
      },
    ],
    mechanismQuiz: {
      prompt: 'Why does neomenthyl chloride undergo E2 elimination ~200× faster than menthyl chloride with EtO⁻Na⁺?',
      choices: [
        'Neomenthyl chloride already has Cl axial in its lowest-energy chair with two trans-diaxial β-H atoms',
        'Menthyl chloride has no β-hydrogens anywhere on the ring',
        'Neomenthyl chloride reacts via an E1 carbocation intermediate',
        'Menthyl chloride forms a 5-membered cyclic syn-elimination TS',
      ],
      correctIndex: 0,
      explanation: 'E2 in cyclohexanes demands a 1,2-trans-diaxial arrangement of H and Cl. Menthyl chloride has all 3 groups equatorial and must climb a steep ring-flip barrier just to put Cl axial.',
    },
  },

  'nrx-cope-chugaev-ei': {
    mechanismFamily: 'Elimination',
    keyIntermediate: 'None (intramolecular 5- or 6-membered cyclic Ei TS)',
    rateLaw: 'Rate = k [Substrate] (1st order unimolecular · negative ΔS‡)',
    steps: [
      {
        stepNumber: 1,
        title: 'Conformational Eclipsing of Tethered Base & β-H',
        arrowPush: 'Amine N–O⁻ (Cope) or C=S/C=O (Chugaev/ester) eclipses a β-H at 0° dihedral',
        species: 'Syn-coplanar conformer (0° H–C–C–X alignment)',
        orbitalNote: 'Organizing the cyclic transition state produces a characteristic negative entropy of activation (ΔS‡ < 0).',
        energyLevel: 48,
      },
      {
        stepNumber: 2,
        title: 'Concerted Cyclic Syn-Elimination (Ei)',
        arrowPush: 'Internal O⁻/S=C → β-H; C–H → C=C π; C–N/C–O cleaves synchronously in a 5/6-membered ring',
        species: '5-membered (Cope) or 6-membered (Chugaev/Acetate) planar TS‡',
        orbitalNote: 'Strictly intramolecular syn-abstraction; zero free carbocation so zero skeletal rearrangements occur.',
        energyLevel: 90,
        isRds: true,
      },
      {
        stepNumber: 3,
        title: 'Less Hindered / Opposite E-Z Alkene Formation',
        arrowPush: 'Releases R₂N–OH (Cope), COS + MeSH (Chugaev), or AcOH (ester pyrolysis)',
        species: 'Hofmann (less crowded) alkene · opposite E/Z to anti-E2',
        orbitalNote: 'In diastereomeric substrates (threo vs erythro), 0° Ei gives the exact opposite geometric isomer to 180° E2.',
        energyLevel: 18,
      },
    ],
    mechanismQuiz: {
      prompt: 'Which experimental signature uniquely identifies Cope / Chugaev / Ester Pyrolysis as a concerted cyclic Ei mechanism rather than E1?',
      choices: [
        'Strict 0° syn-elimination, zero carbocation rearrangements, and negative entropy of activation (ΔS‡ < 0)',
        'Complete carbocation rearrangement with positive ΔS‡',
        'Strict 180° anti-periplanar geometry requiring strong external base',
        'Rate directly proportional to external [OH⁻]',
      ],
      correctIndex: 0,
      explanation: 'Ei pyrolysis proceeds via a rigid 5- or 6-membered cyclic TS, enforcing 0° syn-elimination, preventing rearrangements, and causing negative ΔS‡ due to conformational ordering.',
    },
  },

  'nrx-wittig-olefination': {
    mechanismFamily: 'Carbonyl & Enolate',
    keyIntermediate: '4-Membered Oxaphosphetane Ring',
    rateLaw: 'Rate = k [Aldehyde][Ph₃P=CHR′] (irreversible puckered [2+2] for unstabilized ylides)',
    steps: [
      {
        stepNumber: 1,
        title: 'Phosphorus Ylide Nucleophilic [2+2] Approach',
        arrowPush: 'Ylide carbanion (Ph₃P⁺–⁻CHR′) attacks C=O while O simultaneously binds oxophilic P⁺',
        species: 'Puckered [2+2] TS (unstabilized → cis; stabilized → trans)',
        orbitalNote: 'Unstabilized ylides react kinetically via a puckered TS placing R and R′ cis to avoid Ph₃P steric clash.',
        energyLevel: 86,
        isRds: true,
      },
      {
        stepNumber: 2,
        title: '4-Membered Oxaphosphetane Intermediate',
        arrowPush: 'Four-membered C–C–O–P ring locks cis or trans geometry of substituents',
        species: 'cis- or trans-Oxaphosphetane ring',
        orbitalNote: 'Stabilized ylides (with –COOR/–CN) form the thermodynamic trans-oxaphosphetane preferentially.',
        energyLevel: 44,
      },
      {
        stepNumber: 3,
        title: 'Syn Cycloreversion Driven by Strong P=O Bond',
        arrowPush: 'C–O bond → P=O double bond; C–P bond → C=C π-bond concertedly (syn elimination)',
        species: 'Position-locked (Z)- or (E)-Alkene + Ph₃P=O (BDE ~540 kJ/mol)',
        orbitalNote: 'Huge thermodynamic driving force of Ph₃P=O locks the C=C strictly at the original C=O position.',
        energyLevel: 14,
      },
    ],
    mechanismQuiz: {
      prompt: 'What is the primary thermodynamic driving force that pulls the Wittig oxaphosphetane collapse to completion?',
      choices: [
        'Formation of the exceptionally strong P=O bond in triphenylphosphine oxide (Ph₃P=O)',
        'Evolution of N₂ gas from the phosphorus ylide',
        'Formation of a conjugated aromatic benzene ring',
        'Precipitation of insoluble NaBr salt',
      ],
      correctIndex: 0,
      explanation: 'Syn-cycloreversion of the 4-membered oxaphosphetane is driven irreversibly by forming the ultra-strong P=O bond (~540 kJ/mol) of Ph₃P=O.',
    },
  },

  'nrx-hofmann-bromamide': {
    mechanismFamily: '1,2-Rearrangement',
    keyIntermediate: 'N-Bromoamide Anion → Concerted Isocyanate (R*–N=C=O)',
    rateLaw: 'Rate = k [RCONHBr][OH⁻] (concerted 1,2-shift + Br⁻ departure is RDS)',
    steps: [
      {
        stepNumber: 1,
        title: 'N-Bromination & Deprotonation',
        arrowPush: 'OH⁻ abstracts amide N–H; RCONH⁻ attacks Br₂ → RCONHBr; 2nd OH⁻ forms [RCON⁻–Br]',
        species: 'N-Bromoamide anion [R*–C(=O)–N⁻–Br]',
        orbitalNote: 'Requires TWO N–H protons on the amide (so 2° and 3° amides do NOT give Hofmann degradation!).',
        energyLevel: 48,
      },
      {
        stepNumber: 2,
        title: 'Concerted 1,2-Migration & Br⁻ Expulsion (RDS)',
        arrowPush: 'N⁻ lone pair forms C=N; R* migrates intramolecularly with bonding pair to N as Br⁻ leaves',
        species: 'Isocyanate intermediate (R*–N=C=O) + Br⁻',
        orbitalNote: 'Zero crossover in mixed-label experiments! Front-side 3-center orbital slide guarantees 100% RETENTION at R*.',
        energyLevel: 90,
        isRds: true,
      },
      {
        stepNumber: 3,
        title: 'Isocyanate Hydrolysis & Decarboxylation',
        arrowPush: 'OH⁻ adds to O=C=N–R* → carbamic acid (R*NHCOOH) → loses CO₂ (trapped as CO₃²⁻)',
        species: '1° Amine (R*–NH₂, 1 carbon less) + Na₂CO₃',
        orbitalNote: 'Consumes 4 equivalents of NaOH per mole of amide (2 for bromination/deprotonation + 2 to trap CO₂ as Na₂CO₃).',
        energyLevel: 18,
      },
    ],
    mechanismQuiz: {
      prompt: 'In Hofmann bromamide degradation of a mixture of Ar–CONH₂ and Ar′–¹⁵CONH₂, why are ZERO crossover products observed?',
      choices: [
        'The migrating group R* shifts strictly intramolecularly to N in a concerted transition state without detaching',
        'The reaction goes through free radicals that recombine only with identical aryl rings',
        'Isocyanate formation is reversible and scrambles isotopes back',
        'Only one of the two amides reacts with NaOBr',
      ],
      correctIndex: 0,
      explanation: 'Zero crossover proves the 1,2-shift from carbonyl C to electron-deficient N is strictly intramolecular, which also explains why chiral migrating groups retain 100% configuration.',
    },
  },

  'nrx-curtius-schmidt-lossen': {
    mechanismFamily: '1,2-Rearrangement',
    keyIntermediate: 'Acyl Azide → Concerted Isocyanate (R*–N=C=O) + N₂↑',
    rateLaw: 'Rate = k [R*CON₃] (1st-order thermal N₂ loss + synchronous 1,2-shift)',
    steps: [
      {
        stepNumber: 1,
        title: 'Acyl Azide Generation (or Protonated Azide in Schmidt)',
        arrowPush: 'R*COCl + NaN₃ → R*–C(=O)–N⁻–N⁺≡N (Curtius) or R*COOH + HN₃/H⁺ (Schmidt)',
        species: 'Acyl azide (R*–CON₃)',
        orbitalNote: 'Ready to expel extraordinarily stable molecular nitrogen (N≡N, BDE 945 kJ/mol).',
        energyLevel: 44,
      },
      {
        stepNumber: 2,
        title: 'Concerted N₂↑ Loss & 1,2-Shift to Isocyanate (RDS)',
        arrowPush: 'R* migrates with its C–C bonding electrons to N synchronously as N₂↑ departs',
        species: 'Isocyanate (R*–N=C=O) + N₂↑',
        orbitalNote: 'Avoids a free triplet nitrene; front-side orbital transfer delivers 100% stereochemical RETENTION.',
        energyLevel: 88,
        isRds: true,
      },
      {
        stepNumber: 3,
        title: 'Nucleophilic Trapping (H₂O vs. EtOH)',
        arrowPush: 'H₂O → R*NHCOOH → R*NH₂ + CO₂↑  |  EtOH → Carbamate / Urethane (R*NHCO₂Et)',
        species: '1° Amine (in H₂O) or Carbamate (in ROH)',
        orbitalNote: 'Classic JEE twist: running Curtius in alcohol stops cleanly at the urethane (carbamate) ester!',
        energyLevel: 16,
      },
    ],
    mechanismQuiz: {
      prompt: 'What product is isolated if (R)-2-methylbutanoyl azide is heated in anhydrous ethanol (Curtius rearrangement) without aqueous workup?',
      choices: [
        'Ethyl (R)-sec-butylcarbamate (a urethane) with 100% retention of configuration',
        '(S)-Butan-2-amine with Walden inversion',
        'Ethyl (R)-2-methylbutanoate without loss of carbon',
        'Racemic 2-ethoxybutane via carbocation intermediate',
      ],
      correctIndex: 0,
      explanation: 'Thermal N₂ loss + 1,2-shift produces the isocyanate (R)-R*–N=C=O with 100% retention; anhydrous ethanol traps the isocyanate directly as a carbamate (urethane).',
    },
  },

  'nrx-baeyer-villiger': {
    mechanismFamily: '1,2-Rearrangement',
    keyIntermediate: 'Tetrahedral Criegee Peroxyester Intermediate',
    rateLaw: 'Rate = k [Ketone][Peracid] (concerted 1,2-shift + O–O cleavage is RDS)',
    steps: [
      {
        stepNumber: 1,
        title: 'Nucleophilic Addition of Peracid → Criegee Adduct',
        arrowPush: 'Peracid distal O–H attacks protonated C=O of ketone → tetrahedral peroxy adduct',
        species: 'Criegee tetrahedral intermediate [R¹R²C(OH)–O–O–C(=O)Ar]',
        orbitalNote: 'Reversible addition step; acid catalysis accelerates C=O activation.',
        energyLevel: 54,
      },
      {
        stepNumber: 2,
        title: 'Anti-Periplanar 1,2-Migration to O (RDS)',
        arrowPush: '–OH reforms C=O; more electron-rich group (H > 3° > 2°/Ph > 1° > Me) migrates to O as ArCOO⁻ departs',
        species: 'Migratory TS [δ⁺ on migrating group ··· O ··· O–COAr]‡',
        orbitalNote: 'Migrating group bears partial positive charge (δ⁺), so EDG (p-OMe-Ph) migrates faster than EWG (p-NO₂-Ph); 100% RETENTION!',
        energyLevel: 90,
        isRds: true,
      },
      {
        stepNumber: 3,
        title: 'Proton Transfer → Ester / Lactone Release',
        arrowPush: 'Deprotonation of protonated ester carbonyl by ArCOO⁻',
        species: 'Ester (R_better–O–C(=O)–R_other) + ArCOOH',
        orbitalNote: 'Cyclic ketones expand cleanly by one oxygen atom into lactones (e.g., cyclohexanone → ε-caprolactone).',
        energyLevel: 16,
      },
    ],
    mechanismQuiz: {
      prompt: 'In Baeyer–Villiger oxidation of p-methoxyacetophenone (p-MeO–C₆H₄–CO–CH₃) with mCPBA, which group migrates to oxygen and why?',
      choices: [
        'The p-methoxyphenyl ring migrates because the migrating group builds δ⁺ in the RDS transition state',
        'The methyl group migrates because it is sterically smallest',
        'Neither migrates; mCPBA epoxidizes the benzene ring',
        'Both migrate equally giving a 1:1 mixture of esters',
      ],
      correctIndex: 0,
      explanation: 'In the Criegee collapse (RDS), the migrating group develops partial positive charge (δ⁺). Electron-donating p-MeO–Ph stabilizes δ⁺ far better than –CH₃, yielding p-methoxyphenyl acetate.',
    },
  },

  'nrx-beckmann-rearrangement': {
    mechanismFamily: '1,2-Rearrangement',
    keyIntermediate: 'Linear Nitrilium Cation [R²–C≡N⁺–R¹]',
    rateLaw: 'Rate = k [Oxime][H⁺] (concerted anti-migration + N–O cleavage is RDS)',
    steps: [
      {
        stepNumber: 1,
        title: 'Activation of Oxime –OH Leaving Group',
        arrowPush: 'H₂SO₄ / PCl₅ / TsCl converts poor –OH into –OH₂⁺ / –OTs',
        species: 'R¹R²C=N–OH₂⁺ (fixed E/Z geometry)',
        orbitalNote: 'No C=N bond rotation yet, locking one substituent strictly ANTI (180°) to the leaving group.',
        energyLevel: 48,
      },
      {
        stepNumber: 2,
        title: 'Strict Anti-1,2-Migration → Nitrilium Ion (RDS)',
        arrowPush: 'ONLY the group 180° ANTI to –OH₂⁺ migrates into N–O σ* while H₂O departs',
        species: 'Resonance-stabilized nitrilium ion [R²–C≡N⁺–R¹_anti]',
        orbitalNote: 'Stereoelectronic alignment overrides electronic aptitude! Chiral migrating R¹ retains 100% configuration.',
        energyLevel: 90,
        isRds: true,
      },
      {
        stepNumber: 3,
        title: 'Nitrilium Hydration & Imidic Acid Tautomerism',
        arrowPush: 'H₂O attacks nitrilium carbon → imidic acid [R²–C(OH)=N–R¹] → tautomerizes to amide',
        species: 'Substituted Amide (R²–CO–NH–R¹_anti)',
        orbitalNote: 'Classic industrial JEE example: Cyclohexanone oxime + H₂SO₄ → ε-Caprolactam (monomer of Nylon-6).',
        energyLevel: 18,
      },
    ],
    mechanismQuiz: {
      prompt: 'In Beckmann rearrangement of (Z)-acetophenone oxime (where –CH₃ is ANTI to –OH and –Ph is SYN to –OH), what is the major amide product (assuming no prior oxime isomerization)?',
      choices: [
        'N-Methylbenzamide (–CH₃ migrates because it is ANTI to –OH)',
        'Acetanilide / N-Phenylacetamide (–Ph always migrates due to higher electron density)',
        'Benzoic acid + methylamine',
        'Equal 50:50 mixture of both amides',
      ],
      correctIndex: 0,
      explanation: 'Beckmann rearrangement is strictly controlled by geometry (the substituent 180° anti to –OH migrates into the N–O σ* orbital), NOT electronic migratory aptitude!',
    },
  },

  'nrx-pinacol-pinacolone': {
    mechanismFamily: '1,2-Rearrangement',
    keyIntermediate: 'Most Stable Carbocation → Protonated Ketone (Oxonium Ion)',
    rateLaw: 'Protonation → C⁺ formation → Anti-periplanar 1,2-shift (Acyclic: Ar > H > R)',
    steps: [
      {
        stepNumber: 1,
        title: 'Selective Protonation & Loss of H₂O',
        arrowPush: 'H⁺ protonates the –OH that generates the MORE stable carbocation (3°/benzylic > 2° > 1°)',
        species: 'β-Hydroxy carbocation [R¹R²C(OH)–C⁺R³R⁴]',
        orbitalNote: 'Choice of which –OH leaves is ALWAYS governed by carbocation stability!',
        energyLevel: 86,
        isRds: true,
      },
      {
        stepNumber: 2,
        title: 'Anti-Periplanar 1,2-Shift (Ring Contraction vs. Shift)',
        arrowPush: 'O lone pair pushes down to form C=O⁺H while the group ANTI (180°) shifts to C⁺',
        species: 'Protonated pinacolone (oxonium ion, every atom has full octet!)',
        orbitalNote: 'In rigid cyclic diols, stereoelectronic anti alignment decides ring contraction (cis) vs. methyl shift (trans).',
        energyLevel: 68,
      },
      {
        stepNumber: 3,
        title: 'Deprotonation to Ketone / Spiro-Ketone',
        arrowPush: 'H₂O removes proton from C=O⁺H → neutral carbonyl product',
        species: 'Ketone / Ring-contracted acylcyclopentane',
        orbitalNote: 'Huge driving force: replacing an open 6e⁻ carbocation with an 8e⁻ resonance-stabilized protonated carbonyl.',
        energyLevel: 18,
      },
    ],
    mechanismQuiz: {
      prompt: 'When cis-1,2-dimethylcyclohexane-1,2-diol is treated with conc. H₂SO₄, why does it undergo ring contraction to 1-acetyl-1-methylcyclopentane instead of a methyl shift?',
      choices: [
        'A ring C–C bond sits strictly anti-periplanar (180°) to the departing axial –OH₂⁺ group, whereas the adjacent –CH₃ is gauche',
        'A methyl group can never migrate in pinacol rearrangements',
        'Ring contraction always has lower ring strain than a 6-membered ring',
        'The cis-diol loses both –OH groups simultaneously to form a diene',
      ],
      correctIndex: 0,
      explanation: 'In the rigid cis-diol chair, the axial –OH₂⁺ is 180° anti to a ring C–C bond (not to the adjacent methyl), forcing concerted ring contraction.',
    },
  },

  'nrx-diels-alder': {
    mechanismFamily: 'Pericyclic & Carbene',
    keyIntermediate: 'None (single concerted 6π aromatic pericyclic TS)',
    rateLaw: 'Rate = k [s-cis Diene][Dienophile] (2nd order · zero ionic intermediate)',
    steps: [
      {
        stepNumber: 1,
        title: 's-trans → s-cis Diene Conformational Lock',
        arrowPush: 'Single C2–C3 bond rotates to s-cis so C1 and C4 are within bonding distance',
        species: 's-cis Conjugated diene + EWG-activated dienophile',
        orbitalNote: 'Locked s-cis dienes (cyclopentadiene, furan) react explosively fast; locked s-trans dienes do NOT react at all.',
        energyLevel: 38,
      },
      {
        stepNumber: 2,
        title: 'Concerted [4πs + 2πs] Endo Transition State (RDS)',
        arrowPush: '3 π-bonds shift cyclically in 1 step → 2 new σ-bonds + 1 new C2=C3 π-bond (HOMO_diene → LUMO_dienophile)',
        species: '6-Electron aromatic boat-like ENDO TS‡',
        orbitalNote: 'Secondary π-orbital overlap between diene C2–C3 and the dienophile EWG lowers the kinetic ENDO barrier.',
        energyLevel: 88,
        isRds: true,
      },
      {
        stepNumber: 3,
        title: 'Stereospecific Cyclohexene Adduct',
        arrowPush: 'Suprafacial syn addition preserves cis/trans stereochemistry of both partners',
        species: 'cis-Endo Cyclohexene (kinetic major; Exo thermodynamic at high Δ)',
        orbitalNote: 'EDG on diene + EWG on dienophile minimizes HOMO–LUMO energy gap for fastest reaction.',
        energyLevel: 14,
      },
    ],
    mechanismQuiz: {
      prompt: 'Why is the ENDO adduct kinetically favored over the less sterically crowded EXO adduct in cyclopentadiene + maleic anhydride?',
      choices: [
        'Secondary π-orbital overlap between the diene C2–C3 lobes and the dienophile carbonyl π* stabilizes the Endo TS',
        'The Endo adduct has lower steric strain than the Exo adduct',
        'The reaction proceeds through a planar carbocation that prefers Endo attack',
        'Maleic anhydride reacts only from an s-trans conformation',
      ],
      correctIndex: 0,
      explanation: 'Constructive secondary orbital interaction between the diene interior lobes and the electron-withdrawing C=O π-system lowers the Endo TS activation energy (kinetic control).',
    },
  },

  'nrx-simmons-smith': {
    mechanismFamily: 'Pericyclic & Carbene',
    keyIntermediate: 'Zinc Carbenoid (I–Zn–CH₂–I) or Singlet :CCl₂',
    rateLaw: 'Rate = k [Alkene][IZnCH₂I] (concerted butterfly cheletropic TS)',
    steps: [
      {
        stepNumber: 1,
        title: 'Singlet Carbenoid / Carbene Generation',
        arrowPush: 'CH₂I₂ + Zn(Cu) → I–Zn–CH₂–I (or CHCl₃ + OH⁻ → α-elimination → singlet :CCl₂)',
        species: 'Electrophilic singlet carbenoid (filled sp² + empty p-orbital)',
        orbitalNote: 'Unlike free CH₂:, the Zn carbenoid never inserts randomly into C–H bonds and delivers clean stereospecificity.',
        energyLevel: 46,
      },
      {
        stepNumber: 2,
        title: 'Concerted Cheletropic Syn Cyclopropanation (RDS)',
        arrowPush: 'Alkene π → empty C–I σ* / p-orbital while C–Zn / carbene lone pair donates back to alkene π*',
        species: '3-Center butterfly cyclopropanation TS‡',
        orbitalNote: 'Both new C–C bonds form simultaneously on one face; zero bond rotation occurs!',
        energyLevel: 86,
        isRds: true,
      },
      {
        stepNumber: 3,
        title: 'Stereospecific Cyclopropane Release',
        arrowPush: 'ZnI₂ departs, leaving intact cis- or trans-1,2-disubstituted cyclopropane',
        species: 'cis-Alkene → cis-Cyclopropane · trans-Alkene → trans-Cyclopropane',
        orbitalNote: 'Contrast with TRIPLET diradical carbenes, which react stepwise via a rotating 1,3-diradical (non-stereospecific).',
        energyLevel: 16,
      },
    ],
    mechanismQuiz: {
      prompt: 'How does the stereochemical outcome of adding a SINGLET carbene (:CCl₂) to cis-2-butene differ from adding a TRIPLET carbene?',
      choices: [
        'Singlet adds concertedly (100% cis-cyclopropane); Triplet adds stepwise via a 1,3-diradical (cis + trans mix)',
        'Triplet gives 100% cis-cyclopropane; Singlet gives a racemic trans mixture',
        'Both singlet and triplet carbenes give exclusively trans-cyclopropanes',
        'Singlet carbenes cannot react with alkenes without UV light',
      ],
      correctIndex: 0,
      explanation: 'Singlet carbenes have spin-paired electrons allowing concerted single-step syn addition (strict retention of E/Z). Triplet carbenes have parallel spins requiring stepwise diradical bond rotation before spin-inversion.',
    },
  },

  'nrx-aldol-condensation': {
    mechanismFamily: 'Carbonyl & Enolate',
    keyIntermediate: 'Resonance-Stabilized Enolate Ion & β-Hydroxy Enolate (E1cb)',
    rateLaw: 'Addition: Rate = k [RCHO][OH⁻] (or k[RCHO]²[OH⁻]); Dehydration: E1cb',
    steps: [
      {
        stepNumber: 1,
        title: 'Reversible α-Deprotonation → Enolate Ion',
        arrowPush: 'OH⁻ abstracts acidic α-H → resonance-stabilized enolate [CH₂=CH–O⁻ ↔ ⁻CH₂–CH=O]',
        species: 'Planar conjugated enolate nucleophile',
        orbitalNote: 'Requires at least one α-hydrogen; negative charge is delocalized onto electronegative carbonyl O.',
        energyLevel: 54,
      },
      {
        stepNumber: 2,
        title: 'Nucleophilic Attack on 2nd Carbonyl (C–C Bond Formation)',
        arrowPush: 'Enolate α-carbon → electrophilic C=O of 2nd aldehyde → alkoxide → protonates to β-hydroxy aldehyde',
        species: 'β-Hydroxy aldehyde (Aldol) intermediate',
        orbitalNote: 'C–C bond-forming addition is reversible; heating drives dehydration forward.',
        energyLevel: 76,
      },
      {
        stepNumber: 3,
        title: 'E1cb Stereoselective Dehydration (RDS on Heating)',
        arrowPush: 'OH⁻ removes α-H from aldol → conjugated enolate carbanion → expels OH⁻ in trans geometry',
        species: 'Thermodynamic (E)-α,β-Unsaturated Carbonyl (e.g., Crotonaldehyde)',
        orbitalNote: 'Classic E1cb: even poor leaving group –OH leaves smoothly because product gains π-conjugation and adopts trans (E) alignment.',
        energyLevel: 88,
        isRds: true,
      },
    ],
    mechanismQuiz: {
      prompt: 'By which elimination mechanism does base-catalyzed dehydration of a β-hydroxy aldehyde (aldol) proceed upon heating?',
      choices: [
        'E1cb (conjugate-base enolate forms first, then expels OH⁻ to give the conjugated E-enone)',
        'E1 via a β-carbocation next to the electron-withdrawing C=O group',
        'Concerted thermal 4-membered Ei syn-elimination',
        'Free-radical H-abstraction chain elimination',
      ],
      correctIndex: 0,
      explanation: 'Base deprotonates the acidic α-H first to form a resonance-stabilized conjugate base (enolate), which then expels OH⁻ in the RDS — the textbook E1cb mechanism!',
    },
  },

  'nrx-perkin-knoevenagel': {
    mechanismFamily: 'Carbonyl & Enolate',
    keyIntermediate: 'Anhydride / Active-Methylene Carbanion & Mixed-Anhydride Acyl Transfer',
    rateLaw: 'Rate = k [ArCHO][(RCH₂CO)₂O][RCH₂COO⁻]',
    steps: [
      {
        stepNumber: 1,
        title: 'Anhydride α-Enolate Formation',
        arrowPush: 'CH₃COO⁻ base abstracts α-H from (CH₃CO)₂O → resonance-stabilized anhydride enolate',
        species: '[⁻CH₂–C(=O)–O–C(=O)–CH₃]',
        orbitalNote: 'The α-carbon in the final cinnamic acid comes from the ANHYDRIDE, not the sodium salt!',
        energyLevel: 54,
      },
      {
        stepNumber: 2,
        title: 'Nucleophilic Addition to Aromatic Aldehyde (RDS)',
        arrowPush: 'Anhydride enolate attacks Ph–CHO carbonyl → alkoxide triggers intramolecular acyl shift',
        species: 'β-Acetoxy mixed-anhydride carboxylate intermediate',
        orbitalNote: 'Aromatic aldehyde lacks α-H, preventing self-aldol side reactions.',
        energyLevel: 88,
        isRds: true,
      },
      {
        stepNumber: 3,
        title: 'Stereoselective Trans Elimination → (E)-Cinnamic Acid',
        arrowPush: 'Base abstracts remaining α-H; –OAc leaves with Ph and –COOH strictly TRANS; H₃O⁺ workup',
        species: '(E)-trans-Cinnamic acid (conjugated with phenyl ring)',
        orbitalNote: 'Extensive π-conjugation + Ph/COOH steric repulsion makes (E)-trans virtually 100% selective.',
        energyLevel: 18,
      },
    ],
    mechanismQuiz: {
      prompt: 'In the Perkin reaction of benzaldehyde with propanoic anhydride (CH₃CH₂CO)₂O and sodium acetate (CH₃COONa), which acid is the major product?',
      choices: [
        'α-Methylcinnamic acid (the α-carbon comes from propanoic anhydride, not the acetate salt)',
        'Unsubstituted cinnamic acid (the α-carbon comes from sodium acetate)',
        'Benzoic acid via Cannizzaro disproportionation',
        '3-Phenylpropanoic acid via reduction',
      ],
      correctIndex: 0,
      explanation: 'In Perkin condensation, the carboxylate salt primarily acts as a base to enolize the more acidic anhydride; therefore the anhydride supplies the α-carbon.',
    },
  },

  'nrx-cram-felkin-anh': {
    mechanismFamily: 'Carbonyl & Enolate',
    keyIntermediate: 'Diastereomeric Felkin–Anh Bürgi–Dunitz (107°) Addition TS',
    rateLaw: 'Curtin–Hammett kinetic control (ratio set by ΔΔG‡ of Re vs. Si face TS)',
    steps: [
      {
        stepNumber: 1,
        title: 'Felkin–Anh Perpendicular Conformation Alignment',
        arrowPush: 'Rotate α-chiral center so Large (L) group sits perpendicular (90°) to C=O, minimizing σ*–π* clash',
        species: 'Felkin–Anh reactive conformer (L ⊥ C=O; S & M flanking)',
        orbitalNote: 'Placing the largest (or most electronegative) group perpendicular maximizes hyperconjugative stabilization of the incoming Nu⁻.',
        energyLevel: 44,
      },
      {
        stepNumber: 2,
        title: 'Bürgi–Dunitz (107°) Attack Past Small Group (RDS)',
        arrowPush: 'Nu⁻ (RMgBr / H⁻) approaches C=O π* at 107° past the Small (S = H) substituent',
        species: 'Lower-energy diastereomeric TS‡ (Re vs. Si face unequally favored)',
        orbitalNote: 'Attacking from the opposite face forces Nu⁻ past the Medium (M) group, raising ΔG‡.',
        energyLevel: 86,
        isRds: true,
      },
      {
        stepNumber: 3,
        title: 'Protonation → Major Cram/Felkin Diastereomer',
        arrowPush: 'Workup protonates alkoxide → unequal pair of erythro/threo diastereomers',
        species: 'Major Cram/Felkin alcohol + Minor anti-Cram diastereomer',
        orbitalNote: 'Warning: α-OH or α-OMe groups with Mg²⁺/Zn²⁺ form a 5-membered chelate, flipping selectivity to Anti-Cram!',
        energyLevel: 18,
      },
    ],
    mechanismQuiz: {
      prompt: 'When an α-chiral aldehyde has an α-methoxy (–OCH₃) substituent and reacts with MeMgBr, why does the product flip to the ANTI-Cram diastereomer?',
      choices: [
        'Mg²⁺ chelates both C=O and –OCH₃ into a rigid 5-membered ring, exposing the opposite face past the smallest group',
        'MeMgBr inverts the pre-existing α-stereocenter via SN2',
        'Methoxy eliminates to form an α,β-unsaturated aldehyde first',
        'Chelation forces a planar carbocation intermediate',
      ],
      correctIndex: 0,
      explanation: 'Bidentate chelation of Mg²⁺ locks C=O and α-OMe syn in a 5-membered cyclic chelate, reversing the steric trajectory to give the chelation-controlled (anti-Cram) diastereomer.',
    },
  },

  'nrx-cyclohexanone-hydride': {
    mechanismFamily: 'Carbonyl & Enolate',
    keyIntermediate: 'Conformationally Locked Chair Transition State (Axial vs. Equatorial Attack)',
    rateLaw: 'Kinetic diastereoselectivity: Torsional strain (small H⁻) vs. 1,3-Diaxial clash (bulky H⁻)',
    steps: [
      {
        stepNumber: 1,
        title: '4-tert-Butyl Conformational Anchor',
        arrowPush: '4-tert-Butyl group (A-value ≈ 20 kJ/mol) locks the cyclohexanone strictly in one chair',
        species: 'Locked 4-t-Bu-cyclohexanone (equatorial t-Bu)',
        orbitalNote: 'Eliminates ring-flip ambiguity so axial and equatorial faces of C1=O are permanently distinct.',
        energyLevel: 34,
      },
      {
        stepNumber: 2,
        title: 'Trajectory Divergence: Small (Axial) vs. Bulky (Equatorial)',
        arrowPush: 'NaBH₄ enters AXIALLY (low torsional strain with C2/C6 H); L-Selectride enters EQUATORIALLY (avoids C3/C5 1,3-diaxial clash)',
        species: 'Axial-attack TS (small H⁻) vs. Equatorial-attack TS (bulky H⁻)',
        orbitalNote: 'Classic JEE conceptual trap: axial attack pushes the newly formed C–O bond into the EQUATORIAL position!',
        energyLevel: 86,
        isRds: true,
      },
      {
        stepNumber: 3,
        title: 'Diastereoselective Alcohol Workup',
        arrowPush: 'Protonation gives trans-alcohol (eq-OH, ~85% with NaBH₄) or cis-alcohol (ax-OH, >95% with L-Selectride)',
        species: 'Small H⁻ → trans (eq-OH) · Bulky H⁻ → cis (ax-OH)',
        orbitalNote: 'Demonstrates torsional vs. steric control in cyclic carbonyl reductions.',
        energyLevel: 18,
      },
    ],
    mechanismQuiz: {
      prompt: 'When 4-tert-butylcyclohexanone is reduced with NaBH₄, from which direction does the hydride (H⁻) attack, and where does the resulting –OH group end up?',
      choices: [
        'H⁻ attacks AXIALLY (avoiding C2/C6 torsional clash), placing –OH EQUATORIALLY (trans major)',
        'H⁻ attacks EQUATORIALLY, placing –OH EQUATORIALLY',
        'H⁻ attacks AXIALLY, placing –OH AXIALLY (cis major)',
        'H⁻ attacks equally from both faces giving a 50:50 cis/trans mix',
      ],
      correctIndex: 0,
      explanation: 'Small hydride (NaBH₄/LiAlH₄) prefers axial approach to minimize torsional eclipsing with C2/C6 axial hydrogens, pushing the C–O bond into the stable equatorial (trans) position.',
    },
  },

  'nrx-favorskii': {
    mechanismFamily: '1,2-Rearrangement',
    keyIntermediate: 'Symmetrical Bicyclic Cyclopropanone Intermediate',
    rateLaw: 'Rate = k [α-Haloketone][RO⁻] (intramolecular enolate SN2 closure is RDS)',
    steps: [
      {
        stepNumber: 1,
        title: 'α′-Deprotonation Opposite the Halogen',
        arrowPush: 'MeO⁻ removes α′-H (at C6 of 2-chlorocyclohexanone) → resonance-stabilized enolate',
        species: 'α′-Enolate of 2-chlorocyclohexanone',
        orbitalNote: 'Requires an α′-hydrogen on the carbon across from the α-halogen for the classical cyclopropanone pathway.',
        energyLevel: 54,
      },
      {
        stepNumber: 2,
        title: 'Intramolecular Backside SN2 → Cyclopropanone (RDS)',
        arrowPush: 'Enolate C6 attacks C2 backside (Walden inversion), expelling Cl⁻ → fused 3-membered cyclopropanone',
        species: 'Symmetrical bicyclo[3.1.0]hexan-6-one (cyclopropanone)',
        orbitalNote: 'Because C1 and C2 become chemically equivalent in the symmetrical cyclopropanone, ¹⁴C labels scramble 50:50!',
        energyLevel: 90,
        isRds: true,
      },
      {
        stepNumber: 3,
        title: 'Nucleophilic Ring Opening Toward Stable Carbanion',
        arrowPush: 'MeO⁻ attacks cyclopropanone C=O; ring opens cleaving C–C bond to form the MORE stable carbanion → protonates',
        species: 'Methyl cyclopentanecarboxylate (6-ring → 5-ring contraction)',
        orbitalNote: 'In unsymmetrical α-haloketones, cleavage ALWAYS favors the more stable carbanion (benzylic > 1° > 2° > 3°).',
        energyLevel: 18,
      },
    ],
    mechanismQuiz: {
      prompt: 'In Favorskii rearrangement of [2-¹⁴C]-2-chlorocyclohexanone with NaOMe/MeOH, why is the ¹⁴C isotope found equally distributed (50:50) at two positions in the cyclopentanecarboxylate product?',
      choices: [
        'Reaction passes through a symmetrical cyclopropanone intermediate where C2 and C6 become identical',
        'Methoxide swaps the carbonyl and α-carbon directly via carbocation shift',
        'Cl⁻ migrates reversibly around the entire 6-membered ring before reaction',
        'The product undergoes rapid ring-chain tautomerism in methanol',
      ],
      correctIndex: 0,
      explanation: 'Intramolecular backside displacement forms a symmetrical bicyclic cyclopropanone whose two bridgehead carbons are indistinguishable upon ring opening by MeO⁻.',
    },
  },

  'nrx-radical-chlorination-chiral': {
    mechanismFamily: 'Aromatic & Radical',
    keyIntermediate: 'Planar sp² (or Rapidly Inverting) Carbon Free Radical',
    rateLaw: 'Chain Propagation: H-abstraction (RDS) → Cl₂ trapping',
    steps: [
      {
        stepNumber: 1,
        title: 'Photochemical Initiation (Cl–Cl Homolysis)',
        arrowPush: 'Cl–Cl + hν → 2 Cl· radicals (fishhook single-electron arrows)',
        species: 'Electrophilic chlorine radical (Cl·)',
        orbitalNote: 'Br· is far more selective (3° >> 2° >> 1°) because H-abstraction by Br· is endothermic (late TS, Hammond postulate).',
        energyLevel: 64,
      },
      {
        stepNumber: 2,
        title: 'H-Abstraction → Planar Carbon Radical (RDS)',
        arrowPush: 'Cl· abstracts C–H atom → HCl + planar sp² carbon radical (unpaired e⁻ in 2p orbital)',
        species: 'Planar R¹R²R³C· radical',
        orbitalNote: 'Destroys existing chirality if abstraction occurs at the chiral center; leaves neighboring chiral center untouched.',
        energyLevel: 88,
        isRds: true,
      },
      {
        stepNumber: 3,
        title: 'Dual-Face Cl₂ Trapping → Racemate vs. Unequal Diastereomers',
        arrowPush: 'Planar radical traps Cl₂ from top or bottom lobe + regenerates Cl· chain carrier',
        species: 'At chiral C: (±)-Racemate · Next to chiral C: Unequal meso + active diastereomers',
        orbitalNote: 'Fractional distillation separates diastereomers into different fractions, while (±) enantiomers co-distill as ONE fraction!',
        energyLevel: 18,
      },
    ],
    mechanismQuiz: {
      prompt: 'Monochlorination (Cl₂/hν) of optically pure (S)-2-chlorobutane at C3 yields (2S,3R)-meso and (2S,3S)-active dichlorobutanes. What is their relative ratio and separability by fractional distillation?',
      choices: [
        'Unequal ratio (diastereotopic faces) and SEPARABLE into 2 fractions by fractional distillation',
        'Exact 50:50 ratio and inseparable by fractional distillation',
        '100% meso-2,3-dichlorobutane exclusively',
        'Optically inactive racemic mixture of (2R,3R) and (2S,3S)',
      ],
      correctIndex: 0,
      explanation: 'The intact (S)-C2 stereocenter makes the two faces of the C3 radical diastereotopic (unequal energies), producing unequal amounts of two diastereomers with different boiling points (separable!).',
    },
  },

  'nrx-birch-aromatic': {
    mechanismFamily: 'Aromatic & Radical',
    keyIntermediate: 'Aromatic Radical Anion → Cyclohexadienyl Carbanion',
    rateLaw: 'Sequential SET (Na/NH₃) + kinetic protonation by EtOH (central C of pentadienyl anion)',
    steps: [
      {
        stepNumber: 1,
        title: 'Single Electron Transfer → Aromatic Radical Anion (RDS)',
        arrowPush: 'Solvated e⁻ enters benzene LUMO π* → radical anion (e⁻ avoids EDG, concentrates at ipso/para of EWG)',
        species: '[Ar]·⁻ radical anion (EDG vs. EWG electronic polarization)',
        orbitalNote: 'EDG (+I/+M) destabilizes negative charge at ipso/para → pushes density to ortho/meta. EWG stabilizes ipso/para.',
        energyLevel: 88,
        isRds: true,
      },
      {
        stepNumber: 2,
        title: 'First Protonation by EtOH & Second SET',
        arrowPush: 'EtOH protonates highest-density carbon (meta/ortho for EDG; para/ipso for EWG); 2nd e⁻ → pentadienyl anion',
        species: 'Conjugated cyclohexadienyl (pentadienyl) carbanion',
        orbitalNote: 'In the conjugated 5-carbon pentadienyl anion, the CENTRAL carbon has the highest HOMO coefficient!',
        energyLevel: 58,
      },
      {
        stepNumber: 3,
        title: 'Kinetic Central-Carbon Protonation → 1,4-Diene',
        arrowPush: 'EtOH protonates the central carbon of the pentadienyl anion → unconjugated 1,4-cyclohexadiene',
        species: 'EDG stays on C=C · EWG ends up on reduced sp³ carbon',
        orbitalNote: 'Always stops at the non-conjugated 1,4-cyclohexadiene because isolated C=C bonds are too high in LUMO energy to accept another e⁻.',
        energyLevel: 20,
      },
    ],
    mechanismQuiz: {
      prompt: 'Why does Birch reduction of benzene/anisole yield the UNCONJUGATED 1,4-cyclohexadiene rather than the thermodynamically more stable conjugated 1,3-cyclohexadiene?',
      choices: [
        'Kinetic protonation of the pentadienyl anion occurs fastest at its central carbon, which carries the highest electron density',
        '1,4-Cyclohexadiene is thermodynamically more stable than 1,3-cyclohexadiene',
        '1,3-Cyclohexadiene cannot exist due to angle strain',
        'Ethanol deprotonates 1,3-cyclohexadiene back to benzene',
      ],
      correctIndex: 0,
      explanation: 'In the 5-carbon cyclohexadienyl anion, MO theory places maximum negative charge density at the central (C3) carbon, making kinetic protonation to the 1,4-diene overwhelmingly faster.',
    },
  },

  'nrx-cannizzaro-hydride': {
    mechanismFamily: 'Carbonyl & Enolate',
    keyIntermediate: 'Tetrahedral Alkoxide Adduct / Dianion (Hydride Donor)',
    rateLaw: 'Rate = k [RCHO]²[OH⁻] (3rd order overall; direct H⁻ transfer is RDS)',
    steps: [
      {
        stepNumber: 1,
        title: 'Nucleophilic Addition of OH⁻ to Electrophilic C=O',
        arrowPush: 'OH⁻ attacks aldehyde carbonyl (in crossed Cannizzaro, attacks less hindered HCHO first)',
        species: 'Tetrahedral gem-diol monoanion [R–CH(OH)–O⁻]',
        orbitalNote: 'At very high [OH⁻], a 2nd deprotonation gives dianion [R–CH(O⁻)₂], making hydride donation even faster (4th-order term).',
        energyLevel: 48,
      },
      {
        stepNumber: 2,
        title: 'Direct Intermolecular Hydride (H⁻) Transfer (RDS)',
        arrowPush: 'O⁻ reforms C=O while pushing H⁻ directly to the C=O carbon of the 2nd aldehyde molecule',
        species: '[R–C(=O)···H···CH(O⁻)–R′]‡ hydride-bridge TS',
        orbitalNote: 'H⁻ transfers directly from carbon to carbon without ever entering the solvent (ZERO C–D incorporation in D₂O!).',
        energyLevel: 90,
        isRds: true,
      },
      {
        stepNumber: 3,
        title: 'Rapid Acid–Base Proton Exchange',
        arrowPush: 'Strongly basic alkoxide R′–CH₂O⁻ strips proton from carboxylic acid R–COOH',
        species: 'Carboxylate Salt (R–COO⁻Na⁺) + 1° Alcohol (R′–CH₂OH)',
        orbitalNote: 'Irreversible acid–base neutralization drives the entire disproportionation to completion.',
        energyLevel: 16,
      },
    ],
    mechanismQuiz: {
      prompt: 'When benzaldehyde undergoes Cannizzaro reaction with 50% NaOD in D₂O, where is deuterium (D) incorporated in the benzyl alcohol product?',
      choices: [
        'ONLY on the hydroxyl oxygen (Ph–CH₂–OD), with ZERO deuterium on the benzylic –CH₂– carbon',
        'On the benzylic carbon (Ph–CHD–OH) via free hydride exchange with D₂O',
        'On both benzylic hydrogens (Ph–CD₂–OD)',
        'At the ortho positions of the benzene ring',
      ],
      correctIndex: 0,
      explanation: 'Because the rate-determining hydride transfer occurs directly between the two aldehyde molecules without solvent exchange, the C–H bonds remain purely H (only –OD exchanges with D₂O).',
    },
  },

  'nrx-reimer-tiemann-carbene': {
    mechanismFamily: 'Pericyclic & Carbene',
    keyIntermediate: 'Neutral Singlet Dichlorocarbene (:CCl₂) + o-Quinone Methide',
    rateLaw: 'α-Elimination (CHCl₃ + OH⁻ → :CCl₂) + Phenoxide Ortho Electrophilic Attack',
    steps: [
      {
        stepNumber: 1,
        title: 'α-Elimination of CHCl₃ → Singlet :CCl₂',
        arrowPush: 'OH⁻ abstracts H from CHCl₃ → ⁻CCl₃; slow unimolecular Cl⁻ loss from SAME carbon → :CCl₂',
        species: 'Neutral electrophilic singlet dichlorocarbene (:CCl₂, 6 e⁻)',
        orbitalNote: 'Filled sp² lone pair + vacant 2p orbital makes :CCl₂ a potent neutral electrophile (unreactive toward neutral benzene, fast with phenoxide!).',
        energyLevel: 88,
        isRds: true,
      },
      {
        stepNumber: 2,
        title: 'Ortho Electrophilic Attack on Phenoxide',
        arrowPush: 'Phenoxide π-cloud (ortho C) attacks empty 2p orbital of :CCl₂ → non-aromatic cyclohexadienone anion',
        species: 'Ortho-dichloromethyl cyclohexadienone → rearomatizes via H-shift',
        orbitalNote: 'Electrostatic attraction + chelation with Na⁺ steers :CCl₂ strongly to the ORTHO position.',
        energyLevel: 68,
      },
      {
        stepNumber: 3,
        title: 'Alkaline Hydrolysis of Benzal Chloride → Salicylaldehyde',
        arrowPush: 'Phenoxide kicks out Cl⁻ → o-quinone methide; OH⁻ attacks twice & eliminates H₂O → H₃O⁺ workup',
        species: 'Salicylaldehyde (o-hydroxybenzaldehyde, intramolecular H-bond)',
        orbitalNote: 'If para-position is blocked by –CH₃ (p-cresol), para-attack cannot rearomatize and stops at an abnormal cyclohexadienone!',
        energyLevel: 18,
      },
    ],
    mechanismQuiz: {
      prompt: 'In the Reimer–Tiemann reaction of phenol with CHCl₃ and aq. NaOH, what is the actual attacking electrophile?',
      choices: [
        'Neutral singlet dichlorocarbene (:CCl₂) generated by α-elimination of HCl from CHCl₃',
        'Trichloromethyl carbocation (⁺CCl₃)',
        'Formyl cation (⁺CHO) formed by hydrolysis of chloroform',
        'Trichloromethyl carbanion (⁻CCl₃) acting as a nucleophile',
      ],
      correctIndex: 0,
      explanation: 'Base deprotonates CHCl₃ to ⁻CCl₃, which loses Cl⁻ via α-elimination to generate electron-deficient neutral singlet :CCl₂ (6 valence electrons).',
    },
  },

  'nrx-friedel-crafts-shift': {
    mechanismFamily: 'Aromatic & Radical',
    keyIntermediate: 'Rearranged 2°/3° Carbocation + Resonance-Stabilized Wheland σ-Complex',
    rateLaw: 'Rate = k [Benzene][R–Cl][AlCl₃] (Wheland σ-complex formation is RDS; k_H/k_D ≈ 1)',
    steps: [
      {
        stepNumber: 1,
        title: 'Lewis Acid Ionization & 1,2-Carbocation Rearrangement',
        arrowPush: 'AlCl₃ pulls Cl⁻ from R–Cl; 1° carbon undergoes rapid 1,2-H⁻ or 1,2-Me⁻ shift to 2°/3° C⁺',
        species: 'Rearranged 2°/3° carbocation (e.g., (CH₃)₂CH⁺) + AlCl₄⁻',
        orbitalNote: 'Explains why n-propyl chloride + benzene gives ~70% isopropylbenzene (cumene)!',
        energyLevel: 62,
      },
      {
        stepNumber: 2,
        title: 'Electrophilic Attack → Wheland Arenium σ-Complex (RDS)',
        arrowPush: 'Benzene π-bond attacks carbocation, breaking 6π aromaticity to form 3-resonance-form σ-complex',
        species: 'Non-aromatic Wheland σ-complex (cyclohexadienyl cation)',
        orbitalNote: 'Disrupting aromatic stabilization (~150 kJ/mol) makes this the highest-energy RDS.',
        energyLevel: 90,
        isRds: true,
      },
      {
        stepNumber: 3,
        title: 'Fast Rearomatization (No Kinetic Isotope Effect)',
        arrowPush: 'AlCl₄⁻ abstracts ring H⁺ from the sp³ carbon, restoring 6π aromaticity + HCl↑ + AlCl₃',
        species: 'Rearranged Alkylbenzene (Cumene) + HCl↑',
        orbitalNote: 'Because C–H breaks AFTER the RDS, deuterated benzene (C₆D₆) reacts at virtually the same rate (k_H/k_D ≈ 1).',
        energyLevel: 18,
      },
    ],
    mechanismQuiz: {
      prompt: 'Why does Friedel–Crafts alkylation of benzene vs. hexadeuteriobenzene (C₆D₆) show essentially NO primary kinetic isotope effect (k_H/k_D ≈ 1)?',
      choices: [
        'Formation of the Wheland σ-complex (C–C bonding) is the RDS, whereas C–H / C–D cleavage happens in the fast final step',
        'C–D bonds have the exact same zero-point energy as C–H bonds',
        'AlCl₃ removes D⁺ faster than H⁺ before electrophilic attack',
        'The reaction proceeds via a concerted pericyclic mechanism',
      ],
      correctIndex: 0,
      explanation: 'In most EAS reactions (including Friedel–Crafts), breaking aromaticity to form the Wheland σ-complex is slow (RDS), while rearomatizing deprotonation is fast, so k_H/k_D ≈ 1.',
    },
  },

  'nrx-benzyne-cine': {
    mechanismFamily: 'Aromatic & Radical',
    keyIntermediate: 'Neutral Ortho-Benzyne (Aryne) Intermediate',
    rateLaw: 'Elimination–Addition: Ortho-H abstraction + X⁻ loss → 50:50 Ipso/Cine capture',
    steps: [
      {
        stepNumber: 1,
        title: 'Ortho-Deprotonation by Ultra-Strong Base',
        arrowPush: 'NH₂⁻ abstracts a ring proton strictly ORTHO to the halogen → ortho-halophenyl carbanion',
        species: 'Ortho-halophenyl carbanion (sp² lone pair in ring plane)',
        orbitalNote: 'Absolute requirement: at least ONE ortho-hydrogen! 2-Bromo-1,3-dimethylbenzene gives ZERO reaction.',
        energyLevel: 68,
      },
      {
        stepNumber: 2,
        title: 'Elimination of Halide → Strained Benzyne (RDS)',
        arrowPush: 'In-plane sp² lone pair pushes out adjacent X⁻, forming a weak lateral sp²–sp² "triple" bond',
        species: 'Neutral Ortho-Benzyne (aromatic 6π ring remains intact!)',
        orbitalNote: 'The extra bond lies perpendicular to the 6π cloud with poor sideways overlap, making benzyne fiercely electrophilic.',
        energyLevel: 90,
        isRds: true,
      },
      {
        stepNumber: 3,
        title: 'Ipso / Cine Nucleophilic Capture & Protonation',
        arrowPush: 'NH₂⁻ attacks either end of the benzyne bond → aryl carbanion → protonated by liq. NH₃',
        species: '50% [1-¹⁴C]-Aniline (ipso) + 50% [2-¹⁴C]-Aniline (cine)',
        orbitalNote: 'With –OCH₃ (–I effect), NH₂⁻ attacks meta so the resulting carbanion sits ortho (closest to the electron-withdrawing –OCH₃)!',
        energyLevel: 18,
      },
    ],
    mechanismQuiz: {
      prompt: 'When o-bromoanisole reacts with NaNH₂ in liquid NH₃ via the benzyne mechanism, why is m-anisidine the predominant product?',
      choices: [
        'Meta-attack places the intermediate aryl carbanion at the ortho carbon, maximally stabilized by the inductive –I effect of –OCH₃',
        'Resonance (+M) of –OCH₃ stabilizes the meta-carbanion directly',
        'The benzyne triple bond cannot be attacked at the ortho carbon due to a carbocation shift',
        'NH₂⁻ substitutes via direct backside SN2 at the meta carbon',
      ],
      correctIndex: 0,
      explanation: 'The aryl carbanion lone pair sits in an in-plane sp² orbital perpendicular to the π-system (so NO resonance +M with –OCH₃!). Only the inductive –I effect of –OCH₃ operates, stabilizing the carbanion closest to it (ortho), so NH₂⁻ enters at the meta position.',
    },
  },
};
