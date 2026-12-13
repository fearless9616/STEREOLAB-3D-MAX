export interface PhysicalConstantItem {
  symbol: string;
  name: string;
  value: string;
  jeeShortcut: string;
}

export interface PhysicalFormulaCard {
  id: string;
  chapter: string;
  classLevel: 'Class 11' | 'Class 12';
  title: string;
  equation: string;
  variables: string;
  jeeTrap: string;
}

export const JEE_PHYSICAL_CONSTANTS: PhysicalConstantItem[] = [
  { symbol: 'R', name: 'Universal Gas Constant', value: '8.314 J·mol⁻¹·K⁻¹  |  0.0821 L·atm·mol⁻¹·K⁻¹', jeeShortcut: 'Use 2 cal·mol⁻¹·K⁻¹ or 25/3 J·mol⁻¹·K⁻¹ for fast mental math' },
  { symbol: 'F', name: 'Faraday Constant', value: '96485 C·mol⁻¹ (≈ 96500 C)', jeeShortcut: '2.303 RT / F = 0.0591 V at 298 K (≈ 0.06 V when specified)' },
  { symbol: 'Nₐ', name: 'Avogadro Number', value: '6.022 × 10²³ mol⁻¹', jeeShortcut: '1 amu = 1 / Nₐ g = 1.66 × 10⁻²⁴ g' },
  { symbol: 'hc', name: 'Photon Energy Product', value: '12400 eV·Å  |  1240 eV·nm', jeeShortcut: 'E (eV) = 12400 / λ(Å) — saves 60 seconds in Bohr & photoelectric Qs' },
  { symbol: 'R_H', name: 'Rydberg Constant', value: '1.097 × 10⁷ m⁻¹', jeeShortcut: '1 / R_H ≈ 911.6 Å (Lyman series limit wavelength for H)' },
  { symbol: 'ln 2', name: 'Natural Log of 2', value: '0.693  (ln 10 = 2.303)', jeeShortcut: 'log 2 = 0.3010, log 3 = 0.4771, log 5 = 0.6990, log 7 = 0.8451' },
];

