import type { JeeChapterQuestion, JeeQuizChapterMeta } from '../chemistry/jeeQuizEngine';

/**
 * Sorted JEE Organic Chemistry Chapters (Class 11 -> Class 12)
 * Extracted & structured from:
 *  - Arjuna Class XI Topper's Question Booklet (IUPAC, GOC, Isomerism, Hydrocarbons, Purification & Analysis)
 *  - Lakshya Class XII Topper's Question Booklet (Optical Isomerism, Haloalkanes, Alcohols/Phenols/Ethers,
 *    Aldehydes/Ketones/Carboxylic Acids, Amines, Biomolecules, Polymers, Chemistry in Everyday Life)
 */
export const JEE_ORGANIC_QUIZ_CHAPTERS: JeeQuizChapterMeta[] = [
  {
    id: 'org-iupac',
    order: 1,
    subject: 'organic',
    classLevel: 'Class 11',
    title: 'IUPAC Nomenclature & Basics',
    shortTitle: 'IUPAC Nomenclature',
    sourceBook: 'Arjuna Class XI',
  },
  {
    id: 'org-goc',
    order: 2,
    subject: 'organic',
    classLevel: 'Class 11',
    title: 'General Organic Chemistry (GOC)',
    shortTitle: 'GOC & Effects',
    sourceBook: 'Arjuna Class XI',
  },
  {
    id: 'org-isomerism',
    order: 3,
    subject: 'organic',
    classLevel: 'Class 11',
    title: 'Structural, Conformational & Geometrical Isomerism',
    shortTitle: 'Isomerism (Struct/GI)',
    sourceBook: 'Arjuna Class XI',
  },
  {
    id: 'org-hydrocarbons',
    order: 4,
    subject: 'organic',
    classLevel: 'Class 11',
    title: 'Hydrocarbons (Alkanes, Alkenes, Alkynes & Arenes)',
    shortTitle: 'Hydrocarbons',
    sourceBook: 'Arjuna XI + Lakshya XII',
  },
  {
    id: 'org-purification',
    order: 5,
    subject: 'organic',
    classLevel: 'Class 11',
    title: 'Purification & Quantitative Analysis (POC)',
    shortTitle: 'Purification & POC',
    sourceBook: 'Arjuna Class XI',
  },
  {
    id: 'org-optical',
    order: 6,
    subject: 'organic',
    classLevel: 'Class 12',
    title: 'Optical Isomerism & Stereochemistry',
    shortTitle: 'Optical Isomerism',
    sourceBook: 'Lakshya Class XII',
  },
  {
    id: 'org-haloalkanes',
    order: 7,
    subject: 'organic',
    classLevel: 'Class 12',
    title: 'Haloalkanes & Haloarenes',
    shortTitle: 'Haloalkanes',
    sourceBook: 'Lakshya Class XII',
  },
  {
    id: 'org-alcohols',
    order: 8,
    subject: 'organic',
    classLevel: 'Class 12',
    title: 'Alcohols, Phenols & Ethers',
    shortTitle: 'Alcohols & Phenols',
    sourceBook: 'Lakshya Class XII',
  },
  {
    id: 'org-carbonyls',
    order: 9,
    subject: 'organic',
    classLevel: 'Class 12',
    title: 'Aldehydes, Ketones & Carboxylic Acids',
    shortTitle: 'Carbonyls & Acids',
    sourceBook: 'Lakshya Class XII',
  },
  {
    id: 'org-amines',
    order: 10,
    subject: 'organic',
    classLevel: 'Class 12',
    title: 'Amines & Diazonium Salts',
    shortTitle: 'Amines',
    sourceBook: 'Lakshya Class XII',
  },
  {
    id: 'org-biomolecules',
    order: 11,
    subject: 'organic',
    classLevel: 'Class 12',
    title: 'Biomolecules (Carbohydrates & Proteins)',
    shortTitle: 'Biomolecules',
    sourceBook: 'Lakshya Class XII',
  },
  {
    id: 'org-polymers',
    order: 12,
    subject: 'organic',
    classLevel: 'Class 12',
    title: 'Polymers & Polymerization',
    shortTitle: 'Polymers',
    sourceBook: 'Lakshya Class XII',
  },
  {
    id: 'org-everyday',
    order: 13,
    subject: 'organic',
    classLevel: 'Class 12',
    title: 'Chemistry in Everyday Life',
    shortTitle: 'Everyday Life',
    sourceBook: 'Lakshya Class XII',
  },
];

