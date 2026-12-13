import type {
  JeeChapterQuestion,
  JeeQuizChapterMeta,
} from '../chemistry/jeeQuizEngine';

/**
 * Sorted 11-Chapter JEE Physical Chemistry Metadata
 * Extracted & verified from:
 *  - Class XI: Full Course Arjuna Topper's Question Booklet (RTP)
 *  - Class XII: Full Course Lakshya Topper's Question Booklet (Final PDF)
 */
export const JEE_PHYSICAL_QUIZ_CHAPTERS: JeeQuizChapterMeta[] = [
  {
    id: 'phys-mole',
    order: 1,
    subject: 'physical',
    classLevel: 'Class 11',
    title: 'Some Basic Concepts & Stoichiometry',
    shortTitle: 'Mole Concept',
    sourceBook: 'Arjuna Class XI',
  },
  {
    id: 'phys-atomic',
    order: 2,
    subject: 'physical',
    classLevel: 'Class 11',
    title: 'Structure of Atom & Quantum Mechanics',
    shortTitle: 'Atomic Structure',
    sourceBook: 'Arjuna Class XI',
  },
  {
    id: 'phys-states',
    order: 3,
    subject: 'physical',
    classLevel: 'Class 11',
    title: 'States of Matter & Real Gases',
    shortTitle: 'States of Matter',
    sourceBook: 'Arjuna Class XI',
  },
  {
    id: 'phys-thermo',
    order: 4,
    subject: 'physical',
    classLevel: 'Class 11',
    title: 'Thermodynamics & Thermochemistry',
    shortTitle: 'Thermodynamics',
    sourceBook: 'Arjuna Class XI',
  },
  {
    id: 'phys-equilibrium',
    order: 5,
    subject: 'physical',
    classLevel: 'Class 11',
    title: 'Chemical & Ionic Equilibrium',
    shortTitle: 'Equilibrium',
    sourceBook: 'Arjuna Class XI',
  },
  {
    id: 'phys-solutions',
    order: 6,
    subject: 'physical',
    classLevel: 'Class 12',
    title: 'Solutions & Colligative Properties',
    shortTitle: 'Solutions',
    sourceBook: 'Lakshya Class XII',
  },
  {
    id: 'phys-kinetics',
    order: 7,
    subject: 'physical',
    classLevel: 'Class 12',
    title: 'Chemical Kinetics & Rate Laws',
    shortTitle: 'Chemical Kinetics',
    sourceBook: 'Lakshya Class XII',
  },
  {
    id: 'phys-electrochem',
    order: 8,
    subject: 'physical',
    classLevel: 'Class 12',
    title: 'Electrochemistry & Conductance',
    shortTitle: 'Electrochemistry',
    sourceBook: 'Lakshya Class XII',
  },
  {
    id: 'phys-solid-state',
    order: 9,
    subject: 'physical',
    classLevel: 'Class 12',
    title: 'The Solid State & Crystal Lattices',
    shortTitle: 'Solid State',
    sourceBook: 'Lakshya Class XII',
  },
  {
    id: 'phys-surface',
    order: 10,
    subject: 'physical',
    classLevel: 'Class 12',
    title: 'Surface Chemistry & Colloids',
    shortTitle: 'Surface Chem',
    sourceBook: 'Lakshya Class XII',
  },
  {
    id: 'phys-nuclear',
    order: 11,
    subject: 'physical',
    classLevel: 'Class 12',
    title: 'Nuclear Chemistry & Radioactivity',
    shortTitle: 'Nuclear Chem',
    sourceBook: 'Lakshya Class XII',
  },
];