export const JEE_PHYSICAL_FORMULAS: PhysicalFormulaCard[] = [
  {
    id: 'pf-mole-1',
    chapter: 'Mole Concept',
    classLevel: 'Class 11',
    title: 'Molarity–Molality Conversion & Dilution',
    equation: 'm = (1000 · M) / (1000 · d − M · M_solute)',
    variables: 'M = molarity (mol/L), d = solution density (g/mL), M_solute = molar mass (g/mol)',
    jeeTrap: 'Molality (m) and mole fraction (χ) are temperature-independent; Molarity (M) and Normality (N) decrease on heating.',
  },
  {
    id: 'pf-mole-2',
    chapter: 'Mole Concept',
    classLevel: 'Class 11',
    title: 'Oleum Labelling & Volume Strength of H₂O₂',
    equation: '% Free SO₃ = (x − 100) × (80 / 18)   |   Volume Strength = 11.35 × M (at STP 1 bar)',
    variables: 'x = oleum label (e.g. 109% means 9 g H₂O needed per 100 g oleum); old STP (1 atm) uses 11.2 × M',
    jeeTrap: 'Normality of H₂O₂ = 2 × Molarity because n-factor of H₂O₂ is 2 in both oxidation and reduction!',
  },
  {
    id: 'pf-atom-1',
    chapter: 'Atomic Structure',
    classLevel: 'Class 11',
    title: 'Bohr Radius, Velocity & Energy',
    equation: 'r_n = 0.529 (n²/Z) Å   |   E_n = −13.6 (Z²/n²) eV   |   v_n = 2.18 × 10⁶ (Z/n) m/s',
    variables: 'KE = −E_total = −½ PE; Angular momentum L = n(h / 2π); Total spectral lines = Δn(Δn+1)/2',
    jeeTrap: 'Bohr model strictly applies ONLY to single-electron (hydrogenic) species: H, He⁺, Li²⁺, Be³⁺.',
  },
  {
    id: 'pf-atom-2',
    chapter: 'Atomic Structure',
    classLevel: 'Class 11',
    title: 'Quantum Nodes & de Broglie Wavelength',
    equation: 'Radial nodes = n − l − 1   |   Angular nodes = l   |   Total nodes = n − 1   |   λ = h / √(2m·qV)',
    variables: 'For an electron accelerated through V volts: λ(Å) ≈ 12.27 / √V',
    jeeTrap: '3d_z² has 2 conical angular nodal surfaces (NOT planar!) while still obeying angular nodes = l = 2.',
  },
  {
    id: 'pf-gas-1',
    chapter: 'States of Matter',
    classLevel: 'Class 11',
    title: 'van der Waals Equation & Critical Constants',
    equation: '(P + a·n²/V²)(V − nb) = nRT   |   T_c = 8a/(27Rb),  V_c = 3b,  P_c = a/(27b²),  T_B = a/(Rb)',
    variables: 'Critical compressibility Z_c = P_c V_c / (R T_c) = 3/8 = 0.375; b = 4 × Nₐ × (4/3 π r³)',
    jeeTrap: 'For H₂ and He at room temperature, T > T_B, so Z > 1 at ALL pressures (no initial dip below 1)!',
  },
  {
    id: 'pf-thermo-1',
    chapter: 'Thermodynamics',
    classLevel: 'Class 11',
    title: 'Reversible Isothermal vs Adiabatic Work & Kirchhoff’s Law',
    equation: 'W_rev, iso = −nRT ln(V₂/V₁)   |   W_adi = n C_v (T₂ − T₁)   |   ΔH = ΔU + Δn_g RT',
    variables: 'T V^(γ−1) = const for reversible adiabatic ONLY; for irreversible adiabatic, use ΔU = W = −P_ext(V₂ − V₁)',
    jeeTrap: 'Never use T₁V₁^(γ−1) = T₂V₂^(γ−1) for an IRREVERSIBLE adiabatic expansion — JEE Advanced’s #1 thermo trap!',
  },
  {
    id: 'pf-thermo-2',
    chapter: 'Thermodynamics',
    classLevel: 'Class 11',
    title: 'Gibbs Free Energy, Entropy & Spontaneity',
    equation: 'ΔG° = ΔH° − TΔS° = −RT ln K   |   ΔS_sys = n C_v ln(T₂/T₁) + nR ln(V₂/V₁)',
    variables: 'Spontaneous iff ΔS_total = ΔS_sys + ΔS_surr > 0 (at constant T, P: ΔG < 0)',
    jeeTrap: 'In free expansion of an ideal gas into vacuum (P_ext = 0, adiabatic): q = 0, w = 0, ΔU = 0, ΔT = 0, yet ΔS_sys = nR ln(V₂/V₁) > 0!',
  },
  {
    id: 'pf-eq-1',
    chapter: 'Equilibrium',
    classLevel: 'Class 11',
    title: 'Kp–Kc, Weak Acid pH, Buffers & Salt Hydrolysis',
    equation: 'K_p = K_c(RT)^Δn_g   |   pH_buffer = pK_a + log([Salt]/[Acid])   |   pH_amphiprotic = ½(pK_a1 + pK_a2)',
    variables: 'For strong/weak salt hydrolysis: K_h = K_w / K_a (anionic); for WA+WB salt: pH = 7 + ½(pK_a − pK_b)',
    jeeTrap: 'For very dilute acids (C < 10⁻⁶ M) or when α > 5%, never drop (1 − α) or water auto-ionization (10⁻⁷ M H⁺)!',
  },
  {
    id: 'pf-sol-1',
    chapter: 'Solutions',
    classLevel: 'Class 12',
    title: 'Raoult’s Law & Colligative Properties with van ’t Hoff i',
    equation: 'P_total = P°_A x_A + P°_B x_B   |   ΔT_b = i K_b m   |   ΔT_f = i K_f m   |   π = i C R T',
    variables: 'Dissociation: i = 1 + (n − 1)α; Association: i = 1 − (1 − 1/n)α; K_b = R M_solvent T_b² / (1000 ΔH_vap)',
    jeeTrap: 'In vapour phase composition, y_A = (P°_A x_A) / P_total — always richer in the MORE volatile component!',
  },
  {
    id: 'pf-kin-1',
    chapter: 'Chemical Kinetics',
    classLevel: 'Class 12',
    title: 'Order Half-Lives, Arrhenius & Consecutive t_max',
    equation: 't_1/2 ∝ [A]₀^(1−n)   |   k = A e^(−E_a/RT)   |   t_max(A→B→C) = [ln(k₁/k₂)] / (k₁ − k₂)',
    variables: '1st order: t_99% = 2 × t_90%, t_99.9% ≈ 10 × t_1/2; 0th order completion time t_100% = [A]₀ / k',
    jeeTrap: 'For a 1st-order reaction, half-life is strictly independent of initial concentration; for 2nd order, t_1/2 = 1/(k[A]₀).',
  },
  {
    id: 'pf-echem-1',
    chapter: 'Electrochemistry',
    classLevel: 'Class 12',
    title: 'Nernst Equation, Kohlrausch & Faraday Electrolysis',
    equation: 'E_cell = E°_cell − (0.0591/n) log Q   |   ΔG° = −nFE°   |   Λ_m = Λ°_m − A√c',
    variables: 'When combining half-cells into a 3rd half-cell, add ΔG° = −nFE° (NOT E° directly!): E°₃ = (n₁E°₁ + n₂E°₂)/n₃',
    jeeTrap: 'E° is an INTENSIVE property — multiplying a half-reaction by 2 NEVER doubles E°, though it doubles ΔG°!',
  },
  {
    id: 'pf-solid-1',
    chapter: 'Solid State',
    classLevel: 'Class 12',
    title: 'Crystal Density, Packing Fraction & Radius Ratio',
    equation: 'ρ = (Z · M) / (Nₐ · a³)   |   FCC: 4r = √2 a (74%)   |   BCC: 4r = √3 a (68%)',
    variables: 'In FCC/CCP of N spheres: Octahedral voids = N (r/R = 0.414), Tetrahedral voids = 2N (r/R = 0.225)',
    jeeTrap: 'Schottky defect DECREASES crystal density (paired vacancies), whereas Frenkel defect keeps density UNCHANGED (AgBr shows BOTH!).',
  },
  {
    id: 'pf-surf-1',
    chapter: 'Surface Chemistry',
    classLevel: 'Class 12',
    title: 'Freundlich Isotherm & Hardy–Schulze Rule',
    equation: 'x / m = k · P^(1/n)   ⇒   log(x/m) = log k + (1/n) log P   (0 ≤ 1/n ≤ 1)',
    variables: 'Coagulating power ∝ (valency of oppositely charged ion)⁴; Gold number ∝ 1 / protective power',
    jeeTrap: 'Smaller gold number = STRONGER protective colloid (Gelatin ~0.005 is the strongest; Starch ~25 is weak!).',
  },
  {
    id: 'pf-nuc-1',
    chapter: 'Nuclear Chemistry',
    classLevel: 'Class 12',
    title: 'Radioactive Decay, Mean Life & Parallel Decay',
    equation: 'N = N₀ e^(−λt)   |   t_1/2 = 0.693 / λ   |   τ_avg = 1 / λ = 1.44 × t_1/2   |   λ_eff = λ₁ + λ₂',
    variables: 'Activity A = λN (1 Ci = 3.7 × 10¹⁰ Bq); Parallel half-life: 1/t_eff = 1/t₁ + 1/t₂',
    jeeTrap: 'In parallel radioactive decay, ALWAYS add decay constants (λ₁ + λ₂), never add half-lives directly!',
  },
];