export const JEE_ORGANIC_BANK: JeeChapterQuestion[] = [
  // =========================================================================
  // CH 1: IUPAC NOMENCLATURE (Class 11 · Arjuna)
  // =========================================================================
  {
    id: 'org-iupac-01',
    subject: 'organic',
    chapterId: 'org-iupac',
    chapterTitle: 'IUPAC Nomenclature & Basics',
    classLevel: 'Class 11',
    subtopic: 'Polyfunctional Priority & Substituent Naming',
    type: 'single',
    level: 'JEE Mains',
    tags: ['NCERT Trap', 'Concept Gap'],
    sourceRef: 'Arjuna XI · IUPAC Q4',
    prompt:
      'What is the correct IUPAC name of the compound BrCH₂–CH(CONH₂)–CO–CH₂–CH₂–CH₃?',
    options: [
      '2-(Bromomethyl)-3-oxohexanamide',
      '1-Bromo-2-amido-3-oxohexane',
      '1-Bromo-2-carbamoyl-3-oxohexane',
      '3-Bromo-2-butanoylpropanamide',
    ],
    correctIndices: [0],
    formulaOrRule:
      'Principal functional group priority: –CONH₂ (amide) > –CO– (ketone) > –Br. The amide carbon is ALWAYS C-1 of the parent chain.',
    explanation:
      'Selecting –CONH₂ as principal group (C-1), the longest continuous chain containing C-1 and the ketone group has 6 carbons: H₂N–CO(1)–CH(2)(CH₂Br)–CO(3)–CH₂(4)–CH₂(5)–CH₃(6). At C-2 sits a –CH₂Br substituent named "bromomethyl" and at C-3 sits a ketone named "oxo". Alphabetical order gives 2-(Bromomethyl)-3-oxohexanamide.',
    conceptGapCleared:
      'Students often start numbering at the bromo-bearing carbon (BrCH₂–) because it looks like the left end of the horizontal formula. Chain-terminating principal groups (–COOH, –CONH₂, –CHO, –CN) ALWAYS lock C-1 regardless of how the molecule is drawn.',
    learnSomethingNew:
      'Whenever a substituent itself has a halogen (like –CH₂Br), enclose it in parentheses as "(bromomethyl)" so readers know "bromo" modifies "methyl" rather than the parent chain.',
    jeeTrap:
      'Using "amido" or "carbamoyl" as a prefix when –CONH₂ is actually the highest-priority group in the entire molecule.',
  },
  {
    id: 'org-iupac-02',
    subject: 'organic',
    chapterId: 'org-iupac',
    chapterTitle: 'IUPAC Nomenclature & Basics',
    classLevel: 'Class 11',
    subtopic: 'Special Suffix for ≥3 Identical Carbon-Containing Groups',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Exception', 'Trick'],
    sourceRef: 'Arjuna XI · IUPAC Q6',
    prompt:
      'What is the preferred IUPAC name of NC–CH₂–CH(CN)–CH₂–CN (all three –CN groups attached directly to a 3-carbon backbone)?',
    options: [
      'Propane-1,2,3-tricarbonitrile',
      '3-Cyanopentane-1,5-dinitrile',
      'Pentane-1,3,5-trinitrile',
      '1,2,3-Tricyanopropane',
    ],
    correctIndices: [0],
    formulaOrRule:
      'IUPAC Rule for ≥3 identical terminal groups (–COOH, –CHO, –CN, –CONH₂) directly on an unbranched chain: exclude all their carbons from the parent chain and use special suffixes (-tricarboxylic acid, -tricarbaldehyde, -tricarbonitrile).',
    explanation:
      'If two –CN carbons were included in the parent chain (pentane-1,5-dinitrile), the middle –CN would unfairly be demoted to a substituent ("3-cyano"). To treat all three identical principal groups symmetrically, leave all three –CN carbons out of the parent propane chain and append "-tricarbonitrile" → Propane-1,2,3-tricarbonitrile.',
    conceptGapCleared:
      'Clears the conflict between "longest chain" and "equal treatment of identical principal functional groups": special suffixes (-carbonitrile, -carboxylic acid, -carbaldehyde) exist specifically when 3 or more identical carbon-containing groups sit directly on a single chain.',
    learnSomethingNew:
      'Watch out! If one of the three groups is separated by an extra –CH₂– (e.g., HOOC–CH₂–CH(CH₂COOH)–CH₂–COOH), the special suffix rule does NOT apply—then it becomes 3-(carboxymethyl)pentanedioic acid!',
    jeeTrap:
      'Picking "3-Cyanopentane-1,5-dinitrile" (old 1979-style mistake) or forgetting the "e" in "propane" before a consonant ("tricarbonitrile").',
  },
  {
    id: 'org-iupac-03',
    subject: 'organic',
    chapterId: 'org-iupac',
    chapterTitle: 'IUPAC Nomenclature & Basics',
    classLevel: 'Class 11',
    subtopic: 'Ester Prefix Orientation (Oxycarbonyl vs Acyloxy)',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Trick', 'Concept Gap'],
    sourceRef: 'Arjuna XI · IUPAC Q7',
    prompt:
      'An ortho-disubstituted benzene ring carries –COOH at C-1 and –C(=O)–O–C₆H₅ at C-2. What is its correct IUPAC name?',
    options: [
      '2-(Phenoxycarbonyl)benzenecarboxylic acid',
      'Phenyl 2-carboxybenzenecarboxylate',
      '2-(Benzoyloxy)benzenecarboxylic acid',
      '2-(Benzyloxycarbonyl)benzenecarboxylic acid',
    ],
    correctIndices: [0],
    formulaOrRule:
      'Priority: –COOH > –COOR. When an ester is a substituent: (i) attached via C=O (–CO–OR) → "(alkoxy/aryloxy)carbonyl"; (ii) attached via –O– (–O–CO–R) → "(alkanoyl/aroyl)oxy".',
    explanation:
      'Here –COOH is principal (benzenecarboxylic acid). At C-2, the ester is linked to the benzene ring through its carbonyl carbon: Ring–C(=O)–OPh. The –OPh unit is "phenoxy" and –C(=O)– is "carbonyl", yielding 2-(Phenoxycarbonyl)benzenecarboxylic acid.',
    conceptGapCleared:
      'Eliminates the classic JEE confusion between –CO–OPh (phenoxycarbonyl) and –O–CO–Ph (benzoyloxy, found in aspirin-type esters). Always check which atom—C or O—bonds directly to the parent ring!',
    learnSomethingNew:
      'Memory trick: read the substituent from the FAR end back toward the parent chain! Far end = PhO– ("phenoxy") → next = –C(=O)– ("carbonyl") → parent ring. For Ph–C(=O)–O–Ring: far end = PhCO– ("benzoyl") → next = –O– ("oxy") → parent ring.',
    jeeTrap:
      'Mixing up "phenyl" vs "benzyl" (Ph–CH₂–) or reversing oxycarbonyl into acyloxy.',
  },
  {
    id: 'org-iupac-04',
    subject: 'organic',
    chapterId: 'org-iupac',
    chapterTitle: 'IUPAC Nomenclature & Basics',
    classLevel: 'Class 11',
    subtopic: 'Double Bond Equivalent (DBE) & Bond Counting',
    type: 'numerical',
    level: 'JEE Mains',
    tags: ['Calculation', 'Trick'],
    sourceRef: 'Arjuna XI · IUPAC / Hydrocarbons Q7',
    prompt:
      'Calculate the sum of total sigma (σ) bonds and pi (π) bonds present in one molecule of pent-2-en-4-yne (CH₃–CH=CH–C≡CH).',
    numericalAnswer: 13,
    numericalTolerance: 0,
    numericalUnit: 'bonds',
    formulaOrRule:
      'Formula: C₅H₆. Total σ bonds in an acyclic molecule = (Total atoms − 1) = (5 + 6) − 1 = 10. Total π bonds = 1 (from C=C) + 2 (from C≡C) = 3. Sum = 13.',
    explanation:
      'Pent-2-en-4-yne is CH₃–CH=CH–C≡CH (molecular formula C₅H₆). Counting explicitly: 4 C–C σ bonds + 6 C–H σ bonds = 10 σ bonds; plus 1 π bond in the alkene and 2 π bonds in the alkyne = 3 π bonds. Total σ + π = 10 + 3 = 13.',
    conceptGapCleared:
      'Instead of painstakingly drawing and miscounting single bonds under exam stress, use the topological invariant for ANY acyclic molecule: σ = (Total atoms − 1). For cyclic molecules with R rings, σ = (Total atoms − 1 + R).',
    learnSomethingNew:
      'Notice also why it is named pent-2-en-4-yne (and NOT pent-3-en-1-yne): wait—check the lowest locant set! Numbering from the triple bond gives locants (1, 3) → pent-3-en-1-yne, whereas from the left gives (2, 4). In JEE, if the question explicitly writes "pent-2-en-4-yne", draw that exact connectivity (C₅H₆)—the σ/π count is identical (10σ + 3π = 13)!',
    jeeTrap:
      'Forgetting to include the C–H single bonds in the σ-bond count (yielding 4 + 3 = 7 instead of 13).',
  },

  // =========================================================================
  // CH 2: GENERAL ORGANIC CHEMISTRY (Class 11 · Arjuna)
  // =========================================================================
  {
    id: 'org-goc-01',
    subject: 'organic',
    chapterId: 'org-goc',
    chapterTitle: 'General Organic Chemistry (GOC)',
    classLevel: 'Class 11',
    subtopic: 'Inductive Effect (−I) Order',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Exception', 'NCERT Trap'],
    sourceRef: 'Arjuna XI · GOC Q1',
    prompt:
      'What is the correct decreasing order of the −I (electron-withdrawing inductive) effect of the triad [–NO₂, –NH₃⁺, –CN]?',
    options: [
      '–NH₃⁺ > –NO₂ > –CN',
      '–NO₂ > –NH₃⁺ > –CN',
      '–NH₃⁺ > –CN > –NO₂',
      '–NO₂ > –CN > –NH₃⁺',
    ],
    correctIndices: [0],
    formulaOrRule:
      'Standard −I hierarchy: –NF₃⁺ > –NR₃⁺ > –SR₂⁺ > –NH₃⁺ > –NO₂ > –SO₃H > –CN > –CHO > –COOH > –F > –Cl > –Br > –I.',
    explanation:
      'A full formal positive charge on an electronegative nitrogen atom (–NH₃⁺) exerts a stronger electrostatic pull through σ-bonds than a neutral nitro group (–NO₂), which in turn withdraws more strongly than –CN (sp carbon attached to N, lower electronegativity than N bonded to two oxygens in –NO₂). Hence –NH₃⁺ > –NO₂ > –CN.',
    conceptGapCleared:
      'Students often rank –NO₂ above –NH₃⁺ because –NO₂ is the stronger −M (resonance) group. Remember: –NH₃⁺ has NO −M effect (no empty orbital or π-bond on N), yet its full +1 charge gives it a stronger −I pull than neutral –NO₂.',
    learnSomethingNew:
      'Compare –NR₃⁺ vs –NH₃⁺: counterintuitively, –NR₃⁺ has a SLIGHTLY stronger −I effect than –NH₃⁺ (due to steric widening of R–N–R bond angles increasing s-character of the N–R bonds and effective electronegativity of N, as measured via pKₐ of substituted carboxylic acids).',
    jeeTrap:
      'Confusing the −M order (–NO₂ > –CN; –NH₃⁺ = 0) with the −I order (–NH₃⁺ > –NO₂ > –CN).',
  },
  {
    id: 'org-goc-02',
    subject: 'organic',
    chapterId: 'org-goc',
    chapterTitle: 'General Organic Chemistry (GOC)',
    classLevel: 'Class 11',
    subtopic: 'Basic Strength of Substituted Anilines',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Concept Gap', 'Mechanism'],
    sourceRef: 'Arjuna XI · GOC Q4',
    prompt:
      'Which of the following gives the correct decreasing order of basic strength in aqueous medium among substituted anilines?',
    options: [
      'p-methylaniline > p-chloroaniline > p-aminoacetophenone',
      'p-methylaniline > p-aminoacetophenone > p-chloroaniline',
      'p-aminoacetophenone > p-methylaniline > p-chloroaniline',
      'p-chloroaniline > p-methylaniline > p-aminoacetophenone',
    ],
    correctIndices: [0],
    formulaOrRule:
      'Aniline basicity ∝ electron density on –NH₂ nitrogen. +H/+I groups increase basicity; −I groups decrease it moderately; para −M groups (−COCH₃, −NO₂, −CN) drastically delocalize the lone pair across the ring.',
    explanation:
      '1) p-Methylaniline (p-toluidine): –CH₃ donates electrons via +H and +I → most basic (pKb ≈ 8.9). 2) p-Chloroaniline: –Cl has −I > +M overall, slightly reducing basicity (pKb ≈ 10.0). 3) p-Aminoacetophenone (p-H₂N–C₆H₄–COCH₃): –COCH₃ exerts strong −M resonance conjugation directly with the para –NH₂ lone pair, pulling electron density onto the carbonyl oxygen → least basic (pKb ≈ 11.8).',
    conceptGapCleared:
      'Many students think halogens only donate (+M) at the para position and wrongly rank p-chloroaniline above aniline. For all halogens (F, Cl, Br, I), −I outweighs +M in net reactivity and basicity—making p-chloroaniline LESS basic than aniline, though still much MORE basic than para −M anilines.',
    learnSomethingNew:
      'Notice the para-fluoro exception in aniline basicity: p-fluoroaniline (pKb ≈ 9.35) is actually slightly MORE basic than aniline (pKb ≈ 9.38) because the 2p–2p π-overlap (+M) of fluorine closely cancels its −I at the distant para position!',
    jeeTrap:
      'Forgetting that "p-aminoacetophenone" has a powerful −M acetyl group (–COCH₃) para to –NH₂.',
  },
  {
    id: 'org-goc-03',
    subject: 'organic',
    chapterId: 'org-goc',
    chapterTitle: 'General Organic Chemistry (GOC)',
    classLevel: 'Class 11',
    subtopic: 'Acid-Base Equilibrium Direction (pKₐ Rule)',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Trick', 'Concept Gap'],
    sourceRef: 'Arjuna XI · GOC Q6',
    prompt:
      'Acid-base equilibria proceed spontaneously from the stronger acid to the weaker acid. Among the following reactions, which ONE favours the BACKWARD direction?',
    options: [
      '(CH₃)₃C–OH + CH₃COO⁻ → (CH₃)₃C–O⁻ + CH₃COOH',
      'Ph–OH + CH₃CH₂CH₂CH₂Li → Ph–O⁻Li⁺ + CH₃CH₂CH₂CH₃',
      'HC≡CH + NaNH₂ → HC≡C⁻Na⁺ + NH₃',
      'CH₃COOH + NaHCO₃ → CH₃COONa + H₂CO₃',
    ],
    correctIndices: [0],
    formulaOrRule:
      'Equilibrium shifts toward the WEAKER acid (higher pKₐ). ΔpKₐ = pKₐ(product acid) − pKₐ(reactant acid) > 0 means forward-favoured.',
    explanation:
      'Compare pKₐ values: tert-butanol (CH₃)₃COH has pKₐ ≈ 18, whereas acetic acid CH₃COOH has pKₐ ≈ 4.76. Thus CH₃COOH is ~10¹³ times stronger an acid than tert-butanol! Trying to protonate acetate ion using tert-butanol runs overwhelmingly BACKWARD. All other three reactions go strongly forward: phenol (10) → butane (50); acetylene (25) → NH₃ (38); acetic acid (4.76) → H₂CO₃ (6.35).',
    conceptGapCleared:
      'Instills the single most powerful quantitative heuristic in organic chemistry: memorize ~10 benchmark pKₐ numbers (RSO₃H −7, RCOOH 5, H₂CO₃ 6.4, PhOH 10, H₂O 15.7, ROH 16–18, RC≡CH 25, NH₃ 38, RH 50) to predict every acid-base and NaHCO₃ solubility test effortlessly.',
    learnSomethingNew:
      'The NaHCO₃ effervescence test works ONLY for acids stronger than H₂CO₃ (pKₐ < 6.35)—which includes carboxylic acids, sulphonic acids, squaric acid, and picric acid (pKₐ ≈ 0.4), but NOT ordinary phenol (pKₐ ≈ 10)!',
    jeeTrap:
      'Reversing the direction of the equilibrium arrow or thinking alkoxide is a weaker base than carboxylate.',
  },
  {
    id: 'org-goc-04',
    subject: 'organic',
    chapterId: 'org-goc',
    chapterTitle: 'General Organic Chemistry (GOC)',
    classLevel: 'Class 11',
    subtopic: 'Aromaticity, Quasi-Aromaticity & Rotational Barrier',
    type: 'multiple',
    level: 'JEE Adv',
    tags: ['Multi-Concept', 'Trick', 'Exception'],
    sourceRef: 'Arjuna XI · GOC Q5 & Q9',
    prompt:
      'Which of the following statements regarding aromaticity, basicity, and C=C rotational barriers are CORRECT?',
    options: [
      'Cyclopropenone (3-membered ring with C=O) has an unusually high dipole moment because its charge-separated resonance form has an aromatic 2π-electron ring.',
      'Pyrrole is a much stronger base than pyridine because pyrrole has an N–H group that readily accepts H⁺.',
      'Calicene (a cyclopropenylidene ring joined by an exocyclic C=C bond to a cyclopentadienylidene ring) has an abnormally LOW energy barrier for rotation about the central C=C bond.',
      'The tropylium cation (C₇H₇⁺) is planar, cyclic, conjugated, and aromatic with 6π electrons.',
    ],
    correctIndices: [0, 2, 3],
    formulaOrRule:
      'Hückel aromaticity: (4n + 2)π electrons (2, 6, 10...). Push-pull or dual-aromatic charge separation lowers C=C bond order and dramatically reduces cis-trans rotational barrier.',
    explanation:
      '(A) Correct: C=O polarizes to C⁺–O⁻, leaving a planar 2π cyclopropenylium ring (aromatic, n=0) → high dipole moment (quasi-aromatic). (B) Incorrect: pyrrole’s lone pair is PART of the 6π aromatic sextet, so protonating N destroys aromaticity (pKb ≈ 13.6); pyridine’s lone pair sits in an sp² orbital outside the π-system (pKb ≈ 8.8), making pyridine ~10⁵ times more basic! (C) Correct: polarizing the central C=C in calicene creates a 2π aromatic cyclopropenylium cation fused to a 6π aromatic cyclopentadienyl anion, giving the central bond strong single-bond character and a very low rotational barrier. (D) Correct: C₇H₇⁺ has 6π electrons delocalized over 7 sp² carbons.',
    conceptGapCleared:
      'Connects aromaticity directly to physical observables (dipole moment, C=C rotational barrier, and basicity). Whenever charge separation creates aromatic rings, that resonance contributor becomes unusually significant.',
    learnSomethingNew:
      'For the same reason as calicene, azulene (fused 5- and 7-membered rings, 10π) has a large dipole moment (~1.08 D) pointing from the 7-ring (6π tropylium-like δ⁺) toward the 5-ring (6π Cp-like δ⁻)—despite being a pure hydrocarbon!',
    jeeTrap:
      'Thinking pyrrole is more basic than pyridine, or assuming all C=C bonds have a rigid ~65 kcal/mol rotational barrier.',
  },
  {
    id: 'org-goc-05',
    subject: 'organic',
    chapterId: 'org-goc',
    chapterTitle: 'General Organic Chemistry (GOC)',
    classLevel: 'Class 11',
    subtopic: 'Active Methylene & Carbon-Acid Acidity',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Concept Gap', 'Exception'],
    sourceRef: 'Arjuna XI · GOC Q8',
    prompt:
      'Arrange the following carbon acids in INCREASING order of acidic strength: (A) CH₃–CO–CH₃ (acetone), (B) CH₃–CO–CH₂–CO–CH₃ (acetylacetone), (C) Cyclopentadiene, (D) Meldrum’s acid / cyclic 1,3-diketone (dimedone, cyclohexane-1,3-dione).',
    options: [
      'A < C < B < D',
      'C < A < B < D',
      'A < B < C < D',
      'A < C < D < B',
    ],
    correctIndices: [0],
    formulaOrRule:
      'Compare conjugate base stability (pKₐ in H₂O): Acetone (~20) > Cyclopentadiene (~16, aromatic 6π anion) > Acetylacetone (~9, acyclic 1,3-diketone) > Cyclohexane-1,3-dione (~5.3, locked s-trans / planar enolate with reduced dipole repulsion).',
    explanation:
      '1) Acetone (A) stabilizes its carbanion with only one C=O (pKₐ ≈ 20). 2) Cyclopentadiene (C) forms the aromatic 6π cyclopentadienyl anion (pKₐ ≈ 16), surprisingly MORE acidic than acetone! 3) Acetylacetone (B) stabilizes the carbanion over two carbonyls (pKₐ ≈ 9). 4) Cyclic 1,3-diketone (D, dimedone/Meldrum-type) holds both carbonyls in an optimal locked coplanar geometry without steric loss of planarity or internal dipole clash in the enolate, pushing pKₐ down to ~5.3 (comparable to acetic acid!). Order: A < C < B < D.',
    conceptGapCleared:
      'Highlights two huge JEE favourites: (1) pure hydrocarbon cyclopentadiene is more acidic than simple ketones/esters/alcohols like t-BuOH due to aromaticity of its conjugate base; (2) cyclic 1,3-dicarbonyls are dramatically more acidic than their acyclic analogues.',
    learnSomethingNew:
      'Meldrum’s acid (cyclic diester, pKₐ ≈ 4.97) is over 10⁸ times more acidic than acyclic diethyl malonate (pKₐ ≈ 13) because its boat-like ring locks the ester C–O dipoles in an unfavourable E-conformation that is relieved upon enolate formation!',
    jeeTrap:
      'Placing hydrocarbon cyclopentadiene below acetone simply because it lacks electronegative oxygen atoms.',
  },

  // =========================================================================
  // CH 3: STRUCTURAL, CONFORMATIONAL & GEOMETRICAL ISOMERISM (Class 11 · Arjuna)
  // =========================================================================
  {
    id: 'org-iso-01',
    subject: 'organic',
    chapterId: 'org-isomerism',
    chapterTitle: 'Structural, Conformational & Geometrical Isomerism',
    classLevel: 'Class 11',
    subtopic: 'Cyclohexane Conformational Energy Profile',
    type: 'single',
    level: 'JEE Mains',
    tags: ['NCERT Trap', 'Concept Gap'],
    sourceRef: 'Arjuna XI · Isomerism Q6',
    prompt:
      'Which of the following correctly lists the conformations of cyclohexane in order of INCREASING potential energy?',
    options: [
      'chair < twist-boat < boat < half-chair',
      'chair < boat < twist-boat < half-chair',
      'chair < twist-boat < half-chair < boat',
      'half-chair < boat < twist-boat < chair',
    ],
    correctIndices: [0],
    formulaOrRule:
      'Relative energies (kcal/mol): Chair (0) < Twist-boat (~5.5) < Boat (~6.9) < Half-chair (~10.8, transition state of ring flip).',
    explanation:
      'The chair conformer is completely free of angle and torsional strain (0 kcal/mol). Twisting the boat slightly relieves both the flagpole H–H steric clash (C1–C4) and the eclipsing along the sides, making twist-boat (~5.5 kcal/mol) a local energy minimum below the boat (~6.9 kcal/mol). The half-chair has 4 coplanar carbons with severe torsional + angle strain (~10.8 kcal/mol) and is the highest-energy transition state.',
    conceptGapCleared:
      'Students often swap boat and twist-boat or put boat at the highest energy. Remember: Boat is a tiny hilltop (~1.4 kcal/mol) between two twist-boat valleys, while Half-chair is the tall mountain peak (~10.8 kcal/mol) required to flip one chair into the inverted chair.',
    learnSomethingNew:
      'At room temperature, >99.9% of cyclohexane exists in the chair conformation, and ring flipping occurs ~10⁵ times per second!',
    jeeTrap:
      'Choosing "chair < boat < twist-boat < half-chair" by assuming the symmetric boat is lower in energy than the skewed twist-boat.',
  },
  {
    id: 'org-iso-02',
    subject: 'organic',
    chapterId: 'org-isomerism',
    chapterTitle: 'Structural, Conformational & Geometrical Isomerism',
    classLevel: 'Class 11',
    subtopic: 'Geometrical Isomerism Across C=N, Dienes & Cumulenes',
    type: 'multiple',
    level: 'JEE Adv',
    tags: ['Trick', 'Multi-Concept'],
    sourceRef: 'Arjuna XI · Isomerism Q3 & Q10',
    prompt:
      'Which of the following compounds CAN exhibit geometrical (cis-trans / syn-anti / E-Z) isomerism?',
    options: [
      'CH₃–CH=N–OH (acetaldoxime)',
      'CH₂=CH–CH=CH–CN',
      'CH₃–CH=C=CH–CH₃ (penta-2,3-diene)',
      'CH₃–CH=C=C=CH–CH₃ (hexa-2,3,4-triene)',
    ],
    correctIndices: [0, 1, 3],
    formulaOrRule:
      'For cumulenes with n consecutive C=C bonds: ODD n (1, 3, 5…) → terminal groups lie in the SAME plane → shows GI; EVEN n (2, 4…) → terminal groups are PERPENDICULAR → shows optical isomerism (chiral axis), NOT GI!',
    explanation:
      '(A) Correct: in oximes R–CH=N–OH, the lone pair on N acts as a distinct group from –OH, while C has H ≠ CH₃ → syn and anti geometrical isomers exist. (B) Correct: although C1=C2 has two identical H atoms (no GI), C3=C4 carries (–CH=CH₂ vs –H) on C3 and (–CN vs –H) on C4 → 2 geometrical isomers (cis/trans). (C) Incorrect: penta-2,3-diene is an allene (n = 2, even) with orthogonal end planes; it is optically active (enantiomers) and does NOT show GI. (D) Correct: hexa-2,3,4-triene has n = 3 (odd) cumulated double bonds, so both ends are coplanar and exhibit cis/trans GI.',
    conceptGapCleared:
      'Locks in the "odd vs even cumulene" rule and clarifies that a molecule with one non-GI double bond (like terminal CH₂=CH–) still shows GI overall if ANY other double bond or ring in the molecule meets the condition.',
    learnSomethingNew:
      'Spiro compounds follow the exact same parity rule as cumulenes: an EVEN number of fused rings (e.g., spiro[3.3]heptane) puts terminal substituents in perpendicular planes (optical activity), while an ODD number of fused rings puts them in the same plane (GI)!',
    jeeTrap:
      'Rejecting CH₂=CH–CH=CH–CN just because the first double bond is terminal (=CH₂), or claiming penta-2,3-diene shows GI.',
  },
  {
    id: 'org-iso-03',
    subject: 'organic',
    chapterId: 'org-isomerism',
    chapterTitle: 'Structural, Conformational & Geometrical Isomerism',
    classLevel: 'Class 11',
    subtopic: 'Keto-Enol Tautomerism & Exhaustive H/D Exchange',
    type: 'numerical',
    level: 'JEE Adv',
    tags: ['Mechanism', 'Trick', 'Calculation'],
    sourceRef: 'Arjuna XI · Isomerism Q8',
    prompt:
      'When 2-methylcyclohexanone is treated with prolonged OD⁻ / D₂O at room temperature, how many hydrogen (H) atoms in the molecule are ultimately replaced by deuterium (D)?',
    numericalAnswer: 3,
    numericalTolerance: 0,
    numericalUnit: 'D atoms',
    formulaOrRule:
      'Base-catalyzed enolization (OD⁻/D₂O) exchanges EVERY enolizable α-hydrogen adjacent to C=O, and never exchanges β/γ-hydrogens or methyl hydrogens attached to the α-carbon.',
    explanation:
      'In 2-methylcyclohexanone, the carbonyl carbon is C-1. Its two α-carbons are C-2 (which has one –CH₃ and ONE α-H) and C-6 (a –CH₂– group with TWO α-H atoms). Under prolonged OD⁻/D₂O, reversible enolate formation replaces all 1 + 2 = 3 α-hydrogens with D to give 2,6,6-trideuterio-2-methylcyclohexanone. The 3 H atoms on the C-2 methyl group are β-hydrogens and do NOT exchange.',
    conceptGapCleared:
      'Students often accidentally exchange the C-2 methyl hydrogens (counting 6 instead of 3) or forget that C-2 is a tertiary α-carbon with only 1 H. Count strictly the C–H bonds directly on the two α-carbons!',
    learnSomethingNew:
      'Because deprotonation at the chiral α-carbon (C-2) forms a flat, achiral sp² enolate, treating optically active (+)-2-methylcyclohexanone with OD⁻/D₂O causes complete RACEMIZATION at the exact same rate as deuteration!',
    jeeTrap:
      'Counting the 3 hydrogens of the 2-methyl substituent as α-hydrogens (they are β to C=O!).',
  },
  {
    id: 'org-iso-04',
    subject: 'organic',
    chapterId: 'org-isomerism',
    chapterTitle: 'Structural, Conformational & Geometrical Isomerism',
    classLevel: 'Class 11',
    subtopic: 'Most Stable Chair Conformation of Trisubstituted Cyclohexane',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Concept Gap', 'Trick'],
    sourceRef: 'Arjuna XI · Isomerism Q9',
    prompt:
      'In trans-1,4-dimethyl-cis-1,2-dimethylcyclohexane (i.e., 1,2,4-trimethylcyclohexane with C1-Me UP, C2-Me UP, and C4-Me DOWN), what are the axial (a) / equatorial (e) positions of the three methyl groups in the MOST STABLE chair conformation?',
    options: [
      '1e, 2a, 4e',
      '1a, 2e, 4a',
      '1e, 2e, 4e',
      '1a, 2a, 4e',
    ],
    correctIndices: [0],
    formulaOrRule:
      'Chair UP/DOWN parity rule: around the ring, UP alternates (C1=a, C2=e, C3=a, C4=e, C5=a, C6=e) in Chair I, and flips to (C1=e, C2=a, C3=e, C4=a, C5=e, C6=a) in Chair II. Maximize equatorial substituents!',
    explanation:
      'Check both chairs for (C1=UP, C2=UP, C4=DOWN): In Chair I (where C1-UP is axial): C1=a, C2=e, C4(DOWN)=a → (1a, 2e, 4a) has 2 axial methyls! Flip to Chair II: every axial becomes equatorial and vice versa → C1=e, C2=a, C4=e (only 1 axial methyl). Thus 1e, 2a, 4e is far more stable (saves ~1.8 kcal/mol of 1,3-diaxial strain).',
    conceptGapCleared:
      'Gives an error-proof algebraic rule for cyclohexane chairs: assign C1-UP = a (so odd-UP = a, even-UP = e; odd-DOWN = e, even-DOWN = a), count axial groups, then ring-flip (swap every a ↔ e) and pick whichever chair minimizes 1,3-diaxial strain!',
    learnSomethingNew:
      'For cis-1,3-cyclohexanediol, the DIAXIAL (1a, 3a) conformer is actually MORE stable than the diequatorial (1e, 3e) conformer in non-polar solvents because intramolecular O–H···O hydrogen bonding (~5 kcal/mol) outweighs the diaxial steric penalty!',
    jeeTrap:
      'Assuming any trisubstituted cyclohexane can put all three groups equatorial (1e, 2e, 4e requires C1=UP, C2=DOWN, C4=DOWN, which is a different diastereomer!).',
  },

  // =========================================================================
  // CH 4: HYDROCARBONS (Class 11 & 12 · Arjuna + Lakshya)
  // =========================================================================
  {
    id: 'org-hc-01',
    subject: 'organic',
    chapterId: 'org-hydrocarbons',
    chapterTitle: 'Hydrocarbons (Alkanes, Alkenes, Alkynes & Arenes)',
    classLevel: 'Class 11',
    subtopic: 'Friedel-Crafts Alkylation Halide Requirement',
    type: 'single',
    level: 'JEE Mains',
    tags: ['NCERT Trap', 'Mechanism'],
    sourceRef: 'Arjuna XI · Hydrocarbons Q9',
    prompt:
      'Which of the following halides CAN be used effectively as the alkylating halide component with anhydrous AlCl₃ in a Friedel-Crafts alkylation of benzene?',
    options: [
      'Isopropyl chloride ((CH₃)₂CHCl)',
      'Chloroethene (CH₂=CHCl)',
      'Chlorobenzene (C₆H₅Cl)',
      'Bromobenzene (C₆H₅Br)',
    ],
    correctIndices: [0],
    formulaOrRule:
      'Friedel-Crafts alkylation requires an sp³ C–X bond capable of generating a carbocation/polarized complex with AlCl₃. Vinyl and aryl halides (sp² C–X) have partial double-bond character via resonance and do NOT react.',
    explanation:
      'Isopropyl chloride easily forms the secondary isopropyl carbocation (CH₃)₂CH⁺ with AlCl₃ to yield cumene (isopropylbenzene). In chloroethene, chlorobenzene, and bromobenzene, the halogen lone pair delocalizes into the π-system, giving the C–X bond partial double-bond character and making vinyl/aryl cations too unstable to form.',
    conceptGapCleared:
      'Reinforces why aryl and vinyl halides fail BOTH SN1/SN2 and Friedel-Crafts alkylation—resonance strengthens the sp² C–X bond and sp² carbocations are prohibitively high in energy.',
    learnSomethingNew:
      'Even though n-propyl chloride reacts with benzene/AlCl₃, the major product is STILL isopropylbenzene (cumene) because the incipient 1° carbocation undergoes a rapid 1,2-hydride shift to the 2° carbocation. To make n-propylbenzene cleanly, use Friedel-Crafts acylation (CH₃CH₂COCl/AlCl₃) followed by Clemmensen reduction!',
    jeeTrap:
      'Thinking bromobenzene works better than chlorobenzene because C–Br is weaker—neither aryl halide undergoes Friedel-Crafts alkylation.',
  },
  {
    id: 'org-hc-02',
    subject: 'organic',
    chapterId: 'org-hydrocarbons',
    chapterTitle: 'Hydrocarbons (Alkanes, Alkenes, Alkynes & Arenes)',
    classLevel: 'Class 11',
    subtopic: 'Sequential Acetylide Alkylation',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Mechanism', 'Trick'],
    sourceRef: 'Arjuna XI · Hydrocarbons Q10',
    prompt:
      'Identify X and Y in the sequence:\nHC≡CH —[(1) 1 eq NaNH₂/liq. NH₃, (2) CH₃CH₂Br]→ X —[(1) 1 eq NaNH₂/liq. NH₃, (2) CH₃CH₂Br]→ Y',
    options: [
      'X = 1-Butyne ; Y = 3-Hexyne',
      'X = 1-Butyne ; Y = 2-Hexyne',
      'X = 2-Butyne ; Y = 3-Hexyne',
      'X = 2-Butyne ; Y = 2-Hexyne',
    ],
    correctIndices: [0],
    formulaOrRule:
      'Terminal alkynes (sp C–H, pKₐ ≈ 25) are deprotonated by NaNH₂ (NH₃ pKₐ ≈ 38) to acetylide nucleophiles, which perform SN2 attack on 1° alkyl halides.',
    explanation:
      'Step 1: HC≡CH → HC≡C⁻Na⁺ + CH₃CH₂Br → CH₃CH₂–C≡CH (1-Butyne, X). Step 2: 1-Butyne still has one terminal acidic H → CH₃CH₂–C≡C⁻Na⁺ + CH₃CH₂Br → CH₃CH₂–C≡C–CH₂CH₃ (3-Hexyne, Y).',
    conceptGapCleared:
      'Shows how ethyne acts as a symmetric two-sided building block to synthesize internal alkynes cleanly—provided you use 1° alkyl halides (2° or 3° halides undergo E2 elimination instead!).',
    learnSomethingNew:
      'From Y (3-hexyne), you can dial in stereochemistry on demand: H₂ / Lindlar’s catalyst gives purely cis-3-hexene, whereas Na / liq. NH₃ (Birch reduction) gives purely trans-3-hexene!',
    jeeTrap:
      'Misnumbering CH₃CH₂–C≡C–CH₂CH₃ as 2-hexyne instead of 3-hexyne, or substituting on the same carbon twice.',
  },
  {
    id: 'org-hc-03',
    subject: 'organic',
    chapterId: 'org-hydrocarbons',
    chapterTitle: 'Hydrocarbons (Alkanes, Alkenes, Alkynes & Arenes)',
    classLevel: 'Class 11',
    subtopic: 'Kolbe’s Electrolytic Process',
    type: 'single',
    level: 'JEE Mains',
    tags: ['NCERT Trap', 'Exception'],
    sourceRef: 'Arjuna XI · Hydrocarbons Q12',
    prompt:
      'Consider the following statements regarding Kolbe’s electrolytic synthesis of alkanes:\nI. Symmetrical alkanes containing an even number of carbon atoms are prepared.\nII. Aqueous sodium or potassium salts of carboxylic acids (RCOONa) are electrolyzed.\nIII. Methane (CH₄) can be prepared by this method.\nIV. H₂ gas is liberated at the anode.\nWhich statements are CORRECT?',
    options: [
      'I and II only',
      'II and III only',
      'I, II and IV only',
      'I, II and III only',
    ],
    correctIndices: [0],
    formulaOrRule:
      'Anode (oxidation): 2 RCOO⁻ → R–R + 2 CO₂↑ + 2 e⁻. Cathode (reduction): 2 H₂O + 2 e⁻ → H₂↑ + 2 OH⁻ (pH rises during electrolysis).',
    explanation:
      'Statements I and II are correct: radical coupling of two R• radicals gives symmetrical even-carbon alkanes R–R (e.g., ethane from acetate). Statement III is FALSE because radical coupling always forms a C–C bond (minimum 2 carbons, so CH₄ cannot be made). Statement IV is FALSE because H₂ is liberated by reduction of water at the CATHODE, while alkane + CO₂ evolve at the ANODE.',
    conceptGapCleared:
      'Fixes the two classic Kolbe exam traps simultaneously: (1) which gases appear at which electrode (Anode: R–R + CO₂; Cathode: H₂), and (2) why the solution becomes increasingly alkaline (OH⁻ generated at cathode).',
    learnSomethingNew:
      'With sodium succinate (1,4-dicarboxylate), Kolbe’s electrolysis produces ETHENE; with sodium maleate/fumarate, it produces ETHYNE! And with bulky 3° acids like (CH₃)₃CCOONa, radical coupling fails and disproportionation (isobutene + isobutane) dominates.',
    jeeTrap:
      'Putting H₂ at the anode or assuming sodium formate (HCOONa) gives methane (it actually gives H₂ + CO₂ at the anode!).',
  },
  {
    id: 'org-hc-04',
    subject: 'organic',
    chapterId: 'org-hydrocarbons',
    chapterTitle: 'Hydrocarbons (Alkanes, Alkenes, Alkynes & Arenes)',
    classLevel: 'Class 12',
    subtopic: 'Free Radical Halogenation Selectivity & Stereochemistry',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Trick', 'Calculation', 'Mechanism'],
    sourceRef: 'Arjuna XI · Hydrocarbons Q6 & Lakshya XII · Hydrocarbons',
    prompt:
      'In light-induced free-radical monochlorination of 2-methylbutane (CH₃–CH(CH₃)–CH₂–CH₃) at 25°C, the relative reactivity of 3° : 2° : 1° C–H bonds is 5 : 3.8 : 1. Which statement is CORRECT?',
    options: [
      '2-Chloro-2-methylbutane (3° halide) is NOT the highest-yield product; 2-chloro-3-methylbutane (2° halide) has the single highest percentage yield (~35.2%).',
      '2-Chloro-2-methylbutane (3° halide) accounts for >75% of the total monochlorinated product.',
      'Only 3 structural monochloro isomers are possible.',
      'Free-radical bromination of 2-methylbutane also gives the 2° bromide as the major product.',
    ],
    correctIndices: [0],
    formulaOrRule:
      'Relative yield of each site = (Number of equivalent H atoms) × (Relative reactivity). Cl• is unselective (5 : 3.8 : 1), whereas Br• is highly selective (1600 : 82 : 1).',
    explanation:
      'Count sites in (CH₃)₂CH–CH₂–CH₃ (total statistical weight = 5.0 + 7.6 + 6.0 + 3.0 = 21.6): (1) 2° site (2 H): 2 × 3.8 = 7.6 (35.2% — single highest yield!); (2) 1° at C1/C1′ (6 H): 6 × 1 = 6.0 (27.8%); (3) 3° site (1 H): 1 × 5 = 5.0 (23.1%); (4) 1° at C4 (3 H): 3 × 1 = 3.0 (13.9%). In contrast, Br• (1600 : 82 : 1) yields >90% 3° bromide.',
    conceptGapCleared:
      'Destroys the blind shortcut "chlorination always gives the 3° halide as major product." Because Cl• has low selectivity, the statistical number of H atoms can outvote reactivity! Only BROMINATION reliably selects the 3° site.',
    learnSomethingNew:
      'Including stereoisomers, monochlorination of 2-methylbutane gives 4 structural isomers and 6 total stereoisomers (both 1-chloro-2-methylbutane and 2-chloro-3-methylbutane form racemic (±) pairs, while 2-chloro-2-methylbutane and 1-chloro-3-methylbutane are achiral).',
    jeeTrap:
      'Ignoring the statistical factor (number of H atoms) during chlorination, or applying Cl• selectivity ratios to Br•.',
  },
  {
    id: 'org-hc-05',
    subject: 'organic',
    chapterId: 'org-hydrocarbons',
    chapterTitle: 'Hydrocarbons (Alkanes, Alkenes, Alkynes & Arenes)',
    classLevel: 'Class 12',
    subtopic: 'Stereospecific Dichlorocarbene (:CCl₂) Addition',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Mechanism', 'Trick'],
    sourceRef: 'Lakshya XII · Haloalkanes / Hydrocarbons',
    prompt:
      'When trans-but-2-ene reacts with CHCl₃ / aq. KOH (generating singlet dichlorocarbene, :CCl₂), what is the stereochemical outcome of the cyclopropane product?',
    options: [
      'A racemic (±) mixture of trans-1,1-dichloro-2,3-dimethylcyclopropane (stereospecific syn-addition)',
      'A single meso compound (cis-1,1-dichloro-2,3-dimethylcyclopropane)',
      'A mixture of both cis- and trans-1,1-dichloro-2,3-dimethylcyclopropane (non-stereospecific)',
      'An optically pure single enantiomer of trans-1,1-dichloro-2,3-dimethylcyclopropane',
    ],
    correctIndices: [0],
    formulaOrRule:
      'Singlet carbene (:CCl₂, paired electrons in sp² + empty p) undergoes concerted, stereospecific SYN-addition to alkenes: cis-alkene → cis-cyclopropane (meso); trans-alkene → trans-cyclopropane (racemic ±).',
    explanation:
      'CHCl₃ + OH⁻ → CCl₃⁻ → :CCl₂ (singlet) + Cl⁻. Because singlet :CCl₂ adds to both carbons of trans-but-2-ene simultaneously in a single concerted step, the trans relationship of the two –CH₃ groups is strictly preserved. Attack from top and bottom faces of the planar alkene occurs with equal probability, yielding a 50:50 racemic mixture of (2R,3R) and (2S,3S)-1,1-dichloro-2,3-dimethylcyclopropane.',
    conceptGapCleared:
      'Clarifies why singlet carbenes (:CCl₂, Simmons-Smith CH₂I₂/Zn-Cu) are stereospecific while triplet carbenes (biradicals, e.g. :CH₂ from photolysis in inert gas) add stepwise and scramble cis/trans geometry.',
    learnSomethingNew:
      'Use the CAR-mnemonic for syn-addition on symmetric 2-butenes: Cis + Syn → Meso (CIS = CSM); Trans + Syn → Racemic (TSR). For anti-addition (Br₂/CCl₄), it reverses: Cis + Anti → Racemic (CAR); Trans + Anti → Meso (TAM)!',
    jeeTrap:
      'Claiming trans-2-butene + :CCl₂ gives a single enantiomer (achiral reactants NEVER produce net optical activity!) or a cis/trans mixture.',
  },

  // =========================================================================
  // CH 5: PURIFICATION & QUANTITATIVE ANALYSIS (Class 11 · Arjuna)
  // =========================================================================
  {
    id: 'org-poc-01',
    subject: 'organic',
    chapterId: 'org-purification',
    chapterTitle: 'Purification & Quantitative Analysis (POC)',
    classLevel: 'Class 11',
    subtopic: 'Lassaigne’s Test Exceptions (Hydrazine & Thiourea)',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Exception', 'NCERT Trap'],
    sourceRef: 'Arjuna XI · POC Q2 & Q3',
    prompt:
      'Which of the following nitrogen-containing compounds DOES NOT give Prussian blue colour in Lassaigne’s test for nitrogen, even though it contains nitrogen?',
    options: [
      'Hydrazine (NH₂–NH₂)',
      'Aniline (C₆H₅–NH₂)',
      'Acetamide (CH₃CONH₂)',
      'Nitrobenzene (C₆H₅–NO₂)',
    ],
    correctIndices: [0],
    formulaOrRule:
      'Lassaigne’s test detects N as NaCN (formed from Na + C + N). Compounds WITHOUT carbon (like NH₂–NH₂ or NH₂OH) cannot form NaCN and give a negative Lassaigne’s test!',
    explanation:
      'Sodium fusion forms NaCN only when both Carbon and Nitrogen are present. Hydrazine (NH₂–NH₂) contains no carbon atom, so NaCN cannot form and no Prussian blue Fe₄[Fe(CN)₆]₃ appears. (Note: similarly, diazonium salts ArN₂⁺Cl⁻ lose N₂ gas on heating before forming NaCN, so they also fail Lassaigne’s test!)',
    conceptGapCleared:
      'Students often memorize "any N-compound gives Prussian blue." In reality, Lassaigne’s test specifically detects the C–N combination (CN⁻), so carbon-free hydrazines/hydroxylamines fail, and compounds with both N and S (like thiourea NH₂CSNH₂ or sulphanilic acid) form NaSCN, giving blood-red [Fe(SCN)]²⁺ instead of Prussian blue unless excess Na breaks NaSCN into NaCN + Na₂S!',
    learnSomethingNew:
      'If you add a pinch of charcoal (carbon) or sucrose to hydrazine before sodium fusion, it WILL then form NaCN and pass Lassaigne’s test!',
    jeeTrap:
      'Thinking nitrobenzene fails because N is oxidized (sodium is a strong reducing agent—it reduces –NO₂ to NaCN smoothly!).',
  },
  {
    id: 'org-poc-02',
    subject: 'organic',
    chapterId: 'org-purification',
    chapterTitle: 'Purification & Quantitative Analysis (POC)',
    classLevel: 'Class 11',
    subtopic: 'Chromatography (Paper vs TLC Polarity)',
    type: 'single',
    level: 'JEE Mains',
    tags: ['NCERT Trap', 'Concept Gap'],
    sourceRef: 'Arjuna XI · POC Q11, Q12 & Q13',
    prompt:
      'Which statement about Paper Chromatography and Thin Layer Chromatography (TLC on silica gel) is CORRECT?',
    options: [
      'In paper chromatography, BOTH the stationary phase (water trapped in cellulose pores) and the mobile phase are liquids (partition chromatography); on a polar silica TLC plate, a less polar spot travels farther (higher Rf).',
      'In paper chromatography, solid cellulose paper is the stationary phase and water is the mobile phase (adsorption chromatography).',
      'On a silica gel TLC plate, the most polar component always has the highest Rf value.',
      'Steam distillation is used to separate benzene (b.p. 353 K) from thiophene (b.p. 357 K).',
    ],
    correctIndices: [0],
    formulaOrRule:
      'Paper chromatography = Liquid–Liquid Partition (stationary = trapped H₂O, mobile = organic solvent). Silica TLC = Solid–Liquid Adsorption (polar silica holds polar compounds tightly → lower Rf).',
    explanation:
      'Special chromatography paper contains water trapped in its cellulose fibres; this trapped liquid water acts as the stationary phase while the eluting solvent is the mobile phase (partition chromatography). On polar silica gel TLC/column chromatography, polar analytes adsorb more strongly to silica and lag behind (low Rf), whereas less polar analytes elute first (high Rf).',
    conceptGapCleared:
      'Corrects one of the most missed NCERT facts in JEE Mains: paper chromatography is NOT solid–liquid adsorption—its stationary phase is LIQUID water trapped inside the paper!',
    learnSomethingNew:
      'For the PDF column chromatography question separating benzanilide, aniline, and acetophenone on silica gel with hexane:ethyl acetate (20:80): least polar elutes first → acetophenone (C) < aniline (B) < benzanilide (A) (strongest H-bonding amide holds tightest to silica).',
    jeeTrap:
      'Assuming "paper" means solid stationary phase, or thinking higher Rf means more polar on silica.',
  },
  {
    id: 'org-poc-03',
    subject: 'organic',
    chapterId: 'org-purification',
    chapterTitle: 'Purification & Quantitative Analysis (POC)',
    classLevel: 'Class 11',
    subtopic: 'Carius Phosphorus & Kjeldahl Nitrogen Estimation',
    type: 'numerical',
    level: 'JEE Mains',
    tags: ['Calculation', 'NCERT Trap'],
    sourceRef: 'Arjuna XI · POC Q10',
    prompt:
      '2.79 g of an organic compound heated in a Carius tube with conc. HNO₃ produced H₃PO₄, which was precipitated as Mg(NH₄)PO₄ and ignited to give 1.332 g of Mg₂P₂O₇ (M = 222 g/mol, atomic mass of P = 31). Calculate the percentage of phosphorus (%P) in the compound (answer to two decimal places).',
    numericalAnswer: 13.33,
    numericalTolerance: 0.05,
    numericalUnit: '%',
    formulaOrRule:
      '%P = (62 / 222) × (mass of Mg₂P₂O₇ / mass of organic compound) × 100.',
    explanation:
      'Moles of Mg₂P₂O₇ = 1.332 / 222 = 0.006 mol. Since 1 mol Mg₂P₂O₇ contains 2 mol P atoms, moles of P = 2 × 0.006 = 0.012 mol. Mass of P = 0.012 × 31 = 0.372 g. Therefore, %P = (0.372 / 2.79) × 100 = 13.33%.',
    conceptGapCleared:
      'Students frequently forget the factor of 2 in Mg₂P₂O₇ (writing 31/222 instead of 62/222), cutting the answer in half! Always track atom stoichiometry (POAC): 2 P → 1 Mg₂P₂O₇.',
    learnSomethingNew:
      'For the parallel Kjeldahl problem in the same PDF (0.257 g sample, 50 mL N/10 HCl, back-titrated with 23.2 mL N/10 NaOH): %N = 1.4 × 0.1 × (50 − 23.2) / 0.257 = 14.6%. Remember Kjeldahl FAILS for nitro, azo, and ring-nitrogen (pyridine) compounds!',
    jeeTrap:
      'Using 31/222 instead of 62/222, or using the molar mass of Mg(NH₄)PO₄ instead of ignited Mg₂P₂O₇.',
  },
  {
    id: 'org-poc-04',
    subject: 'organic',
    chapterId: 'org-purification',
    chapterTitle: 'Purification & Quantitative Analysis (POC)',
    classLevel: 'Class 11',
    subtopic: 'Combustion Stoichiometry & Empirical Formula',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Calculation', 'Multi-Concept'],
    sourceRef: 'Arjuna XI · POC Q4 & Q15',
    prompt:
      'Urea (H₂NCONH₂, M = 60 g/mol) is manufactured from CO₂ + 2 NH₃. If complete combustion of 236 kg of a saturated alkane (CₙH₂ₙ₊₂) supplies the exact CO₂ needed to manufacture 999.6 kg of urea, what is the molecular formula of the alkane?',
    options: [
      'C₁₂H₂₆',
      'C₁₀H₂₂',
      'C₁₃H₂₈',
      'C₈H₁₈',
    ],
    correctIndices: [0],
    formulaOrRule:
      'POAC on Carbon: n × moles(CₙH₂ₙ₊₂) = moles(CO₂) = moles(urea) = 999600 / 60 = 16660 mol.',
    explanation:
      'Moles of urea = 999,600 g / 60 g·mol⁻¹ = 16,660 mol → requires 16,660 mol CO₂. Moles of alkane = 236,000 / (14n + 2). By carbon conservation: n × 236,000 / (14n + 2) = 16,660 → 236,000n = 233,240n + 33,320 → 2,760n = 33,320 → n ≈ 12.07 ≈ 12. Thus the alkane is C₁₂H₂₆ (dodecane).',
    conceptGapCleared:
      'Demonstrates the power of Principle of Atom Conservation (POAC) in organic quantitative analysis—no balanced chemical equations needed, just equate total moles of Carbon atoms!',
    learnSomethingNew:
      'Check the penicillin formula problem from the same sheet: 9.58% S with 1 S atom gives M = 32/0.0958 = 334 g/mol → multiplying each % by 334 and dividing by atomic weight immediately pops out C₁₆H₁₈N₂O₄S (Penicillin G)!',
    jeeTrap:
      'Forgetting the "+2" hydrogen mass in (14n + 2) or mixing up kg and g.',
  },

  // =========================================================================
  // CH 6: OPTICAL ISOMERISM & STEREOCHEMISTRY (Class 12 · Lakshya)
  // =========================================================================
  {
    id: 'org-opt-01',
    subject: 'organic',
    chapterId: 'org-optical',
    chapterTitle: 'Optical Isomerism & Stereochemistry',
    classLevel: 'Class 12',
    subtopic: 'CIP Priority & R/S Configuration on Fischer Projections',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Trick', 'Concept Gap'],
    sourceRef: 'Lakshya XII · Optical Isomerism Q1',
    prompt:
      'Consider the Fischer projection of 2-hydroxypropanoic acid (lactic acid) drawn with –COOH at the top, –CH₃ at the bottom, –H on the left, and –OH on the right. What is its absolute (R/S) and D/L configuration?',
    options: [
      '(S) and D-lactic acid',
      '(R) and D-lactic acid',
      '(R) and L-lactic acid',
      '(S) and L-lactic acid',
    ],
    correctIndices: [1],
    formulaOrRule:
      'CIP priority at C-2: (1) –OH > (2) –COOH > (3) –CH₃ > (4) –H. On a Fischer projection, when priority #4 is on a HORIZONTAL bond (wedged toward you), REVERSE the apparent clockwise/anticlockwise direction!',
    explanation:
      'Priorities at C-2: 1 = –OH (right, 3 o’clock), 2 = –COOH (top, 12 o’clock), 3 = –CH₃ (bottom, 6 o’clock), 4 = –H (left, horizontal). Tracing 1 → 2 → 3 goes anticlockwise (3 → 12 → 6 o’clock, apparent S). Because priority #4 (–H) lies on a HORIZONTAL bond pointing toward the viewer, we reverse S → (R). Furthermore, with the highest-oxidized carbon (–COOH) at the top, –OH on the right defines the D-configuration → (R) and D-lactic acid.',
    conceptGapCleared:
      'Reinforces the two-step Fischer rule: trace 1 → 2 → 3 on the clock face (3 → 12 → 6 is counter-clockwise), then flip if #4 is horizontal. Meanwhile D/L depends ONLY on whether –OH sits on the right (D) or left (L) when the highest-oxidized carbon is at the top—it has NO fixed link to (+)/(−) optical rotation!',
    learnSomethingNew:
      'Fun fact: naturally occurring D-glyceraldehyde is (+)-(R), whereas D-lactic acid (same stereochemical lineage!) is (−)-(R), and L-(+)-lactic acid (found in muscles) is (S)! Never equate D with (+) or with R.',
    jeeTrap:
      'Forgetting to reverse the 1→2→3 direction when the lowest-priority group lies on a horizontal Fischer arm.',
  },
  {
    id: 'org-opt-02',
    subject: 'organic',
    chapterId: 'org-optical',
    chapterTitle: 'Optical Isomerism & Stereochemistry',
    classLevel: 'Class 12',
    subtopic: 'Specific Rotation & Enantiomeric Excess (ee) Trick',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Calculation', 'Trick', 'Mechanism'],
    sourceRef: 'Lakshya XII · Optical Isomerism / Haloalkanes Q5',
    prompt:
      'Pure (S)-(+)-2-bromooctane has specific rotation [α] = +36°. A sample of optically pure (S)-(+)-2-bromooctane is partially reacted with NaBr in acetone so that 25% of the molecules undergo SN2 bromide-for-bromide exchange (Walden inversion) while 75% remain untouched. What is the specific rotation of the resulting mixture?',
    options: [
      '+18° (50% enantiomeric excess of S)',
      '+27° (75% enantiomeric excess of S)',
      '+9° (25% enantiomeric excess of S)',
      '0° (completely racemic)',
    ],
    correctIndices: [0],
    formulaOrRule:
      'Each molecule inverted converts +1 of (S) into +1 of (R), canceling TWO molecules of net rotation! Enantiomeric excess (ee) = |%S − %R| = |75% − 25%| = 50%. Observed [α] = 0.50 × (+36°) = +18°.',
    explanation:
      'After 25% of (S)-2-bromooctane inverts via SN2, the mixture consists of 75% (S)-(+) and 25% (R)-(−). The 25% (R) cancels an equal 25% of (S) to form 50% racemic (±) mixture, leaving 50% excess pure (S). Therefore, observed [α] = 0.50 × (+36°) = +18°.',
    conceptGapCleared:
      'Destroys the #1 optical-activity calculation trap in JEE: "25% inversion leaves 75% rotation (+27°)." WRONG! Because the inverted product is the OPPOSITE enantiomer (rotation −36°), 25% inversion wipes out 50% of the optical activity, and 50% inversion yields complete racemization (0°)!',
    learnSomethingNew:
      'This exact principle explains the Hughes-Ingold kinetic proof of SN2 inversion using radioactive iodide (¹³¹I⁻): the rate of racemization of optically active 2-iodooctane is ALWAYS EXACTLY TWICE the rate of radioactive ¹³¹I incorporation (k_rac = 2 k_exchange)!',
    jeeTrap:
      'Multiplying 0.75 × 36° = +27° instead of (0.75 − 0.25) × 36° = +18°.',
  },
  {
    id: 'org-opt-03',
    subject: 'organic',
    chapterId: 'org-optical',
    chapterTitle: 'Optical Isomerism & Stereochemistry',
    classLevel: 'Class 12',
    subtopic: 'Symmetry Elements, Meso Compounds & Atropisomerism',
    type: 'multiple',
    level: 'JEE Adv',
    tags: ['Exception', 'Multi-Concept', 'Concept Gap'],
    sourceRef: 'Lakshya XII · Optical Isomerism Q7 & Q14',
    prompt:
      'Which of the following species are OPTICALLY ACTIVE (chiral, non-superimposable on their mirror image)?',
    options: [
      '6,6′-Dinitrodiphenic acid (2,2′-dicarboxy-6,6′-dinitrobiphenyl)',
      'Penta-2,3-diene (CH₃–CH=C=CH–CH₃)',
      'trans-1,2-Dimethylcyclopropane',
      'meso-Tartaric acid (2R,3S-dihydroxybutanedioic acid)',
    ],
    correctIndices: [0, 1, 2],
    formulaOrRule:
      'A molecule is chiral if and only if it lacks ALL improper axes of symmetry Sₙ (including Plane of Symmetry σ = S₁ and Center of Inversion i = S₂). Chiral carbon atoms are NOT mandatory!',
    explanation:
      '(A) Correct: bulky ortho –NO₂ and –COOH groups lock the two benzene rings perpendicular to each other, preventing C–C bond rotation and creating resolvable atropisomers (axial chirality, no POS/COS). (B) Correct: an unsymmetrically substituted even-cumulene (allene) has orthogonal end planes and lacks POS/COS → chiral without any chiral carbon! (C) Correct: trans-1,2-dimethylcyclopropane has a C₂ axis (which does NOT destroy chirality!) and NO POS or COS → optically active pair of enantiomers. (D) Incorrect: meso-tartaric acid has an internal plane of symmetry (POS) and is optically inactive.',
    conceptGapCleared:
      'Dispels two fatal stereochemistry myths: (1) "No chiral carbon = optically inactive" (FALSE: allenes & ortho-substituted biphenyls are chiral!), and (2) "Any symmetry axis makes a molecule achiral" (FALSE: a proper C₂ axis is completely compatible with chirality, as in trans-1,2-dimethylcyclopropane!).',
    learnSomethingNew:
      'Beware of S₄ (alternating axis of symmetry): 1,3,5,7-tetra-substituted cyclooctatetraene or specific tetramethyl-spiro derivatives can lack BOTH a plane of symmetry (σ) and a center of symmetry (i), yet STILL be achiral because they possess an S₄ axis!',
    jeeTrap:
      'Rejecting trans-1,2-dimethylcyclopropane because it has a C₂ axis, or rejecting biphenyl/allene because they lack chiral sp³ carbons.',
  },
  {
    id: 'org-opt-04',
    subject: 'organic',
    chapterId: 'org-optical',
    chapterTitle: 'Optical Isomerism & Stereochemistry',
    classLevel: 'Class 12',
    subtopic: 'Counting Stereoisomers with Pseudo-Asymmetric Centers',
    type: 'numerical',
    level: 'JEE Adv',
    tags: ['Calculation', 'Exception', 'Trick'],
    sourceRef: 'Lakshya XII · Optical Isomerism Q19',
    prompt:
      'How many total stereoisomers exist for 2,3,4-trihydroxyglutaric acid, HOOC–CH(OH)–CH(OH)–CH(OH)–COOH?',
    numericalAnswer: 4,
    numericalTolerance: 0,
    numericalUnit: 'stereoisomers',
    formulaOrRule:
      'Symmetrical molecule with odd number n = 3 chiral-like carbons: Total stereoisomers = 2^(n−1) = 4, consisting of 2 optically active enantiomers (R,_,R and S,_,S) + 2 distinct MESO diastereomers (R,r,S and R,s,S)!',
    explanation:
      'C-2 and C-4 are equivalent stereocenters, while C-3 is a pseudo-asymmetric center: (1) (2R,4R) and (2S,4S) form 1 enantiomeric pair (here C-3 has two identical R or S ligands, so C-3 is NOT stereogenic → 2 optically active isomers). (2) When C-2 is (R) and C-4 is (S), the two ligands on C-3 differ in configuration (R vs S), so C-3 becomes a pseudo-asymmetric center with two distinct meso forms: (2R,3r,4S) and (2R,3s,4S). Total = 2 active + 2 meso = 4 stereoisomers.',
    conceptGapCleared:
      'Clears the standard mistake of answering 3 (thinking there is only 1 meso form as in tartaric acid) or 8 (using 2³ blindly). In odd-n symmetrical chains, the central carbon doubles the meso count!',
    learnSomethingNew:
      'Lowercase (r) and (s) denote pseudo-asymmetric stereocenters (using the CIP rule that R has higher priority than S). Notice that a mirror reflection leaves (r) as (r) and (s) as (s) while swapping R ↔ S—confirming both are achiral meso isomers!',
    jeeTrap:
      'Using 2³ = 8 or forgetting that (2R,3r,4S) and (2R,3s,4S) are TWO distinct meso diastereomers.',
  },

  // =========================================================================
  // CH 7: HALOALKANES & HALOARENES (Class 12 · Lakshya)
  // =========================================================================
  {
    id: 'org-hal-01',
    subject: 'organic',
    chapterId: 'org-haloalkanes',
    chapterTitle: 'Haloalkanes & Haloarenes',
    classLevel: 'Class 12',
    subtopic: 'SNAr Rate Order & Fluoride Reactivity',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Exception', 'Mechanism', 'Trick'],
    sourceRef: 'Lakshya XII · Haloalkanes Q2',
    prompt:
      'Which of the following aryl halides reacts FASTEST with CH₃ONa in methanol via Nucleophilic Aromatic Substitution (SNAr)?',
    options: [
      '1-Fluoro-2,4-dinitrobenzene',
      '1-Chloro-2,4-dinitrobenzene',
      '1-Bromo-2,4-dinitrobenzene',
      '1-Iodo-2,4-dinitrobenzene',
    ],
    correctIndices: [0],
    formulaOrRule:
      'In SNAr (addition-elimination via Meisenheimer complex), the RATE-DETERMINING STEP is nucleophilic attack (C–X bond does NOT break in the RDS!). High electronegativity of F stabilizes the carbanion intermediate → Ar–F >> Ar–Cl > Ar–Br > Ar–I.',
    explanation:
      'Unlike SN1/SN2 where C–X cleavage is rate-determining (making R–I fastest and R–F slowest), in SNAr the first step (formation of the negatively charged Meisenheimer σ-complex) is slow. Fluorine’s intense −I pull makes the ipso carbon most electrophilic and stabilizes the anionic intermediate best, making Ar–F react hundreds of times faster than Ar–Cl/Br/I!',
    conceptGapCleared:
      'Reverses the reflexive "weakest C–X bond reacts fastest" rule whenever the mechanism switches from aliphatic SN1/SN2 to aromatic SNAr. Always identify WHICH bond forms or breaks in the RDS!',
    learnSomethingNew:
      'This is the exact chemistry behind Sanger’s Reagent (1-fluoro-2,4-dinitrobenzene, FDNB) used to sequence the N-terminal amino acid of proteins (like insulin) under mild conditions!',
    jeeTrap:
      'Picking 1-iodo-2,4-dinitrobenzene by applying SN2 leaving-group order (I⁻ > Br⁻ > Cl⁻ > F⁻) to SNAr.',
  },
  {
    id: 'org-hal-02',
    subject: 'organic',
    chapterId: 'org-haloalkanes',
    chapterTitle: 'Haloalkanes & Haloarenes',
    classLevel: 'Class 12',
    subtopic: 'Bredt’s Rule & Bridgehead Halide Inertness',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Exception', 'Mechanism'],
    sourceRef: 'Lakshya XII · Haloalkanes Q9',
    prompt:
      '1-Bromobicyclo[2.2.1]heptane (1-bromonorbornane) is virtually unreactive toward BOTH SN1 (AgNO₃/EtOH) and SN2 (NaI/acetone). What is the fundamental reason?',
    options: [
      'The rigid bicyclic cage prevents backside SN2 attack AND cannot flatten to a planar sp² carbocation at the bridgehead carbon (Bredt’s rule / angle strain).',
      'The C–Br bond at a bridgehead carbon is a double bond.',
      'Bromide is too poor a leaving group in bicyclic systems.',
      'It rapidly undergoes E2 elimination to give a bridgehead alkene instead.',
    ],
    correctIndices: [0],
    formulaOrRule:
      'Bridgehead halides in small cages ([2.2.1], [2.2.2]) resist SN2 (backside blocked by cage), SN1 (bridgehead cannot become trigonal planar sp²), AND E2 (Bredt’s rule forbids bridgehead double bonds in rings < 8 atoms).',
    explanation:
      'In 1-bromobicyclo[2.2.1]heptane: (1) Backside of the C–Br bond lies INSIDE the bicyclic cage, making SN2 sterically impossible. (2) Forming a carbocation requires flattening the bridgehead carbon to 120° sp², which introduces prohibitive angle strain across the 5-membered bridges—slowing SN1 by >10¹⁰ times relative to tert-butyl bromide! (3) E2 is also blocked by Bredt’s rule.',
    conceptGapCleared:
      'Shows that "3° halide = fast SN1" is NOT universal—the 3° carbon must actually be able to achieve trigonal planar geometry! As the cage enlarges (e.g., [3.3.3] or [4.4.4]), flexibility returns and SN1 speeds back up.',
    learnSomethingNew:
      'Notice the subtle contrast: 1-bromoadamantane (built from three strain-free chair cyclohexanes) undergoes SN1 MUCH faster than 1-bromonorbornane (though still ~10³ slower than t-BuBr), while still being 100% dead toward SN2!',
    jeeTrap:
      'Assuming a 3° bridgehead halide reacts faster than t-BuBr in SN1 because it has three alkyl chains attached.',
  },
  {
    id: 'org-hal-03',
    subject: 'organic',
    chapterId: 'org-haloalkanes',
    chapterTitle: 'Haloalkanes & Haloarenes',
    classLevel: 'Class 12',
    subtopic: 'Ambident Nucleophiles (KCN vs AgCN & KNO₂ vs AgNO₂)',
    type: 'multiple',
    level: 'JEE Mains',
    tags: ['NCERT Trap', 'Concept Gap'],
    sourceRef: 'Lakshya XII · Haloalkanes Q11',
    prompt:
      'Which of the following reactions of ethyl bromide (CH₃CH₂Br) yield the CORRECT major product?',
    options: [
      'CH₃CH₂Br + KCN (alc.) → CH₃CH₂CN (propanenitrile)',
      'CH₃CH₂Br + AgCN (alc.) → CH₃CH₂NC (ethyl isocyanide)',
      'CH₃CH₂Br + KNO₂ → CH₃CH₂–O–N=O (ethyl nitrite)',
      'CH₃CH₂Br + AgNO₂ → CH₃CH₂–O–N=O (ethyl nitrite)',
    ],
    correctIndices: [0, 1, 2],
    formulaOrRule:
      'Ionic KCN / KNO₂ dissociate freely → attack via C (stronger C–C bond in CN⁻) or O⁻ (higher charge density in NO₂⁻). Covalent AgCN / AgNO₂ block the bonded atom (Ag–C / Ag–O) → attack via the free N lone pair!',
    explanation:
      '(A) Correct: K⁺CN⁻ is ionic; carbon attacks to form the stronger C–C bond (CH₃CH₂CN). (B) Correct: Ag–C≡N is largely covalent, leaving only the nitrogen lone pair free to attack → CH₃CH₂NC. (C) Correct: K⁺[O–N=O]⁻ is ionic; the negatively charged oxygen attacks → ethyl nitrite (CH₃CH₂ONO). (D) Incorrect: Ag–O–N=O is covalent, forcing attack through nitrogen → nitroethane (CH₃CH₂NO₂)!',
    conceptGapCleared:
      'Unifies both NCERT ambident pairs under one clean principle (Ionic vs Covalent): K-salts react as free anions (CN⁻ via C; NO₂⁻ via O⁻), whereas Ag-salts are covalently tied up at C/O so BOTH AgCN and AgNO₂ attack through NITROGEN!',
    learnSomethingNew:
      'Bonus check: Ag⁺ also pulls off Br⁻ (SN1-like carbocationic character), favouring attack by the harder/more electronegative or lone-pair-available atom according to HSAB theory.',
    jeeTrap:
      'Swapping KNO₂ (gives nitrite, R–ONO) and AgNO₂ (gives nitroalkane, R–NO₂).',
  },
  {
    id: 'org-hal-04',
    subject: 'organic',
    chapterId: 'org-haloalkanes',
    chapterTitle: 'Haloalkanes & Haloarenes',
    classLevel: 'Class 12',
    subtopic: 'Neighboring Group Participation (NGP) & Retention',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Mechanism', 'Trick'],
    sourceRef: 'Lakshya XII · Haloalkanes Q16',
    prompt:
      'Mustard gas analogue CH₃CH₂–S–CH₂–CH₂–Cl hydrolyzes in aqueous ethanol ~10,000 times faster than CH₃CH₂–CH₂–CH₂–Cl, and if the β-carbon is stereolabeled, the substitution proceeds with RETENTION of configuration. Why?',
    options: [
      'Sulfur performs intramolecular backside attack to form a cyclic episulfonium ion (1st inversion), followed by water opening the ring from the backside (2nd inversion = net retention).',
      'It proceeds via a frontside SNi mechanism without any intermediate.',
      'Sulfur stabilizes a free primary carbocation via resonance.',
      'It proceeds via E2 elimination followed by Markovnikov addition of water.',
    ],
    correctIndices: [0],
    formulaOrRule:
      'NGP (anchimeric assistance): Two consecutive SN2 inversions = NET RETENTION of stereochemistry + massive rate acceleration due to favourable 3-membered cyclic intermediate formation.',
    explanation:
      'The lone pair on the β-sulfur atom intramolecularly displaces Cl⁻ (SN2 #1, inversion) to form a strained 3-membered cyclic episulfonium ion. Water then attacks the ring carbon from the backside (SN2 #2, second inversion). Double inversion equals net RETENTION, and the intramolecular RDS causes ~10⁴-fold rate acceleration.',
    conceptGapCleared:
      'Reveals why "retention of configuration" does NOT always mean SNi—in β-halo sulfides, β-halo amines, and α-bromopropanoate (with –COO⁻), NGP delivers double inversion (= retention) plus huge kinetic acceleration!',
    learnSomethingNew:
      'In β-chloroethyl ethyl sulfide labeled with ¹³C at the –CH₂Cl carbon, the cyclic episulfonium ion is symmetric—so water attacks BOTH ring carbons equally, scrambling the ¹³C label 50:50 between the α and β positions!',
    jeeTrap:
      'Guessing "SN1 racemization" because the reaction is fast in aqueous ethanol, or forgetting that two inversions = retention.',
  },

  // =========================================================================
  // CH 8: ALCOHOLS, PHENOLS & ETHERS (Class 12 · Lakshya)
  // =========================================================================
  {
    id: 'org-alc-01',
    subject: 'organic',
    chapterId: 'org-alcohols',
    chapterTitle: 'Alcohols, Phenols & Ethers',
    classLevel: 'Class 12',
    subtopic: 'Glycerol + Excess HI (Reduction to 2-Iodopropane)',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Exception', 'Mechanism', 'NCERT Trap'],
    sourceRef: 'Lakshya XII · Alcohols Q3',
    prompt:
      'What is the final major organic product when glycerol (propane-1,2,3-triol) is heated with EXCESS concentrated HI?',
    options: [
      '2-Iodopropane (CH₃–CH(I)–CH₃)',
      '1,2,3-Triiodopropane',
      'Allyl iodide (CH₂=CH–CH₂I)',
      '1-Iodopropane (CH₃–CH₂–CH₂I)',
    ],
    correctIndices: [0],
    formulaOrRule:
      'Vicinal diiodides spontaneously eliminate I₂ to form alkenes! Glycerol + excess HI → [1,2,3-triiodopropane] −I₂→ allyl iodide + HI → 1,2-diiodopropane −I₂→ propene + HI → 2-iodopropane.',
    explanation:
      'Step 1: Three –OH groups convert to unstable 1,2,3-triiodopropane. Step 2: Vicinal iodines spontaneously eliminate I₂ → CH₂=CH–CH₂I (allyl iodide — stops here if HI is limited/warm!). Step 3: With EXCESS HI, Markovnikov addition gives CH₃–CH(I)–CH₂I, which AGAIN eliminates I₂ to propene (CH₃–CH=CH₂). Step 4: Final Markovnikov addition of HI to propene gives stable 2-iodopropane!',
    conceptGapCleared:
      'Clears one of the most famous multi-step organic traps in JEE: stopping at 1,2,3-triiodopropane or allyl iodide. Vicinal C–I bonds are too weak and sterically crowded to survive—they eliminate I₂ twice in succession until only an isolated 2-iodopropane remains!',
    learnSomethingNew:
      'Watch the reagent quantity carefully: Glycerol + limited HI (or PI₃) gives ALLYL IODIDE (CH₂=CH–CH₂I), whereas Glycerol + EXCESS HI goes all the way to 2-IODOPROPANE!',
    jeeTrap:
      'Picking 1,2,3-triiodopropane (does not exist stably) or forgetting the second HI addition → propene → 2-iodopropane.',
  },
  {
    id: 'org-alc-02',
    subject: 'organic',
    chapterId: 'org-alcohols',
    chapterTitle: 'Alcohols, Phenols & Ethers',
    classLevel: 'Class 12',
    subtopic: 'Acid-Catalyzed Dehydration with 1,2-Methanide Shift',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Mechanism', 'Trick'],
    sourceRef: 'Lakshya XII · Alcohols Q7',
    prompt:
      'When 3,3-dimethylbutan-2-ol is heated with concentrated H₂SO₄ (acid-catalyzed dehydration), what is the MAJOR alkene formed?',
    options: [
      '2,3-Dimethylbut-2-ene (tetrasubstituted alkene)',
      '3,3-Dimethylbut-1-ene (unrearranged alkene)',
      '2,3-Dimethylbut-1-ene (disubstituted alkene)',
      '2-Methylpent-2-ene',
    ],
    correctIndices: [0],
    formulaOrRule:
      'E1 dehydration of alcohols passes through a carbocation: protonation → H₂O loss (2° carbocation) → 1,2-methyl (methanide) shift (3° carbocation) → Saytzeff (Zaitsev) deprotonation to most substituted alkene.',
    explanation:
      'Protonation and loss of H₂O from (CH₃)₃C–CH(OH)–CH₃ yields the secondary carbocation (CH₃)₃C–CH⁺–CH₃. A rapid 1,2-methanide (–CH₃) shift forms the much more stable tertiary carbocation (CH₃)₂C⁺–CH(CH₃)₂. Deprotonation via Zaitsev’s rule forms tetrasubstituted 2,3-dimethylbut-2-ene (12 α-H atoms) as the major product (~80%).',
    conceptGapCleared:
      'Highlights the difference between E1 alcohol dehydration (rearranges to tetrasubstituted 2,3-dimethylbut-2-ene) and POCl₃/pyridine or Chugaev/acetate pyrolysis (no carbocation → gives unrearranged 3,3-dimethylbut-1-ene!).',
    learnSomethingNew:
      'Need the unrearranged terminal alkene 3,3-dimethylbut-1-ene from 3,3-dimethylbutan-2-ol in JEE? Convert the alcohol to its tosylate and treat with bulky t-BuOK (E2), or use Chugaev xanthate pyrolysis (syn-elimination, zero rearrangement)!',
    jeeTrap:
      'Picking 3,3-dimethylbut-1-ene by eliminating H₂O directly without checking for carbocation rearrangement.',
  },
  {
    id: 'org-alc-03',
    subject: 'organic',
    chapterId: 'org-alcohols',
    chapterTitle: 'Alcohols, Phenols & Ethers',
    classLevel: 'Class 12',
    subtopic: 'Phenol Orientation, Bromination & Oxidation Deduction',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Multi-Concept', 'Trick'],
    sourceRef: 'Lakshya XII · Alcohols & Phenols Q12',
    prompt:
      'An aromatic compound X (C₈H₁₀O) is soluble in aqueous NaOH (but insoluble in aqueous NaHCO₃) and reacts rapidly with Br₂/H₂O to give a white precipitate of a TRIBROMO derivative (C₈H₇OBr₃). Which of the following isomers MUST X be?',
    options: [
      '3-Ethylphenol (m-ethylphenol)',
      '2-Ethylphenol (o-ethylphenol)',
      '4-Ethylphenol (p-ethylphenol)',
      '2,6-Dimethylphenol',
    ],
    correctIndices: [0],
    formulaOrRule:
      'Br₂/H₂O brominates ALL FREE ortho and para positions relative to the strongly activating –OH group of a phenol! To obtain a TRIBROMO derivative, BOTH ortho positions (C-2, C-6) AND the para position (C-4) MUST be unsubstituted → substituent must be META (C-3)!',
    explanation:
      'Soluble in NaOH but not NaHCO₃ confirms a phenol. In 3-ethylphenol, positions 2, 4, and 6 (both ortho and para to –OH) are all unoccupied, so Br₂/H₂O rapidly substitutes all three to form 2,4,6-tribromo-3-ethylphenol (C₈H₇OBr₃). By contrast, 2-ethylphenol and 4-ethylphenol have only TWO free o/p sites (giving dibromo products), and 2,6-dimethylphenol has only ONE free site (giving a monobromo product).',
    conceptGapCleared:
      'Gives an instant structural-deduction shortcut for JEE organic roadmaps: "Phenol + Br₂/H₂O → tribromo product" IMMEDIATELY locks every other substituent into META positions (C-3 and/or C-5)!',
    learnSomethingNew:
      'Watch out for one famous exception to the rule above: 4-hydroxybenzoic acid (p-hydroxybenzoic acid) and 4-hydroxybenzenesulphonic acid ALSO give 2,4,6-tribromophenol with Br₂/H₂O because Br⁺ performs ipso-substitution, kicking out –COOH (as CO₂) or –SO₃H!',
    jeeTrap:
      'Forgetting that 2-ethylphenol and 4-ethylphenol can only take 2 bromines (not 3), or missing the ipso-decarboxylation exception for salicylic/p-hydroxybenzoic acid.',
  },
  {
    id: 'org-alc-04',
    subject: 'organic',
    chapterId: 'org-alcohols',
    chapterTitle: 'Alcohols, Phenols & Ethers',
    classLevel: 'Class 12',
    subtopic: 'Ether Cleavage with Cold vs Hot HI (SN1 vs SN2)',
    type: 'multiple',
    level: 'JEE Adv',
    tags: ['Mechanism', 'Exception', 'NCERT Trap'],
    sourceRef: 'Lakshya XII · Ethers Q18',
    prompt:
      'Which of the following ether cleavages with 1 equivalent of anhydrous/cold HI yield the CORRECT major products?',
    options: [
      '(CH₃)₃C–O–CH₃ + HI → (CH₃)₃C–I + CH₃OH',
      'C₆H₅–CH₂–O–CH₂CH₃ + HI → C₆H₅–CH₂I + CH₃CH₂OH',
      'C₆H₅–O–CH₃ (anisole) + HI → C₆H₅–OH + CH₃I',
      'CH₃–CH₂–O–CH₃ + HI → CH₃CH₂I + CH₃OH',
    ],
    correctIndices: [0, 1, 2],
    formulaOrRule:
      'Ether + 1 eq HI: (1) If either group forms a super-stable carbocation (3°, benzyl, allyl) → SN1 path, so I⁻ attaches to the BULKIER/more stable carbocation! (2) If both are 1°/2° → SN2 path, so I⁻ attacks the LESS hindered (smaller) alkyl group! (3) Aryl C–O never cleaves → always yields phenol.',
    explanation:
      '(A) Correct: t-butyl carbocation forms via SN1 → t-BuI + MeOH! (B) Correct: benzyl carbocation (PhCH₂⁺) forms via SN1 → benzyl iodide + ethanol. (C) Correct: aryl–O bond has partial double-bond character and sp² carbon resists SN2 → always gives phenol + CH₃I. (D) Incorrect: both ethyl and methyl are 1° → SN2 dominates, so I⁻ attacks the LESS hindered methyl carbon to yield CH₃I + CH₃CH₂OH!',
    conceptGapCleared:
      'Prevents the #1 ether cleavage blunder in JEE: blindly putting iodide on the smaller alkyl group for ALL ethers. Always check FIRST whether one side can form a 3°/benzyl/allyl carbocation (SN1 flips the regioselectivity!).',
    learnSomethingNew:
      'Wait—what about (CH₃)₃C–O–CH₃ with anhydrous HI in a NON-POLAR solvent (like benzene/ether) vs aqueous HI? In polar protic/aqueous HI, SN1 dominates giving t-BuI + MeOH (NCERT standard!); in strictly non-polar aprotic media, SN2 can shift toward MeI + t-BuOH. For JEE Mains & Adv, always follow the NCERT SN1 rule for 3°/benzyl ethers!',
    jeeTrap:
      'Giving CH₃I + t-BuOH for tert-butyl methyl ether + HI, or giving iodobenzene + methanol for anisole + HI.',
  },

  // =========================================================================
  // CH 9: ALDEHYDES, KETONES & CARBOXYLIC ACIDS (Class 12 · Lakshya)
  // =========================================================================
  {
    id: 'org-carb-01',
    subject: 'organic',
    chapterId: 'org-carbonyls',
    chapterTitle: 'Aldehydes, Ketones & Carboxylic Acids',
    classLevel: 'Class 12',
    subtopic: 'NaHSO₃ Adduct Selectivity & Separation',
    type: 'single',
    level: 'JEE Mains',
    tags: ['NCERT Trap', 'Trick'],
    sourceRef: 'Lakshya XII · Carbonyls Q4',
    prompt:
      'Which of the following carbonyl compounds DOES NOT form a crystalline white bisulphite adduct with saturated aqueous NaHSO₃?',
    options: [
      'Acetophenone (C₆H₅–CO–CH₃)',
      'Acetaldehyde (CH₃–CHO)',
      'Acetone (CH₃–CO–CH₃)',
      'Benzaldehyde (C₆H₅–CHO)',
    ],
    correctIndices: [0],
    formulaOrRule:
      'NaHSO₃ adduct formation is highly sensitive to steric hindrance + reduced electrophilicity: works for ALL aldehydes (including PhCHO) and unhindered aliphatic methyl ketones (and cyclic ketones like cyclohexanone), but FAILS for aromatic ketones (acetophenone, benzophenone) and bulky ketones (diethyl ketone).',
    explanation:
      'The bulky HSO₃⁻ / SO₃²⁻ nucleophile cannot add smoothly to acetophenone because the phenyl ring both sterically hinders the carbonyl carbon AND reduces its electrophilicity via +M resonance. Therefore, NaHSO₃ cleanly separates benzaldehyde (forms solid adduct) from acetophenone (remains unreacted)!',
    conceptGapCleared:
      'Clears the misconception that "all methyl ketones react with NaHSO₃." Acetophenone IS a methyl ketone (gives a positive iodoform test!), yet it FAILS the NaHSO₃ test due to phenyl conjugation + steric bulk!',
    learnSomethingNew:
      'Notice the classic JEE distinction table for Acetophenone vs Benzaldehyde: (i) Tollens’ & NaHSO₃ → positive ONLY for benzaldehyde; (ii) Iodoform (I₂/NaOH) → positive ONLY for acetophenone!',
    jeeTrap:
      'Thinking benzaldehyde fails NaHSO₃ (it passes!) or thinking acetophenone passes NaHSO₃ because it is a methyl ketone.',
  },
  {
    id: 'org-carb-02',
    subject: 'organic',
    chapterId: 'org-carbonyls',
    chapterTitle: 'Aldehydes, Ketones & Carboxylic Acids',
    classLevel: 'Class 12',
    subtopic: 'Iodoform Test & Soda-Lime Decarboxylation Sequence',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Multi-Concept', 'Mechanism'],
    sourceRef: 'Lakshya XII · Carbonyls Q9',
    prompt:
      'Acetophenone (Ph–CO–CH₃) is treated with I₂ / excess NaOH to yield yellow precipitate (A) and aqueous sodium salt (B). Heating dry (B) with soda-lime (NaOH + CaO, Δ) yields organic compound (C). Identify (A), (B), and (C).',
    options: [
      'A = CHI₃, B = Ph–COONa, C = Benzene (C₆H₆)',
      'A = CHI₃, B = Ph–CH₂COONa, C = Toluene',
      'A = CH₂I₂, B = Ph–COONa, C = Phenol',
      'A = CHI₃, B = Ph–ONa, C = Benzene',
    ],
    correctIndices: [0],
    formulaOrRule:
      'Haloform reaction: R–CO–CH₃ + 3 I₂ + 4 NaOH → R–COONa + CHI₃↓ (yellow) + 3 NaI + 3 H₂O. Soda-lime decarboxylation: R–COONa + NaOH/CaO (Δ) → R–H + Na₂CO₃ (loses 1 carbon!).',
    explanation:
      'Acetophenone contains the CH₃–CO– group, so I₂/NaOH cleaves it into yellow iodoform CHI₃ (A) and sodium benzoate PhCOONa (B). Dry heating of sodium benzoate with soda-lime removes –COONa as Na₂CO₃, producing benzene (C). Notice this two-step sequence cleanly strips TWO carbons (–CO–CH₃ → –H) from acetophenone!',
    conceptGapCleared:
      'Reinforces the stoichiometry and carbon-count tracking of two workhorse reactions (iodoform loses 1 C to CHI₃; soda-lime loses 1 C to Na₂CO₃).',
    learnSomethingNew:
      'Wait—which compounds give a FALSE-POSITIVE-looking iodoform test even without a ketone? Ethanol (CH₃CH₂OH), secondary alcohols CH₃–CH(OH)–R, and acetaldehyde (CH₃CHO) because I₂/NaOH oxidizes them in situ to CH₃–CO–! Meanwhile, CH₃COOH, CH₃COOC₂H₅, and CH₃CONH₂ do NOT give iodoform because their leaving/resonance groups prevent triiodination.',
    jeeTrap:
      'Writing Ph–CH₂COONa (forgetting that the methyl carbon becomes CHI₃) or forgetting that soda-lime loses the –COONa carbon.',
  },
  {
    id: 'org-carb-03',
    subject: 'organic',
    chapterId: 'org-carbonyls',
    chapterTitle: 'Aldehydes, Ketones & Carboxylic Acids',
    classLevel: 'Class 12',
    subtopic: 'Intramolecular & Crossed Cannizzaro Reaction',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Mechanism', 'Trick'],
    sourceRef: 'Lakshya XII · Carbonyls Q15',
    prompt:
      'In a crossed Cannizzaro reaction between benzaldehyde (Ph–CHO) and formaldehyde (HCHO) with concentrated NaOH, which products are formed preferentially and WHY?',
    options: [
      'Sodium formate (HCOONa) and benzyl alcohol (Ph–CH₂OH), because OH⁻ adds preferentially to the more electrophilic, less hindered HCHO, which then transfers H⁻ to Ph–CHO.',
      'Sodium benzoate (Ph–COONa) and methanol (CH₃OH), because Ph–CHO is oxidized more easily.',
      'An equal 1:1:1:1 mixture of all four possible oxidation/reduction products.',
      'Benzoin (Ph–CH(OH)–CO–Ph) as the sole product.',
    ],
    correctIndices: [0],
    formulaOrRule:
      'Crossed Cannizzaro Rule: Formaldehyde (HCHO) is ALWAYS OXIDIZED to formate (HCOO⁻), while the partner aldehyde (Ar–CHO or R₃C–CHO) is REDUCED to its alcohol (Ar–CH₂OH)!',
    explanation:
      'Step 1 (fast equilibrium): OH⁻ attacks the far more electrophilic and sterically tiny carbonyl of HCHO to form [H₂C(OH)O⁻]. Step 2 (RDS, hydride transfer): this anionic adduct transfers H⁻ to Ph–CHO, oxidizing HCHO → HCOOH (→ HCOONa) and reducing Ph–CHO → Ph–CH₂OH.',
    conceptGapCleared:
      'Explains the mechanistic reason behind the famous synthetic rule "HCHO is the universal Cannizzaro sacrificial reducing agent"—the aldehyde that gets attacked FIRST by OH⁻ is the one that gets OXIDIZED!',
    learnSomethingNew:
      'What about 2-methylpropanal ((CH₃)₂CH–CHO), which DOES have one α-H? Surprisingly, with conc. NaOH at ~150°C it undergoes the Cannizzaro reaction rather than aldol condensation because its aldol adduct lacks a second α-H to dehydrate irreversibly! And if you run PhCHO + NaOD in D₂O, the product Ph–CH₂OH has NO deuterium on the benzylic carbon (proving direct intramolecular/intermolecular H⁻ transfer, NOT solvent protonation)!',
    jeeTrap:
      'Guessing that benzaldehyde gets oxidized to benzoate because benzoic acid is resonance-stabilized.',
  },
  {
    id: 'org-carb-04',
    subject: 'organic',
    chapterId: 'org-carbonyls',
    chapterTitle: 'Aldehydes, Ketones & Carboxylic Acids',
    classLevel: 'Class 12',
    subtopic: 'Ortho-Effect in Benzoic Acid Acidity',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Exception', 'Concept Gap'],
    sourceRef: 'Lakshya XII · Carboxylic Acids Q21',
    prompt:
      'Arrange the following substituted benzoic acids in DECREASING order of acidic strength in water: (I) o-toluic acid (2-methylbenzoic acid), (II) benzoic acid, (III) m-toluic acid, (IV) p-toluic acid.',
    options: [
      'I > II > III > IV',
      'II > III > IV > I',
      'IV > III > II > I',
      'I > IV > III > II',
    ],
    correctIndices: [0],
    formulaOrRule:
      'Ortho-Effect (SIR): Almost ANY ortho substituent (whether electron-withdrawing OR electron-donating like –CH₃, –OCH₃, –Cl) twists –COOH out of the ring plane, suppressing ring→COOH +M electron donation and making the ortho-benzoic acid STRONGER than benzoic acid!',
    explanation:
      'Compare pKₐ values: o-toluic acid (3.91) < benzoic acid (4.20) < m-toluic acid (4.27, +I of –CH₃) < p-toluic acid (4.37, +H and +I of –CH₃). Steric inhibition of resonance (SIR) between the benzene ring and the –COOH group destabilizes the neutral acid relative to the solvated carboxylate anion, elevating o-toluic acid to #1!',
    conceptGapCleared:
      'Solves the single most tested acidity anomaly in JEE Organic Chemistry: why o-toluic acid is MORE acidic than benzoic acid even though –CH₃ is an electron-donating group!',
    learnSomethingNew:
      'Watch the TWO notable exceptions to the ortho-effect in benzoic acids: o-aminobenzoic acid (anthranilic acid, pKₐ 4.98) is WEAKER than benzoic acid (zwitterion / intramolecular H-bonding stabilizes the acid), whereas salicylic acid (o-hydroxybenzoic acid, pKₐ 2.98) is ~17 times STRONGER due to chelated H-bonding stabilizing the salicylate ANION!',
    jeeTrap:
      'Ranking o-toluic acid as the weakest acid because –CH₃ is closest to –COOH.',
  },
  {
    id: 'org-carb-05',
    subject: 'organic',
    chapterId: 'org-carbonyls',
    chapterTitle: 'Aldehydes, Ketones & Carboxylic Acids',
    classLevel: 'Class 12',
    subtopic: 'Thermal Decarboxylation of β-Keto & Gem-Diacids',
    type: 'multiple',
    level: 'JEE Adv',
    tags: ['Mechanism', 'Trick'],
    sourceRef: 'Lakshya XII · Carboxylic Acids Q25',
    prompt:
      'Which of the following carboxylic acids undergo facile thermal decarboxylation (−CO₂) upon gentle heating (~100–150°C) WITHOUT needing soda-lime?',
    options: [
      'Acetoacetic acid (CH₃–CO–CH₂–COOH)',
      'Malonic acid (HOOC–CH₂–COOH)',
      '2-Oxocyclohexanecarboxylic acid',
      'Bicyclo[2.2.1]heptan-2-one-1-carboxylic acid (bridgehead β-keto acid)',
    ],
    correctIndices: [0, 1, 2],
    formulaOrRule:
      'β-Keto acids and 1,1-dicarboxylic acids (malonic acids) decarboxylate gently via a cyclic 6-membered transition state forming an ENOL intermediate. Bridgehead β-keto acids CANNOT form a bridgehead enol C=C (Bredt’s rule) and resist decarboxylation!',
    explanation:
      '(A), (B), and (C) all have a C=O at the β-position that can form a 6-membered cyclic H-bonded transition state, expelling CO₂ to give a resonance-stabilized enol (which tautomerizes to ketone/acid). (D) is a famous JEE Advanced Bredt’s-rule trap: losing CO₂ from a bridgehead β-keto acid requires forming a forbidden bridgehead C=C double bond (enol), so it does NOT decarboxylate even on strong heating!',
    conceptGapCleared:
      'Links two chapters (β-keto acid decarboxylation + Bredt’s rule) into one unforgettable mechanistic check: always draw the ENOL produced by decarboxylation and verify it does not violate Bredt’s rule!',
    learnSomethingNew:
      'Remember the classic "Oh My Such Good Apple Pie" heating sequence for dicarboxylic acids (n = 0 to 5 –CH₂– groups): Oxalic (0) & Malonic (1) → decarboxylate; Succinic (2) & Glutaric (3) → cyclic anhydride (−H₂O); Adipic (4) & Pimelic (5) → cyclic ketone (−H₂O, −CO₂)!',
    jeeTrap:
      'Checking Option (D) as correct simply because it looks like a β-keto acid, overlooking the bridgehead carbon.',
  },

  // =========================================================================
  // CH 10: AMINES & DIAZONIUM SALTS (Class 12 · Lakshya)
  // =========================================================================
  {
    id: 'org-ami-01',
    subject: 'organic',
    chapterId: 'org-amines',
    chapterTitle: 'Amines & Diazonium Salts',
    classLevel: 'Class 12',
    subtopic: 'Selective Monoreduction of m-Dinitrobenzene',
    type: 'single',
    level: 'JEE Mains',
    tags: ['NCERT Trap', 'Trick'],
    sourceRef: 'Lakshya XII · Amines Q3',
    prompt:
      'Which reagent selectively reduces ONLY ONE nitro group of m-dinitrobenzene to produce m-nitroaniline?',
    options: [
      'NH₄HS (or Na₂S / (NH₄)₂S, ammonium sulphide)',
      'Sn / conc. HCl',
      'Fe / conc. HCl',
      'H₂ / Pd-C (excess)',
    ],
    correctIndices: [0],
    formulaOrRule:
      'Selective partial reduction of polynitroarenes (Zinin reduction): NH₄HS / Na₂S / NaHS selectively reduces only ONE –NO₂ group (the less hindered one if unsymmetrical). Sn/HCl, Fe/HCl, and H₂/Pd reduce ALL –NO₂ groups to –NH₂.',
    explanation:
      'Ammonium hydrogen sulphide (NH₄HS) or aqueous Na₂S selectively reduces one –NO₂ of m-dinitrobenzene to give m-nitroaniline cleanly. Once the first –NO₂ converts to electron-donating –NH₂, the ring becomes too electron-rich for the mild sulphide reagent to reduce the second –NO₂ group. Stronger reagents (Sn/HCl, Fe/HCl, H₂/Pd) reduce both groups to m-phenylenediamine.',
    conceptGapCleared:
      'Locks in the standard synthetic route to m-nitroaniline: Benzene → Nitrobenzene → m-Dinitrobenzene → (NH₄HS) → m-Nitroaniline (whereas direct nitration of aniline gives a messy mixture of 51% para, 47% meta, 2% ortho!).',
    learnSomethingNew:
      'If you start with 2,4-dinitrotoluene and use NH₄HS, which –NO₂ gets reduced? The LESS sterically hindered 4-nitro group (giving 2-nitro-4-aminotoluene)!',
    jeeTrap:
      'Using Sn/HCl or Fe/HCl thinking mild conditions stop at one nitro group.',
  },
  {
    id: 'org-ami-02',
    subject: 'organic',
    chapterId: 'org-amines',
    chapterTitle: 'Amines & Diazonium Salts',
    classLevel: 'Class 12',
    subtopic: 'Aqueous vs Gas-Phase Basicity of Methyl & Ethyl Amines',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Exception', 'NCERT Trap'],
    sourceRef: 'Lakshya XII · Amines Q6',
    prompt:
      'What are the correct decreasing orders of basic strength in AQUEOUS solution for (i) methyl-substituted amines and (ii) ethyl-substituted amines?',
    options: [
      '(i) (CH₃)₂NH > CH₃NH₂ > (CH₃)₃N > NH₃  and  (ii) (C₂H₅)₂NH > (C₂H₅)₃N > C₂H₅NH₂ > NH₃',
      '(i) (CH₃)₃N > (CH₃)₂NH > CH₃NH₂ > NH₃  and  (ii) (C₂H₅)₃N > (C₂H₅)₂NH > C₂H₅NH₂ > NH₃',
      '(i) (CH₃)₂NH > (CH₃)₃N > CH₃NH₂ > NH₃  and  (ii) (C₂H₅)₂NH > C₂H₅NH₂ > (C₂H₅)₃N > NH₃',
      '(i) CH₃NH₂ > (CH₃)₂NH > (CH₃)₃N > NH₃  and  (ii) C₂H₅NH₂ > (C₂H₅)₂NH > (C₂H₅)₃N > NH₃',
    ],
    correctIndices: [0],
    formulaOrRule:
      'Aqueous basicity mnemonic: Methyl = 2° > 1° > 3° > NH₃ ("213"); Ethyl = 2° > 3° > 1° > NH₃ ("231"). Gas phase (no solvation!) = strictly 3° > 2° > 1° > NH₃!',
    explanation:
      'In water, basicity reflects a balance between +I electron donation (favours 3° > 2° > 1°) and H-bond hydration of the ammonium cation RₙNH₄₋ₙ⁺ (favours 1° > 2° > 3°). Secondary (2°) amines win in BOTH series! For small methyl groups, solvation outweighs +I, putting 1° ahead of 3° (213). For larger ethyl groups, stronger +I overcomes hydration loss, putting 3° ahead of 1° (231).',
    conceptGapCleared:
      'Fixes the perennial JEE mix-up between 213 (methyl), 231 (ethyl), and 321 (gas phase or non-polar chlorobenzene solvent!). Always check BOTH the alkyl group AND the solvent stated in the question.',
    learnSomethingNew:
      'In a non-polar aprotic solvent (like chlorobenzene) or in the gas phase, hydration disappears completely—so BOTH methyl and ethyl amines revert strictly to 3° > 2° > 1° > NH₃!',
    jeeTrap:
      'Swapping 213 and 231, or applying aqueous order when the prompt explicitly says "in the gas phase."',
  },
  {
    id: 'org-ami-03',
    subject: 'organic',
    chapterId: 'org-amines',
    chapterTitle: 'Amines & Diazonium Salts',
    classLevel: 'Class 12',
    subtopic: 'Aniline Protection, Direct Nitration Anomaly & Diazonium Coupling',
    type: 'multiple',
    level: 'JEE Adv',
    tags: ['NCERT Trap', 'Exception', 'Mechanism'],
    sourceRef: 'Lakshya XII · Amines Q11 & Q15',
    prompt:
      'Which of the following statements about aniline and benzenediazonium chloride (PhN₂⁺Cl⁻) are CORRECT?',
    options: [
      'Direct nitration of aniline with conc. HNO₃ / conc. H₂SO₄ at 288 K produces ~47% m-nitroaniline because aniline is protonated to the meta-directing anilinium ion (Ph–NH₃⁺).',
      'Aniline does NOT undergo Friedel-Crafts alkylation/acylation because the Lewis acid AlCl₃ coordinates with –NH₂ to form a strongly deactivating Ph–NH₂⁺–AlCl₃⁻ salt.',
      'To prepare p-bromoaniline cleanly (avoiding 2,4,6-tribromoaniline), aniline is first acetylated with (CH₃CO)₂O/pyridine to acetanilide, brominated, and then hydrolyzed.',
      'Coupling of PhN₂⁺Cl⁻ with aniline occurs best in strongly basic medium (pH 9–10), while coupling with phenol occurs best in mildly acidic medium (pH 4–5).',
    ],
    correctIndices: [0, 1, 2],
    formulaOrRule:
      'Azo coupling optimal pH: Phenol needs MILD BASE (pH 9–10) to form the strongly activated phenoxide PhO⁻; Aniline needs MILD ACID (pH 4–5) to keep PhN₂⁺ active without protonating all of aniline!',
    explanation:
      '(A) Correct: NCERT benchmark data — 51% para, 47% meta, 2% ortho. (B) Correct: AlCl₃ forms a Lewis acid-base salt with –NH₂, putting a positive charge on N and deactivating the ring. (C) Correct: in acetanilide (Ph–NHCOCH₃), the N lone pair cross-conjugates with C=O, moderating activation to mono-para bromination. (D) INCORRECT (swapped!): Phenol couples at pH 9–10 (mildly alkaline), whereas Aniline couples at pH 4–5 (mildly acidic)!',
    conceptGapCleared:
      'Cements the exact pH logic for azo dye coupling so you never swap them again: Phenol needs OH⁻ to turn into super-nucleophilic PhO⁻ (pH 9–10), whereas Aniline is ALREADY nucleophilic enough and would convert PhN₂⁺ to inactive diazohydroxide at high pH, yet get protonated to inactive PhNH₃⁺ at very low pH—hence the sweet spot pH 4–5!',
    learnSomethingNew:
      'Another NCERT gem: Gabriel phthalimide synthesis CANNOT prepare aniline (or any aryl amine) because aryl halides do not undergo SN2 attack by potassium phthalimide!',
    jeeTrap:
      'Swapping the optimal coupling pH ranges of phenol (9–10) and aniline (4–5).',
  },
  {
    id: 'org-ami-04',
    subject: 'organic',
    chapterId: 'org-amines',
    chapterTitle: 'Amines & Diazonium Salts',
    classLevel: 'Class 12',
    subtopic: 'Hinsberg Test & Hofmann Bromamide Stereochemistry',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Mechanism', 'NCERT Trap'],
    sourceRef: 'Lakshya XII · Amines Q19',
    prompt:
      'An optically pure chiral amide, (+)-(R)-2-phenylpropanamide, undergoes Hofmann bromamide degradation (Br₂ / aq. NaOH) to give amine X. When X is treated with Hinsberg reagent (C₆H₅SO₂Cl) followed by aqueous KOH, what are the stereochemical configuration of X and its Hinsberg test observation?',
    options: [
      'Complete RETENTION of configuration at the migrating chiral carbon; Hinsberg product dissolves in aqueous KOH.',
      'Complete INVERSION of configuration; Hinsberg product is insoluble in aqueous KOH.',
      'Complete racemization; Hinsberg reagent shows no reaction.',
      'Complete RETENTION of configuration; Hinsberg product is insoluble in aqueous KOH.',
    ],
    correctIndices: [0],
    formulaOrRule:
      'Hofmann bromamide (R–CONH₂ → R–NH₂, 1 carbon less): concerted intramolecular 1,2-alkyl migration to electron-deficient N occurs with 100% RETENTION of configuration. Primary amines (R–NH₂) form N-alkylbenzenesulphonamide (PhSO₂NHR), whose acidic N–H dissolves in KOH!',
    explanation:
      'In the Hofmann rearrangement, the migrating chiral group (Ph–CH(CH₃)–) never detaches as a free radical or carbocation; it slides directly from C to N via a concerted 3-center transition state, preserving configuration 100% (retention). The product is a 1° amine, which reacts with PhSO₂Cl to give Ph–SO₂–NH–R; the strongly withdrawing –SO₂– group makes the remaining N–H acidic enough to dissolve in aq. KOH.',
    conceptGapCleared:
      'Combines Hofmann stereochemistry (100% retention, same as Curtius, Lossen, Schmidt, and Baeyer-Villiger rearrangements!) with the Hinsberg solubility rule (1° reacts & dissolves in KOH; 2° reacts & stays INSOLUBLE; 3° does not react!).',
    learnSomethingNew:
      'Notice the modern NCERT replacement: benzenesulphonyl chloride (C₆H₅SO₂Cl) has largely been replaced by p-toluenesulphonyl chloride (TsCl) in labs, with identical 1°/2°/3° Hinsberg outcomes!',
    jeeTrap:
      'Assuming a 1° amine’s Hinsberg sulphonamide is insoluble in KOH (that’s 2° amines, which have no N–H left!).',
  },

  // =========================================================================
  // CH 11: BIOMOLECULES (Class 12 · Lakshya)
  // =========================================================================
  {
    id: 'org-bio-01',
    subject: 'organic',
    chapterId: 'org-biomolecules',
    chapterTitle: 'Biomolecules (Carbohydrates & Proteins)',
    classLevel: 'Class 12',
    subtopic: 'Glucose Pentaacetate, Reducing Sugars & Mutarotation',
    type: 'multiple',
    level: 'JEE Adv',
    tags: ['NCERT Trap', 'Exception', 'Concept Gap'],
    sourceRef: 'Lakshya XII · Biomolecules Q2 & Q8',
    prompt:
      'Which of the following statements about carbohydrates are CORRECT?',
    options: [
      'D-Glucose pentaacetate does NOT react with hydroxylamine (NH₂OH) because its hemiacetal –OH is locked as an acetate, preventing ring opening to the free –CHO form.',
      'Sucrose (α-D-glucopyranosyl-(1→2)-β-D-fructofuranoside) is a non-reducing sugar and does NOT show mutarotation.',
      'D-Fructose (a ketohexose) reduces Tollens’ reagent and Fehling’s solution in basic medium via Lobry de Bruyn–Alberda van Ekenstein enediol isomerization to D-glucose and D-mannose.',
      'D-Glucose and D-Mannose are C-4 epimers, whereas D-Glucose and D-Galactose are C-2 epimers.',
    ],
    correctIndices: [0, 1, 2],
    formulaOrRule:
      'Epimer mnemonic: Glucose & Mannose = C-2 epimers ("G-M-2"); Glucose & Galactose = C-4 epimers ("G-Gal-4"). Free hemiacetal/hemiketal –OH = reducing sugar + mutarotation + osazone formation.',
    explanation:
      '(A) Correct: one of the classic NCERT proofs for the cyclic hemiacetal structure of glucose! (B) Correct: both anomeric carbons (C1 of α-glucose and C2 of β-fructose) are tied up in the glycosidic bond, so sucrose cannot open to a free aldehyde/ketone → non-reducing, no mutarotation. (C) Correct: in alkaline Tollens’/Fehling’s media, fructose equilibrates via an enediol with glucose and mannose, giving a positive silver mirror! (D) Incorrect (swapped!): Glucose & Mannose are C-2 epimers; Glucose & Galactose are C-4 epimers.',
    conceptGapCleared:
      'Resolves two classic carbohydrate puzzles: (1) why ketose fructose STILL passes Tollens’/Fehling’s tests (alkaline enediol tautomerism!), yet FAILS mild Br₂/H₂O (acidic/neutral media prevents enolization, so Br₂/H₂O distinguishes glucose from fructose!); and (2) exact C-2 vs C-4 epimer identities.',
    learnSomethingNew:
      'Because glucose, mannose, and fructose share identical stereochemistry at C-3, C-4, and C-5, all three react with excess PhNHNH₂ (3 equivalents) to yield the EXACT SAME crystalline yellow glucosazone!',
    jeeTrap:
      'Saying fructose is non-reducing because it is a ketone, or swapping C-2 (mannose) and C-4 (galactose) epimers.',
  },
  {
    id: 'org-bio-02',
    subject: 'organic',
    chapterId: 'org-biomolecules',
    chapterTitle: 'Biomolecules (Carbohydrates & Proteins)',
    classLevel: 'Class 12',
    subtopic: 'Amino Acids, Isoelectric Point (pI) & UV Absorption',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Calculation', 'NCERT Trap', 'Concept Gap'],
    sourceRef: 'Lakshya XII · Biomolecules Q14 & Q19',
    prompt:
      'For the basic amino acid Lysine, the three ionization constants are pKₐ₁ (–COOH) = 2.2, pKₐ₂ (α-NH₃⁺) = 9.0, and pKₐ₃ (side-chain ε-NH₃⁺) = 10.5. What is its isoelectric point (pI), and which amino acid is primarily responsible for strong UV absorption of proteins near 280 nm?',
    options: [
      'pI = 9.75 ; Tryptophan (indole aromatic side chain)',
      'pI = 5.60 ; Tryptophan',
      'pI = 7.23 ; Glycine',
      'pI = 9.75 ; Proline',
    ],
    correctIndices: [0],
    formulaOrRule:
      'For amino acids with 3 pKₐ values, average the TWO pKₐ values that bracket the NEUTRAL zwitterion: Acidic AA (Asp/Glu) → average the two LOWEST pKₐ’s; Basic AA (Lys/Arg/His) → average the two HIGHEST pKₐ’s!',
    explanation:
      'Lysine’s charge progression with rising pH is: (+2) —[pKₐ₁=2.2]→ (+1) —[pKₐ₂=9.0]→ (0, neutral zwitterion) —[pKₐ₃=10.5]→ (−1). The neutral species sits between pKₐ₂ and pKₐ₃, so pI = (9.0 + 10.5)/2 = 9.75! Aromatic amino acids (especially Tryptophan, with its conjugated indole ring, followed by Tyrosine) absorb strongly at 280 nm.',
    conceptGapCleared:
      'Stops students from blindly averaging all three pKₐ values or averaging pKₐ₁ + pKₐ₂ for basic amino acids. Always track the net charge (+2 → +1 → 0 → −1) and average the two pKₐ walls flanking the "0" state!',
    learnSomethingNew:
      'Remember two more JEE amino-acid specials: (1) Glycine is the ONLY optically INACTIVE standard α-amino acid; (2) Cysteine is the ONLY L-amino acid with an (R) absolute configuration (because the –CH₂SH sulfur outranks –COOH in CIP priority; all other 18 chiral L-amino acids are (S)!).',
    jeeTrap:
      'Computing (2.2 + 9.0 + 10.5)/3 = 7.23 or (2.2 + 9.0)/2 = 5.60 for lysine.',
  },
  {
    id: 'org-bio-03',
    subject: 'organic',
    chapterId: 'org-biomolecules',
    chapterTitle: 'Biomolecules (Carbohydrates & Proteins)',
    classLevel: 'Class 12',
    subtopic: 'Vitamins, DNA/RNA Base Pairing & Protein Denaturation',
    type: 'single',
    level: 'JEE Mains',
    tags: ['NCERT Trap', 'Concept Gap'],
    sourceRef: 'Lakshya XII · Biomolecules Q22',
    prompt:
      'Which of the following statements regarding nucleic acids, vitamins, and proteins is INCORRECT?',
    options: [
      'During denaturation of a protein (by heat or pH change), the primary, secondary, and tertiary structures are all destroyed.',
      'Vitamin B₁₂ (cyanocobalamin) is a water-soluble vitamin that contains cobalt (Co) and CAN be stored in the human liver.',
      'In DNA, adenine pairs with thymine via 2 hydrogen bonds, while guanine pairs with cytosine via 3 hydrogen bonds.',
      'Amylose is a water-soluble, unbranched α-(1→4)-linked polymer of D-glucose making up ~15–20% of starch.',
    ],
    correctIndices: [0],
    formulaOrRule:
      'Denaturation disrupts 2° and 3° (and 4°) H-bonded/folded structures, leaving the covalent peptide backbone (1° PRIMARY structure) COMPLETELY INTACT!',
    explanation:
      'Option (A) is INCORRECT: denaturation (e.g., boiling an egg or curdling milk) unfolds the 2° and 3° structures and destroys biological activity, but does NOT hydrolyze covalent peptide bonds—so the PRIMARY structure remains intact! Options (B), (C), and (D) are all exact NCERT facts (B₁₂ is the famous water-soluble vitamin exception that IS stored in the body).',
    conceptGapCleared:
      'Highlights two high-frequency NCERT details: (1) Primary structure survives denaturation; (2) Vitamin B₁₂ is the ONLY water-soluble vitamin stored in the body (unlike B-complex/Vitamin C which are excreted in urine).',
    learnSomethingNew:
      'Compare Amylose vs Amylopectin: Amylose (~15–20%, water-SOLUBLE, unbranched α-1,4) gives the deep blue complex with I₂; Amylopectin (~80–85%, water-INSOLUBLE, branched via α-1,6 every ~20–25 glucose units) resembles glycogen (animal starch, even more heavily branched).',
    jeeTrap:
      'Thinking Vitamin B₁₂ cannot be stored in the body because it is water-soluble, or assuming denaturation breaks peptide bonds.',
  },

  // =========================================================================
  // CH 12: POLYMERS (Class 12 · Lakshya)
  // =========================================================================
  {
    id: 'org-pol-01',
    subject: 'organic',
    chapterId: 'org-polymers',
    chapterTitle: 'Polymers & Polymerization',
    classLevel: 'Class 12',
    subtopic: 'Nylon-6 (Caprolactam) & Nylon-6,6 Synthesis',
    type: 'single',
    level: 'JEE Mains',
    tags: ['NCERT Trap', 'Mechanism'],
    sourceRef: 'Lakshya XII · Polymers Q4',
    prompt:
      'Caprolactam (the monomer of Nylon-6) is synthesized industrially by the Beckmann rearrangement of cyclohexanone oxime. How many carbon atoms are present in the ring of caprolactam, and what type of polymerization converts it to Nylon-6?',
    options: [
      '6 carbons in a 7-membered lactam ring; ring-opening condensation/step-growth polymerization on heating with trace H₂O at 533–543 K.',
      '5 carbons in a 6-membered lactam ring; free-radical addition polymerization.',
      '6 carbons in a 6-membered lactam ring; Ziegler-Natta coordination polymerization.',
      '7 carbons in an 8-membered ring; cationic addition polymerization.',
    ],
    correctIndices: [0],
    formulaOrRule:
      'Cyclohexanone (6-ring) → Oxime → Beckmann ring expansion inserts N into the ring → ε-Caprolactam (7-membered cyclic amide: 6 C + 1 N) → Nylon-6: [–NH–(CH₂)₅–CO–]ₙ.',
    explanation:
      'Beckmann rearrangement of cyclohexanone oxime (catalyzed by H₂SO₄/oleum) expands the 6-membered carbocycle into a 7-membered heterocyclic amide (ε-caprolactam, containing 6 carbons and 1 ring nitrogen). Heating caprolactam with water at 533–543 K opens the ring to form Nylon-6.',
    conceptGapCleared:
      'Fixes the super-common mistake of drawing caprolactam as a 6-membered ring! Because the "6" in Nylon-6 refers to 6 CARBON atoms, adding the ring –NH– makes caprolactam a 7-membered ring!',
    learnSomethingNew:
      'Distinguish Nylon-6 vs Nylon-6,6 vs Nylon-2-nylon-6: Nylon-6 (1 monomer: caprolactam); Nylon-6,6 (2 monomers: hexamethylenediamine + adipic acid); Nylon-2-nylon-6 (BIODEGRADABLE polyamide from glycine [2C] + ε-aminocaproic acid [6C]!).',
    jeeTrap:
      'Drawing caprolactam with 6 ring atoms total (which is δ-valerolactam, only 5 carbons!).',
  },
  {
    id: 'org-pol-02',
    subject: 'organic',
    chapterId: 'org-polymers',
    chapterTitle: 'Polymers & Polymerization',
    classLevel: 'Class 12',
    subtopic: 'Natural Rubber (cis-Polyisoprene) Ozonolysis & Neoprene',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Multi-Concept', 'Trick'],
    sourceRef: 'Lakshya XII · Polymers Q9',
    prompt:
      'Reductive ozonolysis (O₃ / Zn-H₂O) of natural rubber (cis-1,4-polyisoprene) yields which single major repeating cleavage product?',
    options: [
      '4-Oxopentanal (levulinaldehyde, CH₃–CO–CH₂–CH₂–CHO)',
      'Butane-1,4-dial (succinaldehyde)',
      'Pentane-2,4-dione (acetylacetone)',
      '2-Methylbut-2-enal',
    ],
    correctIndices: [0],
    formulaOrRule:
      'Repeating unit of natural rubber: –[CH₂–C(CH₃)=CH–CH₂]ₙ–. Cleave EVERY C=C double bond and cap each severed carbon with =O!',
    explanation:
      'Write two adjacent repeating units: ···–C(CH₃)=CH–CH₂–CH₂–C(CH₃)=CH–···. Reductive ozonolysis slices every =CH– and =C(CH₃)– bond to yield O=CH–CH₂–CH₂–C(=O)–CH₃, which is 4-oxopentanal (levulinaldehyde, C₅H₈O₂). This exact ozonolysis product historically proved that natural rubber is a regular head-to-tail 1,4-polymer of isoprene!',
    conceptGapCleared:
      'Connects alkene ozonolysis directly to polymer structure elucidation—a favourite JEE Advanced cross-chapter question! Always line up TWO monomer units head-to-tail before slicing the C=C bonds.',
    learnSomethingNew:
      'Remember the rubber family distinctions: Natural rubber = cis-1,4-polyisoprene; Gutta-percha = trans-1,4-polyisoprene (hard, non-elastic); Neoprene = polychloroprene (2-chloro-1,3-butadiene); Buna-S = 1,3-butadiene + styrene; Buna-N = 1,3-butadiene + acrylonitrile!',
    jeeTrap:
      'Forgetting to join two repeating units head-to-tail before cutting at the double bonds.',
  },
  {
    id: 'org-pol-03',
    subject: 'organic',
    chapterId: 'org-polymers',
    chapterTitle: 'Polymers & Polymerization',
    classLevel: 'Class 12',
    subtopic: 'Melamine, Bakelite & Biodegradable Polymers (PHBV)',
    type: 'multiple',
    level: 'JEE Mains',
    tags: ['NCERT Trap', 'Concept Gap'],
    sourceRef: 'Lakshya XII · Polymers Q13 & Q16',
    prompt:
      'Which of the following polymer–monomer–property statements are CORRECT?',
    options: [
      'Melamine-formaldehyde resin (unbreakable crockery) is a cross-linked thermosetting polymer formed from 2,4,6-triamino-1,3,5-triazine (melamine) and HCHO.',
      'PHBV (poly-β-hydroxybutyrate-co-β-hydroxyvalerate) is a biodegradable copolymer of 3-hydroxybutanoic acid and 3-hydroxypentanoic acid.',
      'Novolac (used in paints) is a LINEAR phenol-formaldehyde polymer, whereas Bakelite is its CROSS-LINKED thermosetting form obtained by heating Novolac with HCHO.',
      'Terylene (Dacron) is an addition homopolymer made using Ziegler-Natta catalyst.',
    ],
    correctIndices: [0, 1, 2],
    formulaOrRule:
      'Thermosetting cross-linked resins: Bakelite (phenol + HCHO), Melamine-HCHO, Urea-HCHO. Biodegradable NCERT polymers: PHBV and Nylon-2-nylon-6. Terylene = condensation polyester (ethylene glycol + terephthalic acid).',
    explanation:
      '(A) Correct: melamine contains 6 nitrogen atoms per molecule (3 ring N + 3 –NH₂ groups) and cross-links with HCHO. (B) Correct: PHBV undergoes bacterial degradation and is used in orthopedic devices and controlled drug release. (C) Correct: linear Novolac cross-links on heating with formaldehyde to form rigid Bakelite. (D) Incorrect: Terylene (Dacron) is a CONDENSATION copolymer (polyester) of ethylene glycol and terephthalic acid (with zinc acetate–antimony trioxide catalyst, NOT Ziegler-Natta—which makes HDPE!).',
    conceptGapCleared:
      'Clearly separates linear Novolac from cross-linked Bakelite, identifies Ziegler-Natta (TiCl₄ + AlEt₃) specifically with High-Density Polythene (HDPE), and cements the exact IUPAC names of PHBV monomers.',
    learnSomethingNew:
      'Count the nitrogens in melamine (C₃H₆N₆) carefully—a popular JEE Mains integer question asks for the number of sp²-hybridized nitrogens (3 ring N) vs –NH₂ groups (3) = 6 total N atoms!',
    jeeTrap:
      'Confusing Ziegler-Natta (HDPE) with zinc acetate/Sb₂O₃ (Dacron/Terylene), or calling Novolac cross-linked.',
  },

  // =========================================================================
  // CH 13: CHEMISTRY IN EVERYDAY LIFE (Class 12 · Lakshya)
  // =========================================================================
  {
    id: 'org-evd-01',
    subject: 'organic',
    chapterId: 'org-everyday',
    chapterTitle: 'Chemistry in Everyday Life',
    classLevel: 'Class 12',
    subtopic: 'Antiseptics vs Disinfectants (Dettol, Bithionol & Phenol %)',
    type: 'single',
    level: 'JEE Mains',
    tags: ['NCERT Trap', 'Concept Gap'],
    sourceRef: 'Lakshya XII · Everyday Life Q2 & Q6',
    prompt:
      'Which of the following combinations accurately describes Dettol and the concentration-dependent behaviour of aqueous phenol?',
    options: [
      'Dettol is a mixture of chloroxylenol and α-terpineol; 0.2% phenol acts as an antiseptic whereas 1% phenol acts as a disinfectant.',
      'Dettol is a mixture of bithionol and terpineol; 1% phenol acts as an antiseptic whereas 0.2% phenol acts as a disinfectant.',
      'Dettol is a mixture of chloramphenicol and chloroxylenol; phenol is only a disinfectant at all concentrations.',
      'Dettol is 2–3% iodine in alcohol-water; 0.2% phenol is an analgesic.',
    ],
    correctIndices: [0],
    formulaOrRule:
      'Antiseptics = applied to living tissues; Disinfectants = inanimate surfaces. Same substance can act as both depending on concentration: 0.2% phenol = antiseptic; 1% phenol = disinfectant! Dettol = Chloroxylenol (4-chloro-3,5-dimethylphenol) + α-Terpineol.',
    explanation:
      'Dettol’s active antimicrobial components are chloroxylenol and terpineol. Bithionol is added to medicated soaps (not Dettol), and 2–3% iodine in alcohol-water is tincture of iodine. Aqueous phenol at 0.2% is mild enough for skin (antiseptic), while 1% phenol is used on floors/drains (disinfectant).',
    conceptGapCleared:
      'Sharpens the exact NCERT drug-composition table—JEE loves asking how many chiral centers terpineol has (1!) or the exact IUPAC name of chloroxylenol (4-chloro-3,5-dimethylphenol).',
    learnSomethingNew:
      'Look at the functional groups of Chloroxylenol (1 phenolic –OH, 1 –Cl, 2 –CH₃; gives violet FeCl₃ test!) vs α-Terpineol (1 tertiary alcoholic –OH, 1 cyclohexene C=C, 1 chiral center; decolorizes Br₂/CCl₄!).',
    jeeTrap:
      'Swapping 0.2% and 1% phenol, or confusing bithionol (soaps) with chloroxylenol (Dettol).',
  },
  {
    id: 'org-evd-02',
    subject: 'organic',
    chapterId: 'org-everyday',
    chapterTitle: 'Chemistry in Everyday Life',
    classLevel: 'Class 12',
    subtopic: 'Antibiotics (Bactericidal vs Bacteriostatic & Spectrum)',
    type: 'multiple',
    level: 'JEE Mains',
    tags: ['NCERT Trap', 'Exception'],
    sourceRef: 'Lakshya XII · Everyday Life Q9 & Q14',
    prompt:
      'According to NCERT classification of antimicrobials and drugs, which of the following statements are CORRECT?',
    options: [
      'Penicillin, Aminoglycosides, and Ofloxacin are BACTERICIDAL, whereas Erythromycin, Tetracycline, and Chloramphenicol are BACTERIOSTATIC.',
      'Penicillin G has a NARROW spectrum, whereas Ampicillin, Amoxicillin, Chloramphenicol, and Ofloxacin are BROAD-spectrum antibiotics.',
      'Chloramphenicol is rapidly absorbed from the gastrointestinal tract and is given orally for typhoid, dysentery, acute fever, and meningitis.',
      'Aspirin (2-acetoxybenzoic acid) is a narcotic analgesic that causes addiction and promotes blood clotting.',
    ],
    correctIndices: [0, 1, 2],
    formulaOrRule:
      'Bactericidal ("PAO"): Penicillin, Aminoglycosides, Ofloxacin. Bacteriostatic ("ETC"): Erythromycin, Tetracycline, Chloramphenicol. Aspirin = NON-narcotic analgesic + antipyretic + anti-blood-clotting (prevents heart attacks).',
    explanation:
      '(A) Correct: PAO kills bacteria (bactericidal); ETC inhibits bacterial growth (bacteriostatic). (B) Correct: Penicillin G is narrow-spectrum; synthetic modifications Ampicillin & Amoxicillin are broad-spectrum. (C) Correct: exact NCERT clinical profile of chloramphenicol. (D) Incorrect on BOTH counts: aspirin is NON-narcotic and has ANTI-blood-clotting action!',
    conceptGapCleared:
      'Gives two ultra-sticky 3-letter mnemonics straight from NCERT: PAO = Bactericidal (kills), ETC = Bacteriostatic (inhibits).',
    learnSomethingNew:
      'Bonus NCERT artificial sweetener fact: Aspartame (100× sweeter than sucrose, methyl ester of Asp–Phe dipeptide) decomposes at cooking temperatures so it is restricted to COLD foods/soft drinks, whereas Sucralose (600×, trichloro-sucrose) is stable at cooking temperatures and Alitame (2000×) is so potent that controlling sweetness is difficult!',
    jeeTrap:
      'Calling Penicillin G broad-spectrum (it is narrow-spectrum!) or classifying chloramphenicol as bactericidal.',
  },
  {
    id: 'org-evd-03',
    subject: 'organic',
    chapterId: 'org-everyday',
    chapterTitle: 'Chemistry in Everyday Life',
    classLevel: 'Class 12',
    subtopic: 'Tranquilizers, Antacids & Synthetic Detergents',
    type: 'single',
    level: 'JEE Mains',
    tags: ['NCERT Trap', 'Concept Gap'],
    sourceRef: 'Lakshya XII · Everyday Life Q17',
    prompt:
      'Which of the following drug / detergent pairs is INCORRECTLY matched with its class?',
    options: [
      'Cimetidine (Tegamet) and Ranitidine (Zantac) — Tranquilizers',
      'Iproniazid and Phenelzine — Antidepressant tranquilizers (inhibit enzymes degrading noradrenaline)',
      'Cetyltrimethylammonium bromide — Cationic detergent (used in hair conditioners)',
      'Equanil and Meprobamate / Chlordiazepoxide — Mild tranquilizers for relieving tension',
    ],
    correctIndices: [0],
    formulaOrRule:
      'Cimetidine & Ranitidine are ANTIHISTAMINES that act as ANTACIDS (blocking H₂-receptors in the stomach wall to curb acid secretion)—they are NOT tranquilizers! Brompheniramine & Terfenadine block H₁-receptors (anti-allergic).',
    explanation:
      'Option (A) is INCORRECT: Cimetidine and Ranitidine revolutionized ulcer treatment as ANTACIDS (histamine H₂-receptor blockers), not tranquilizers. Options (B), (C), and (D) are all exact NCERT classifications (notice that cationic detergent cetyltrimethylammonium bromide also has germicidal properties and is used in hair conditioners).',
    conceptGapCleared:
      'Clears the subtle NCERT distinction between two types of antihistamines: H₁-blockers (Brompheniramine/Dimetapp, Terfenadine/Seldane) treat allergies without affecting stomach acid, while H₂-blockers (Cimetidine, Ranitidine) treat hyperacidity without affecting nasal allergy!',
    learnSomethingNew:
      'Why do non-ionic detergents (like polyethylene glycol stearate) work great in liquid dishwashers? Because they contain NO ions—so they clean grease via micelle formation without producing excessive foam or precipitating with hard-water Ca²⁺/Mg²⁺ ions!',
    jeeTrap:
      'Confusing H₁ anti-allergy antihistamines with H₂ antacid antihistamines, or misclassifying cimetidine as a tranquilizer.',
  },

  // =========================================================================
  // EXPANDED PDF EXTRACTION BANK (Arjuna XI & Lakshya XII — 36 Verified Qs)
  // =========================================================================
  {
    id: 'org-iupac-05',
    subject: 'organic',
    chapterId: 'org-iupac',
    chapterTitle: 'IUPAC Nomenclature & Basics',
    classLevel: 'Class 11',
    subtopic: 'Halothane Lowest-Locant Set vs Alphabetical Tie',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Trick', 'NCERT Trap'],
    sourceRef: 'Arjuna XI · Ch 9 (Q13)',
    prompt:
      'What is the correct IUPAC name of the inhalation anaesthetic Halothane, having the condensed formula Br(Cl)CH–CF₃?',
    options: [
      '1-Bromo-1-chloro-2,2,2-trifluoroethane',
      '2-Chloro-2-bromo-1,1,1-trifluoroethane',
      '2-Bromo-2-chloro-1,1,1-trifluoroethane',
      '1,1,1-Trifluoro-2-bromo-2-chloroethane',
    ],
    correctIndices: [2],
    formulaOrRule:
      'Compare locant sets at the FIRST point of difference BEFORE using alphabetical order: (1,1,1,2,2) beats (1,1,2,2,2)!',
    explanation:
      'Numbering from the –CF₃ carbon gives the substituent locant set (1,1,1,2,2), whereas numbering from –CH(Br)(Cl) gives (1,1,2,2,2). Comparing term-by-term, the 3rd locant is 1 < 2, so –CF₃ MUST be C-1! Then list substituents alphabetically (bromo before chloro before fluoro): 2-Bromo-2-chloro-1,1,1-trifluoroethane.',
    conceptGapCleared:
      'Alphabetical order is ONLY a tie-breaker when two numbering directions yield the EXACT same locant set — never override the lowest-locant rule!',
    learnSomethingNew:
      'Also remember that multiplicative prefixes (di-, tri-, tetra-) are IGNORED during alphabetization: "fluoro" comes after "chloro" even though "tri" starts with t.',
    jeeTrap:
      'Giving C-1 to bromo/chloro because "b comes before f" lands directly in Option (A)!',
  },
  {
    id: 'org-iupac-06',
    subject: 'organic',
    chapterId: 'org-iupac',
    chapterTitle: 'IUPAC Nomenclature & Basics',
    classLevel: 'Class 11',
    subtopic: 'Locant-Sum Deduction of Chloropropene Isomer',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Trick', 'Calculation'],
    sourceRef: 'Arjuna XI · Ch 9 (Q22)',
    prompt:
      'An acyclic compound with molecular formula C₃H₃Cl₃ has an IUPAC name in which the sum of the position locants of the three chlorine atoms is 8. What is its IUPAC name?',
    options: [
      '1,2,3-Trichloroprop-1-ene',
      '2,3,3-Trichloroprop-1-ene',
      '1,3,3-Trichloroprop-1-ene',
      '1,1,2-Trichloroprop-1-ene',
    ],
    correctIndices: [1],
    formulaOrRule:
      'Double bond takes priority over halogen substituents ⇒ C=C is always locant 1 in prop-1-ene; sum the three Cl locants to equal 8.',
    explanation:
      'Since DBE of C₃H₃Cl₃ = 3 + 1 − (3 + 3)/2 = 1, the acyclic parent is prop-1-ene (C=C gets C-1 and C-2). Checking Cl-locant sums: 1+2+3 = 6 (A), 2+3+3 = 8 (B, CH₂=C(Cl)–CHCl₂), 1+3+3 = 7 (C), 1+1+2 = 4 (D). Only 2,3,3-trichloroprop-1-ene gives a chloro locant sum of 8!',
    conceptGapCleared:
      'Alkenes (–ene) always outrank halogens (–Cl) in principal chain numbering, even if numbering from the C=C end gives a HIGHER locant sum for the chlorines (2,3,3 vs 1,1,2)!',
    learnSomethingNew:
      'This is why the "lowest sum rule" is obsolete in modern IUPAC — always prioritize principal group > multiple bond > lowest first point of difference!',
    jeeTrap:
      'Trying to number CH₂=C(Cl)–CHCl₂ from the –CHCl₂ end as "1,1,2-trichloroprop-2-ene" violates alkene priority.',
  },
  {
    id: 'org-iupac-07',
    subject: 'organic',
    chapterId: 'org-iupac',
    chapterTitle: 'IUPAC Nomenclature & Basics',
    classLevel: 'Class 11',
    subtopic: 'Degree of Unsaturation (DBE) Ratio',
    type: 'numerical',
    level: 'JEE Mains',
    tags: ['Calculation', 'Concept Gap'],
    sourceRef: 'Arjuna XI · Ch 9 (Q35)',
    prompt:
      'Calculate the ratio of the Degree of Unsaturation (DBE) of vitamin-A hydrocarbon core C₂₀H₃₀ to that of triacontanoic acid C₃₀H₆₀O₂.',
    numericalAnswer: 6,
    numericalTolerance: 0,
    numericalUnit: 'ratio',
    formulaOrRule:
      'DBE = C + 1 − (H + X − N) / 2. Divalent oxygen atoms do NOT affect DBE.',
    explanation:
      'For C₂₀H₃₀: DBE₁ = 20 + 1 − 30/2 = 21 − 15 = 6 (1 ring + 5 double bonds, matching retinol/vitamin A!). For C₃₀H₆₀O₂: DBE₂ = 30 + 1 − 60/2 = 31 − 30 = 1 (the single C=O π-bond of the –COOH group). Ratio = 6 / 1 = 6.',
    conceptGapCleared:
      'Oxygen and sulfur (divalent atoms) never alter the H-count of a saturated framework, so they drop completely out of the DBE formula.',
    learnSomethingNew:
      'Vitamin A (Retinol, C₂₀H₃₀O) shares the exact same DBE = 6 as C₂₀H₃₀ because inserting an –OH oxygen changes neither rings nor π-bonds!',
    jeeTrap:
      'Subtracting oxygen atoms in the DBE formula gives a wrong denominator.',
  },
  {
    id: 'org-goc-06',
    subject: 'organic',
    chapterId: 'org-goc',
    chapterTitle: 'General Organic Chemistry (GOC)',
    classLevel: 'Class 11',
    subtopic: 'Heterocyclic Aromaticity & Localized vs Delocalized Lone Pairs',
    type: 'multiple',
    level: 'JEE Adv',
    tags: ['Multi-Concept', 'Exception'],
    sourceRef: 'Arjuna XI · Ch 10 (Q29)',
    prompt:
      'Consider the biologically crucial nitrogen heterocycles Pyridine, Pyrrole, Imidazole (5-membered ring with 2 N atoms), and Pyrimidine (6-membered ring with 2 N atoms). Which of the following statements are CORRECT?',
    options: [
      'Imidazole is aromatic (6π electrons) and significantly MORE basic than pyrrole because one of its nitrogen lone pairs lies in an sp² orbital outside the π-sextet',
      'Both nitrogen lone pairs in pyrimidine occupy sp² orbitals perpendicular to the π-cloud and do NOT participate in aromatic delocalization',
      'Pyrrole is a weaker base than pyridine because protonating pyrrole destroys its 6π aromaticity',
      'In imidazole, both nitrogen atoms are equally basic and equivalent before protonation',
    ],
    correctIndices: [0, 1, 2],
    formulaOrRule:
      'Pyridine-like (=N–) lone pair sits in an sp² orbital (localized → basic); Pyrrole-like (–NH–) lone pair sits in a p-orbital (delocalized in 6π sextet → non-basic).',
    explanation:
      'Imidazole has one pyrrole-like –NH– (donates its 2e⁻ lone pair to complete the 6π ring) and one pyridine-like =N– (localized sp² lone pair, readily protonated to form a symmetrically resonance-stabilized imidazolium cation!) ⇒ A correct, D incorrect. In pyrimidine, both N atoms are pyridine-like (=N–), so neither lone pair enters the 6π ring ⇒ B correct. Protonating pyrrole breaks its aromatic sextet, making it ~10⁵× less basic than pyridine ⇒ C correct.',
    conceptGapCleared:
      'An atom that ALREADY has a ring double bond (=N–) contributes 1e⁻ via its p-orbital and keeps its lone pair localized in an sp² orbital (available for H⁺)!',
    learnSomethingNew:
      'Imidazole (pK_aH ≈ 7.0) is the side chain of the amino acid Histidine — its pK_a sits right at physiological pH 7.4, making histidine nature’s #1 enzyme proton shuttle!',
    jeeTrap:
      'Thinking both nitrogens in imidazole are equivalent BEFORE protonation (they only become equivalent AFTER protonation to the symmetric imidazolium ion!).',
  },
  {
    id: 'org-goc-07',
    subject: 'organic',
    chapterId: 'org-goc',
    chapterTitle: 'General Organic Chemistry (GOC)',
    classLevel: 'Class 11',
    subtopic: 'Kekulé Resonance Structure Counting in Acenes',
    type: 'numerical',
    level: 'JEE Adv',
    tags: ['Trick', 'Concept Gap'],
    sourceRef: 'Arjuna XI · Ch 10 (Q41)',
    prompt:
      'How many distinct uncharged Kekulé resonance structures can be drawn for anthracene (C₁₄H₁₀, three linearly fused benzene rings)?',
    numericalAnswer: 4,
    numericalTolerance: 0,
    numericalUnit: 'structures',
    formulaOrRule:
      'For a linear polyacene made of n fused benzene rings, the number of Kekulé resonance structures is strictly (n + 1).',
    explanation:
      'Fix the aromatic double-bond pattern in the left ring (either Benzenoid-1 or Benzenoid-2) and propagate across the middle and right rings: there are exactly 4 distinct Kekulé structures (1, 2, 3, and 4 corresponding to the position of the single Clar aromatic sextet across the 3 rings + terminal choice). Formula: n + 1 = 3 + 1 = 4.',
    conceptGapCleared:
      'Linear acenes grow slowly (n + 1: benzene 2, naphthalene 3, anthracene 4), whereas angular phenanthrene (3 bent rings) has FIVE Kekulé structures — explaining why phenanthrene is ~25 kJ/mol more stable than anthracene!',
    learnSomethingNew:
      'Because anthracene can hold only ONE Clar benzene sextet at a time across three rings, its central C9–C10 ring behaves like a reactive diene and readily undergoes Diels–Alder reactions!',
    jeeTrap:
      'Multiplying 2³ = 8 double-counts invalid pentavalent carbons at ring-fusion junctions.',
  },
  {
    id: 'org-iso-05',
    subject: 'organic',
    chapterId: 'org-isomerism',
    chapterTitle: 'Structural, Conformational & Geometrical Isomerism',
    classLevel: 'Class 11',
    subtopic: 'Double Bond Equivalent (DBE) of Polycyclic Cubane',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Trick', 'Exception'],
    sourceRef: 'Arjuna XI · Ch 11 (Q16)',
    prompt:
      'Cubane (C₈H₈) is a Platonic hydrocarbon whose 8 carbon atoms occupy the 8 vertices of a cube (6 square faces). What is its Degree of Unsaturation (DBE / Index of Hydrogen Deficiency)?',
    options: ['4', '5', '6', '8'],
    correctIndices: [1],
    formulaOrRule:
      'DBE = C + 1 − H/2 = 8 + 1 − 4 = 5 (equivalently, minimum cuts to open a polyhedron into an acyclic tree = Edges − Vertices + 1 = 12 − 8 + 1 = 5 = Faces − 1).',
    explanation:
      'Using the formula for C₈H₈: DBE = 8 + 1 − 8/2 = 5. Even though a cube visually has 6 square faces, once 5 faces are formed the 6th face closes automatically without breaking any more C–H bonds! Thus a cube has 5 independent rings (DBE = 5).',
    conceptGapCleared:
      'In polyhedral hydrocarbons (cubane, prismane, tetrahedrane), the number of independent rings ALWAYS equals (Faces − 1), NEVER Faces!',
    learnSomethingNew:
      'Check tetrahedrane (C₄H₄, 4 faces → DBE = 3) and prismane (C₆H₆, 5 faces → DBE = 4, a valence isomer of benzene!).',
    jeeTrap:
      'Counting the 6 square faces of a cube and marking Option (C) 6!',
  },
  {
    id: 'org-iso-06',
    subject: 'organic',
    chapterId: 'org-isomerism',
    chapterTitle: 'Structural, Conformational & Geometrical Isomerism',
    classLevel: 'Class 11',
    subtopic: 'Counting Terminal Alkynes via Alkyl Isomer Trick',
    type: 'numerical',
    level: 'JEE Mains',
    tags: ['Trick', 'Calculation'],
    sourceRef: 'Arjuna XI · Ch 11 (Q26)',
    prompt:
      'How many structural isomers of molecular formula C₆H₁₀ are terminal alkynes (i.e., give a white precipitate with ammoniacal AgNO₃)?',
    numericalAnswer: 4,
    numericalTolerance: 0,
    numericalUnit: 'isomers',
    formulaOrRule:
      'Every terminal alkyne of formula C₆H₁₀ has the structure R–C≡CH where R is a C₄H₉ (butyl) radical. Number of C₄H₉ isomers = 4!',
    explanation:
      'Write the terminal alkyne as C₄H₉–C≡CH. The four distinct butyl radicals are: (1) n-butyl → hex-1-yne; (2) isobutyl → 4-methylpent-1-yne; (3) sec-butyl → 3-methylpent-1-yne; (4) tert-butyl → 3,3-dimethylbut-1-yne. Total = 4 structural isomers.',
    conceptGapCleared:
      'Memorize the universal alkyl-radical isomer count: C₁=1, C₂=1, C₃=2, C₄=4, C₅=8 — it instantly counts monosubstituted alkanes, primary alcohols, carboxylic acids, and terminal alkynes!',
    learnSomethingNew:
      'Bonus stereochemistry check: if the question asks for TOTAL terminal alkynes INCLUDING stereoisomers, 3-methylpent-1-yne has a chiral C-3 (R/S), bumping the count from 4 to 5!',
    jeeTrap:
      'Forgetting 3,3-dimethylbut-1-yne (tert-butyl) and answering 3.',
  },
  {
    id: 'org-iso-07',
    subject: 'organic',
    chapterId: 'org-isomerism',
    chapterTitle: 'Structural, Conformational & Geometrical Isomerism',
    classLevel: 'Class 11',
    subtopic: 'Lowest Molecular Weight Cyclic Alcohol Showing GI',
    type: 'numerical',
    level: 'JEE Adv',
    tags: ['Trick', 'Concept Gap'],
    sourceRef: 'Arjuna XI · Ch 11 (Q32)',
    prompt:
      'Let M (in g mol⁻¹) be the molecular mass of the lowest-molecular-weight monocyclic saturated alcohol capable of exhibiting geometrical (cis–trans) isomerism. Find the integer value of (M / 9).',
    numericalAnswer: 8,
    numericalTolerance: 0,
    numericalUnit: 'M / 9',
    formulaOrRule:
      'Smallest ring = cyclopropane (3 C). Showing cis/trans requires substituents on TWO different ring carbons ⇒ 2-methylcyclopropanol (C₄H₈O, M = 72).',
    explanation:
      'Cyclopropanol (C₃H₆O) has only one substituted ring carbon, so it cannot show cis/trans isomerism. Adding the lightest possible second substituent (–CH₃) at C-2 gives 2-methylcyclopropanol (C₄H₈O), which exists as cis and trans geometrical isomers! Its molar mass is M = 4(12) + 8(1) + 16 = 72 g mol⁻¹ ⇒ M / 9 = 72 / 9 = 8.',
    conceptGapCleared:
      'A ring shows geometrical isomerism only when at least TWO distinct sp³ ring carbons each carry two different groups (here C-1 carries –H/–OH and C-2 carries –H/–CH₃).',
    learnSomethingNew:
      'What if the second substituent were another –OH? Cyclopropane-1,2-diol (C₃H₆O₂) has molar mass 74 g/mol, which is STILL heavier than 2-methylcyclopropanol (72 g/mol)!',
    jeeTrap:
      'Choosing cyclopropane-1,2-diol (M = 74) instead of 2-methylcyclopropanol (M = 72).',
  },
  {
    id: 'org-hc-06',
    subject: 'organic',
    chapterId: 'org-hydrocarbons',
    chapterTitle: 'Hydrocarbons (Alkanes, Alkenes, Alkynes & Arenes)',
    classLevel: 'Class 11',
    subtopic: 'Hydrogenation Carbon-Skeleton Retrosynthesis',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Trick', 'Multi-Concept'],
    sourceRef: 'Arjuna XI · Ch 12 (Q1)',
    prompt:
      'How many total isomeric alkynes (including stereoisomers) yield 3-ethylhexane upon complete catalytic hydrogenation with excess H₂ / Pd–C?',
    options: ['2', '3', '4', '5'],
    correctIndices: [2],
    formulaOrRule:
      'Place C≡C only between two adjacent carbons that each bear at least 2 hydrogens (no triple bond at a tertiary CH branch point!). Then check each resulting alkyne for chirality.',
    explanation:
      'The carbon skeleton of 3-ethylhexane is CH₃–CH₂–CH(CH₂CH₃)–CH₂–CH₂–CH₃. Since C-3 is tertiary (only 1 H), no triple bond can touch C-3! Valid unique C≡C placements give 3 structural alkynes: (1) 3-ethylhex-1-yne [C-3 is bonded to –C≡CH, –Et, –Pr, –H → CHIRAL, 2 enantiomers (R/S)!], (2) 4-ethylhex-1-yne [achiral, two Et on C-4], and (3) 4-ethylhex-2-yne [achiral, two Et on C-4]. Total = 2 + 1 + 1 = 4!',
    conceptGapCleared:
      'Always audit chirality of every structural isomer after placing the multiple bond: turning one ethyl group into –C≡CH breaks the symmetry at C-3 and creates a hidden stereocenter!',
    learnSomethingNew:
      'Notice the sharp distinction: 3 structural alkynes vs 4 total stereoisomeric alkynes!',
    jeeTrap:
      'Forgetting that 3-ethylhex-1-yne is chiral gives 3 (Option B), or putting a triple bond at C-2–C-3 creates a pentavalent carbon!',
  },
  {
    id: 'org-hc-07',
    subject: 'organic',
    chapterId: 'org-hydrocarbons',
    chapterTitle: 'Hydrocarbons (Alkanes, Alkenes, Alkynes & Arenes)',
    classLevel: 'Class 11',
    subtopic: 'Birch Reduction Regioselectivity of Anisole',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Mechanism', 'Concept Gap'],
    sourceRef: 'Lakshya XII · Ch 5 (Q25)',
    prompt:
      'What is the major organic product obtained when anisole (methoxybenzene) undergoes Birch reduction with Na in liquid NH₃ in the presence of tert-butanol?',
    options: [
      '3-Methoxycyclohexa-1,4-diene',
      '1-Methoxycyclohexa-1,4-diene',
      '1-Methoxycyclohexa-1,3-diene',
      'Methoxycyclohexane',
    ],
    correctIndices: [1],
    formulaOrRule:
      'Birch reduction gives an unconjugated 1,4-diene: EDG (–OCH₃, –R) remains ON a double-bond carbon (unreduced), whereas EWG (–COOH, –COR) ends up on a saturated sp³ carbon (reduced)!',
    explanation:
      'Because –OCH₃ is an electron-donating group (+M), the radical anion intermediate avoids placing negative charge at the ipso-carbon bearing –OCH₃; instead, electron density concentrates at the ortho/meta positions, which get protonated by t-BuOH. The resulting product is 1-methoxycyclohexa-1,4-diene (an enol ether!).',
    conceptGapCleared:
      'Mnemonic for Birch reduction: "EDG stays on the double bond; EWG gets reduced to sp³!" Thus anisole → 1-methoxy-1,4-diene, while benzoic acid → cyclohexa-2,5-diene-1-carboxylic acid.',
    learnSomethingNew:
      'Mild acid hydrolysis of 1-methoxycyclohexa-1,4-diene cleaves the enol ether to cyclohex-3-enone, which tautomerizes to cyclohex-2-enone — a classic JEE multi-step synthesis!',
    jeeTrap:
      'Reducing the ipso carbon (Option A) confuses EDG behavior with EWG (benzoic acid) behavior.',
  },
  {
    id: 'org-hc-08',
    subject: 'organic',
    chapterId: 'org-hydrocarbons',
    chapterTitle: 'Hydrocarbons (Alkanes, Alkenes, Alkynes & Arenes)',
    classLevel: 'Class 11',
    subtopic: 'Branching & Boiling Point Order of Octane Isomers',
    type: 'single',
    level: 'JEE Mains',
    tags: ['NCERT Trap', 'Concept Gap'],
    sourceRef: 'Lakshya XII · Ch 5 (Q24)',
    prompt:
      'Which of the following represents the CORRECT increasing order of boiling points among isomeric octanes (C₈H₁₈)?',
    options: [
      '2,2,3,3-Tetramethylbutane < 2,2-Dimethylhexane < 2,5-Dimethylhexane < n-Octane',
      'n-Octane < 2,5-Dimethylhexane < 2,2-Dimethylhexane < 2,2,3,3-Tetramethylbutane',
      '2,2-Dimethylhexane < 2,2,3,3-Tetramethylbutane < 2,5-Dimethylhexane < n-Octane',
      '2,5-Dimethylhexane < 2,2-Dimethylhexane < 2,2,3,3-Tetramethylbutane < n-Octane',
    ],
    correctIndices: [0],
    formulaOrRule:
      'Higher branching ⇒ more spherical shape ⇒ smaller surface area ⇒ weaker London dispersion forces ⇒ LOWER boiling point (even if melting point is higher!).',
    explanation:
      'As branching increases from straight-chain n-octane (bp 126°C) → 2,5-dimethylhexane (109°C) → 2,2-dimethylhexane (107°C, geminal branching more compact) → compact spherical 2,2,3,3-tetramethylbutane (106°C), intermolecular van der Waals contact area drops steadily, lowering the boiling point.',
    conceptGapCleared:
      'Do NOT confuse melting point with boiling point! 2,2,3,3-Tetramethylbutane has an extraordinarily HIGH melting point (~101°C, a solid at room temp!) due to tight crystal packing, yet the LOWEST boiling point!',
    learnSomethingNew:
      '2,2,3,3-Tetramethylbutane melts at 101°C and boils at 106°C — a liquid range of only 5°C because its spherical symmetry packs tightly in a crystal!',
    jeeTrap:
      'Assuming "solid at room temp = highest boiling point" reverses the entire order into Option (B).',
  },
  {
    id: 'org-hc-09',
    subject: 'organic',
    chapterId: 'org-hydrocarbons',
    chapterTitle: 'Hydrocarbons (Alkanes, Alkenes, Alkynes & Arenes)',
    classLevel: 'Class 11',
    subtopic: 'Hydroboration–Oxidation Stereochemistry on Cycloalkenes',
    type: 'multiple',
    level: 'JEE Adv',
    tags: ['Mechanism', 'Trick'],
    sourceRef: 'Lakshya XII · Ch 5 (Q35)',
    prompt:
      '1-Methylcyclohexene is treated sequentially with (1) BH₃ / THF followed by (2) H₂O₂ / aq. NaOH. Which of the following statements about this transformation are CORRECT?',
    options: [
      'The net addition of H and –OH across the C=C bond is SYN and anti-Markovnikov',
      'The major product is a racemic mixture of trans-2-methylcyclohexan-1-ol',
      'The reaction proceeds through a planar tertiary carbocation intermediate',
      'Oxidation of the C–B bond by HOO⁻ proceeds with complete RETENTION of configuration at carbon',
    ],
    correctIndices: [0, 1, 3],
    formulaOrRule:
      'HBO = concerted 4-centred SYN addition of H–BH₂ (B on less-hindered C-2, H on C-1) + H₂O₂/OH⁻ oxidation with 100% RETENTION ⇒ H and OH are cis, pushing –CH₃ and –OH TRANS!',
    explanation:
      'BH₃ adds syn from either the top or bottom face (50:50) with B at the less substituted C-2 and H at C-1, pushing the C-1 methyl group to the OPPOSITE face of H and B. Peroxide oxidation replaces C–B with C–OH with 100% retention of configuration (D correct). Hence –OH and –CH₃ end up TRANS, forming a (±) racemic mixture of trans-2-methylcyclohexan-1-ol (A, B correct). No carbocation ever forms, so rearrangement never occurs (C wrong).',
    conceptGapCleared:
      'SYN addition of H and OH places H and OH CIS to each other — which forces the pre-existing –CH₃ and the new –OH into a TRANS relationship!',
    learnSomethingNew:
      'Contrast with oxymercuration–demercuration (Hg(OAc)₂/H₂O, NaBH₄) on 1-methylcyclohexene, which gives Markovnikov 1-methylcyclohexanol (achiral, no rearrangement).',
    jeeTrap:
      'Hearing "syn addition" and mistakenly picking cis-2-methylcyclohexanol instead of trans-2-methylcyclohexanol!',
  },
  {
    id: 'org-hc-10',
    subject: 'organic',
    chapterId: 'org-hydrocarbons',
    chapterTitle: 'Hydrocarbons (Alkanes, Alkenes, Alkynes & Arenes)',
    classLevel: 'Class 11',
    subtopic: 'E2 Dehydrohalogenation Stereoisomer Counting',
    type: 'numerical',
    level: 'JEE Adv',
    tags: ['Multi-Concept', 'Trick'],
    sourceRef: 'Arjuna XI · Ch 12 (Q34)',
    prompt:
      'Racemic 3-bromo-4-methylhexane is heated with ethanolic KOH to undergo complete E2 elimination. What is the TOTAL number of alkenes formed, counting all geometrical and optical isomers?',
    numericalAnswer: 6,
    numericalTolerance: 0,
    numericalUnit: 'alkenes',
    formulaOrRule:
      'Two β-elimination pathways: C3=C4 (3-methylhex-3-ene → E/Z = 2) and C2=C3 (4-methylhex-2-ene → E has chiral C4 [R/S] + Z has chiral C4 [R/S] = 4). Total = 6.',
    explanation:
      '3-Bromo-4-methylhexane has β-hydrogens at C-4 and C-2. Eliminating H from C-4 yields 3-methylhex-3-ene (C-4 loses chirality, shows E & Z → 2 isomers). Eliminating H from C-2 yields 4-methylhex-2-ene, which BOTH exhibits E/Z isomerism AND retains an asymmetric carbon at C-4 (bonded to –H, –CH₃, –CH₂CH₃, –CH=CHCH₃) → (2E,4R), (2E,4S), (2Z,4R), (2Z,4S) = 4 isomers. Total = 2 + 4 = 6 alkenes!',
    conceptGapCleared:
      'Never stop after counting E/Z pairs — check whether a remaining sp³ carbon (here C-4!) is STILL a chiral centre in the Hofmann alkene!',
    learnSomethingNew:
      'If the starting material were a SINGLE enantiomer like (3R,4S)-3-bromo-4-methylhexane instead of racemic, anti-periplanar E2 would selectively form ONLY ONE of E/Z at C3=C4 and only 4S at C-4!',
    jeeTrap:
      'Forgetting the chiral C-4 in 4-methylhex-2-ene yields 4 instead of 6.',
  },
  {
    id: 'org-poc-05',
    subject: 'organic',
    chapterId: 'org-purification',
    chapterTitle: 'Purification & Quantitative Analysis (POC)',
    classLevel: 'Class 11',
    subtopic: 'Combined Lassaigne Extract Qualitative Analysis',
    type: 'multiple',
    level: 'JEE Mains',
    tags: ['NCERT Trap', 'Multi-Concept'],
    sourceRef: 'Arjuna XI · Ch 13 (Q18)',
    prompt:
      'An organic compound is fused with metallic sodium and extracted with water. Acidifying one portion of the Lassaigne extract and adding FeCl₃ yields a blood-red coloration. Boiling a second portion with conc. HNO₃ and adding AgNO₃ yields a yellow precipitate completely insoluble in aqueous NH₄OH. Which elements are confirmed to be present in the organic compound?',
    options: ['Carbon', 'Nitrogen', 'Sulfur', 'Iodine'],
    correctIndices: [0, 1, 2, 3],
    formulaOrRule:
      'Blood-red [Fe(SCN)]²⁺ confirms C + N + S simultaneously (NaSCN forms during fusion); yellow ppt insoluble in NH₄OH is AgI (confirms I).',
    explanation:
      'Formation of blood-red [Fe(SCN)]²⁺ requires thiocyanate ion (SCN⁻), proving Carbon, Nitrogen, and Sulfur are all present (A, B, C correct). Boiling with conc. HNO₃ expels HCN and H₂S so they cannot interfere with AgNO₃; the resulting yellow precipitate insoluble in NH₄OH is uniquely AgI (AgCl is white soluble, AgBr is pale yellow sparingly soluble), confirming Iodine (D correct).',
    conceptGapCleared:
      'Why do we boil the sodium extract with conc. HNO₃ before testing for halogens? Because otherwise NaCN and Na₂S precipitate AgCN (white) and Ag₂S (black), ruining the halide test!',
    learnSomethingNew:
      'If excess sodium is used during fusion of an N+S compound, NaSCN breaks down into NaCN + Na₂S, turning the FeCl₃ test from blood-red into Prussian blue!',
    jeeTrap:
      'Missing Carbon as a required element for NaSCN formation, or confusing pale-yellow AgBr with insoluble yellow AgI.',
  },
  {
    id: 'org-poc-06',
    subject: 'organic',
    chapterId: 'org-purification',
    chapterTitle: 'Purification & Quantitative Analysis (POC)',
    classLevel: 'Class 11',
    subtopic: 'Dumas Method Moist-Gas Nitrogen Estimation',
    type: 'numerical',
    level: 'JEE Adv',
    tags: ['Calculation', 'Trick'],
    sourceRef: 'Arjuna XI · Ch 13 (Q35)',
    prompt:
      'In Dumas method of nitrogen estimation, 0.42 g of an organic compound (molar mass = 140 g mol⁻¹) produces 156 mL of moist N₂ gas collected over water at 300 K and 735 mmHg total pressure (aqueous tension at 300 K = 15 mmHg; R = 0.0821 L atm mol⁻¹ K⁻¹; 1 atm = 760 mmHg). Find the number of nitrogen atoms present per molecule of the compound.',
    numericalAnswer: 4,
    numericalTolerance: 0,
    numericalUnit: 'N atoms',
    formulaOrRule:
      'P_dry = P_total − P_water; n(N₂) = P_dry V / (RT); N atoms per molecule = 2 × n(N₂) / n(compound).',
    explanation:
      'Moles of organic compound = 0.42 / 140 = 0.0030 mol. Dry N₂ pressure = 735 − 15 = 720 mmHg = (720/760) atm = 18/19 atm. Moles of N₂ = [(18/19) × 0.156 L] / (0.0821 × 300) = 0.14779 / 24.63 = 0.0060 mol. Since 0.0030 mol compound releases 0.0060 mol N₂ (= 2 mol N₂ per mol compound), each molecule contains 2 × 2 = 4 nitrogen atoms!',
    conceptGapCleared:
      'Two classic traps here: (1) ALWAYS subtract aqueous tension before applying PV = nRT, and (2) multiply moles of N₂ by 2 to get moles of N ATOMS!',
    learnSomethingNew:
      'Unlike Kjeldahl’s method (which fails for nitro, azo, and ring-nitrogen pyridine compounds), Dumas method works universally for ALL nitrogenous organic compounds!',
    jeeTrap:
      'Reporting moles of N₂ per molecule (2) instead of N atoms per molecule (4).',
  },
  {
    id: 'org-opt-05',
    subject: 'organic',
    chapterId: 'org-optical',
    chapterTitle: 'Optical Isomerism & Stereochemistry',
    classLevel: 'Class 12',
    subtopic: 'Chemical Resolution of Racemic Mixtures',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Concept Gap', 'NCERT Trap'],
    sourceRef: 'Lakshya XII · Ch 4 (Q17)',
    prompt:
      'A racemic mixture of (±)-2-phenylpropanoic acid can be separated (resolved) into pure (+)- and (−)-enantiomers by reacting it with optically pure (S)-1-phenylethylamine because the resulting ammonium salts are:',
    options: [
      'Enantiomers with identical melting points and solubilities',
      'Diastereomers with different physical properties (solubilities) separable by fractional crystallization',
      'Constitutional isomers with different molecular formulas',
      'Meso compounds that are optically inactive',
    ],
    correctIndices: [1],
    formulaOrRule:
      '(±)-Acid + (S)-Base → [(R)-Acid·(S)-Base] + [(S)-Acid·(S)-Base] = pair of DIASTEREOMERS (different solubilities!).',
    explanation:
      'Enantiomers have identical boiling points, melting points, and solubilities in achiral solvents, so they cannot be separated by ordinary distillation or crystallization. Reacting (±)-acid with a single enantiomer (S)-base produces two diastereomeric salts — (R,S) and (S,S) — which have DIFFERENT solubilities and crystallize separately; acidifying each separated salt regenerates pure (R)- and (S)-2-phenylpropanoic acid!',
    conceptGapCleared:
      'Enantiomers differ ONLY in interaction with plane-polarized light and OTHER chiral environments (resolving agents, chiral HPLC columns, enzymes).',
    learnSomethingNew:
      'Louis Pasteur performed the first chemical resolution in 1853 using optically active alkaloids (cinchonine/brucine) to separate racemic tartaric acid!',
    jeeTrap:
      'Thinking fractional distillation can resolve a racemic mixture directly (enantiomers have identical boiling points!).',
  },
  {
    id: 'org-opt-06',
    subject: 'organic',
    chapterId: 'org-optical',
    chapterTitle: 'Optical Isomerism & Stereochemistry',
    classLevel: 'Class 12',
    subtopic: 'Symmetry Planes & Chirality of Cyclohexanediols',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Trick', 'Concept Gap'],
    sourceRef: 'Lakshya XII · Ch 4 (Q20)',
    prompt:
      'Which of the following pairs of disubstituted cyclohexanediols are BOTH optically inactive (achiral)?',
    options: [
      'trans-Cyclohexane-1,2-diol and trans-cyclohexane-1,3-diol',
      'cis-Cyclohexane-1,2-diol and trans-cyclohexane-1,4-diol',
      'trans-Cyclohexane-1,2-diol and cis-cyclohexane-1,4-diol',
      'trans-Cyclohexane-1,3-diol and cis-cyclohexane-1,2-diol',
    ],
    correctIndices: [1],
    formulaOrRule:
      'In cyclohexane-1,2- and 1,3-diols, CIS is meso (achiral, σ-plane) while TRANS is chiral! In 1,4-diols, BOTH cis and trans have σ-planes through C1–C4 and are achiral!',
    explanation:
      'Inspect symmetry planes on the planar hexagon representation (valid for conformational averages): cis-1,2-diol has a σ-plane bisecting the C1–C2 and C4–C5 bonds (meso, achiral). Both cis-1,4-diol and trans-1,4-diol have a σ-plane passing right through C-1 and C-4 (and trans-1,4-diol also has a centre of inversion i), so both are achiral! Conversely, trans-1,2-diol and trans-1,3-diol lack σ and i and exist as resolvable (±) enantiomeric pairs.',
    conceptGapCleared:
      'Quick 6-membered ring rule for identical substituents (X, X): 1,2-trans and 1,3-trans are CHIRAL; 1,2-cis, 1,3-cis, 1,4-cis, and 1,4-trans are ALL ACHIRAL!',
    learnSomethingNew:
      'Wait: in a SINGLE frozen chair conformer, cis-1,2-cyclohexanediol is actually chiral (one axial, one equatorial), yet rapid chair-flipping interconverts it into its exact mirror image at room temperature — making it a "conformational racemate" (optically inactive)!',
    jeeTrap:
      'Thinking trans-1,2-cyclohexanediol has a centre of inversion (false — its two –OH groups are adjacent, NOT across the ring!).',
  },
  {
    id: 'org-opt-07',
    subject: 'organic',
    chapterId: 'org-optical',
    chapterTitle: 'Optical Isomerism & Stereochemistry',
    classLevel: 'Class 12',
    subtopic: 'Chiral Dichloropropanes & Dichlorocyclopropanes',
    type: 'multiple',
    level: 'JEE Adv',
    tags: ['Concept Gap', 'Trick'],
    sourceRef: 'Lakshya XII · Ch 4 (Q31)',
    prompt:
      'Which of the following compounds are CHIRAL and capable of showing optical activity?',
    options: [
      '1,2-Dichloropropane',
      'cis-1,2-Dichlorocyclopropane',
      'trans-1,2-Dichlorocyclopropane',
      '1,3-Dichloropropane',
    ],
    correctIndices: [0, 2],
    formulaOrRule:
      'A molecule is chiral iff it has no plane of symmetry (σ), no centre of inversion (i), and no improper axis (S_n).',
    explanation:
      '1,2-Dichloropropane (CH₂Cl–CH(Cl)–CH₃) has one asymmetric carbon C-2 → chiral (A correct). trans-1,2-Dichlorocyclopropane has two stereocentres of the same configuration (1R,2R or 1S,2S) and possesses only a C₂ axis (no σ, no i) → chiral! (C correct). cis-1,2-Dichlorocyclopropane has a σ-plane through C-3 bisecting C1–C2 (meso, achiral, B wrong). 1,3-Dichloropropane has no chiral centre at all (D wrong).',
    conceptGapCleared:
      'A C₂ axis of symmetry does NOT make a molecule achiral! trans-1,2-Dichlorocyclopropane, (2R,3R)-tartaric acid, and 1,3-dimethylallene all have C₂ axes and are 100% optically active!',
    learnSomethingNew:
      'Only IMPROPER symmetry elements (σ = S₁, i = S₂, S₄) forbid chirality; proper rotation axes (C₂, C₃) are fully compatible with optical activity.',
    jeeTrap:
      'Assuming trans-1,2-dichlorocyclopropane is achiral because it "looks symmetric"!',
  },
  {
    id: 'org-hal-05',
    subject: 'organic',
    chapterId: 'org-haloalkanes',
    chapterTitle: 'Haloalkanes & Haloarenes',
    classLevel: 'Class 12',
    subtopic: 'SN2 Walden Inversion & Racemization Factor-of-2 Trick',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Trick', 'Mechanism'],
    sourceRef: 'Lakshya XII · Ch 6 (Q9)',
    prompt:
      'Optically pure (S)-(+)-2-bromooctane is treated with NaBr in dry acetone (SN2 halide exchange). When the observed optical rotation of the reaction mixture drops to exactly 50% of its initial value, what percentage of the original (S)-2-bromooctane molecules have undergone substitution?',
    options: ['25%', '50%', '75%', '100%'],
    correctIndices: [0],
    formulaOrRule:
      'Each SN2 inversion converts one (+)-molecule into one (−)-molecule, which cancels the rotation of a SECOND (+)-molecule: % Racemized = 2 × (% Inverted)!',
    explanation:
      'Let x% of the original (S)-(+)-molecules undergo SN2 inversion to (R)-(−)-2-bromooctane. The remaining unreacted (S)-(+) fraction is (100 − x)%. Net enantiomeric excess (proportional to observed rotation) is ee = (100 − x) − x = (100 − 2x)%. Setting 100 − 2x = 50% gives 2x = 50 ⇒ x = 25%!',
    conceptGapCleared:
      'This is the famous Hughes–Ingold 1935 proof of SN2 Walden inversion: the rate of loss of optical activity (racemization) is EXACTLY TWICE the rate of radioactive halide exchange (k_rac = 2 k_ex)!',
    learnSomethingNew:
      'By the same logic, complete racemization (0% optical rotation) happens when only 50% of the starting (S)-halide has been inverted!',
    jeeTrap:
      'Intuitively choosing 50% (Option B) forgets that every inverted R molecule neutralizes an unreacted S molecule.',
  },
  {
    id: 'org-hal-06',
    subject: 'organic',
    chapterId: 'org-haloalkanes',
    chapterTitle: 'Haloalkanes & Haloarenes',
    classLevel: 'Class 12',
    subtopic: 'Protic vs Polar Aprotic Solvent Switch (SN1 vs SN2)',
    type: 'multiple',
    level: 'JEE Adv',
    tags: ['Mechanism', 'Multi-Concept'],
    sourceRef: 'Lakshya XII · Ch 6 (Q21)',
    prompt:
      'Optically pure (R)-1-bromo-1-phenylpropane is reacted with NaN₃ under two conditions: (I) in 50% aqueous ethanol, and (II) in anhydrous DMF (dimethylformamide). Which of the following statements are CORRECT?',
    options: [
      'In 50% aqueous ethanol (polar protic), a stabilized benzylic carbocation forms via SN1, giving extensive racemization',
      'In anhydrous DMF (polar aprotic), N₃⁻ is poorly solvated and behaves as a potent nucleophile favoring bimolecular SN2 inversion',
      'Doubling [NaN₃] dramatically accelerates the reaction in DMF but has little effect on the SN1 rate in 50% aqueous ethanol',
      'The product in DMF has predominantly inverted (S) configuration at C-1',
    ],
    correctIndices: [0, 1, 2, 3],
    formulaOrRule:
      'Secondary benzylic halides sit on the SN1/SN2 borderline: polar PROTIC solvents favor SN1 (H-bonding solvates both Br⁻ and carbocation), while polar APROTIC solvents (DMF, DMSO, acetone) unleash bare anions for SN2!',
    explanation:
      '1-Bromo-1-phenylpropane is a secondary benzylic bromide capable of both SN1 and SN2. In 50% aq. EtOH, high dielectric constant + H-bonding stabilize the benzylic cation and Br⁻ leaving group, driving unimolecular SN1 with extensive racemization (rate independent of [N₃⁻]: A, C correct). In polar aprotic DMF, Na⁺ is solvated by the carbonyl oxygen while N₃⁻ remains unsolvated ("naked"), accelerating bimolecular SN2 with Walden inversion to the (S)-azide (B, C, D correct).',
    conceptGapCleared:
      'A secondary benzylic halide can flip cleanly between SN1 (racemization) and SN2 (inversion) purely by changing the solvent from protic to polar aprotic!',
    learnSomethingNew:
      'In DMF/DMSO, halide nucleophilicity actually reverses to F⁻ > Cl⁻ > Br⁻ > I⁻ (matching basicity) because small F⁻ is no longer caged by hydrogen bonds!',
    jeeTrap:
      'Assuming a benzylic bromide ALWAYS goes SN1 even in polar aprotic DMF with a strong nucleophile like N₃⁻.',
  },
  {
    id: 'org-hal-07',
    subject: 'organic',
    chapterId: 'org-haloalkanes',
    chapterTitle: 'Haloalkanes & Haloarenes',
    classLevel: 'Class 12',
    subtopic: 'Competing SN1 + SN2 Rate Law Fraction',
    type: 'numerical',
    level: 'JEE Mains',
    tags: ['Calculation', 'Mechanism'],
    sourceRef: 'Lakshya XII · Ch 6 (Q45)',
    prompt:
      'The hydrolysis of a secondary alkyl bromide RX in aqueous NaOH follows the mixed rate law:\n  Rate = 3.2 × 10⁻⁵ [RX][OH⁻] + 1.5 × 10⁻⁶ [RX]\nAt [OH⁻] = 1.0 M, what percentage (rounded to the nearest integer) of RX reacts via the SN2 pathway?',
    numericalAnswer: 96,
    numericalTolerance: 1,
    numericalUnit: '%',
    formulaOrRule:
      '% SN2 = (k₂[OH⁻]) / (k₂[OH⁻] + k₁) × 100% — notice [RX] cancels completely!',
    explanation:
      'At [OH⁻] = 1.0 M: SN2 rate term = 3.2 × 10⁻⁵ [RX] = 32 × 10⁻⁶ [RX], and SN1 rate term = 1.5 × 10⁻⁶ [RX]. Total rate = 33.5 × 10⁻⁶ [RX]. Therefore % SN2 = (32 / 33.5) × 100 = 95.52% ≈ 96%.',
    conceptGapCleared:
      'When SN1 and SN2 compete simultaneously on the same substrate, raising [Nu⁻] linearly shifts the stereochemical outcome toward SN2 inversion!',
    learnSomethingNew:
      'At [OH⁻] = 0.01 M instead, SN2 drops to 0.32 / (0.32 + 1.5) = 17.6%, flipping the exact same substrate from 96% inversion to 82% racemization!',
    jeeTrap:
      'Confusing 10⁻⁵ and 10⁻⁶ powers when adding 3.2×10⁻⁵ + 1.5×10⁻⁶.',
  },
  {
    id: 'org-alc-05',
    subject: 'organic',
    chapterId: 'org-alcohols',
    chapterTitle: 'Alcohols, Phenols & Ethers',
    classLevel: 'Class 12',
    subtopic: 'Reimer–Tiemann on Ortho-Blocked Phenols & CCl₄ Variant',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Mechanism', 'Exception'],
    sourceRef: 'Lakshya XII · Ch 7 (Q33)',
    prompt:
      'When 2,6-dimethylphenol is heated with CHCl₃ and aqueous NaOH followed by acidification (Reimer–Tiemann conditions), what is the major aldehyde product formed?',
    options: [
      'No reaction occurs because both ortho positions are blocked',
      '4-Hydroxy-3,5-dimethylbenzaldehyde',
      '2-Hydroxy-3,5-dimethylbenzaldehyde',
      '2,6-Dimethylbenzoic acid',
    ],
    correctIndices: [1],
    formulaOrRule:
      'Reimer–Tiemann electrophile is neutral dichlorocarbene (:CCl₂); when both ortho sites are blocked, attack switches cleanly to the PARA position!',
    explanation:
      'Although Reimer–Tiemann normally favors the ortho-product (salicylaldehyde), blocking both C-2 and C-6 with methyl groups directs electrophilic :CCl₂ to the open para-position (C-4), yielding 4-hydroxy-3,5-dimethylbenzaldehyde upon hydrolysis and acidification. (A notable minor abnormal product is the ipso-attacked 4-dichloromethyl-4-methyl-type dienone when para is blocked too!)',
    conceptGapCleared:
      'In Reimer–Tiemann, remember two key facts: (1) electrophile = neutral :CCl₂ (6 valence e⁻, singlet), and (2) replacing CHCl₃ with CCl₄/NaOH yields salicylic ACID instead of salicylaldehyde!',
    learnSomethingNew:
      'If p-cresol (para-blocked!) is subjected to Reimer–Tiemann, :CCl₂ attacks BOTH ortho (normal aldehyde) AND ipso at C-4, producing a famous non-aromatic 4-methyl-4-dichloromethylcyclohexa-2,5-dienone!',
    jeeTrap:
      'Assuming Reimer–Tiemann fails completely when both ortho positions are occupied (Option A).',
  },
  {
    id: 'org-alc-06',
    subject: 'organic',
    chapterId: 'org-alcohols',
    chapterTitle: 'Alcohols, Phenols & Ethers',
    classLevel: 'Class 12',
    subtopic: 'Claisen [3,3]-Sigmatropic Rearrangement Hybridization Count',
    type: 'numerical',
    level: 'JEE Adv',
    tags: ['Mechanism', 'Trick'],
    sourceRef: 'Lakshya XII · Ch 7 (Q44)',
    prompt:
      'Allyl phenyl ether (C₆H₅–O–CH₂–CH=CH₂) is heated to 200°C to undergo complete Claisen rearrangement. How many sp²-hybridized carbon atoms are present in the final rearranged product?',
    numericalAnswer: 8,
    numericalTolerance: 0,
    numericalUnit: 'sp² carbons',
    formulaOrRule:
      'Claisen rearrangement (thermal [3,3]-sigmatropic shift + tautomerism) converts allyl phenyl ether into 2-allylphenol (o-allylphenol) with allyl inversion.',
    explanation:
      'Heating allyl phenyl ether produces 2-allylphenol (HOC₆H₄–CH₂–CH=CH₂). Counting sp² carbons: 6 carbons in the aromatic benzene ring + 2 alkene carbons (–CH=CH₂) = 8 sp² carbons (only the single benzylic –CH₂– carbon is sp³!).',
    conceptGapCleared:
      'Using ¹⁴C-labelling at the terminal =¹⁴CH₂ proves that the allyl group FLIPS end-for-end during ortho-Claisen rearrangement (the terminal γ-carbon bonds to the ortho ring carbon)!',
    learnSomethingNew:
      'If BOTH ortho positions are blocked (e.g. allyl 2,6-dimethylphenyl ether), TWO sequential [3,3]-shifts (ortho then Cope to para!) move the allyl group to the para position with DOUBLE inversion = net retention of the ¹⁴C label!',
    jeeTrap:
      'Miscounting the benzylic –CH₂– carbon as sp² gives 9 instead of 8.',
  },
  {
    id: 'org-carb-06',
    subject: 'organic',
    chapterId: 'org-carbonyls',
    chapterTitle: 'Aldehydes, Ketones & Carboxylic Acids',
    classLevel: 'Class 12',
    subtopic: 'Benzaldehyde to Acetophenone & Umpolung Dithiane Synthesis',
    type: 'multiple',
    level: 'JEE Adv',
    tags: ['Mechanism', 'Multi-Concept'],
    sourceRef: 'Lakshya XII · Ch 8 (Q29)',
    prompt:
      'Which of the following synthetic sequences cleanly convert benzaldehyde (PhCHO) into acetophenone (PhCOCH₃)?',
    options: [
      'CH₃MgBr / dry ether, H₃O⁺ followed by LiAlH₄',
      '(i) CH₃MgBr / dry ether, H₃O⁺; (ii) PCC / CH₂Cl₂',
      '(i) NaBH₄ / EtOH; (ii) CH₃I',
      '(i) HS(CH₂)₃SH / H⁺; (ii) n-BuLi then CH₃I; (iii) HgCl₂ / H₂O (Corey–Seebach umpolung)',
    ],
    correctIndices: [1, 3],
    formulaOrRule:
      'Path 1: Grignard addition (PhCHO → PhCH(OH)CH₃) + mild oxidation (PCC → PhCOCH₃). Path 2: 1,3-Dithiane reverses aldehyde polarity (umpolung) to an acyl anion equivalent!',
    explanation:
      'Sequence (B) adds –CH₃ via Grignard to form 1-phenylethanol, then oxidizes the 2° alcohol cleanly with PCC to acetophenone (B correct; A uses a reducing agent LiAlH₄ instead of an oxidant!). Sequence (D) forms the cyclic 1,3-dithiane of PhCHO; because sulfur d-orbitals stabilize an adjacent carbanion, n-BuLi deprotonates the formyl H to give an acyl-anion equivalent that undergoes SN2 methylation with CH₃I, and HgCl₂/H₂O hydrolyzes the dithiane back to acetophenone (D correct; C gives benzyl methyl ether).',
    conceptGapCleared:
      'Normally an aldehyde carbonyl carbon is ELECTROPHILIC; converting it into a 1,3-dithiane flips its polarity to NUCLEOPHILIC ("umpolung"), letting you alkylate it directly with R–X!',
    learnSomethingNew:
      'Another direct 1-step conversion of PhCHO → PhCOCH₃ uses diazomethane (CH₂N₂, Buchner–Curtius–Schlotterbeck reaction) via hydride migration!',
    jeeTrap:
      'Overlooking the Corey–Seebach dithiane umpolung pathway in Option (D) in JEE Advanced multi-correct questions.',
  },
  {
    id: 'org-carb-07',
    subject: 'organic',
    chapterId: 'org-carbonyls',
    chapterTitle: 'Aldehydes, Ketones & Carboxylic Acids',
    classLevel: 'Class 12',
    subtopic: 'Tollens’ Silver Mirror Stoichiometry & Purity',
    type: 'numerical',
    level: 'JEE Mains',
    tags: ['Calculation', 'Multi-Concept'],
    sourceRef: 'Lakshya XII · Ch 8 (Q44)',
    prompt:
      'A 4.00 g sample of impure benzaldehyde (PhCHO, molar mass = 106 g mol⁻¹) is warmed with excess Tollens’ reagent ([Ag(NH₃)₂]⁺ / OH⁻) and precipitates 4.32 g of metallic silver (Ag = 108 g mol⁻¹). Assuming impurities do not react, calculate the percentage purity of the benzaldehyde sample.',
    numericalAnswer: 53,
    numericalTolerance: 0.5,
    numericalUnit: '%',
    formulaOrRule:
      'RCHO + 2[Ag(NH₃)₂]⁺ + 3OH⁻ → RCOO⁻ + 2Ag↓ + 4NH₃ + 2H₂O ⇒ 1 mol aldehyde produces 2 mol Ag!',
    explanation:
      'Moles of Ag precipitated = 4.32 / 108 = 0.040 mol. Since 2 moles of Ag form per mole of PhCHO, moles of pure PhCHO = 0.040 / 2 = 0.020 mol. Mass of pure PhCHO = 0.020 × 106 = 2.12 g. Percentage purity = (2.12 / 4.00) × 100 = 53%.',
    conceptGapCleared:
      'Remember the exact 1 : 2 stoichiometry between aldehyde and Ag mirror (oxidation of –CHO to –COO⁻ is a 2e⁻ process, while Ag⁺ → Ag is 1e⁻)!',
    learnSomethingNew:
      'Wait: benzaldehyde gives a positive TOLLENS’ test (silver mirror) but a NEGATIVE Fehling’s test because Cu²⁺ (E° = +0.15 V) is too weak to oxidize resonance-stabilized aromatic aldehydes!',
    jeeTrap:
      'Using 1 : 1 stoichiometry instead of 1 : 2 doubles the calculated purity to an impossible 106%!',
  },
  {
    id: 'org-carb-08',
    subject: 'organic',
    chapterId: 'org-carbonyls',
    chapterTitle: 'Aldehydes, Ketones & Carboxylic Acids',
    classLevel: 'Class 12',
    subtopic: 'Claisen–Schmidt Condensation Percentage Yield',
    type: 'numerical',
    level: 'JEE Mains',
    tags: ['Calculation', 'Mechanism'],
    sourceRef: 'Lakshya XII · Ch 8 (Q51)',
    prompt:
      '5.30 g of benzaldehyde (M = 106 g mol⁻¹) is condensed with excess acetophenone in dilute aqueous-ethanolic NaOH to produce 5.20 g of isolated benzalacetophenone (chalcone, Ph–CH=CH–CO–Ph, M = 208 g mol⁻¹). Calculate the percentage yield of the reaction.',
    numericalAnswer: 50,
    numericalTolerance: 0.5,
    numericalUnit: '%',
    formulaOrRule:
      'PhCHO + CH₃COPh → Ph–CH=CH–COPh + H₂O (1 : 1 stoichiometry). % Yield = (Actual / Theoretical) × 100.',
    explanation:
      'Benzaldehyde is the limiting reagent: moles of PhCHO = 5.30 / 106 = 0.050 mol. Theoretical yield of chalcone = 0.050 mol × 208 g mol⁻¹ = 10.40 g. Percentage yield = (5.20 / 10.40) × 100 = 50%.',
    conceptGapCleared:
      'Crossed aldol condensation between an aromatic aldehyde (no α-H) and an aromatic methyl ketone dehydrates spontaneously to the conjugated trans-enone (chalcone)!',
    learnSomethingNew:
      'Notice the clean JEE arithmetic: 5.3 / 106 = 0.05, and 5.2 / 10.4 = 0.50 exact!',
    jeeTrap:
      'Forgetting to subtract 18 g/mol of H₂O (using the aldol adduct M = 226 instead of dehydrated chalcone M = 208).',
  },
  {
    id: 'org-ami-05',
    subject: 'organic',
    chapterId: 'org-amines',
    chapterTitle: 'Amines & Diazonium Salts',
    classLevel: 'Class 12',
    subtopic: 'Hofmann Bromamide Migratory Reactivity Order',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Mechanism', 'Trick'],
    sourceRef: 'Lakshya XII · Ch 9 (Q20)',
    prompt:
      'What is the correct decreasing order of reactivity of the following para-substituted benzamides (p-X–C₆H₄–CONH₂) toward Hofmann bromamide degradation (Br₂ / aq. NaOH)?',
    options: [
      'p-NO₂ > p-Cl > H > p-CH₃',
      'p-Cl > p-NO₂ > H > p-CH₃',
      'H > p-CH₃ > p-Cl > p-NO₂',
      'p-CH₃ > H > p-Cl > p-NO₂',
    ],
    correctIndices: [3],
    formulaOrRule:
      'In the rate-determining concerted 1,2-aryl shift from C to electron-deficient N (with Br⁻ departure), electron-DONATING groups (+I/+M) increase migratory aptitude!',
    explanation:
      'In the Hofmann rearrangement, the migrating aryl ring carries its bonding electron pair onto an electron-deficient nitrogen atom (developing partial δ+ charge on the migrating ring in the transition state). Electron-donating groups (–CH₃) stabilize this δ+ and accelerate migration, whereas electron-withdrawing groups (–Cl, –NO₂) retard it: p-CH₃ > H > p-Cl > p-NO₂.',
    conceptGapCleared:
      'This exact migratory aptitude rule (EDG migrates FASTER than EWG) unifies Hofmann, Curtius, Schmidt, Beckmann, Baeyer–Villiger, and Pinacol rearrangements!',
    learnSomethingNew:
      'If a chiral α-carbon migrates in Hofmann rearrangement, it retains 100% of its stereochemical configuration because the 1,2-shift is strictly intramolecular and concerted!',
    jeeTrap:
      'Focusing on initial N–H deprotonation acidity (which EWG helps) instead of the rate-determining 1,2-aryl migration step (which EDG helps)!',
  },
  {
    id: 'org-ami-06',
    subject: 'organic',
    chapterId: 'org-amines',
    chapterTitle: 'Amines & Diazonium Salts',
    classLevel: 'Class 12',
    subtopic: 'Multi-Step Aromatic Synthesis of m-Chlorobromobenzene',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Mechanism', 'Multi-Concept'],
    sourceRef: 'Lakshya XII · Ch 9 (Q28)',
    prompt:
      'Which of the following synthetic sequences yields m-chlorobromobenzene as the MAJOR product starting from benzene?',
    options: [
      'Chlorination (Cl₂/FeCl₃) → Bromination (Br₂/FeBr₃)',
      'Bromination (Br₂/FeBr₃) → Nitration → Reduction → Diazotization → Cu₂Cl₂/HCl',
      'Nitration → Reduction → Chlorination (Cl₂/FeCl₃) → Diazotization → Cu₂Br₂/HBr',
      'Nitration → Chlorination (Cl₂/FeCl₃) → Reduction (Fe/HCl) → Diazotization (NaNO₂/HCl, 0–5°C) → Sandmeyer (Cu₂Br₂/HBr)',
    ],
    correctIndices: [3],
    formulaOrRule:
      'Both –Cl and –Br are ortho/para-directing! To place them META to each other, introduce a meta-directing –NO₂ group FIRST, chlorinate at meta, then convert –NO₂ → –NH₂ → –N₂⁺ → –Br.',
    explanation:
      'Direct chlorination followed by bromination gives o/p-chlorobromobenzene (A wrong). Reducing –NO₂ BEFORE chlorination gives aniline (o/p-director, C wrong). Introducing –NO₂ first (meta-director) → chlorination gives m-chloronitrobenzene → reduction gives m-chloroaniline → diazotization + Sandmeyer (Cu₂Br₂/HBr) replaces –N₂⁺ with –Br cleanly to yield m-chlorobromobenzene (D correct)!',
    conceptGapCleared:
      'Diazonium salts are the Swiss Army knife of benzene synthesis: you can use –NO₂ as a temporary meta-director and then swap it cleanly for –Cl, –Br, –I, –F, –CN, –OH, or even –H (using H₃PO₂)!',
    learnSomethingNew:
      'Notice the order of steps in Option (C) vs (D): doing Chlorination BEFORE Reduction is mandatory so –NO₂ stays meta-directing during EAS!',
    jeeTrap:
      'Attempting direct halogenation of chlorobenzene or bromobenzene (both halogens are o/p directors despite being deactivating!).',
  },
  {
    id: 'org-ami-07',
    subject: 'organic',
    chapterId: 'org-amines',
    chapterTitle: 'Amines & Diazonium Salts',
    classLevel: 'Class 12',
    subtopic: 'Beckmann Rearrangement of E/Z Oximes',
    type: 'numerical',
    level: 'JEE Adv',
    tags: ['Mechanism', 'Calculation'],
    sourceRef: 'Lakshya XII · Ch 9 (Q46)',
    prompt:
      'The lowest-molecular-weight unsymmetrical aliphatic ketone is converted into a mixture of its E and Z oximes, which undergo complete Beckmann rearrangement (H⁺/Δ) followed by exhaustive acidic hydrolysis (H₃O⁺/Δ) to yield two different carboxylic acids. What is the difference in molar masses (in g mol⁻¹) between the two carboxylic acids formed?',
    numericalAnswer: 14,
    numericalTolerance: 0,
    numericalUnit: 'g mol⁻¹',
    formulaOrRule:
      'Beckmann rearrangement migrates the group ANTI (trans) to the oxime –OH! Unsymmetrical ketone R¹–CO–R² gives two amides (R¹CONHR² & R²CONHR¹) → two acids (R¹COOH & R²COOH).',
    explanation:
      'The lowest-MW unsymmetrical aliphatic ketone is butan-2-one (CH₃–CO–CH₂CH₃). Its E and Z oximes undergo anti-migration in Beckmann rearrangement to form N-ethylacetamide (CH₃CONHC₂H₅) and N-methylpropanamide (C₂H₅CONHCH₃). Exhaustive hydrolysis yields acetic acid (CH₃COOH, M = 60 g mol⁻¹) and propanoic acid (CH₃CH₂COOH, M = 74 g mol⁻¹). Molar mass difference = 74 − 60 = 14 g mol⁻¹ (one –CH₂– unit!).',
    conceptGapCleared:
      'Beckmann rearrangement is strictly STEREOSPECIFIC (the group ANTI to –OH migrates, regardless of electronic migratory aptitude!), whereas Baeyer–Villiger obeys electronic migratory aptitude!',
    learnSomethingNew:
      'Industrial synthesis of ε-caprolactam (monomer of Nylon-6) is simply the Beckmann rearrangement of cyclohexanone oxime!',
    jeeTrap:
      'Picking propanone (acetone, symmetric!) instead of butan-2-one.',
  },
  {
    id: 'org-bio-04',
    subject: 'organic',
    chapterId: 'org-biomolecules',
    chapterTitle: 'Biomolecules (Carbohydrates & Proteins)',
    classLevel: 'Class 12',
    subtopic: 'Isoelectric Point (pI) of Basic Amino Acid Lysine',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Calculation', 'Concept Gap'],
    sourceRef: 'Lakshya XII · Ch 10 (Q9)',
    prompt:
      'L-Lysine has three ionizable groups with pK_a values: pK_a1 (α-COOH) = 2.18, pK_a2 (α-NH₃⁺) = 8.95, and pK_aR (side-chain ε-NH₃⁺) = 10.53. What is the isoelectric point (pI) of L-lysine?',
    options: ['5.57', '9.74', '6.36', '7.22'],
    correctIndices: [1],
    formulaOrRule:
      'pI = average of the TWO pK_a values that bracket the NEUTRAL zwitterion (net charge 0)! For basic amino acids (Lys, Arg, His), average the two HIGHEST pK_a values.',
    explanation:
      'Trace the net charge of lysine across pK_a thresholds: (+2) —[2.18]→ (+1) —[8.95]→ (0, neutral zwitterion!) —[10.53]→ (−1). The neutral species sits strictly between pK_a2 = 8.95 and pK_aR = 10.53. Hence pI = (8.95 + 10.53) / 2 = 19.48 / 2 = 9.74.',
    conceptGapCleared:
      'Never average all three pK_a values! For acidic amino acids (Asp, Glu) average the two LOWEST pK_a values; for basic amino acids (Lys, Arg, His) average the two HIGHEST pK_a values.',
    learnSomethingNew:
      'At physiological pH 7.4 (< pI = 9.74), lysine carries a net +1 positive charge and migrates toward the CATHODE in electrophoresis!',
    jeeTrap:
      'Averaging all three pK_a values gives 7.22 (Option D), and averaging pK_a1 + pK_a2 gives 5.57 (Option A)!',
  },
  {
    id: 'org-bio-05',
    subject: 'organic',
    chapterId: 'org-biomolecules',
    chapterTitle: 'Biomolecules (Carbohydrates & Proteins)',
    classLevel: 'Class 12',
    subtopic: 'Periodic Acid (HIO₄) Cleavage of Glucose vs Fructose',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Mechanism', 'Trick'],
    sourceRef: 'Lakshya XII · Ch 10 (Q12)',
    prompt:
      'Upon complete oxidative cleavage with excess periodic acid (HIO₄), what are the respective molar ratios of (HCOOH : HCHO) formed from 1 mole of D-glucose and 1 mole of D-fructose?',
    options: [
      'D-Glucose: 4 : 2;  D-Fructose: 3 : 2',
      'D-Glucose: 5 : 1;  D-Fructose: 3 : 2',
      'D-Glucose: 5 : 1;  D-Fructose: 4 : 1',
      'D-Glucose: 4 : 1;  D-Fructose: 3 : 1',
    ],
    correctIndices: [1],
    formulaOrRule:
      'Malaprade HIO₄ cleavage breaks every vicinal C–C bond: terminal –CH₂OH → HCHO; terminal –CHO or internal –CH(OH)– → HCOOH; internal –C(=O)– flanked by two –OH carbons → CO₂!',
    explanation:
      'D-Glucose (CHO–(CHOH)₄–CH₂OH) consumes 5 mol HIO₄: C-1 (–CHO) and C-2..C-5 (four –CHOH–) all become HCOOH (5 mol), while C-6 (–CH₂OH) becomes HCHO (1 mol) ⇒ 5 : 1. D-Fructose (CH₂OH–CO–(CHOH)₃–CH₂OH) consumes 5 mol HIO₄: C-1 and C-6 (two –CH₂OH) become 2 HCHO, C-2 (internal keto) becomes 1 CO₂, and C-3..C-5 (three –CHOH–) become 3 HCOOH ⇒ 3 : 2!',
    conceptGapCleared:
      'Look at the oxidation-state ledger per carbon cleaved on BOTH sides: primary –CH₂OH (1 bond cut) → HCHO; secondary –CHOH– (2 bonds cut) → HCOOH; ketone –CO– (2 bonds cut) → CO₂!',
    learnSomethingNew:
      'This exact HIO₄ stoichiometry proves why α-D-glucopyranoside consumes only 2 mol HIO₄ (giving 1 HCOOH from C-3) whereas methyl α-D-glucofuranoside consumes 2 mol HIO₄ (giving 1 HCHO from C-6) — distinguishing 5- vs 6-membered rings!',
    jeeTrap:
      'Forgetting that C-2 of fructose becomes CO₂ (not HCOOH) gives 4 : 2 instead of 3 : 2.',
  },
  {
    id: 'org-bio-06',
    subject: 'organic',
    chapterId: 'org-biomolecules',
    chapterTitle: 'Biomolecules (Carbohydrates & Proteins)',
    classLevel: 'Class 12',
    subtopic: 'DNA Base-Pairing Hydrogen Bond Counting',
    type: 'numerical',
    level: 'JEE Mains',
    tags: ['NCERT Trap', 'Calculation'],
    sourceRef: 'Lakshya XII · Ch 10 (Q60)',
    prompt:
      'Calculate the total number of intermolecular hydrogen bonds formed between the DNA segment 5′-G–C–T–A–T–T-3′ and its complementary strand in a Watson–Crick double helix.',
    numericalAnswer: 14,
    numericalTolerance: 0,
    numericalUnit: 'H-bonds',
    formulaOrRule:
      'Watson–Crick pairing: A = T forms 2 H-bonds; G ≡ C forms 3 H-bonds.',
    explanation:
      'The complementary strand is 3′-C–G–A–T–A–A-5′. Counting base pairs: two G≡C pairs (G–C and C–G) contribute 2 × 3 = 6 H-bonds; four A=T pairs (T–A, A–T, T–A, T–A) contribute 4 × 2 = 8 H-bonds. Total = 6 + 8 = 14 hydrogen bonds.',
    conceptGapCleared:
      'Remember why GC-rich DNA melts at a HIGHER temperature than AT-rich DNA: each GC pair has 3 H-bonds (plus stronger π-stacking) vs 2 H-bonds for AT!',
    learnSomethingNew:
      'In RNA, Thymine (5-methyluracil) is replaced by Uracil (U), which still pairs with Adenine via 2 hydrogen bonds.',
    jeeTrap:
      'Swapping the 2 vs 3 H-bond counts (giving 2×2 + 4×3 = 16).',
  },
  {
    id: 'org-pol-04',
    subject: 'organic',
    chapterId: 'org-polymers',
    chapterTitle: 'Polymers & Polymerization',
    classLevel: 'Class 12',
    subtopic: 'Weight-Average Molar Mass (M_w) & Polydispersity Index',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Calculation', 'Concept Gap'],
    sourceRef: 'Lakshya XII · Ch 18 (Q16)',
    prompt:
      'A synthetic polymer sample contains 30% molecules of molar mass 20,000, 40% of molar mass 30,000, and 30% of molar mass 60,000 (by number). What is its weight-average molar mass M_w?',
    options: ['36,000', '40,000', '43,333', '46,667'],
    correctIndices: [2],
    formulaOrRule:
      'M_n = Σ(N_i M_i) / ΣN_i;  M_w = Σ(N_i M_i²) / Σ(N_i M_i). Always verify M_w ≥ M_n (PDI = M_w / M_n ≥ 1)!',
    explanation:
      'Using number fractions (0.3, 0.4, 0.3): Σ(N_i M_i) = 0.3(20,000) + 0.4(30,000) + 0.3(60,000) = 6,000 + 12,000 + 18,000 = 36,000 (= M_n). Next, Σ(N_i M_i²) = 0.3(4×10⁸) + 0.4(9×10⁸) + 0.3(36×10⁸) = (1.2 + 3.6 + 10.8) × 10⁸ = 15.6 × 10⁸. Thus M_w = 15.6 × 10⁸ / 36,000 = 43,333 g mol⁻¹.',
    conceptGapCleared:
      'M_w is ALWAYS strictly greater than M_n for any polydisperse synthetic polymer (here 43,333 > 36,000, PDI = 1.20), while PDI = 1.00 ONLY for monodisperse natural polymers like proteins!',
    learnSomethingNew:
      'Colligative properties (osmotic pressure) measure M_n, whereas light scattering and ultracentrifugation measure M_w!',
    jeeTrap:
      'Computing M_n = 36,000 (Option A) instead of M_w = 43,333!',
  },
  {
    id: 'org-pol-05',
    subject: 'organic',
    chapterId: 'org-polymers',
    chapterTitle: 'Polymers & Polymerization',
    classLevel: 'Class 12',
    subtopic: 'Alternating Copolymer Mass-Percentage Composition',
    type: 'numerical',
    level: 'JEE Mains',
    tags: ['Calculation', 'Trick'],
    sourceRef: 'Lakshya XII · Ch 18 (Q40)',
    prompt:
      'An alternating addition copolymer is formed in a 1 : 1 molar ratio from ethene (CH₂=CH₂, M = 28 g mol⁻¹) and vinyl chloride (CH₂=CHCl, M = 62.5 g mol⁻¹). Calculate the mass percentage of vinyl chloride units in the copolymer (round to the nearest integer).',
    numericalAnswer: 69,
    numericalTolerance: 0.5,
    numericalUnit: '%',
    formulaOrRule:
      'In a 1 : 1 alternating addition copolymer, the repeating diad mass is M_ethene + M_VC = 28 + 62.5 = 90.5 g mol⁻¹.',
    explanation:
      'Because addition polymerization loses no small molecules (unlike condensation), one repeating unit [–CH₂–CH₂–CH₂–CH(Cl)–] weighs 28 + 62.5 = 90.5 g mol⁻¹. Mass % of vinyl chloride = (62.5 / 90.5) × 100 = 69.06% ≈ 69%.',
    conceptGapCleared:
      'Addition copolymers preserve 100% of monomer mass, whereas condensation copolymers (like Nylon-6,6 or Terylene) lose 2 moles of H₂O (36 g/mol) per repeating diad!',
    learnSomethingNew:
      'Vinyl chloride polymerizes alone into PVC (polyvinyl chloride); copolymerizing it with ethene lowers its glass-transition temperature and makes it more flexible without external plasticizers.',
    jeeTrap:
      'Subtracting H₂O as if it were a condensation polymerization.',
  },
  {
    id: 'org-evd-04',
    subject: 'organic',
    chapterId: 'org-everyday',
    chapterTitle: 'Chemistry in Everyday Life',
    classLevel: 'Class 12',
    subtopic: 'Thermal Stability of Artificial Sweeteners',
    type: 'single',
    level: 'JEE Mains',
    tags: ['NCERT Trap', 'Concept Gap'],
    sourceRef: 'Lakshya XII · Ch 19 (Q20)',
    prompt:
      'Which artificial sweetening agent is a trichloro derivative of sucrose, tastes like cane sugar, provides zero calories, and remains completely STABLE at cooking temperatures?',
    options: ['Aspartame', 'Saccharin', 'Alitame', 'Sucralose'],
    correctIndices: [3],
    formulaOrRule:
      'Sucralose (600× sucrose) = trichloro-sucrose, cooking-stable; Aspartame (100×) = cold foods only (decomposes on heating); Alitame (2000×) = too potent to control sweetness.',
    explanation:
      'Sucralose is synthesized by selectively replacing three –OH groups of sucrose with –Cl atoms. It is ~600× sweeter than sucrose, stable at baking/cooking temperatures, and does not cause tooth decay. Aspartame (methyl ester of Asp–Phe dipeptide) hydrolyzes at cooking temperatures and is limited to cold drinks.',
    conceptGapCleared:
      'Remember all four NCERT artificial sweeteners + sweetness values: Aspartame (100×, cold only), Saccharin (550×, excreted unchanged in urine), Sucralose (600×, cooking stable), Alitame (2000×, hard to control).',
    learnSomethingNew:
      'Because aspartame releases phenylalanine upon digestion, diet sodas carry the mandatory warning "Phenylketonurics: contains phenylalanine"!',
    jeeTrap:
      'Picking Aspartame (the most famous sweetener) even though NCERT explicitly flags its instability at cooking temperatures.',
  },
  {
    id: 'org-evd-05',
    subject: 'organic',
    chapterId: 'org-everyday',
    chapterTitle: 'Chemistry in Everyday Life',
    classLevel: 'Class 12',
    subtopic: 'Functional Group Counting in Neurotransmitter Adrenaline',
    type: 'numerical',
    level: 'JEE Adv',
    tags: ['NCERT Trap', 'Trick'],
    sourceRef: 'Lakshya XII · Ch 19 (Q42)',
    prompt:
      'How many PHENOLIC –OH groups are present in one molecule of the hormone/neurotransmitter adrenaline (epinephrine)?',
    numericalAnswer: 2,
    numericalTolerance: 0,
    numericalUnit: 'phenolic –OH',
    formulaOrRule:
      'Adrenaline = 4-[1-hydroxy-2-(methylamino)ethyl]benzene-1,2-diol: 2 phenolic –OH (catechol ring) + 1 aliphatic benzylic –OH + 1 secondary amine (–NHCH₃).',
    explanation:
      'Adrenaline belongs to the catecholamine family (alongside dopamine and noradrenaline). Its benzene ring carries two adjacent phenolic –OH groups (positions 3 and 4), while the third –OH group sits on the benzylic sp³ carbon of the side chain (aliphatic alcohol, NOT phenolic!). Therefore, the number of phenolic –OH groups is 2.',
    conceptGapCleared:
      'Total –OH groups in adrenaline = 3, but PHENOLIC –OH groups = 2! Always read whether JEE asks for "total –OH" or "phenolic –OH" (which reacts with neutral FeCl₃ / NaOH)!',
    learnSomethingNew:
      'Noradrenaline (norepinephrine) has the exact same catechol ring (2 phenolic –OH) and benzylic –OH, differing only in having a primary –NH₂ instead of –NHCH₃!',
    jeeTrap:
      'Counting the benzylic aliphatic –OH group and answering 3 instead of 2!',
  },
];