export const JEE_PHYSICAL_BANK: JeeChapterQuestion[] = [
  // =========================================================================
  // CH 1: SOME BASIC CONCEPTS & STOICHIOMETRY (Arjuna Class XI · Ch 1)
  // =========================================================================
  {
    id: 'phys-mole-01',
    subject: 'physical',
    chapterId: 'phys-mole',
    chapterTitle: 'Some Basic Concepts & Stoichiometry',
    classLevel: 'Class 11',
    subtopic: 'Isotopic Abundance & Diatomic Mass Distribution',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Trick', 'Calculation'],
    sourceRef: 'Arjuna XI · Ch 1 (Q3)',
    prompt:
      'An element X has two naturally occurring isotopes ᴬX and ᴬ⁺²X, and its average atomic mass is (A + 0.4). What is the ratio of the number of X₂ molecules having molecular mass (2A + 4) to those having molecular mass (2A + 2)?',
    options: ['1 : 4', '1 : 8', '1 : 16', '2 : 9'],
    correctIndices: [1],
    formulaOrRule:
      'If p = fraction of ᴬX and q = 1 − p = fraction of ᴬ⁺²X, then P(2A+4) = q² while P(2A+2) = 2pq (combinatorial factor of 2!).',
    explanation:
      'Average mass = A(1 − q) + (A + 2)q = A + 2q = A + 0.4 ⇒ q = 0.2 and p = 0.8. A molecule of mass (2A + 4) requires both atoms to be ᴬ⁺²X: probability = q² = 0.04. A molecule of mass (2A + 2) has one ᴬX and one ᴬ⁺²X in two orderings: probability = 2pq = 2(0.8)(0.2) = 0.32. Ratio = 0.04 / 0.32 = 1 : 8.',
    conceptGapCleared:
      'Students often forget the statistical factor of 2 in heteroisotopic pairs (ᴬX–ᴬ⁺²X and ᴬ⁺²X–ᴬX) and wrongly answer 1 : 4.',
    learnSomethingNew:
      'This exact binomial expansion (p + q)² = p² + 2pq + q² is how high-resolution mass spectrometry identifies Cl₂ (9:6:1 at m/z 70, 72, 74) and Br₂ (1:2:1 at m/z 158, 160, 162)!',
    jeeTrap:
      'Dropping the factor of 2 in 2pq immediately traps you into Option (A) 1 : 4.',
  },
  {
    id: 'phys-mole-02',
    subject: 'physical',
    chapterId: 'phys-mole',
    chapterTitle: 'Some Basic Concepts & Stoichiometry',
    classLevel: 'Class 11',
    subtopic: 'Minimum Molar Mass of Biomolecules',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Calculation', 'Concept Gap'],
    sourceRef: 'Arjuna XI · Ch 1 (Q8)',
    prompt:
      'A purified bovine protein contains 365 mg of lysine (C₆H₁₄N₂O₂, molar mass = 146 g mol⁻¹) per 100 g of protein. What is the minimum possible molar mass of the protein?',
    options: ['40,000,000 g mol⁻¹', '40,000 g mol⁻¹', '40 g mol⁻¹', '400,000 g mol⁻¹'],
    correctIndices: [1],
    formulaOrRule:
      'Minimum M_protein occurs when 1 mole of protein contains exactly 1 mole of the residue (lysine): M_min = (146 / 0.365) × 100.',
    explanation:
      'Mass of lysine per 100 g protein = 365 mg = 0.365 g. Mass % of lysine = 0.365%. For minimum molar mass, assume 1 molecule of protein contains at least 1 lysine unit (146 g/mol): (146 / M_min) × 100 = 0.365 ⇒ M_min = 14600 / 0.365 = 40,000 g mol⁻¹.',
    conceptGapCleared:
      'Careful unit conversion (365 mg = 0.365 g, NOT 365 g) and noticing that 365 / 146 = 2.5 makes the calculation instantaneous.',
    learnSomethingNew:
      'Notice the JEE arithmetic elegance: 146 × 2.5 = 365! Whenever numbers look ugly in mole-concept problems, check ratios like 365/146 = 5/2.',
    jeeTrap:
      'Forgetting to convert mg to g inflates the answer by 1000× to 40,000,000 (Option A).',
  },
  {
    id: 'phys-mole-03',
    subject: 'physical',
    chapterId: 'phys-mole',
    chapterTitle: 'Some Basic Concepts & Stoichiometry',
    classLevel: 'Class 11',
    subtopic: 'Ore Roasting Mass-Loss Stoichiometry',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Trick', 'Calculation'],
    sourceRef: 'Arjuna XI · Ch 1 (Q10)',
    prompt:
      'An iron ore consists of FeS (molar mass = 88 g mol⁻¹) and non-volatile inert impurities. Upon roasting in air, FeS converts completely to Fe₂O₃ (160 g mol⁻¹) and SO₂(g):\n  2FeS(s) + 7/2 O₂(g) → Fe₂O₃(s) + 2SO₂(g)\nIf the ore suffers a net weight loss of 4% on roasting, what is the mass percentage of FeS in the original ore?',
    options: ['22%', '44%', '56%', '88%'],
    correctIndices: [1],
    formulaOrRule:
      '2 mol FeS (176 g) → 1 mol Fe₂O₃ (160 g) produces a solid mass loss of 16 g per 176 g of FeS (1/11th of FeS mass).',
    explanation:
      'Take 100 g of ore containing x g of FeS. Every 2 × 88 = 176 g of FeS yields 160 g of solid Fe₂O₃, losing 16 g of solid mass. Thus x g of FeS loses (16/176)x = x/11 g. Given mass loss = 4 g ⇒ x/11 = 4 ⇒ x = 44 g (44% FeS).',
    conceptGapCleared:
      'Do NOT track the mass of SO₂ directly as weight loss—you must account for O₂ gained in Fe₂O₃! Net solid change = m(Fe₂O₃) − m(FeS) = −16 g per 2 mol FeS.',
    learnSomethingNew:
      'Replacing 2 S atoms (64 u) with 3 O atoms (48 u) directly explains the −16 u mass drop without even balancing O₂ or SO₂!',
    jeeTrap:
      'Setting SO₂ mass equal to 4 g ignores the oxygen incorporated into Fe₂O₃.',
  },
  {
    id: 'phys-mole-04',
    subject: 'physical',
    chapterId: 'phys-mole',
    chapterTitle: 'Some Basic Concepts & Stoichiometry',
    classLevel: 'Class 11',
    subtopic: 'Oleum Labelling (% Free SO₃)',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Trick', 'NCERT Trap'],
    sourceRef: 'Arjuna XI · Ch 1 (Q19)',
    prompt:
      'What is the percentage of free SO₃ by mass in an oleum sample labelled as "104.5% H₂SO₄"?',
    options: ['10%', '20%', '45%', '80%'],
    correctIndices: [1],
    formulaOrRule:
      'For oleum labelled (100 + x)% H₂SO₄, % free SO₃ = (80 / 18) × x = (40 / 9) x.',
    explanation:
      'A label of 104.5% means 100 g of oleum reacts with 4.5 g of H₂O to form 104.5 g of pure H₂SO₄. Since SO₃ + H₂O → H₂SO₄ (80 g SO₃ consumes 18 g H₂O), 4.5 g H₂O (= 0.25 mol) reacts with 0.25 × 80 = 20 g of free SO₃. Therefore, the oleum contains 20% free SO₃ (and 80% H₂SO₄).',
    conceptGapCleared:
      'Maximum possible oleum label is 122.5% (100% pure SO₃: 100 + 1800/80 = 122.5). Any label above 122.5% is physically impossible!',
    learnSomethingNew:
      'The formula % free SO₃ = (40/9)x lets you solve any oleum dilution or mixing problem in under 5 seconds.',
    jeeTrap:
      'Confusing % H₂SO₄ originally present (80%) with % free SO₃ (20%).',
  },
  {
    id: 'phys-mole-05',
    subject: 'physical',
    chapterId: 'phys-mole',
    chapterTitle: 'Some Basic Concepts & Stoichiometry',
    classLevel: 'Class 11',
    subtopic: 'Non-Stoichiometric Oxide Composition Range',
    type: 'multiple',
    level: 'JEE Adv',
    tags: ['Multi-Concept', 'Calculation'],
    sourceRef: 'Arjuna XI · Ch 1 (Q15)',
    prompt:
      'Non-stoichiometric titanium monoxide exhibits a composition range from Ti₀.₇₅O to TiO₀.₆₉ (Atomic masses: Ti = 48, O = 16). Which of the following statements are CORRECT?',
    options: [
      'Maximum mass percentage of oxygen in this range is approximately 30.8%',
      'Minimum mass percentage of titanium in this range is approximately 69.2%',
      'Minimum mass percentage of oxygen in this range is approximately 18.7%',
      'Minimum mass percentage of titanium in this range is approximately 81.3%',
    ],
    correctIndices: [0, 1, 2],
    formulaOrRule:
      'Ti₀.₇₅O = Ti₃O₄ (O-rich extreme); TiO₀.₆₉ (Ti-rich extreme). Mass % O + Mass % Ti = 100%.',
    explanation:
      'At the O-rich limit Ti₀.₇₅O: mass Ti = 0.75 × 48 = 36, mass O = 16, total = 52. Max % O = (16/52)×100 = 30.77% ≈ 30.8% (A correct); Min % Ti = 100 − 30.8 = 69.2% (B correct). At the Ti-rich limit TiO₀.₆₉: mass Ti = 48, mass O = 0.69 × 16 = 11.04, total = 59.04. Min % O = (11.04/59.04)×100 = 18.70% (C correct), and MAX (not min!) % Ti = 81.3% (D incorrect).',
    conceptGapCleared:
      'Always map extremes carefully: highest O% corresponds to lowest Ti%, while lowest O% corresponds to highest Ti%.',
    learnSomethingNew:
      'TiO adopts a rock-salt lattice with ~15% vacant sites on BOTH Ti and O sublattices, giving it metallic electrical conductivity!',
    jeeTrap:
      'Option (D) swaps "maximum" with "minimum" for the 81.3% Ti boundary.',
  },
  {
    id: 'phys-mole-06',
    subject: 'physical',
    chapterId: 'phys-mole',
    chapterTitle: 'Some Basic Concepts & Stoichiometry',
    classLevel: 'Class 11',
    subtopic: 'Thermal Decomposition Gas-Law Stoichiometry',
    type: 'numerical',
    level: 'JEE Adv',
    tags: ['Multi-Concept', 'Calculation'],
    sourceRef: 'Arjuna XI · Ch 1 (Q27)',
    prompt:
      'A rigid vessel holds a gaseous mixture of NH₃ and N₂H₄ at 300 K and 0.50 atm. Upon heating to 1200 K, both gases decompose completely into N₂(g) and H₂(g), and the final pressure becomes 4.50 atm. Calculate the mole percentage of NH₃ in the original mixture.',
    numericalAnswer: 75,
    numericalTolerance: 0.5,
    numericalUnit: '%',
    formulaOrRule:
      'At constant V, P₂ / P₁ = (n₂ / n₁)(T₂ / T₁). 1 mol NH₃ → 2 mol gas; 1 mol N₂H₄ → 3 mol gas.',
    explanation:
      'Let initial total moles = 1, with x mol NH₃ and (1 − x) mol N₂H₄. Decompositions: NH₃ → ½N₂ + ³/₂H₂ (2x mol) and N₂H₄ → N₂ + 2H₂ (3(1 − x) mol). Total final moles n₂ = 2x + 3 − 3x = 3 − x. Using P₂/P₁ = (n₂/n₁)(T₂/T₁): 4.50 / 0.50 = (3 − x)(1200 / 300) ⇒ 9 = 4(3 − x) ⇒ 3 − x = 2.25 ⇒ x = 0.75, i.e., 75 mole % NH₃.',
    conceptGapCleared:
      'Never ignore the temperature jump (T₂/T₁ = 4): the pressure jumps 9× because temperature increases 4× and total moles increase 2.25×.',
    learnSomethingNew:
      'Using 1 mole total basis makes mixture stoichiometry linear in x and avoids carrying unknown V and R.',
    jeeTrap:
      'Forgetting the T₂/T₁ = 4 factor gives an impossible n₂ = 9.',
  },

  // =========================================================================
  // CH 2: STRUCTURE OF ATOM & QUANTUM MECHANICS (Arjuna Class XI · Ch 2)
  // =========================================================================
  {
    id: 'phys-atom-01',
    subject: 'physical',
    chapterId: 'phys-atomic',
    chapterTitle: 'Structure of Atom & Quantum Mechanics',
    classLevel: 'Class 11',
    subtopic: 'Radial Nodes from 3s Wavefunction',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Calculation', 'Concept Gap'],
    sourceRef: 'Arjuna XI · Ch 2 (Q5)',
    prompt:
      'The radial wavefunction of a 3s orbital for a hydrogen-like species is proportional to (6 − 6σ + σ²)e^(−σ/2), where σ = 2rZ / (3a₀). What is the maximum radial distance of a spherical node from the nucleus?',
    options: [
      '3(3 − √3)a₀ / (2Z)',
      '(3 + √3)a₀ / Z',
      '3(3 + √3)a₀ / (2Z)',
      '2(3 + √3)a₀ / (3Z)',
    ],
    correctIndices: [2],
    formulaOrRule:
      'Radial nodes satisfy ψ(r) = 0 (for 0 < r < ∞). Solve σ² − 6σ + 6 = 0 and convert σ back to r = (3a₀ / 2Z)σ.',
    explanation:
      'Setting 6 − 6σ + σ² = 0 gives σ = [6 ± √(36 − 24)] / 2 = 3 ± √3. The larger root is σ_max = 3 + √3. Substituting into σ = 2rZ/(3a₀) yields r_max = 3(3 + √3)a₀ / (2Z).',
    conceptGapCleared:
      'A 3s orbital has n − l − 1 = 3 − 0 − 1 = 2 radial nodes (corresponding to the two positive roots 3 − √3 and 3 + √3).',
    learnSomethingNew:
      'For ANY ns orbital, the polynomial in σ has degree (n − 1), and its sum of roots equals n(n − 1) by Vieta’s formulas — here (3−√3)+(3+√3) = 6!',
    jeeTrap:
      'Inverting the 3/2 factor while solving for r from σ = 2rZ/(3a₀) leads to Option (D).',
  },
  {
    id: 'phys-atom-02',
    subject: 'physical',
    chapterId: 'phys-atomic',
    chapterTitle: 'Structure of Atom & Quantum Mechanics',
    classLevel: 'Class 11',
    subtopic: 'Inverse Spectral Deduction & Ionization Energy',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Trick', 'Multi-Concept'],
    sourceRef: 'Arjuna XI · Ch 2 (Q8)',
    prompt:
      'A unielectronic species in an excited state A absorbs a photon of energy x eV and transitions to higher state B. During complete de-excitation from B back to the ground state, 10 distinct wavelengths are emitted, of which 7 have photon energy strictly greater than x eV. What is the ionization energy (in eV) of the species in its ground state?',
    options: ['(16 / 225) x', '(225 / 16) x', '(144 / 7) x', '(25 / 9) x'],
    correctIndices: [1],
    formulaOrRule:
      'Total lines from n_B = n_B(n_B − 1)/2 = 10 ⇒ n_B = 5. Rank the 10 transition energies to pinpoint n_A.',
    explanation:
      'Since n_B(n_B − 1)/2 = 10, state B is n = 5. Out of 10 emitted transitions, 7 have energy > x eV, 1 equals x eV (B → A), and 2 have energy < x eV. The three smallest energy gaps from n ≤ 5 are: (5→4) = 0.0225 IE, (4→3) = 0.0486 IE, and (5→3) = 0.0711 IE. Wait: (3→2) = 0.1389 IE > (5→3)! So the 3rd smallest gap is 5 → 3, meaning state A is n = 3! Thus x = IE(1/3² − 1/5²) = (16/225)IE ⇒ IE = (225/16)x.',
    conceptGapCleared:
      'Always order the smallest gaps by Δ(1/n²): (5→4) = 9/400 < (4→3) = 7/144 < (5→3) = 16/225 < (3→2) = 5/36. That uniquely locks n_A = 3.',
    learnSomethingNew:
      'Notice a remarkable feature of hydrogenic levels: the 5→3 gap (0.0711 IE) is LESS than even the next-lower single step 3→2 (0.1389 IE) because levels crowd rapidly as 1/n².',
    jeeTrap:
      'Assuming n_A = 4 gives 9 lines > x (since 5→4 is the single smallest gap), contradicting "7 lines > x".',
  },
  {
    id: 'phys-atom-03',
    subject: 'physical',
    chapterId: 'phys-atomic',
    chapterTitle: 'Structure of Atom & Quantum Mechanics',
    classLevel: 'Class 11',
    subtopic: 'Reduced Mass & Positronium Energy',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Concept Gap', 'Exception'],
    sourceRef: 'Arjuna XI · Ch 2 (Q21)',
    prompt:
      'Positronium is a bound system of an electron (mass mₑ, charge −e) and a positron (mass mₑ, charge +e). If the ground-state energy of a hydrogen atom (assuming an infinitely heavy proton) is E_H, what is the ground-state energy of positronium?',
    options: ['2 E_H', 'E_H', 'E_H / 2', 'E_H / 4'],
    correctIndices: [2],
    formulaOrRule:
      'Bohr energy E_n ∝ μ (reduced mass), where μ = (m₁ m₂)/(m₁ + m₂). For positronium, μ = mₑ/2.',
    explanation:
      'In the Bohr model, orbital energy E_n = −(μ e⁴ Z²)/(8 ε₀² h² n²) is directly proportional to the reduced mass μ. For H-atom (m_p ≫ mₑ), μ_H ≈ mₑ. For positronium (m₁ = m₂ = mₑ), μ_Ps = (mₑ · mₑ)/(mₑ + mₑ) = mₑ / 2. Hence E_Ps = E_H / 2 (= −6.8 eV) and its Bohr radius doubles to 2a₀.',
    conceptGapCleared:
      'Reduced mass enters linearly in E_n and inversely in r_n (r_n ∝ 1/μ). Never use bare mₑ when the two orbiting particles have comparable masses!',
    learnSomethingNew:
      'By the exact same reduced-mass principle, muonic hydrogen (proton + muon, m_μ ≈ 207 mₑ) has a Bohr radius 207× smaller than ordinary hydrogen!',
    jeeTrap:
      'Thinking E ∝ 1/μ instead of E ∝ μ leads to Option (A) 2 E_H.',
  },
  {
    id: 'phys-atom-04',
    subject: 'physical',
    chapterId: 'phys-atomic',
    chapterTitle: 'Structure of Atom & Quantum Mechanics',
    classLevel: 'Class 11',
    subtopic: 'Photoelectric Effect & de Broglie Wavelength',
    type: 'multiple',
    level: 'JEE Adv',
    tags: ['Multi-Concept', 'Calculation'],
    sourceRef: 'Arjuna XI · Ch 2 (Q24)',
    prompt:
      'Photons of energy 4.25 eV strike metal A, ejecting photoelectrons with maximum kinetic energy K_A and minimum de Broglie wavelength λ_A. When photons of energy 4.20 eV strike metal B, the maximum kinetic energy is K_B = K_A − 1.50 eV and the minimum de Broglie wavelength is λ_B = 2λ_A. Select ALL correct values:',
    options: [
      'Work function of metal A (Φ_A) = 2.25 eV',
      'Work function of metal B (Φ_B) = 3.70 eV',
      'Maximum kinetic energy K_A = 2.00 eV and K_B = 0.50 eV',
      'Work function of metal B (Φ_B) = 2.70 eV',
    ],
    correctIndices: [0, 1, 2],
    formulaOrRule:
      'λ = h / √(2mK) ⇒ λ_B / λ_A = √(K_A / K_B) = 2 ⇒ K_A = 4 K_B. Then use Φ = hν − K_max.',
    explanation:
      'From λ_B = 2λ_A, we get K_B = K_A / 4. Combined with K_A − K_B = 1.50 eV: (3/4)K_A = 1.50 ⇒ K_A = 2.00 eV and K_B = 0.50 eV (C correct). Now Φ_A = 4.25 − 2.00 = 2.25 eV (A correct) and Φ_B = 4.20 − 0.50 = 3.70 eV (B correct; D incorrect).',
    conceptGapCleared:
      'Doubling the de Broglie wavelength reduces kinetic energy by a factor of FOUR (K ∝ 1/λ²), not two!',
    learnSomethingNew:
      'Always notice the subtle phrasing: MAXIMUM kinetic energy corresponds to MINIMUM de Broglie wavelength (λ_min = h/√(2mK_max)).',
    jeeTrap:
      'Taking K_B = K_A / 2 gives K_A = 3.0 eV and wrong work functions.',
  },
  {
    id: 'phys-atom-05',
    subject: 'physical',
    chapterId: 'phys-atomic',
    chapterTitle: 'Structure of Atom & Quantum Mechanics',
    classLevel: 'Class 11',
    subtopic: 'Spectral Line Series Counting (UV, Visible, IR)',
    type: 'numerical',
    level: 'JEE Mains',
    tags: ['Trick', 'Calculation'],
    sourceRef: 'Arjuna XI · Ch 2 (Q46)',
    prompt:
      'In a large sample of hydrogen atoms, electrons jump from the 10th excited state down to the ground state. If x is the number of distinct UV lines, y is the number of visible lines, and z is the number of IR lines emitted, find the numerical value of z − (x + y).',
    numericalAnswer: 17,
    numericalTolerance: 0,
    numericalUnit: 'lines',
    formulaOrRule:
      '10th excited state ⇒ n = 11! Total lines = 11×10/2 = 55. UV (Lyman, to n=1) = n − 1; Visible (Balmer, to n=2) = n − 2.',
    explanation:
      '10th excited state corresponds to principal quantum number n = 10 + 1 = 11. Total distinct spectral lines = 11(10)/2 = 55. Lyman series (UV, ending at n=1): x = 11 − 1 = 10. Balmer series (Visible, ending at n=2): y = 11 − 2 = 9. Remaining lines end at n ≥ 3 (Paschen, Brackett, Pfund, etc., all IR): z = 55 − (10 + 9) = 36. Therefore, z − (x + y) = 36 − 19 = 17.',
    conceptGapCleared:
      'The single biggest JEE trap in atomic spectra: "k-th excited state" is n = k + 1 (so 10th excited state is n = 11, NOT n = 10!).',
    learnSomethingNew:
      'Note that in JEE problems, ALL Balmer lines from n ≤ 11 are counted in the Balmer/visible group unless explicitly restricted to Hα–Hδ (n = 3..6).',
    jeeTrap:
      'Using n = 10 instead of n = 11 gives total = 45, x = 9, y = 8, z = 28, and wrong answer 11.',
  },

  // =========================================================================
  // CH 3: STATES OF MATTER & REAL GASES (Arjuna Class XI · Ch 5)
  // =========================================================================
  {
    id: 'phys-states-01',
    subject: 'physical',
    chapterId: 'phys-states',
    chapterTitle: 'States of Matter & Real Gases',
    classLevel: 'Class 11',
    subtopic: 'Graham’s Law of Effusion',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Calculation', 'Concept Gap'],
    sourceRef: 'Arjuna XI · Ch 5 (Q2)',
    prompt:
      'Under identical temperature and pressure conditions, equal moles of an unknown gas X and O₂ (M = 32 g mol⁻¹) effuse through the same pinhole in 40 s and 16 s, respectively. What is the molar mass of gas X?',
    options: ['80 g mol⁻¹', '128 g mol⁻¹', '160 g mol⁻¹', '200 g mol⁻¹'],
    correctIndices: [3],
    formulaOrRule:
      'For equal moles effused under identical (T, P): t_X / t_O2 = √(M_X / M_O2).',
    explanation:
      'Since rate r = n/t ∝ 1/√M, for the same number of moles n, time t ∝ √M. Hence M_X / 32 = (40 / 16)² = (5 / 2)² = 25 / 4 ⇒ M_X = 32 × 25 / 4 = 200 g mol⁻¹.',
    conceptGapCleared:
      'Remember the direction: a HEAVIER gas moves SLOWER and takes MORE time (t ∝ √M, whereas rate r ∝ 1/√M).',
    learnSomethingNew:
      'If the problem specifies equal MASS (w) instead of equal moles (n), then n = w/M so t_X / t_O2 = (w/M_X)/(w/M_O2) × √(M_X/M_O2) = √(M_O2 / M_X) — the exact inverse!',
    jeeTrap:
      'Forgetting to square the time ratio gives 32 × (5/2) = 80 (Option A).',
  },
  {
    id: 'phys-states-02',
    subject: 'physical',
    chapterId: 'phys-states',
    chapterTitle: 'States of Matter & Real Gases',
    classLevel: 'Class 11',
    subtopic: 'Joule–Thomson Effect & Inversion Temperature',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Concept Gap', 'Exception'],
    sourceRef: 'Arjuna XI · Ch 5 (Q12)',
    prompt:
      'A van der Waals real gas having Boyle temperature T_B is subjected to an adiabatic Joule–Thomson throttling expansion at an initial temperature T > 2T_B. What happens to the gas upon expansion?',
    options: [
      'It undergoes cooling because attractive forces always dominate on expansion',
      'It undergoes heating because T exceeds its inversion temperature T_i = 2T_B',
      'Its temperature remains strictly unchanged because throttling is isenthalpic',
      'It liquefies immediately because T > T_c',
    ],
    correctIndices: [1],
    formulaOrRule:
      'T_B = a / (Rb) and Inversion Temperature T_i = 2a / (Rb) = 2T_B. For T > T_i, μ_JT < 0 (heating on expansion).',
    explanation:
      'For a van der Waals gas, the Joule–Thomson coefficient is μ_JT = (∂T/∂P)_H ≈ (1/C_p)[(2a/RT) − b]. Setting μ_JT = 0 gives the inversion temperature T_i = 2a/(Rb) = 2T_B. Above T_i, μ_JT < 0, so a pressure drop (dP < 0) causes dT > 0 — the gas HEATS UP (just like H₂ and He at room temperature!).',
    conceptGapCleared:
      'Isenthalpic (ΔH = 0) does NOT mean isothermal (ΔT = 0) for a real gas! Only an ideal gas has μ_JT = 0.',
    learnSomethingNew:
      'H₂ (T_i ≈ 202 K) and He (T_i ≈ 40 K) heat up on room-temperature Joule–Thomson expansion because 300 K > T_i, so they must be pre-cooled below T_i before Linde liquefaction!',
    jeeTrap:
      'Confusing T_B with T_i, or thinking ΔH = 0 implies ΔT = 0 for real gases.',
  },
  {
    id: 'phys-states-03',
    subject: 'physical',
    chapterId: 'phys-states',
    chapterTitle: 'States of Matter & Real Gases',
    classLevel: 'Class 11',
    subtopic: 'Compressibility Factor Z at Boyle Temperature',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Trick', 'Concept Gap'],
    sourceRef: 'Arjuna XI · Ch 5 (Q19)',
    prompt:
      'How does the compressibility factor Z (= PV_m / RT) of a van der Waals gas behave as pressure P increases from 0 at its exact Boyle temperature T = T_B?',
    options: [
      'Z stays strictly equal to 1.00 at all pressures from 0 to ∞',
      'Z initially dips below 1.00 and then rises above 1.00 at high pressure',
      'Z starts at 1.00 with zero initial slope (horizontal tangent) and rises monotonically above 1.00 at higher pressures',
      'Z decreases linearly with pressure with slope −a/(RT)²',
    ],
    correctIndices: [2],
    formulaOrRule:
      'Virial expansion of vdW gas: Z = 1 + (b − a/RT)/V_m + b²/V_m² + ... At T = T_B = a/Rb, the 1/V_m term vanishes leaving Z ≈ 1 + b²/V_m² ≥ 1.',
    explanation:
      'At T = T_B, the second virial coefficient B₂(T_B) = b − a/(RT_B) = 0, so (∂Z/∂P)_T = 0 as P → 0 (ideal behavior over an extended low-P range). However, higher-order positive terms (+ b²/V_m² + b³/V_m³ + …) remain strictly positive, so Z rises smoothly above 1 without ever dipping below 1.',
    conceptGapCleared:
      'A real gas at T_B is NOT ideal at all pressures — only the first-order (linear in P) deviation vanishes, creating the flattest Z ≈ 1 plateau near P = 0.',
    learnSomethingNew:
      'Below T_B, Z dips below 1 (attractive forces win at moderate P); at and above T_B, Z never dips below 1.',
    jeeTrap:
      'Picking Option (A) forgets the +b²/V_m² repulsive volume term at high pressures.',
  },
  {
    id: 'phys-states-04',
    subject: 'physical',
    chapterId: 'phys-states',
    chapterTitle: 'States of Matter & Real Gases',
    classLevel: 'Class 11',
    subtopic: 'van der Waals Constant a via Critical Constants',
    type: 'multiple',
    level: 'JEE Adv',
    tags: ['Multi-Concept', 'Calculation'],
    sourceRef: 'Arjuna XI · Ch 5 (Q24)',
    prompt:
      'For a van der Waals gas with critical constants P_c, V_c, and T_c, which of the following expressions correctly equal the van der Waals attraction constant "a"?',
    options: [
      '9 R T_c V_c / 8',
      '3 P_c V_c²',
      '27 R T_c² / (64 P_c)',
      '27 R² T_c² / (64 P_c)',
    ],
    correctIndices: [0, 1, 3],
    formulaOrRule:
      'V_c = 3b, P_c = a/(27b²), T_c = 8a/(27Rb), and critical compressibility Z_c = P_c V_c / (RT_c) = 3/8.',
    explanation:
      'From V_c = 3b ⇒ b = V_c/3. Substituting into P_c = a/(27b²) gives a = 27 P_c (V_c/3)² = 3 P_c V_c² (B correct). Using P_c V_c = (3/8)RT_c gives a = 3(3/8)RT_c V_c = 9RT_c V_c / 8 (A correct). Eliminating V_c = (3/8)RT_c / P_c gives a = 3 P_c (9 R² T_c² / 64 P_c²) = 27 R² T_c² / (64 P_c) (D correct; C is dimensionally missing one power of R).',
    conceptGapCleared:
      'Always run a 3-second dimensional check on gas-constant formulas: [a] = P·V² = (RT)²/P, so R MUST be squared in Option (D)!',
    learnSomethingNew:
      'Every van der Waals gas shares the universal dimensionless constant Z_c = P_c V_c / (RT_c) = 3/8 = 0.375.',
    jeeTrap:
      'Selecting Option (C) by missing the squared R in 27R²T_c²/(64P_c).',
  },
  {
    id: 'phys-states-05',
    subject: 'physical',
    chapterId: 'phys-states',
    chapterTitle: 'States of Matter & Real Gases',
    classLevel: 'Class 11',
    subtopic: 'Connected Bulbs at Unequal Temperatures',
    type: 'numerical',
    level: 'JEE Mains',
    tags: ['Trick', 'Calculation'],
    sourceRef: 'Arjuna XI · Ch 5 (Q47)',
    prompt:
      'Two bulbs A and B of equal volume are connected by a narrow open tube and contain a total of 1.0 mole of an ideal gas. Bulb A is maintained at 327 K and bulb B at 273 K. If x is the number of moles of gas in the hotter bulb A, find the value of (1 / x) rounded to the nearest integer.',
    numericalAnswer: 2,
    numericalTolerance: 0,
    numericalUnit: 'nearest integer',
    formulaOrRule:
      'At mechanical equilibrium, P_A = P_B and V_A = V_B ⇒ n_A T_A = n_B T_B ⇒ n_A / n_B = T_B / T_A.',
    explanation:
      'Since both bulbs share the same pressure P and equal volume V, n_A = PV/(RT_A) and n_B = PV/(RT_B). Thus n_A / n_B = T_B / T_A = 273 / 327. With n_A + n_B = 1: x = n_A = 273 / (273 + 327) = 273 / 600 = 0.455 mol. Therefore 1 / x = 600 / 273 = 2.198, which rounds to the nearest integer 2.',
    conceptGapCleared:
      'Hotter bulb holds FEWER moles (n ∝ 1/T at equal P and V)! Always sanity-check that x < 0.5.',
    learnSomethingNew:
      'Notice the textbook beauty: 273 + 327 = 600 exact — JEE authors intentionally picked 273 K and 327 K to make T_A + T_B = 600!',
    jeeTrap:
      'Writing n_A / n_B = T_A / T_B (putting more moles in the hotter bulb) flips the ratio.',
  },

  // =========================================================================
  // CH 4: THERMODYNAMICS & THERMOCHEMISTRY (Arjuna Class XI · Ch 6)
  // =========================================================================
  {
    id: 'phys-thermo-01',
    subject: 'physical',
    chapterId: 'phys-thermo',
    chapterTitle: 'Thermodynamics & Thermochemistry',
    classLevel: 'Class 11',
    subtopic: 'PV Work Comparison (Isobaric vs Isothermal vs Adiabatic)',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Concept Gap', 'Trick'],
    sourceRef: 'Arjuna XI · Ch 6 (Q2)',
    prompt:
      'One mole of an ideal gas expands reversibly from the same initial state (P₁, V₁) to the same final volume V₂ via three different paths: isothermal (work magnitude W₁), adiabatic (W₂), and isobaric (W₃). Which inequality correctly ranks the magnitudes of work done?',
    options: [
      'W₃ > W₁ > W₂',
      'W₁ > W₂ > W₃',
      'W₂ > W₁ > W₃',
      'W₃ > W₂ > W₁',
    ],
    correctIndices: [0],
    formulaOrRule:
      'Magnitude of reversible work = Area under the P–V curve from V₁ to V₂. Slope magnitude: |dP/dV|_adiabatic = γ|dP/dV|_isothermal > 0 = |dP/dV|_isobaric.',
    explanation:
      'Starting from (P₁, V₁) and expanding to V₂ > V₁: the isobaric path stays flat at P₁ (largest area W₃); the isothermal curve drops as P ∝ 1/V (intermediate area W₁); the adiabatic curve drops steepest as P ∝ 1/V^γ since γ > 1 (smallest area W₂). Hence W₃ > W₁ > W₂.',
    conceptGapCleared:
      'WARNING: For COMPRESSION from V₁ to V₂ (< V₁), the curves cross in the opposite direction — adiabatic rises STEEPEST above isothermal, reversing the work order to W_adiabatic > W_isothermal > W_isobaric!',
    learnSomethingNew:
      'Sketching all three curves out of a single point (P₁, V₁) immediately solves both expansion (to the right) and compression (to the left) without memorizing.',
    jeeTrap:
      'Applying the expansion order W₃ > W₁ > W₂ blindly to compression problems!',
  },
  {
    id: 'phys-thermo-02',
    subject: 'physical',
    chapterId: 'phys-thermo',
    chapterTitle: 'Thermodynamics & Thermochemistry',
    classLevel: 'Class 11',
    subtopic: 'Free Expansion of a Non-Ideal Gas',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Trick', 'Concept Gap'],
    sourceRef: 'Arjuna XI · Ch 6 (Q25)',
    prompt:
      'Two moles of a hypothetical gas obeying the equation of state P(V − nb) = nRT are expanded isothermally from initial volume V into an evacuated vessel of total volume 15V. What is the work done by the gas during this expansion?',
    options: [
      '−2RT ln(15)',
      '−2RT ln((15V − 2b) / (V − 2b))',
      '−2RT ln(14)',
      '0',
    ],
    correctIndices: [3],
    formulaOrRule:
      'Irreversible expansion into an evacuated vessel (vacuum) has P_ext = 0 ⇒ w = −∫P_ext dV = 0 regardless of the equation of state!',
    explanation:
      'Because the gas expands into an EVACUATED vessel, the opposing external pressure is P_ext = 0. Mechanical work w = −P_ext ΔV = 0 for ANY gas (ideal, van der Waals, or hypothetical). The complicated equation of state P(V − nb) = nRT is pure distraction!',
    conceptGapCleared:
      'Never integrate −∫P_gas dV unless the process is explicitly REVERSIBLE! For free expansion into vacuum, w is identically 0.',
    learnSomethingNew:
      'Bonus insight: for a gas obeying P(V − nb) = nRT (a = 0, no attractive forces), (∂U/∂V)_T = T(∂P/∂T)_V − P = 0, so ΔU = 0 and q = 0 too!',
    jeeTrap:
      'Jumping straight into integrating −∫ nRT/(V − nb) dV wastes 2 minutes and lands on Option (B).',
  },
  {
    id: 'phys-thermo-03',
    subject: 'physical',
    chapterId: 'phys-thermo',
    chapterTitle: 'Thermodynamics & Thermochemistry',
    classLevel: 'Class 11',
    subtopic: 'Debye T³ Heat Capacity & Third-Law Entropy',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Multi-Concept', 'Calculation'],
    sourceRef: 'Arjuna XI · Ch 6 (Q31)',
    prompt:
      'A pure crystalline solid is heated at constant pressure from 0 K to 300 K, and its molar heat capacity follows C_p,m = αT³ throughout this range. What is the molar entropy S₃₀₀ of the solid at 300 K in terms of its enthalpy change (H₃₀₀ − H₀)?',
    options: [
      '(H₃₀₀ − H₀) / 225',
      '(H₃₀₀ − H₀) / 300',
      '3(H₃₀₀ − H₀) / 400',
      '4(H₃₀₀ − H₀) / 300',
    ],
    correctIndices: [0],
    formulaOrRule:
      'H_T − H₀ = ∫₀ᵀ C_p dT = αT⁴/4; S_T = ∫₀ᵀ (C_p/T) dT = αT³/3 ⇒ S_T = (4/3)(H_T − H₀)/T.',
    explanation:
      'By the Third Law of Thermodynamics, S₀ = 0 for a perfect crystal. Integrating: H₃₀₀ − H₀ = ∫₀³⁰⁰ αT³ dT = α(300)⁴ / 4, and S₃₀₀ = ∫₀³⁰⁰ αT² dT = α(300)³ / 3. Taking their ratio: S₃₀₀ / (H₃₀₀ − H₀) = (1/3) / (300/4) = 4 / 900 = 1 / 225. Hence S₃₀₀ = (H₃₀₀ − H₀) / 225.',
    conceptGapCleared:
      'Even without knowing α, the power-law ratio between ∫T³ dT and ∫T² dT cancels α completely and gives the exact factor 4/(3T).',
    learnSomethingNew:
      'At cryogenic temperatures (T → 0 K), virtually every crystalline solid obeys Debye’s T³ law, making S_T = C_p(T) / 3!',
    jeeTrap:
      'Using ΔS = ΔH / T (valid only for isothermal phase transitions!) gives Option (B).',
  },
  {
    id: 'phys-thermo-04',
    subject: 'physical',
    chapterId: 'phys-thermo',
    chapterTitle: 'Thermodynamics & Thermochemistry',
    classLevel: 'Class 11',
    subtopic: 'Born–Haber Cycle & Stoichiometric Dissociation Trap',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Trick', 'Calculation'],
    sourceRef: 'Arjuna XI · Ch 6 (Q32)',
    prompt:
      'An ionic solid MX (containing M²⁺ and X²⁻ ions) has standard enthalpy of formation ΔH°_f = −1000 kJ mol⁻¹. Given: ΔH°_sub(M) = +150, (IE₁ + IE₂) of M = +2000, bond dissociation enthalpy of X₂(g) = +250, and (EA₁ + EA₂) enthalpy of X(g) = +600 (all in kJ mol⁻¹). Calculate the lattice formation enthalpy ΔH°_L (M²⁺(g) + X²⁻(g) → MX(s)).',
    options: [
      '−4000 kJ mol⁻¹',
      '−3875 kJ mol⁻¹',
      '−3750 kJ mol⁻¹',
      '−2675 kJ mol⁻¹',
    ],
    correctIndices: [1],
    formulaOrRule:
      'M(s) + ½X₂(g) → MX(s): ΔH°_f = ΔH_sub + (IE₁ + IE₂) + ½ΔH_diss(X₂) + (EA₁ + EA₂) + ΔH°_L.',
    explanation:
      'One mole of MX requires only ½ mole of diatomic X₂(g), so atomization of X contributes ½ × (+250) = +125 kJ mol⁻¹ (NOT +250!). Substituting into Hess’s Law: −1000 = 150 + 2000 + 125 + 600 + ΔH°_L = 2875 + ΔH°_L ⇒ ΔH°_L = −3875 kJ mol⁻¹.',
    conceptGapCleared:
      'Two classic traps combined: (1) taking ½ΔH_diss for 1 X atom from X₂, and (2) noticing that ΔH_eg(1+2) for O²⁻/S²⁻/X²⁻ is NET ENDOTHERMIC (+600) because adding the 2nd electron to X⁻ overcomes electrostatic repulsion!',
    learnSomethingNew:
      'Ionic oxides like MgO and CaO exist ONLY because their huge exothermic lattice enthalpy (≈ −3800 kJ/mol) overwhelms both IE₁+IE₂ and the endothermic O → O²⁻ step!',
    jeeTrap:
      'Forgetting the factor of ½ on ΔH_diss(X₂) yields −4000 kJ mol⁻¹ (Option A).',
  },
  {
    id: 'phys-thermo-05',
    subject: 'physical',
    chapterId: 'phys-thermo',
    chapterTitle: 'Thermodynamics & Thermochemistry',
    classLevel: 'Class 11',
    subtopic: 'Thermal Equilibration & Entropy of Mixing Heat',
    type: 'multiple',
    level: 'JEE Adv',
    tags: ['Multi-Concept', 'Concept Gap'],
    sourceRef: 'Arjuna XI · Ch 6 (Q34)',
    prompt:
      'Two identical metal blocks, each of mass m and constant specific heat capacity c, initially at temperatures T₁ and T₂ (T₁ > T₂), are brought into thermal contact inside a perfectly rigid, thermally insulated enclosure. Which of the following statements are CORRECT at thermal equilibrium?',
    options: [
      'Final equilibrium temperature is T_f = (T₁ + T₂) / 2',
      'Total entropy change of the universe is ΔS_total = mc ln[(T₁ + T₂)² / (4T₁T₂)] > 0',
      'The heat transfer process is thermodynamically reversible because q_total = 0',
      'Total internal energy change ΔU_total = 0',
    ],
    correctIndices: [0, 1, 3],
    formulaOrRule:
      'Isolated system ⇒ ΔU_total = 0 ⇒ T_f = (T₁+T₂)/2. ΔS_total = mc ln(T_f/T₁) + mc ln(T_f/T₂) = mc ln(T_f² / T₁T₂) > 0 by AM > GM.',
    explanation:
      'No heat crosses the insulated boundary and no work is done ⇒ ΔU_total = 0 (D correct). Since blocks are identical, mc(T_f − T₁) + mc(T_f − T₂) = 0 ⇒ T_f = (T₁ + T₂)/2 (A correct). Entropy change ΔS_total = mc ln(T_f/T₁) + mc ln(T_f/T₂) = mc ln[(T₁ + T₂)² / (4T₁T₂)], which is strictly positive because AM > GM for T₁ ≠ T₂ (B correct). Since ΔS_universe > 0, spontaneous heat flow across a finite ΔT is IRREVERSIBLE (C incorrect).',
    conceptGapCleared:
      'Adiabatic (q = 0) does NOT imply reversible (ΔS = 0)! Spontaneous heat transfer across a finite temperature difference ALWAYS increases entropy.',
    learnSomethingNew:
      'AM ≥ GM directly proves the Second Law here: [(T₁+T₂)/2]² / (T₁T₂) ≥ 1 ⇒ ΔS_universe ≥ 0, with equality ONLY when T₁ = T₂!',
    jeeTrap:
      'Confusing q_surr = 0 with reversibility (Option C).',
  },

  // =========================================================================
  // CH 5: CHEMICAL & IONIC EQUILIBRIUM (Arjuna Class XI · Ch 8)
  // =========================================================================
  {
    id: 'phys-eq-01',
    subject: 'physical',
    chapterId: 'phys-equilibrium',
    chapterTitle: 'Chemical & Ionic Equilibrium',
    classLevel: 'Class 11',
    subtopic: 'Heterogeneous Equilibrium with Common Gas Added',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Calculation', 'Trick'],
    sourceRef: 'Arjuna XI · Ch 8 (Q3)',
    prompt:
      'Solid NH₄HS is placed in a closed flask already containing NH₃(g) at 0.50 atm. At equilibrium, NH₄HS(s) ⇌ NH₃(g) + H₂S(g), the total gas pressure in the flask is 0.84 atm. What is the value of K_p (in atm²)?',
    options: ['0.34', '0.17', '0.42', '0.11'],
    correctIndices: [3],
    formulaOrRule:
      'P_NH3 = 0.50 + p, P_H2S = p ⇒ P_total = 0.50 + 2p = 0.84 ⇒ p = 0.17 atm; K_p = P_NH3 · P_H2S.',
    explanation:
      'Let the pressure of H₂S formed at equilibrium be p atm. Then P_NH3 = (0.50 + p) atm and P_H2S = p atm. Total pressure = 0.50 + 2p = 0.84 ⇒ 2p = 0.34 ⇒ p = 0.17 atm. Thus P_NH3 = 0.67 atm and P_H2S = 0.17 atm, giving K_p = 0.67 × 0.17 = 0.1139 ≈ 0.11 atm².',
    conceptGapCleared:
      'The increase in total pressure (0.84 − 0.50 = 0.34 atm) is split EQUALLY between the newly formed NH₃ and H₂S (0.17 atm each)!',
    learnSomethingNew:
      'Solid NH₄HS never appears in K_p because the activity of a pure solid is unity; adding extra solid NH₄HS leaves the equilibrium pressure completely unchanged.',
    jeeTrap:
      'Setting p = 0.84 − 0.50 = 0.34 atm (forgetting that NH₃ also increases by p) doubles the answer.',
  },
  {
    id: 'phys-eq-02',
    subject: 'physical',
    chapterId: 'phys-equilibrium',
    chapterTitle: 'Chemical & Ionic Equilibrium',
    classLevel: 'Class 11',
    subtopic: 'Ammonium Carbamate Equilibrium Shift Ratio',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Trick', 'Calculation'],
    sourceRef: 'Arjuna XI · Ch 8 (Q8)',
    prompt:
      'For the heterogeneous equilibrium NH₂COONH₄(s) ⇌ 2NH₃(g) + CO₂(g), the equilibrium total pressure is P. Extra NH₃(g) is now injected at constant temperature until the new equilibrium partial pressure of NH₃ equals the original total pressure P. What is the ratio of the new total pressure to the original total pressure?',
    options: ['4 : 27', '31 : 27', '27 : 31', '11 : 9'],
    correctIndices: [1],
    formulaOrRule:
      'Initially P_NH3 = 2P/3, P_CO2 = P/3 ⇒ K_p = 4P³/27. With new P′_NH3 = P, P′_CO2 = K_p / P² = 4P/27.',
    explanation:
      'In the original equilibrium, 2 mol NH₃ and 1 mol CO₂ yield P_NH3 = (2/3)P and P_CO2 = (1/3)P. Therefore K_p = (2P/3)²(P/3) = 4P³/27. When P′_NH3 = P at the same T, K_p stays constant: P² · P′_CO2 = 4P³/27 ⇒ P′_CO2 = 4P/27. New total pressure P′_total = P + 4P/27 = 31P/27 ⇒ P′_total / P = 31 : 27.',
    conceptGapCleared:
      'Do not forget to add P′_NH3 (= P) to P′_CO2 (= 4P/27) when computing the NEW total pressure!',
    learnSomethingNew:
      'This iconic IIT-JEE problem tests whether you realize that K_p depends ONLY on temperature — so resetting P_NH3 directly locks P_CO2 without needing ICE-table roots.',
    jeeTrap:
      'Stopping at P′_CO2 / P = 4/27 gives Option (A) instead of the total pressure ratio 31 : 27.',
  },
  {
    id: 'phys-eq-03',
    subject: 'physical',
    chapterId: 'phys-equilibrium',
    chapterTitle: 'Chemical & Ionic Equilibrium',
    classLevel: 'Class 11',
    subtopic: 'Salt Hydrolysis of Weak Acid + Weak Base',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Concept Gap', 'Exception'],
    sourceRef: 'Arjuna XI · Ch 8 (Q19)',
    prompt:
      'The degree of hydrolysis of a salt formed from a weak monobasic acid and a weak monoacidic base in a 0.1 M aqueous solution is found to be 50%. If the molarity of the salt solution is doubled to 0.2 M at the same temperature, its degree of hydrolysis becomes:',
    options: ['25%', '50%', '70.7%', '35.4%'],
    correctIndices: [1],
    formulaOrRule:
      'For WA–WB salt: h / (1 − h) = √(K_w / (K_a K_b)) — completely INDEPENDENT of salt concentration C!',
    explanation:
      'For the hydrolysis B⁺ + A⁻ + H₂O ⇌ BOH + HA, the equilibrium constant is K_h = (Ch)(Ch) / [C(1 − h) · C(1 − h)] = h² / (1 − h)² = K_w / (K_a K_b). Because C² cancels identically from numerator and denominator, both the degree of hydrolysis h (50%) and the pH remain strictly unchanged upon changing the molarity to 0.2 M!',
    conceptGapCleared:
      'For WA–SB or SA–WB salts, h = √(K_h/C) drops on increasing C; ONLY for a WA–WB salt (like CH₃COONH₄) is h independent of dilution!',
    learnSomethingNew:
      'Note that when h = 50%, you CANNOT use the approximation h ≈ √K_h — you MUST use h/(1 − h) = √K_h (giving K_h = 1 here), yet C still cancels identically!',
    jeeTrap:
      'Applying h ∝ 1/√C gives 50/√2 = 35.4% (Option D).',
  },
  {
    id: 'phys-eq-04',
    subject: 'physical',
    chapterId: 'phys-equilibrium',
    chapterTitle: 'Chemical & Ionic Equilibrium',
    classLevel: 'Class 11',
    subtopic: 'Complex Salt Solubility Product K_sp',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Calculation', 'NCERT Trap'],
    sourceRef: 'Arjuna XI · Ch 8 (Q21)',
    prompt:
      'If the molar solubility of the complex fluoride salt Li₃Na₃(AlF₆)₂ in pure water is s mol L⁻¹, what is its solubility product K_sp?',
    options: ['18 s⁸', '108 s⁸', '729 s⁸', '2916 s⁸'],
    correctIndices: [3],
    formulaOrRule:
      'Li₃Na₃(AlF₆)₂(s) ⇌ 3Li⁺ + 3Na⁺ + 2AlF₆³⁻ ⇒ K_sp = (3s)³(3s)³(2s)² = 3³ · 3³ · 2² · s⁸.',
    explanation:
      'The coordination anion AlF₆³⁻ stays intact in aqueous solution, so one formula unit dissociates into 3 Li⁺, 3 Na⁺, and 2 AlF₆³⁻ ions (8 ions total). Thus K_sp = [Li⁺]³[Na⁺]³[AlF₆³⁻]² = (3s)³(3s)³(2s)² = 27 × 27 × 4 s⁸ = 729 × 4 s⁸ = 2916 s⁸.',
    conceptGapCleared:
      'Remember that complex ions inside parentheses/brackets like (AlF₆)³⁻ do NOT break into Al³⁺ and 6F⁻ when writing K_sp!',
    learnSomethingNew:
      'For any general salt A_x B_y C_z, K_sp = x^x · y^y · z^z · s^(x+y+z) — here 3³·3³·2² = 27·27·4 = 2916.',
    jeeTrap:
      'Forgetting the factor of 2² = 4 from 2 AlF₆³⁻ gives 729 s⁸ (Option C).',
  },
  {
    id: 'phys-eq-05',
    subject: 'physical',
    chapterId: 'phys-equilibrium',
    chapterTitle: 'Chemical & Ionic Equilibrium',
    classLevel: 'Class 11',
    subtopic: 'Simultaneous Solid–Gas Equilibria',
    type: 'multiple',
    level: 'JEE Adv',
    tags: ['Multi-Concept', 'Trick'],
    sourceRef: 'Arjuna XI · Ch 8 (Q33)',
    prompt:
      'Excess solids A(s) and D(s) are placed together in an evacuated vessel where two simultaneous equilibria are established:\n  (1) A(s) ⇌ B(g) + C(g)   (K_p1)\n  (2) D(s) ⇌ C(g) + E(g)   (K_p2)\nWhich of the following relations hold true at equilibrium?',
    options: [
      'P_C = P_B + P_E',
      'P_B / P_E = √(K_p1 / K_p2)',
      'P_B / P_E = K_p1 / K_p2',
      'Total equilibrium pressure P_total = 2√(K_p1 + K_p2)',
    ],
    correctIndices: [0, 2, 3],
    formulaOrRule:
      'Common gas C receives p₁ from (1) and p₂ from (2): P_C = p₁ + p₂ = P_B + P_E. Adding K_p1 + K_p2 = P_C(P_B + P_E) = P_C².',
    explanation:
      'Let P_B = p₁ and P_E = p₂; since both reactions produce 1 mol C per mol B or E, P_C = p₁ + p₂ = P_B + P_E (A correct). Dividing K_p1 = P_B P_C by K_p2 = P_E P_C cancels P_C immediately, giving P_B / P_E = K_p1 / K_p2 (C correct, B wrong). Adding them: K_p1 + K_p2 = P_C(P_B + P_E) = P_C² ⇒ P_C = √(K_p1 + K_p2), so P_total = P_B + P_E + P_C = 2P_C = 2√(K_p1 + K_p2) (D correct).',
    conceptGapCleared:
      'Adding the two K_p equations (K_p1 + K_p2 = P_C²) is the golden shortcut for simultaneous equilibria sharing a common gas (like NH₄HS + NH₄Cl or NH₄I).',
    learnSomethingNew:
      'The exact same trick works for simultaneous weak acids HA + HB sharing H⁺: [H⁺] = √(C₁K_a1 + C₂K_a2)!',
    jeeTrap:
      'Confusing P_B/P_E with √(K_p1/K_p2) instead of K_p1/K_p2 (Option B).',
  },
  {
    id: 'phys-eq-06',
    subject: 'physical',
    chapterId: 'phys-equilibrium',
    chapterTitle: 'Chemical & Ionic Equilibrium',
    classLevel: 'Class 11',
    subtopic: 'pH of a Mixture of Two Weak Acids',
    type: 'numerical',
    level: 'JEE Mains',
    tags: ['Calculation', 'Concept Gap'],
    sourceRef: 'Arjuna XI · Ch 8 (Q37)',
    prompt:
      '500 mL of 1.0 M HA (K_a1 = 1.5 × 10⁻⁵) is mixed with 500 mL of 1.0 M HB (K_a2 = 1.8 × 10⁻⁵). Calculate the pH of the resulting 1.0 L mixture (report to one decimal place; log 4.06 ≈ 0.61).',
    numericalAnswer: 2.4,
    numericalTolerance: 0.05,
    numericalUnit: 'pH',
    formulaOrRule:
      'After mixing equal volumes, concentrations halve to C₁ = 0.5 M, C₂ = 0.5 M, and [H⁺] = √(C₁K_a1 + C₂K_a2).',
    explanation:
      'Diluting 500 mL + 500 mL to 1000 mL halves both molarities: C₁ = 0.5 M and C₂ = 0.5 M. Using the simultaneous weak-acid formula: [H⁺] = √(0.5 × 1.5×10⁻⁵ + 0.5 × 1.8×10⁻⁵) = √(1.65 × 10⁻⁵) = √(16.5 × 10⁻⁶) = 4.06 × 10⁻³ M. Therefore pH = 3 − log(4.06) = 3 − 0.61 = 2.39 ≈ 2.4.',
    conceptGapCleared:
      'Forgetting to halve the initial concentrations upon mixing 500 mL + 500 mL shifts the pH down by 0.15 units (to 2.24)!',
    learnSomethingNew:
      'Always verify α ≪ 1 after finding [H⁺]: here [H⁺]/C = 0.004/0.5 = 0.8% ≪ 5%, confirming the approximation is exact.',
    jeeTrap:
      'Skipping the 2× dilution factor on C₁ and C₂.',
  },

  // =========================================================================
  // CH 6: SOLUTIONS & COLLIGATIVE PROPERTIES (Lakshya Class XII · Ch 1)
  // =========================================================================
  {
    id: 'phys-sol-01',
    subject: 'physical',
    chapterId: 'phys-solutions',
    chapterTitle: 'Solutions & Colligative Properties',
    classLevel: 'Class 12',
    subtopic: 'Henry’s Law Solubility in Water',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Calculation', 'NCERT Trap'],
    sourceRef: 'Lakshya XII · Ch 1 (Q6)',
    prompt:
      'Henry’s law constant for N₂ in water at 298 K is K_H = 1.0 × 10⁵ atm. The mole fraction of N₂ in air is 0.80. How many moles of N₂ from air dissolve in 10 moles of water at 298 K and a total air pressure of 5 atm?',
    options: ['4.0 × 10⁻⁴', '4.0 × 10⁻⁵', '5.0 × 10⁻⁴', '8.0 × 10⁻⁵'],
    correctIndices: [0],
    formulaOrRule:
      'p_N2 = y_N2 · P_total = K_H · x_N2(soln); for dilute solutions, x_N2 ≈ n_N2 / n_water.',
    explanation:
      'Partial pressure of N₂ above water: p_N2 = 0.80 × 5 atm = 4.0 atm. By Henry’s law, x_N2 = p_N2 / K_H = 4.0 / (1.0 × 10⁵) = 4.0 × 10⁻⁵. Since n_N2 ≪ 10 mol, n_N2 ≈ x_N2 × n_H2O = (4.0 × 10⁻⁵) × 10 = 4.0 × 10⁻⁴ mol.',
    conceptGapCleared:
      'Distinguish clearly between mole fraction of N₂ in air (y_N2 = 0.8) and mole fraction dissolved in liquid water (x_N2 = 4 × 10⁻⁵), then multiply by n_H2O = 10!',
    learnSomethingNew:
      'Because K_H increases with temperature, aquatic species thrive better in cold water (lower K_H ⇒ higher dissolved O₂).',
    jeeTrap:
      'Reporting x_N2 = 4.0 × 10⁻⁵ (Option B) without multiplying by 10 moles of water.',
  },
  {
    id: 'phys-sol-02',
    subject: 'physical',
    chapterId: 'phys-solutions',
    chapterTitle: 'Solutions & Colligative Properties',
    classLevel: 'Class 12',
    subtopic: 'Raoult’s Law & van’t Hoff Factor of Added Electrolyte',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Calculation', 'Multi-Concept'],
    sourceRef: 'Lakshya XII · Ch 1 (Q8)',
    prompt:
      'Dissolving 0.10 mol of a non-volatile non-electrolyte in 9.90 mol of a pure solvent lowers its vapor pressure to 297 torr. Next, 0.10 mol of a second non-volatile solute (complete dissociation) is added to the same solution, and the vapor pressure drops to 288.4 torr. Into how many ions does each formula unit of the second solute dissociate?',
    options: ['1 (non-electrolyte)', '2 ions', '4 ions', '3 ions'],
    correctIndices: [3],
    formulaOrRule:
      'P = P° · [n_solvent / (n_solvent + Σ i_k n_k)]. Find P° from the first solution, then solve for i₂.',
    explanation:
      'From the first solution (i₁ = 1): 297 = P° × [9.9 / (9.9 + 0.1)] = 0.99 P° ⇒ P° = 300 torr. After adding 0.10 mol of solute 2 with van’t Hoff factor i: 288.4 / 300 = 9.9 / (9.9 + 0.1 + 0.1i) ⇒ 10.0 + 0.1i = (9.9 × 300) / 288.4 = 2970 / 288.4 = 10.298 ≈ 10.30 ⇒ 0.1i = 0.30 ⇒ i = 3 ions.',
    conceptGapCleared:
      'Always use the EXACT Raoult denominator (n_solvent + n_solute) rather than the dilute approximation ΔP/P° ≈ n/N when total solute moles reach ~4% of solvent moles!',
    learnSomethingNew:
      'Watch how the approximate formula (300 − 288.4)/300 = 0.0387 = (0.1 + 0.1i)/9.9 gives 0.1i = 0.283 ⇒ i ≈ 2.83, whereas the exact formula hits i = 2.98 ≈ 3.00 cleanly.',
    jeeTrap:
      'Forgetting the original 0.10 mol of solute 1 still sitting in the denominator!',
  },
  {
    id: 'phys-sol-03',
    subject: 'physical',
    chapterId: 'phys-solutions',
    chapterTitle: 'Solutions & Colligative Properties',
    classLevel: 'Class 12',
    subtopic: 'Vapor-Phase Composition Plot (1/P_T vs Y_A)',
    type: 'multiple',
    level: 'JEE Adv',
    tags: ['Multi-Concept', 'Trick'],
    sourceRef: 'Lakshya XII · Ch 1 (Q11)',
    prompt:
      'For an ideal binary liquid mixture of volatile components A and B, a linear graph of (1 / P_T) versus vapor-phase mole fraction Y_A has intercept 0.01 atm⁻¹ at Y_A = 0 and reaches 0.04 atm⁻¹ at Y_A = 1. Which of the following conclusions are CORRECT?',
    options: [
      'Pure vapor pressure P°_B = 100 atm',
      'Pure vapor pressure P°_A = 25 atm',
      'Component A is more volatile than component B',
      'At any intermediate liquid composition, the vapor phase is always richer in B than the liquid phase',
    ],
    correctIndices: [0, 1, 3],
    formulaOrRule:
      '1 / P_T = Y_A / P°_A + (1 − Y_A) / P°_B = (1/P°_B) + Y_A(1/P°_A − 1/P°_B).',
    explanation:
      'At Y_A = 0 (pure B), 1/P_T = 1/P°_B = 0.01 atm⁻¹ ⇒ P°_B = 100 atm (A correct). At Y_A = 1 (pure A), 1/P_T = 1/P°_A = 0.04 atm⁻¹ ⇒ P°_A = 25 atm (B correct). Since P°_B (100) > P°_A (25), B is MORE volatile than A (C wrong), so by Konowaloff’s rule the vapor is always enriched in the more volatile component B (D correct).',
    conceptGapCleared:
      'Whereas P_T vs liquid mole fraction X_A is linear, P_T vs vapor mole fraction Y_A is curved — it is the RECIPROCAL 1/P_T vs Y_A that forms a straight line!',
    learnSomethingNew:
      'Konowaloff’s rule is foolproof: the vapor phase is ALWAYS richer in whichever component has the higher pure vapor pressure P°.',
    jeeTrap:
      'Misreading 1/P_T = 0.04 > 0.01 as "P°_A > P°_B" forgets the reciprocal!',
  },
  {
    id: 'phys-sol-04',
    subject: 'physical',
    chapterId: 'phys-solutions',
    chapterTitle: 'Solutions & Colligative Properties',
    classLevel: 'Class 12',
    subtopic: 'Immiscible Liquids & Steam Distillation Ratio',
    type: 'numerical',
    level: 'JEE Mains',
    tags: ['Calculation', 'Trick'],
    sourceRef: 'Lakshya XII · Ch 1 (Q36)',
    prompt:
      'Two completely immiscible liquids A and B have pure vapor pressures P°_A = 200 mmHg and P°_B = 400 mmHg at the boiling temperature of their mixture. If the distillate collected contains 4 moles of liquid A, how many moles of liquid B are present in the distillate?',
    numericalAnswer: 8,
    numericalTolerance: 0,
    numericalUnit: 'moles',
    formulaOrRule:
      'For immiscible liquids, P_total = P°_A + P°_B and the vapor/distillate molar ratio is n_B / n_A = P°_B / P°_A.',
    explanation:
      'Because A and B are immiscible, each exerts its full pure vapor pressure independently (regardless of the liquid amounts present). In the vapor (and condensed distillate), n_B / n_A = P°_B / P°_A = 400 / 200 = 2. Given n_A = 4 mol ⇒ n_B = 2 × 4 = 8 moles.',
    conceptGapCleared:
      'For immiscible liquids, the vapor mole ratio equals P°_B / P°_A directly — liquid mole fractions X_A, X_B do NOT enter!',
    learnSomethingNew:
      'This is why steam distillation purifies high-boiling aniline (bp 184°C) below 100°C: the mixture boils as soon as P°_water + P°_aniline = 760 mmHg!',
    jeeTrap:
      'Multiplying by an assumed liquid mole fraction X_A instead of using pure P°_A and P°_B.',
  },
  {
    id: 'phys-sol-05',
    subject: 'physical',
    chapterId: 'phys-solutions',
    chapterTitle: 'Solutions & Colligative Properties',
    classLevel: 'Class 12',
    subtopic: 'Reverse Osmosis Minimum Pressure Calculation',
    type: 'numerical',
    level: 'JEE Adv',
    tags: ['Calculation', 'Concept Gap'],
    sourceRef: 'Lakshya XII · Ch 1 (Q41)',
    prompt:
      'A 0.20 M aqueous NaCl solution is separated from a 2.00 M aqueous NaCl solution by a semipermeable membrane at 300 K (assume complete dissociation of NaCl, R = 0.082 L atm mol⁻¹ K⁻¹). What minimum external pressure difference ΔP (in atm, to 2 decimal places) must be applied to the 2.00 M compartment to just stop/initiate reverse osmosis?',
    numericalAnswer: 88.56,
    numericalTolerance: 0.1,
    numericalUnit: 'atm',
    formulaOrRule:
      'Δπ = i(C₂ − C₁)RT, where i = 2 for completely dissociated NaCl.',
    explanation:
      'Osmotic pressure difference across the membrane is Δπ = i(C₂ − C₁)RT = 2 × (2.00 − 0.20) × 0.082 × 300 = 2 × 1.80 × 24.6 = 3.60 × 24.6 = 88.56 atm.',
    conceptGapCleared:
      'Reverse osmosis between two solutions (neither pure water!) requires overcoming Δπ = π₂ − π₁, NOT just π₂, and remember i = 2 for NaCl!',
    learnSomethingNew:
      'Industrial seawater desalination (~0.6 M NaCl) needs only ~30 atm of osmotic pressure, typically operated at 55–70 atm for high freshwater flux.',
    jeeTrap:
      'Forgetting i = 2 for NaCl gives 44.28 atm (half the true pressure).',
  },

  // =========================================================================
  // CH 7: CHEMICAL KINETICS & RATE LAWS (Lakshya Class XII · Ch 2)
  // =========================================================================
  {
    id: 'phys-kin-01',
    subject: 'physical',
    chapterId: 'phys-kinetics',
    chapterTitle: 'Chemical Kinetics & Rate Laws',
    classLevel: 'Class 12',
    subtopic: 'Reversible First-Order Kinetics Half-Life',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Trick', 'Calculation'],
    sourceRef: 'Lakshya XII · Ch 2 (Q4)',
    prompt:
      'For the reversible first-order isomerization cis-X ⇌ trans-X, the forward rate constant is k_f = 3.0 × 10⁻⁴ s⁻¹ and the equilibrium constant is K_eq = 0.10. Starting from pure cis-X, how long does it take for half of the equilibrium amount of trans-X to form (ln 2 ≈ 0.693)?',
    options: ['2310 s', '231 s', '1155 s', '210 s'],
    correctIndices: [3],
    formulaOrRule:
      'For reversible 1st-order A ⇌ B, relaxation rate constant is k_eff = k_f + k_b (NOT k_f alone!), where k_b = k_f / K_eq.',
    explanation:
      'From K_eq = k_f / k_b = 0.10, we get k_b = 3.0 × 10⁻⁴ / 0.10 = 3.0 × 10⁻³ s⁻¹. The approach to equilibrium obeys x = x_eq[1 − e^(-(k_f + k_b)t)], so k_eff = k_f + k_b = 3.3 × 10⁻³ s⁻¹. Time for x = x_eq/2 is t₁/₂ = 0.693 / (3.3 × 10⁻³) = 210 s.',
    conceptGapCleared:
      'A reversible first-order reaction relaxes to equilibrium FASTER than either the forward or reverse reaction alone because k_eff = k_f + k_b!',
    learnSomethingNew:
      'Notice how clean 0.693 / 3.3 = 0.21 is: 693 = 33 × 21! That confirms 210 s is the intended exact JEE calculation.',
    jeeTrap:
      'Using t₁/₂ = 0.693 / k_f = 2310 s (Option A) completely ignores the faster reverse reaction k_b.',
  },
  {
    id: 'phys-kin-02',
    subject: 'physical',
    chapterId: 'phys-kinetics',
    chapterTitle: 'Chemical Kinetics & Rate Laws',
    classLevel: 'Class 12',
    subtopic: 'Temperature-Dependent Pre-Exponential Factor & E_a',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Concept Gap', 'Multi-Concept'],
    sourceRef: 'Lakshya XII · Ch 2 (Q6)',
    prompt:
      'According to collision theory, k = pZ e^(−E_a / RT). If for a particular reaction both the steric factor p and collision frequency Z are proportional to T^(1/2), what is the apparent (Arrhenius) activation energy E′_a defined by d(ln k)/dT = E′_a / (RT²)?',
    options: ['E_a + RT', 'E_a + ½RT', 'E_a − RT', 'E_a'],
    correctIndices: [0],
    formulaOrRule:
      'For k = C · T^m · e^(−E_a/RT), differentiating ln k = ln C + m ln T − E_a/(RT) gives E′_a = RT² d(ln k)/dT = E_a + mRT.',
    explanation:
      'Since p ∝ T^(1/2) and Z ∝ T^(1/2), their product pZ ∝ T¹ (so m = 1). Thus ln k = const + ln T − E_a/(RT). Differentiating w.r.t. T: d(ln k)/dT = 1/T + E_a/(RT²) = (E_a + RT)/(RT²). Comparing with E′_a / (RT²) yields E′_a = E_a + RT.',
    conceptGapCleared:
      'Whenever A ∝ T^m, the experimental Arrhenius slope yields E′_a = E_a + mRT (for hard-sphere collision theory where p = const and Z ∝ √T, m = ½ so E′_a = E_a + ½RT).',
    learnSomethingNew:
      'In Transition State (Eyring) Theory, k ∝ T · e^(−ΔH‡/RT) has m = 1, giving the famous relation E_a = ΔH‡ + RT for unimolecular reactions!',
    jeeTrap:
      'Remembering the standard collision-theory m = ½ (Option B) without reading that BOTH p and Z scale as T^(1/2) here!',
  },
  {
    id: 'phys-kin-03',
    subject: 'physical',
    chapterId: 'phys-kinetics',
    chapterTitle: 'Chemical Kinetics & Rate Laws',
    classLevel: 'Class 12',
    subtopic: 'Parallel First-Order Reactions Stoichiometry',
    type: 'multiple',
    level: 'JEE Adv',
    tags: ['Multi-Concept', 'Calculation'],
    sourceRef: 'Lakshya XII · Ch 2 (Q14)',
    prompt:
      'A substance A decomposes simultaneously via two parallel first-order pathways:\n  (1) A → 2B  (rate constant k₁)\n  (2) A → C   (rate constant k₂)\nGiven k₁ : k₂ = 2 : 1 and starting with pure A at concentration [A]₀, which statements are CORRECT at the instant when [A] has dropped to [A]₀ / 4?',
    options: [
      'Overall effective rate constant for disappearance of A is k_eff = k₁ + k₂',
      'Concentration of C formed is [A]₀ / 4',
      'Molar ratio of products formed is [B] / [C] = 4 : 1',
      'Elapsed time equals 2 × t₁/₂(overall)',
    ],
    correctIndices: [0, 1, 2, 3],
    formulaOrRule:
      'k_eff = k₁ + k₂; fraction of A going to path 2 is k₂/(k₁ + k₂) = 1/3; include stoichiometric coefficient 2 when computing [B]!',
    explanation:
      'Disappearance of A obeys −d[A]/dt = (k₁ + k₂)[A] ⇒ k_eff = k₁ + k₂ (A correct). Reaching [A]₀/4 takes two overall half-lives (D correct). Amount of A consumed = 3[A]₀/4. Fraction going to C is k₂/(k₁+k₂) = 1/3 ⇒ [C] = (1/3)(3[A]₀/4) = [A]₀/4 (B correct). Amount of A going to path 1 is (2/3)(3[A]₀/4) = [A]₀/2, producing 2 × ([A]₀/2) = [A]₀ of B! Hence [B]/[C] = [A]₀ / ([A]₀/4) = 4 : 1 (C correct).',
    conceptGapCleared:
      'In parallel reactions with stoichiometry A → nB and A → mC, the product ratio is [B]/[C] = (n k₁) / (m k₂) — NEVER forget the stoichiometric coefficients n and m!',
    learnSomethingNew:
      'The ratio [B]/[C] = 2k₁/k₂ = 4 remains strictly CONSTANT at every instant of time t > 0 (kinetic control)!',
    jeeTrap:
      'Assuming [B]/[C] = k₁/k₂ = 2 : 1 forgets the coefficient "2" in A → 2B.',
  },
  {
    id: 'phys-kin-04',
    subject: 'physical',
    chapterId: 'phys-kinetics',
    chapterTitle: 'Chemical Kinetics & Rate Laws',
    classLevel: 'Class 12',
    subtopic: 'Consecutive First-Order Reaction t_max',
    type: 'numerical',
    level: 'JEE Mains',
    tags: ['Calculation', 'Concept Gap'],
    sourceRef: 'Lakshya XII · Ch 2 (Q42)',
    prompt:
      'In the consecutive first-order reaction A → B → C with k₁ = 0.20 s⁻¹ and k₂ = 0.10 s⁻¹, starting from pure A, calculate the time t_max (in seconds, to 2 decimal places) at which the concentration of intermediate B reaches its maximum (ln 2 = 0.693).',
    numericalAnswer: 6.93,
    numericalTolerance: 0.05,
    numericalUnit: 's',
    formulaOrRule:
      't_max = [ln(k₁ / k₂)] / (k₁ − k₂) — independent of initial concentration [A]₀!',
    explanation:
      'Setting d[B]/dt = k₁[A] − k₂[B] = 0 gives t_max = ln(k₁/k₂) / (k₁ − k₂) = ln(0.20 / 0.10) / (0.20 − 0.10) = ln(2) / 0.10 = 0.693 / 0.10 = 6.93 s.',
    conceptGapCleared:
      'Notice the symmetry: t_max is positive whether k₁ > k₂ or k₁ < k₂ because both ln(k₁/k₂) and (k₁ − k₂) flip sign together!',
    learnSomethingNew:
      'At t = t_max, the maximum concentration of B obeys the elegant formula [B]_max / [A]₀ = (k₂ / k₁)^(k₂ / (k₁ − k₂)) — here (1/2)^1 = 0.50 (50% of [A]₀)!',
    jeeTrap:
      'Using log₁₀(2) = 0.301 instead of natural log ln(2) = 0.693 gives 3.01 s.',
  },
  {
    id: 'phys-kin-05',
    subject: 'physical',
    chapterId: 'phys-kinetics',
    chapterTitle: 'Chemical Kinetics & Rate Laws',
    classLevel: 'Class 12',
    subtopic: 'Second-Order Kinetics Time Ratio',
    type: 'numerical',
    level: 'JEE Mains',
    tags: ['Trick', 'Calculation'],
    sourceRef: 'Lakshya XII · Ch 2 (Q48)',
    prompt:
      'For a second-order reaction A → B (rate = k[A]²), the concentration of A falls to 1/3 of its initial value in time t. If the time required for [A] to fall from its initial value to 1/9 of its initial value is n·t, find the integer value of n.',
    numericalAnswer: 4,
    numericalTolerance: 0,
    numericalUnit: 'n',
    formulaOrRule:
      'Integrated 2nd-order law: 1/[A] − 1/[A]₀ = kt ⇒ t_(1/m) = (m − 1) / (k[A]₀).',
    explanation:
      'For [A] = [A]₀ / 3: kt = 3/[A]₀ − 1/[A]₀ = 2/[A]₀. For [A] = [A]₀ / 9: kt′ = 9/[A]₀ − 1/[A]₀ = 8/[A]₀. Dividing the two: t′ / t = 8 / 2 = 4 ⇒ n = 4.',
    conceptGapCleared:
      'Unlike 1st-order kinetics (where 1/3 → 1/9 takes exactly 2t), 2nd-order half-lives DOUBLE every step, so 1/3 → 1/9 takes 4t!',
    learnSomethingNew:
      'General nth-order shortcut: t_1/2 ∝ [A]₀^(1−n). So 0th order gets faster as reactant drops, 1st order is constant, and 2nd order slows down dramatically!',
    jeeTrap:
      'Applying 1st-order exponent intuition ((1/3)² = 1/9 ⇒ 2t) yields n = 2 instead of 4.',
  },

  // =========================================================================
  // CH 8: ELECTROCHEMISTRY & CONDUCTANCE (Lakshya Class XII · Ch 3)
  // =========================================================================
  {
    id: 'phys-elec-01',
    subject: 'physical',
    chapterId: 'phys-electrochem',
    chapterTitle: 'Electrochemistry & Conductance',
    classLevel: 'Class 12',
    subtopic: 'Selective Cathodic Deposition in Aqueous Electrolysis',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Exception', 'NCERT Trap'],
    sourceRef: 'Lakshya XII · Ch 3 (Q1)',
    prompt:
      'An aqueous solution containing 1 M each of AgNO₃, Hg₂(NO₃)₂, Cu(NO₃)₂, and Mg(NO₃)₂ is electrolyzed using inert platinum electrodes with gradually increasing voltage. Given E° values: Ag⁺/Ag = +0.80 V, Hg₂²⁺/Hg = +0.79 V, Cu²⁺/Cu = +0.34 V, Mg²⁺/Mg = −2.37 V. What is the exact sequence of metals deposited at the cathode?',
    options: [
      'Ag, Hg, Cu, Mg',
      'Mg, Cu, Hg, Ag',
      'Ag, Hg, Cu (Mg is not deposited)',
      'Cu, Hg, Ag (Mg is not deposited)',
    ],
    correctIndices: [2],
    formulaOrRule:
      'Cations with higher E°_red reduce FIRST at the cathode; any metal with E°_red far below H₂O reduction (−0.83 V at pH 7) cannot deposit from aqueous solution.',
    explanation:
      'Metals deposit in decreasing order of standard reduction potential: Ag (+0.80 V) first, then Hg (+0.79 V), then Cu (+0.34 V). However, Mg²⁺ has E° = −2.37 V, much lower than water reduction (2H₂O + 2e⁻ → H₂ + 2OH⁻, E = −0.41 V at pH 7). Thus H₂ gas evolves at the cathode instead of Mg deposition!',
    conceptGapCleared:
      'Active s-block and Al metals (Na, K, Mg, Ca, Al) can NEVER be electroplated from aqueous solution — they require molten salts!',
    learnSomethingNew:
      'This exact NCERT exercise question (Class 12 Electrochemistry) is one of the highest-frequency JEE Mains traps because Option (A) looks deceptively complete.',
    jeeTrap:
      'Picking Option (A) "Ag, Hg, Cu, Mg" ignores competing water reduction in aqueous solution!',
  },
  {
    id: 'phys-elec-02',
    subject: 'physical',
    chapterId: 'phys-electrochem',
    chapterTitle: 'Electrochemistry & Conductance',
    classLevel: 'Class 12',
    subtopic: 'Thermodynamic Efficiency of a Fuel Cell',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Calculation', 'Concept Gap'],
    sourceRef: 'Lakshya XII · Ch 3 (Q2)',
    prompt:
      'A methanol fuel cell operates via CH₃OH(l) + 3/2 O₂(g) → CO₂(g) + 2H₂O(l) with ΔH°_rxn = −726.0 kJ mol⁻¹. Given ΔG°_f values (kJ mol⁻¹): CO₂(g) = −394.4, H₂O(l) = −237.2, CH₃OH(l) = −166.2. Calculate the maximum thermodynamic efficiency of this fuel cell.',
    options: ['82%', '89%', '93%', '97%'],
    correctIndices: [3],
    formulaOrRule:
      'η_max = (ΔG°_rxn / ΔH°_rxn) × 100%, where ΔG°_rxn = ΣΔG°_f(products) − ΣΔG°_f(reactants).',
    explanation:
      'First compute ΔG°_rxn = [−394.4 + 2(−237.2)] − [−166.2 + 0] = (−394.4 − 474.4) + 166.2 = −868.8 + 166.2 = −702.6 kJ mol⁻¹. Therefore thermodynamic efficiency η = (−702.6 / −726.0) × 100% = 96.78% ≈ 97%.',
    conceptGapCleared:
      'Remember ΔG°_f(O₂, g) = 0 for a reference-state element, and NEVER forget the stoichiometric factor of 2 on H₂O(l)!',
    learnSomethingNew:
      'Unlike Carnot heat engines limited by (1 − T_c/T_h) ≈ 40%, electrochemical fuel cells convert chemical energy directly to electrical work, reaching >90% theoretical efficiency!',
    jeeTrap:
      'Forgetting the negative sign in −(−166.2) for CH₃OH gives ΔG° = −1035 kJ/mol (>100% efficiency, physically impossible for ΔS < 0).',
  },
  {
    id: 'phys-elec-03',
    subject: 'physical',
    chapterId: 'phys-electrochem',
    chapterTitle: 'Electrochemistry & Conductance',
    classLevel: 'Class 12',
    subtopic: 'Gibbs–Helmholtz Electrochemistry (∂E°/∂T)',
    type: 'multiple',
    level: 'JEE Adv',
    tags: ['Multi-Concept', 'Calculation'],
    sourceRef: 'Lakshya XII · Ch 3 (Q17)',
    prompt:
      'A reversible galvanic cell involving n = 2 electrons has E° = 1.050 V at 300 K and E° = 1.035 V at 320 K (assume constant temperature coefficient over this range; F = 96500 C mol⁻¹). Which of the following statements at 300 K are CORRECT?',
    options: [
      'Temperature coefficient (∂E°/∂T)_P = −7.5 × 10⁻⁴ V K⁻¹',
      'Standard entropy change ΔS° ≈ −144.75 J mol⁻¹ K⁻¹',
      'Standard Gibbs energy change ΔG° = −202.65 kJ mol⁻¹',
      'Standard enthalpy change ΔH° ≈ −246.08 kJ mol⁻¹ (exothermic)',
    ],
    correctIndices: [0, 1, 2, 3],
    formulaOrRule:
      'ΔG° = −nFE°; ΔS° = nF(∂E°/∂T)_P; ΔH° = ΔG° + TΔS° = −nF[E° − T(∂E°/∂T)_P].',
    explanation:
      '(∂E°/∂T)_P = (1.035 − 1.050) / (320 − 300) = −0.015 / 20 = −7.5 × 10⁻⁴ V K⁻¹ (A correct). ΔS° = 2 × 96500 × (−7.5 × 10⁻⁴) = −144.75 J mol⁻¹ K⁻¹ (B correct). ΔG° = −2 × 96500 × 1.050 = −202,650 J = −202.65 kJ mol⁻¹ (C correct). ΔH° = −202.65 + 300(−0.14475) = −202.65 − 43.425 = −246.08 kJ mol⁻¹ (D correct).',
    conceptGapCleared:
      'Watch unit consistency between J and kJ when computing ΔH° = ΔG° + TΔS°: ΔS° is in J/(mol·K), so divide TΔS° by 1000 before adding to ΔG° in kJ/mol!',
    learnSomethingNew:
      'If a cell’s EMF INCREASES with temperature (∂E°/∂T > 0), ΔS° > 0, meaning the cell actually ABSORBS heat from the surroundings while delivering electrical work!',
    jeeTrap:
      'Getting the sign of ΔS° backwards (forgetting that ΔS = −(∂ΔG/∂T) = +nF ∂E/∂T).',
  },
  {
    id: 'phys-elec-04',
    subject: 'physical',
    chapterId: 'phys-electrochem',
    chapterTitle: 'Electrochemistry & Conductance',
    classLevel: 'Class 12',
    subtopic: 'Nernst Equilibrium Constant of Biological Redox',
    type: 'numerical',
    level: 'JEE Mains',
    tags: ['Calculation', 'Concept Gap'],
    sourceRef: 'Lakshya XII · Ch 3 (Q30)',
    prompt:
      'In the mitochondrial electron-transport chain, cytochrome b (E° = +0.08 V) reduces cytochrome c₁ (E° = +0.20 V) via a 1-electron transfer:\n  Cyt b(Fe²⁺) + Cyt c₁(Fe³⁺) ⇌ Cyt b(Fe³⁺) + Cyt c₁(Fe²⁺)\nTaking 2.303 RT / F = 0.06 V at 298 K, calculate the equilibrium constant K_eq of this reaction.',
    numericalAnswer: 100,
    numericalTolerance: 0.5,
    numericalUnit: 'K_eq',
    formulaOrRule:
      'E°_cell = E°_cathode − E°_anode = (0.06 / n) log₁₀ K_eq.',
    explanation:
      'Cyt c₁ is reduced (cathode, E° = +0.20 V) and Cyt b is oxidized (anode, E° = +0.08 V), so E°_cell = 0.20 − 0.08 = +0.12 V. With n = 1: log₁₀ K_eq = (n E°_cell) / 0.06 = (1 × 0.12) / 0.06 = 2.0 ⇒ K_eq = 10² = 100.',
    conceptGapCleared:
      'Always check the number of electrons transferred (n = 1 here, Fe²⁺/Fe³⁺) before plugging into log K = nE°/0.06!',
    learnSomethingNew:
      'Every +0.06 V increase in E°_cell for a 1e⁻ reaction multiplies K_eq by 10×; for a 2e⁻ reaction, +0.06 V multiplies K_eq by 100×!',
    jeeTrap:
      'Assuming n = 2 (the default in Daniell-cell practice) yields K_eq = 10⁴ instead of 100.',
  },
  {
    id: 'phys-elec-05',
    subject: 'physical',
    chapterId: 'phys-electrochem',
    chapterTitle: 'Electrochemistry & Conductance',
    classLevel: 'Class 12',
    subtopic: 'Kohlrausch Law & Solubility from Conductance',
    type: 'numerical',
    level: 'JEE Adv',
    tags: ['Calculation', 'Multi-Concept'],
    sourceRef: 'Lakshya XII · Ch 3 (Q31–32)',
    prompt:
      'A conductivity cell filled with 0.10 M KCl (κ = 1.29 S m⁻¹) has resistance 100 Ω. When filled with 0.020 M KCl at the same temperature, the resistance is 520 Ω. Calculate the molar conductivity Λ_m of 0.020 M KCl in units of S cm² mol⁻¹ (round to the nearest integer).',
    numericalAnswer: 124,
    numericalTolerance: 1,
    numericalUnit: 'S cm² mol⁻¹',
    formulaOrRule:
      'Cell constant G* = κ · R; κ₂ = G* / R₂; Λ_m (S m² mol⁻¹) = κ / (1000 M), and 1 S m² mol⁻¹ = 10⁴ S cm² mol⁻¹.',
    explanation:
      'Cell constant G* = 1.29 S m⁻¹ × 100 Ω = 129 m⁻¹ (= 1.29 cm⁻¹). For 0.020 M KCl: κ₂ = 129 / 520 = 0.2481 S m⁻¹ (= 2.481 × 10⁻³ S cm⁻¹). Molar conductivity Λ_m = (1000 × κ₂ in S cm⁻¹) / M = (1000 × 2.481 × 10⁻³) / 0.020 = 2.481 / 0.020 = 124.04 ≈ 124 S cm² mol⁻¹.',
    conceptGapCleared:
      'Master the single unit bridge: 1 S m⁻¹ = 10⁻² S cm⁻¹, and 1 S m² mol⁻¹ = 10⁴ S cm² mol⁻¹. Converting κ to S cm⁻¹ first prevents 10× / 1000× slip-ups!',
    learnSomethingNew:
      'This exact NCERT worked example (Class 12 Example 3.4) appears repeatedly in JEE Mains/Adv with different target units (S m² mol⁻¹ = 0.0124 vs S cm² mol⁻¹ = 124).',
    jeeTrap:
      'Mixing κ in S m⁻¹ directly into Λ_m = 1000κ/M (which expects S cm⁻¹) makes the answer 100× too large!',
  },

  // =========================================================================
  // CH 9: THE SOLID STATE & CRYSTAL LATTICES (Lakshya Class XII · Ch 16)
  // =========================================================================
  {
    id: 'phys-solid-01',
    subject: 'physical',
    chapterId: 'phys-solid-state',
    chapterTitle: 'The Solid State & Crystal Lattices',
    classLevel: 'Class 12',
    subtopic: 'Unit-Cell Stoichiometry of Alloys',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Calculation', 'NCERT Trap'],
    sourceRef: 'Lakshya XII · Ch 16 (Q3)',
    prompt:
      'In a ternary alloy crystal, copper (Cu) atoms form a cubic close-packed (ccp/fcc) lattice, silver (Ag) atoms occupy all edge centres, and gold (Au) atoms sit at the body centre. What is the empirical formula of the alloy?',
    options: ['Cu₄Ag₂Au', 'Cu₄Ag₄Au', 'Cu₄Ag₃Au', 'Cu₃Ag₄Au'],
    correctIndices: [2],
    formulaOrRule:
      'FCC contribution: 8 corners(1/8) + 6 faces(1/2) = 4; 12 edge centres(1/4) = 3; 1 body centre(1) = 1.',
    explanation:
      'Number of Cu atoms per unit cell (ccp) = 8(1/8) + 6(1/2) = 4. Number of Ag atoms at 12 edge centres = 12 × (1/4) = 3. Number of Au atoms at body centre = 1 × 1 = 1. Hence the formula is Cu₄Ag₃Au.',
    conceptGapCleared:
      'Notice that the 12 edge centres + 1 body centre together constitute the 4 octahedral voids of an fcc unit cell (3 + 1 = 4)!',
    learnSomethingNew:
      'Every fcc cell has 4 octahedral voids (1 body centre + 12 edges × 1/4) and 8 tetrahedral voids (2 on each of the 4 body diagonals, fully inside the cell).',
    jeeTrap:
      'Using 1/2 instead of 1/4 for edge centres gives Cu₄Ag₆Au.',
  },
  {
    id: 'phys-solid-02',
    subject: 'physical',
    chapterId: 'phys-solid-state',
    chapterTitle: 'The Solid State & Crystal Lattices',
    classLevel: 'Class 12',
    subtopic: 'Metal-Deficiency Defect Oxidation State Fraction',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Calculation', 'Trick'],
    sourceRef: 'Lakshya XII · Ch 16 (Q8)',
    prompt:
      'Non-stoichiometric copper sulphide has the formula Cu₁.₈S and contains copper strictly as Cu⁺ and Cu²⁺ ions alongside S²⁻ ions. What is the mole percentage of total copper present as Cu²⁺?',
    options: ['8.89%', '11.11%', '20.00%', '88.89%'],
    correctIndices: [1],
    formulaOrRule:
      'Charge neutrality: 2x + 1(1.8 − x) = 2 ⇒ x = 0.2 mol Cu²⁺ out of 1.8 mol total Cu.',
    explanation:
      'Let there be x moles of Cu²⁺ and (1.8 − x) moles of Cu⁺ per mole of S²⁻. Balancing positive and negative charges: 2x + (1.8 − x) = 2 ⇒ x = 0.2. Percentage of Cu present as Cu²⁺ = (0.2 / 1.8) × 100 = (1/9) × 100 = 11.11%.',
    conceptGapCleared:
      'Always divide x by the TOTAL moles of the metal (1.8, NOT 1.0!) to get the percentage of Cu in the +2 state.',
    learnSomethingNew:
      'Shortcut for M_(1−δ)O or Cu_(2−δ)S: each missing Cu⁺ creates one Cu²⁺ to preserve neutrality, so n(Cu²⁺) = δ = 2 − 1.8 = 0.2 immediately!',
    jeeTrap:
      'Dividing 0.2 by 1.0 gives 20% (Option C), a classic JEE Mains distractor!',
  },
  {
    id: 'phys-solid-03',
    subject: 'physical',
    chapterId: 'phys-solid-state',
    chapterTitle: 'The Solid State & Crystal Lattices',
    classLevel: 'Class 12',
    subtopic: 'Void Distances in FCC Lattice',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Concept Gap', 'Trick'],
    sourceRef: 'Lakshya XII · Ch 16 (Q12)',
    prompt:
      'For a face-centred cubic (FCC) lattice of edge length a, which of the following distance statements is INCORRECT?',
    options: [
      'Shortest distance between two lattice atoms is a / √2',
      'Shortest distance between an octahedral void and a nearest tetrahedral void is √3 a / 4',
      'Shortest distance between two nearest tetrahedral voids is √3 a / 2',
      'Shortest distance between two nearest octahedral voids is a / √2',
    ],
    correctIndices: [2],
    formulaOrRule:
      'Tetrahedral voids sit at (1/4, 1/4, 1/4) and (3/4, 1/4, 1/4) — they form an internal simple cubic grid of edge a/2!',
    explanation:
      'In an FCC cell, the 8 tetrahedral voids sit at the centres of the 8 mini-cubes of edge a/2: coordinates (±1/4, ±1/4, ±1/4) relative to the cell centre. Thus two ADJACENT tetrahedral voids (e.g. (1/4, 1/4, 1/4) and (3/4, 1/4, 1/4)) are separated by a/2 (NOT √3 a/2, which is the distance along the body diagonal between TWO OPPOSITE tetrahedral voids!). Options A, B, and D are all exact.',
    conceptGapCleared:
      'Every pair of adjacent T-voids in FCC is separated by a/2 (along an axis), whereas opposite T-voids on the SAME body diagonal are √3 a/2 apart!',
    learnSomethingNew:
      'The 8 T-voids inside an FCC cell form a perfect miniature cube of side a/2, while the 4 O-voids form an identical FCC lattice shifted by (a/2, 0, 0)!',
    jeeTrap:
      'Thinking two T-voids on the same body diagonal (√3a/2 apart) are the nearest pair!',
  },
  {
    id: 'phys-solid-04',
    subject: 'physical',
    chapterId: 'phys-solid-state',
    chapterTitle: 'The Solid State & Crystal Lattices',
    classLevel: 'Class 12',
    subtopic: 'Antifluorite Structure (Na₂O / X₂Y)',
    type: 'multiple',
    level: 'JEE Adv',
    tags: ['Multi-Concept', 'Concept Gap'],
    sourceRef: 'Lakshya XII · Ch 16 (Q23)',
    prompt:
      'An ionic crystal X₂Y adopts the antifluorite structure (edge length a), where Y²⁻ ions form an FCC lattice and X⁺ ions occupy all tetrahedral voids. Which of the following statements are CORRECT?',
    options: [
      'Minimum distance between two X⁺ ions is a / 2',
      'Coordination number of X⁺ is 8 and that of Y²⁻ is 4',
      'If X⁺ ions are removed from alternate tetrahedral voids, the coordination ratio changes from 4 : 8 to 4 : 4 (zinc blende geometry)',
      'Each unit cell contains 4 X⁺ ions and 8 Y²⁻ ions',
    ],
    correctIndices: [0, 2],
    formulaOrRule:
      'Antifluorite X₂Y: 4 Y²⁻ (FCC, CN = 8) + 8 X⁺ (all 8 T-voids, CN = 4). Removing half the X⁺ (alternate T-voids) leaves XY with 4 : 4 CN!',
    explanation:
      'In antifluorite X₂Y (like Na₂O), Y²⁻ forms FCC (4 per cell, CN = 8) and X⁺ occupies all 8 T-voids (8 per cell, CN = 4), so B and D have the numbers swapped! Because X⁺ occupies all 8 T-voids (mini-cube of edge a/2), the shortest X⁺–X⁺ distance is a/2 (A correct). Removing X⁺ from alternate T-voids leaves 4 X⁺ in half the T-voids — exact ZnS (zinc blende) lattice with 4 : 4 coordination (C correct).',
    conceptGapCleared:
      'Remember the quick stoichiometry–CN law: for A_p B_q, p × CN(A) = q × CN(B). For X₂Y: 2 × CN(X⁺) = 1 × CN(Y²⁻) ⇒ CN(X⁺) = 4, CN(Y²⁻) = 8!',
    learnSomethingNew:
      'Fluorite (CaF₂: 8:4) and Antifluorite (Na₂O: 4:8) are exact cation–anion inversions of each other.',
    jeeTrap:
      'Assigning fluorite’s 8:4 coordination to antifluorite X₂Y (Option B).',
  },
  {
    id: 'phys-solid-05',
    subject: 'physical',
    chapterId: 'phys-solid-state',
    chapterTitle: 'The Solid State & Crystal Lattices',
    classLevel: 'Class 12',
    subtopic: 'FCC Nearest-Neighbour Distance in Fullerene C₆₀',
    type: 'numerical',
    level: 'JEE Mains',
    tags: ['Calculation', 'Concept Gap'],
    sourceRef: 'Lakshya XII · Ch 16 (Q41)',
    prompt:
      'Buckminsterfullerene (C₆₀) crystallizes in a face-centred cubic (FCC) lattice with unit-cell edge length a = 14.14 Å. What is the smallest centre-to-centre distance (in Å) between two neighbouring C₆₀ molecules (take √2 = 1.414)?',
    numericalAnswer: 10,
    numericalTolerance: 0.05,
    numericalUnit: 'Å',
    formulaOrRule:
      'In FCC, nearest neighbours touch along the face diagonal: d_min = 2r = a / √2.',
    explanation:
      'In an FCC lattice, the closest spheres lie between a corner and an adjacent face centre, at distance d = (√2 a)/2 = a / √2 = 14.14 / 1.414 = 10 Å.',
    conceptGapCleared:
      'Do not confuse radius r = a/(2√2) = 5 Å with centre-to-centre distance 2r = a/√2 = 10 Å!',
    learnSomethingNew:
      'Because C₆₀ buckyballs have diameter ~10 Å, their interstitial octahedral voids (~4.1 Å) are large enough to host K⁺/Cs⁺ ions — forming superconducting K₃C₆₀!',
    jeeTrap:
      'Dividing by 2√2 instead of √2 gives the radius (5 Å) rather than the centre-to-centre distance (10 Å).',
  },

  // =========================================================================
  // CH 10: SURFACE CHEMISTRY & COLLOIDS (Lakshya Class XII · Ch 17)
  // =========================================================================
  {
    id: 'phys-surf-01',
    subject: 'physical',
    chapterId: 'phys-surface',
    chapterTitle: 'Surface Chemistry & Colloids',
    classLevel: 'Class 12',
    subtopic: 'Freundlich Adsorption Isotherm Slope',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Calculation', 'Concept Gap'],
    sourceRef: 'Lakshya XII · Ch 17 (Q10)',
    prompt:
      'In a Freundlich adsorption experiment, a straight-line plot of log₁₀(x/m) on the y-axis against log₁₀(p) on the x-axis passes through (0, 0) and (4, 2). How does the extent of adsorption (x/m) depend on pressure p?',
    options: ['x/m ∝ p²', 'x/m ∝ p⁴', 'x/m ∝ p^(1/2)', 'x/m ∝ p^(1/4)'],
    correctIndices: [2],
    formulaOrRule:
      'log(x/m) = log k + (1/n) log p ⇒ slope = 1/n, so x/m = k · p^(slope).',
    explanation:
      'Slope of log(x/m) vs log(p) is Δy / Δx = (2 − 0) / (4 − 0) = 1/2. Since 1/n = 1/2, the Freundlich isotherm is x/m = k · p^(1/2) ⇒ x/m ∝ p^(1/2).',
    conceptGapCleared:
      'Always keep 1/n in the range 0 ≤ 1/n ≤ 1: at low P, 1/n → 1 (linear); at moderate P, 0 < 1/n < 1; at saturation (high P), 1/n → 0.',
    learnSomethingNew:
      'Freundlich’s empirical law fails at very high pressure because it predicts x/m → ∞ instead of monolayer saturation (which Langmuir’s isotherm captures!).',
    jeeTrap:
      'Taking slope = n instead of 1/n flips 1/2 into p² (Option A).',
  },
  {
    id: 'phys-surf-02',
    subject: 'physical',
    chapterId: 'phys-surface',
    chapterTitle: 'Surface Chemistry & Colloids',
    classLevel: 'Class 12',
    subtopic: 'Freundlich Intercept & Extent of Adsorption',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Calculation', 'Trick'],
    sourceRef: 'Lakshya XII · Ch 17 (Q12)',
    prompt:
      'For the Freundlich adsorption isotherm of a gas on charcoal, the linear plot of log₁₀(x/m) versus log₁₀(P) makes an angle of 45° with the positive log₁₀(P)-axis and has a y-intercept of 0.6020. What is the value of (x/m) at P = 1 atm (log₁₀ 2 = 0.3010)?',
    options: ['2', '4', '8', '0.602'],
    correctIndices: [1],
    formulaOrRule:
      'y-intercept = log₁₀(k) ⇒ k = 10^(0.6020) = 4; slope = tan 45° = 1 ⇒ x/m = k · P¹.',
    explanation:
      'From log₁₀ k = 0.6020 = 2 × 0.3010 = log₁₀(4), we obtain k = 4. The slope is 1/n = tan 45° = 1. At P = 1 atm, x/m = 4 × (1)¹ = 4.',
    conceptGapCleared:
      'Remember that at P = 1 atm, log₁₀(P) = 0, so x/m equals k directly (independent of the slope 1/n)!',
    learnSomethingNew:
      'Quick log table for JEE Surface Chem & Kinetics: log 2 = 0.301, log 3 = 0.477, log 4 = 0.602, log 5 = 0.699.',
    jeeTrap:
      'Leaving the answer as log k = 0.602 (Option D) instead of taking the antilog 10^(0.602) = 4.',
  },
  {
    id: 'phys-surf-03',
    subject: 'physical',
    chapterId: 'phys-surface',
    chapterTitle: 'Surface Chemistry & Colloids',
    classLevel: 'Class 12',
    subtopic: 'Catalyst vs Promoter vs Catalytic Poison Logic',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Trick', 'Concept Gap'],
    sourceRef: 'Lakshya XII · Ch 17 (Q15)',
    prompt:
      'A reaction R → P is studied under seven conditions at identical temperature and reactant concentration: uncatalyzed (r₁), with A (r₂), with B (r₃), with C (r₄), with D (r₅), with A + C (r₆), and with A + D (r₇). The observed rate order is:\n  r₃ < r₁ = r₄ = r₅ < r₇ < r₂ < r₆\nWhich of the following statements is FALSE?',
    options: [
      'B acts as an inhibitor (negative catalyst) for R → P',
      'C acts as a promoter for catalyst A',
      'D acts as a catalytic poison (inhibitor) for catalyst A',
      'A acts as a promoter for catalyst C',
    ],
    correctIndices: [3],
    formulaOrRule:
      'A substance is a catalyst only if it alters the rate ALONE (r > r₁). A promoter has no activity alone (r_C = r₁) yet boosts a catalyst (r_(A+C) > r_A).',
    explanation:
      'Since r₃ < r₁, B slows down the uncatalyzed reaction (inhibitor, A true). Alone, A speeds up the reaction (r₂ > r₁ ⇒ A is a catalyst), whereas C and D alone have zero effect (r₄ = r₅ = r₁ ⇒ neither C nor D is a catalyst!). Adding C to A boosts the rate further (r₆ > r₂ ⇒ C is a promoter for A, B true), while adding D to A reduces A’s activity (r₇ < r₂ ⇒ D is a poison for A, C true). Statement (D) is FALSE because C is NOT a catalyst!',
    conceptGapCleared:
      'A classic NCERT distinction: in Haber’s process, Fe is the catalyst while Mo is the promoter (Mo alone does NOT catalyze N₂ + 3H₂ → 2NH₃).',
    learnSomethingNew:
      'Similarly, in Rosenmund reduction (Pd/BaSO₄), BaSO₄ + S/quinoline acts as a catalytic poison (like D here) to stop reduction at the aldehyde stage!',
    jeeTrap:
      'Treating "promoter" as symmetric between A and C ignores that r₄ = r₁ proves C cannot catalyze the reaction by itself.',
  },
  {
    id: 'phys-surf-04',
    subject: 'physical',
    chapterId: 'phys-surface',
    chapterTitle: 'Surface Chemistry & Colloids',
    classLevel: 'Class 12',
    subtopic: 'Mutual Coagulation of Oppositely Charged Sols',
    type: 'multiple',
    level: 'JEE Mains',
    tags: ['NCERT Trap', 'Concept Gap'],
    sourceRef: 'Lakshya XII · Ch 17 (Q24)',
    prompt:
      'When an arsenious sulphide (As₂S₃) colloidal sol is mixed in appropriate proportion with a hydrated ferric oxide (Fe(OH)₃) colloidal sol, which of the following statements are CORRECT?',
    options: [
      'As₂S₃ sol is negatively charged while Fe(OH)₃ sol is positively charged',
      'Both sols neutralize each other’s charge and precipitate simultaneously (mutual coagulation)',
      'As₂S₃ sol is more effectively coagulated by PO₄³⁻ ions than by Al³⁺ ions',
      'The mixture forms a permanently stabilized lyophilic emulsion',
    ],
    correctIndices: [0, 1],
    formulaOrRule:
      'Sulphide sols (As₂S₃, CdS) are NEGATIVE; metal hydroxide sols (Fe(OH)₃, Al(OH)₃) are POSITIVE. Mixing oppositely charged sols causes mutual coagulation.',
    explanation:
      'As₂S₃ sol adsorbs S²⁻ ions and is negatively charged, whereas Fe(OH)₃ sol adsorbs Fe³⁺ ions and is positively charged (A correct). Mixing them neutralizes both double layers, causing both sols to precipitate together (mutual coagulation, B correct). By the Hardy–Schulze rule, negatively charged As₂S₃ is coagulated by CATIONS (Al³⁺ ≫ Na⁺), NOT anions like PO₄³⁻ (C wrong; D wrong).',
    conceptGapCleared:
      'Always identify the sol’s charge FIRST before applying the Hardy–Schulze rule: negative sols need high-valence CATIONS (Al³⁺), positive sols need high-valence ANIONS ([Fe(CN)₆]⁴⁻, PO₄³⁻)!',
    learnSomethingNew:
      'River deltas form by the exact same coagulation physics: negatively charged clay particles in river water coagulate on meeting seawater cations (Na⁺, Mg²⁺, Ca²⁺)!',
    jeeTrap:
      'Forgetting whether As₂S₃ is positive or negative and picking PO₄³⁻ in Option (C).',
  },
  {
    id: 'phys-surf-05',
    subject: 'physical',
    chapterId: 'phys-surface',
    chapterTitle: 'Surface Chemistry & Colloids',
    classLevel: 'Class 12',
    subtopic: 'Osmotic Pressure & Atomicity of Sulphur Sol',
    type: 'numerical',
    level: 'JEE Adv',
    tags: ['Multi-Concept', 'Calculation'],
    sourceRef: 'Lakshya XII · Ch 17 (Q44)',
    prompt:
      'A solution prepared by dissolving 2.56 g of sulphur in 100 mL of CS₂ exhibits an osmotic pressure of 2.463 atm at 300 K (R = 0.0821 L atm mol⁻¹ K⁻¹, atomic mass of S = 32 g mol⁻¹). Determine the number of sulphur atoms present in one molecule of sulphur (x in S_x).',
    numericalAnswer: 8,
    numericalTolerance: 0,
    numericalUnit: 'S atoms',
    formulaOrRule:
      'π = (w / M · V_L) RT ⇒ M = (wRT) / (πV_L), then atomicity x = M / 32.',
    explanation:
      'Volume V = 0.100 L, so w / V = 25.6 g L⁻¹. Note RT = 0.0821 × 300 = 24.63 L atm mol⁻¹. Thus M = (25.6 × 24.63) / 2.463 = 25.6 × 10 = 256 g mol⁻¹. Dividing by the atomic mass of sulphur (32): x = 256 / 32 = 8 (rhombic/crown S₈ rings!).',
    conceptGapCleared:
      'Osmotic pressure is the preferred colligative method for macromolecules and multimolecular colloids (like S₈ or proteins) because π is measurable at room temperature with no thermal denaturation.',
    learnSomethingNew:
      'Look at the clean JEE cancellation: 0.0821 × 300 = 24.63, which is exactly 10 × 2.463!',
    jeeTrap:
      'Forgetting to convert 100 mL to 0.100 L makes M ten times smaller.',
  },

  // =========================================================================
  // CH 11: NUCLEAR CHEMISTRY & RADIOACTIVITY (Lakshya Class XII · Ch 20)
  // =========================================================================
  {
    id: 'phys-nuc-01',
    subject: 'physical',
    chapterId: 'phys-nuclear',
    chapterTitle: 'Nuclear Chemistry & Radioactivity',
    classLevel: 'Class 12',
    subtopic: 'Counting α and β⁻ Particles in Decay Chains',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Trick', 'Calculation'],
    sourceRef: 'Lakshya XII · Ch 20 (Q1)',
    prompt:
      'A radioactive nuclide ₐXᵇ (atomic number a, mass number b) decays via a sequence of α and β⁻ emissions to form ᶜYᵈ (atomic number c, mass number d). What is the exact number of β⁻ particles emitted?',
    options: [
      '(b − d) / 4',
      '(a − c) + (b − d) / 2',
      '(c − a) + (b − d) / 2',
      '(c − a) + (b − d) / 4',
    ],
    correctIndices: [2],
    formulaOrRule:
      'n_α = (b − d) / 4; charge balance a − 2n_α + n_β = c ⇒ n_β = (c − a) + 2n_α = (c − a) + (b − d)/2.',
    explanation:
      'Only α-particles (⁴₂He) change the mass number (by −4 each), so n_α = (b − d) / 4. Each α lowers Z by 2 while each β⁻ (⁰₋₁e) raises Z by 1: c = a − 2n_α + n_β ⇒ n_β = c − a + 2[(b − d)/4] = (c − a) + (b − d) / 2.',
    conceptGapCleared:
      'Check the sign carefully: β⁻ emission INCREASES atomic number Z by +1, so higher final Z (larger c) requires MORE β⁻ particles ⇒ +(c − a)!',
    learnSomethingNew:
      'Quick verification on ²³⁸₉₂U → ²⁰⁶₈₂Pb: n_α = 32/4 = 8, n_β = (82 − 92) + 32/2 = −10 + 16 = 6. Works every single time!',
    jeeTrap:
      'Writing (a − c) instead of (c − a) gives Option (B), which fails immediately for a pure β⁻ decay (b = d, c = a + 1).',
  },
  {
    id: 'phys-nuc-02',
    subject: 'physical',
    chapterId: 'phys-nuclear',
    chapterTitle: 'Nuclear Chemistry & Radioactivity',
    classLevel: 'Class 12',
    subtopic: 'Time for Equal Activities of Two Radioisotopes',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Calculation', 'Trick'],
    sourceRef: 'Lakshya XII · Ch 20 (Q8)',
    prompt:
      'Two radioactive samples A and B have initial activities 16 A₀ and A₀, and half-lives T and 2T, respectively. After what elapsed time will both samples have equal activities?',
    options: ['4T', '6T', '8T', '16T'],
    correctIndices: [2],
    formulaOrRule:
      'Activity A(t) = A_init · (1/2)^(t / t₁/₂). Equate powers of 2 directly without logarithms!',
    explanation:
      'Set A_A(t) = A_B(t): 16 A₀ · (1/2)^(t/T) = A₀ · (1/2)^(t / 2T). Dividing by A₀ and writing 16 = 2⁴: 2⁴ · 2^(−t/T) = 2^(−t/2T) ⇒ 4 − t/T = −t/(2T) ⇒ 4 = t/(2T) ⇒ t = 8T.',
    conceptGapCleared:
      'Whenever initial activities are clean powers of 2 (like 16 = 2⁴), equate exponents of 2 directly instead of converting to λ = ln(2)/T!',
    learnSomethingNew:
      'Sanity check at t = 8T: A undergoes 8 half-lives (16 A₀ / 256 = A₀ / 16) and B undergoes 4 half-lives (A₀ / 16). Exact match!',
    jeeTrap:
      'Setting t/T = 4 (forgetting that B is ALSO decaying during time t!) gives 4T (Option A).',
  },
  {
    id: 'phys-nuc-03',
    subject: 'physical',
    chapterId: 'phys-nuclear',
    chapterTitle: 'Nuclear Chemistry & Radioactivity',
    classLevel: 'Class 12',
    subtopic: 'Constant Nuclear Production & Secular Growth',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Multi-Concept', 'Concept Gap'],
    sourceRef: 'Lakshya XII · Ch 20 (Q17)',
    prompt:
      'A radioactive nuclide with decay constant λ is produced in a nuclear reactor at a constant rate R atoms per second, starting from zero nuclei at t = 0. At what time t will its decay rate (activity λN) become equal to R / 2?',
    options: ['ln(2) / λ', 'ln(2) / (2λ)', '1 / (2λ)', '2 ln(2) / λ'],
    correctIndices: [0],
    formulaOrRule:
      'dN/dt = R − λN ⇒ N(t) = (R / λ)(1 − e^(−λt)), so activity λN(t) = R(1 − e^(−λt)).',
    explanation:
      'Integrating dN / (R − λN) = dt from N = 0 at t = 0 gives λN(t) = R(1 − e^(−λt)). Setting λN(t) = R/2: 1 − e^(−λt) = 1/2 ⇒ e^(−λt) = 1/2 ⇒ t = ln(2) / λ (which is exactly ONE half-life of the nuclide!).',
    conceptGapCleared:
      'The activity climbs to 50% of its saturation maximum R in exactly ONE half-life, 75% in 2 half-lives, and 87.5% in 3 half-lives — the exact mirror image of exponential decay!',
    learnSomethingNew:
      'At secular steady state (t → ∞), production rate equals decay rate (λN_max = R), so the maximum number of nuclei attainable in the reactor is N_max = R / λ.',
    jeeTrap:
      'Thinking production rate R enters the time expression t — R cancels completely!',
  },
  {
    id: 'phys-nuc-04',
    subject: 'physical',
    chapterId: 'phys-nuclear',
    chapterTitle: 'Nuclear Chemistry & Radioactivity',
    classLevel: 'Class 12',
    subtopic: 'Thorium (4n) Series Decay & Isotones',
    type: 'multiple',
    level: 'JEE Adv',
    tags: ['Multi-Concept', 'Concept Gap'],
    sourceRef: 'Lakshya XII · Ch 20 (Q26)',
    prompt:
      'Consider the radioactive transformation of ²²⁸₈₈Ra into stable ²⁰⁸₈₂Pb. Which of the following statements are CORRECT?',
    options: [
      'A total of 5 α-particles are emitted',
      'A total of 4 β⁻-particles are emitted',
      'Each α-emission increases the neutron-to-proton (n/p) ratio of a heavy nucleus (where n/p > 1)',
      'The final nucleus ²⁰⁸₈₂Pb is an isotone of ²⁰⁹₈₃Bi',
    ],
    correctIndices: [0, 1, 2, 3],
    formulaOrRule:
      'n_α = (228 − 208)/4 = 5; n_β = (82 − 88) + 2(5) = 4; Isotones share the same neutron number N = A − Z.',
    explanation:
      'Mass loss ΔA = 228 − 208 = 20 ⇒ n_α = 20/4 = 5 (A correct). Charge balance: 88 − 2(5) + n_β = 82 ⇒ n_β = 4 (B correct). For heavy nuclei with n > p, removing 2 neutrons and 2 protons shifts (n − 2)/(p − 2) > n/p, INCREASING the n/p ratio (C correct). Neutrons in ²⁰⁸₈₂Pb = 208 − 82 = 126; neutrons in ²⁰⁹₈₃Bi = 209 − 83 = 126 ⇒ they are isotones (D correct).',
    conceptGapCleared:
      'A super common conceptual trap: α-emission INCREASES the n/p ratio (because subtracting 2 from both numerator and denominator of a fraction > 1 makes it BIGGER!), which is why α-decays are inevitably followed by β⁻-decays to bring n/p back down!',
    learnSomethingNew:
      'Both 82 protons and 126 neutrons are nuclear "magic numbers", making ²⁰⁸₈₂Pb doubly magic and extraordinarily stable!',
    jeeTrap:
      'Thinking α-emission lowers n/p (false for all heavy nuclei with n > p!).',
  },
  {
    id: 'phys-nuc-05',
    subject: 'physical',
    chapterId: 'phys-nuclear',
    chapterTitle: 'Nuclear Chemistry & Radioactivity',
    classLevel: 'Class 12',
    subtopic: 'Parallel Radioactive Decay Effective Half-Life',
    type: 'numerical',
    level: 'JEE Mains',
    tags: ['Calculation', 'Trick'],
    sourceRef: 'Lakshya XII · Ch 20 (Q40)',
    prompt:
      'A radioactive nuclide undergoes simultaneous parallel α-decay (partial half-life T₁ = 30 min) and β⁻-decay (partial half-life T₂ = 45 min). Calculate the effective half-life T_eff (in minutes) of the nuclide.',
    numericalAnswer: 18,
    numericalTolerance: 0,
    numericalUnit: 'min',
    formulaOrRule:
      'λ_eff = λ₁ + λ₂ ⇒ 1 / T_eff = 1 / T₁ + 1 / T₂ ⇒ T_eff = (T₁ T₂) / (T₁ + T₂).',
    explanation:
      'Decay constants add directly in parallel pathways: λ_eff = λ₁ + λ₂. Dividing by ln 2 gives 1/T_eff = 1/30 + 1/45 = (3 + 2)/90 = 5/90 = 1/18 ⇒ T_eff = 18 min.',
    conceptGapCleared:
      'Effective half-life adds like PARALLEL RESISTORS (always smaller than the shorter individual half-life, 18 < 30 min)!',
    learnSomethingNew:
      'Meanwhile, the branching fraction decaying via the faster α-channel is λ₁/(λ₁ + λ₂) = T₂/(T₁ + T₂) = 45/75 = 60%!',
    jeeTrap:
      'Taking the arithmetic average (30 + 45)/2 = 37.5 min instead of the harmonic combination T₁T₂/(T₁+T₂).',
  },
];
