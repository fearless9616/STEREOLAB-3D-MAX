import React, { useMemo, useState } from 'react';
import {
  Activity,
  Atom,
  Beaker,
  CheckCircle2,
  Zap,
  AlertTriangle,
} from 'lucide-react';
import {
  calculateBohrTransition,
  calculateBufferPh,
  calculateKineticsProfile,
  calculateNernstCell,
  calculateWeakAcidPh,
  type ReactionOrder,
} from '../chemistry/physicalChem';

type PhysicalTab = 'ph' | 'nernst' | 'kinetics' | 'bohr';

export const PhysicalChemLab: React.FC = () => {
  const [subTab, setSubTab] = useState<PhysicalTab>('ph');

  // 1. Ionic Equilibrium (Weak Acid + Buffer)
  const [acidConc, setAcidConc] = useState(0.1);
  const [acidPka, setAcidPka] = useState(4.76);
  const [bufferKind, setBufferKind] = useState<'acidic' | 'basic'>('acidic');
  const [bufferPka, setBufferPka] = useState(4.76);
  const [bufferSalt, setBufferSalt] = useState(0.2);
  const [bufferWeak, setBufferWeak] = useState(0.1);

  // 2. Electrochemistry (Nernst)
  const [eStdV, setEStdV] = useState(1.1);
  const [electronsN, setElectronsN] = useState(2);
  const [logQ, setLogQ] = useState(0);
  const [tempK, setTempK] = useState(298.15);

  // 3. Chemical Kinetics
  const [order, setOrder] = useState<ReactionOrder>(1);
  const [initConc, setInitConc] = useState(1.0);
  const [rateK, setRateK] = useState(0.25);

  // 4. Bohr Atomic Model
  const [bohrZ, setBohrZ] = useState(1);
  const [nLower, setNLower] = useState(2);
  const [nUpper, setNUpper] = useState(3);

  const weakAcid = useMemo(() => calculateWeakAcidPh(acidConc, acidPka), [acidConc, acidPka]);
  const bufferRes = useMemo(
    () => calculateBufferPh(bufferKind, bufferPka, bufferSalt, bufferWeak),
    [bufferKind, bufferPka, bufferSalt, bufferWeak],
  );
  const nernstRes = useMemo(
    () => calculateNernstCell(eStdV, electronsN, Math.pow(10, logQ), tempK),
    [eStdV, electronsN, logQ, tempK],
  );
  const kinetics = useMemo(
    () => calculateKineticsProfile(order, initConc, rateK),
    [order, initConc, rateK],
  );
  const bohr = useMemo(
    () => calculateBohrTransition(bohrZ, nLower, Math.max(nLower + 1, nUpper)),
    [bohrZ, nLower, nUpper],
  );

  // Build clean SVG path, area fill, and t1/2 + t90% markers for Kinetics [A] vs t curve
  const kineticsChart = useMemo(() => {
    const pts = kinetics.curvePoints;
    if (pts.length === 0) {
      return { linePath: '', areaPath: '', halfX: 48, t90X: 48, maxT: 1 };
    }
    const maxT = Math.max(pts[pts.length - 1].t, 1e-6);
    const maxC = Math.max(initConc, 0.01);
    const plotLeft = 48;
    const plotW = 448;
    const coords = pts.map((p) => ({
      x: plotLeft + (p.t / maxT) * plotW,
      y: 150 - (p.conc / maxC) * 124,
    }));
    const linePath = coords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');
    const last = coords[coords.length - 1];
    const areaPath = `${linePath} L ${last.x.toFixed(1)} 150 L ${plotLeft} 150 Z`;
    const halfX = plotLeft + Math.min(1, kinetics.halfLife / maxT) * plotW;
    const t90X = plotLeft + Math.min(1, kinetics.time90Pct / maxT) * plotW;
    return { linePath, areaPath, halfX, t90X, maxT };
  }, [kinetics, initConc]);

  const bohrSpectralColor = useMemo(() => {
    const wl = bohr.wavelengthNm;
    if (wl < 380) return '#A78BFA'; // UV
    if (wl < 450) return '#818CF8'; // Violet
    if (wl < 495) return '#38BDF8'; // Blue / Cyan
    if (wl < 570) return '#34D399'; // Green
    if (wl < 620) return '#FBBF24'; // Yellow / Orange
    if (wl <= 750) return '#FB7185'; // Red (H-alpha 656nm)
    return '#F59E0B'; // Infrared
  }, [bohr.wavelengthNm]);

  const TABS: Array<{
    id: PhysicalTab;
    label: string;
    classTag: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'ph', label: 'pH & Buffers', classTag: 'Class 11', icon: Beaker },
    { id: 'nernst', label: 'Nernst EMF', classTag: 'Class 12', icon: Zap },
    { id: 'kinetics', label: 'Kinetics Curve', classTag: 'Class 12', icon: Activity },
    { id: 'bohr', label: 'Bohr Spectrum', classTag: 'Class 11', icon: Atom },
  ];

  return (
    <div className="space-y-5">
      {/* Header + Segmented Mode Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
            JEE Physical Chemistry Interactive Solver
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Live Class 11 &amp; 12 numerical calculators with exact quadratic checks, SVG decay plots, and JEE shortcuts.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] overflow-x-auto no-scrollbar">
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = subTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSubTab(id)}
                style={
                  active
                    ? {
                        backgroundColor: 'var(--accent-primary)',
                        color: 'var(--accent-contrast)',
                      }
                    : undefined
                }
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: pH & BUFFER STUDIO */}
      {subTab === 'ph' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Weak Acid Exact Quadratic Solver */}
          <div className="ios-card p-5 space-y-4">
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                  Weak Acid Exact pH Solver
                </h3>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Class 11 Ionic Equilibrium · Ka = Cα² / (1 − α)
                </p>
              </div>
              <span
                className="font-mono-tabular text-2xl font-bold"
                style={{ color: 'var(--accent-primary)' }}
              >
                pH {weakAcid.pH.toFixed(2)}
              </span>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <label htmlFor="acid-conc-slider" className="font-medium text-[var(--text-secondary)]">
                    Molar Concentration [HA]₀
                  </label>
                  <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                    {acidConc.toFixed(4)} M
                  </span>
                </div>
                <input
                  id="acid-conc-slider"
                  type="range"
                  min={-4}
                  max={0}
                  step={0.05}
                  value={Math.log10(acidConc)}
                  onChange={(e) => setAcidConc(Math.pow(10, Number(e.target.value)))}
                  className="w-full accent-[var(--accent-primary)]"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <label htmlFor="acid-pka-slider" className="font-medium text-[var(--text-secondary)]">
                    Acid Strength pKa (CH₃COOH = 4.76 · HCOOH = 3.75)
                  </label>
                  <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                    {acidPka.toFixed(2)}
                  </span>
                </div>
                <input
                  id="acid-pka-slider"
                  type="range"
                  min={1}
                  max={10}
                  step={0.05}
                  value={acidPka}
                  onChange={(e) => setAcidPka(Number(e.target.value))}
                  className="w-full accent-[var(--accent-primary)]"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5 pt-1">
              <div className="p-2.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                <p className="text-[11px] text-[var(--text-muted)]">Degree α</p>
                <p className="font-mono-tabular text-sm font-bold text-[var(--text-primary)]">
                  {(weakAcid.degreeOfDissociation * 100).toFixed(2)}%
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                <p className="text-[11px] text-[var(--text-muted)]">[H⁺] (M)</p>
                <p className="font-mono-tabular text-sm font-bold text-[var(--text-primary)]">
                  {weakAcid.hPlusMolar.toExponential(2)}
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                <p className="text-[11px] text-[var(--text-muted)]">pOH</p>
                <p className="font-mono-tabular text-sm font-bold text-[var(--text-primary)]">
                  {weakAcid.pOH.toFixed(2)}
                </p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs text-[var(--text-secondary)] flex items-start gap-2">
              {weakAcid.usedExactQuadratic ? (
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              )}
              <span>
                {weakAcid.usedExactQuadratic
                  ? 'JEE Trap Alert: α ≥ 5% here — simple √(Ka·C) approximation fails; exact quadratic equation used.'
                  : 'Ostwald dilution approximation (α < 5%) is accurate here: [H⁺] ≈ √(Ka·C).'}
              </span>
            </div>
          </div>

          {/* Henderson-Hasselbalch Buffer Studio */}
          <div className="ios-card p-5 space-y-4">
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                  Henderson–Hasselbalch Buffer Lab
                </h3>
                <p className="text-[11px] text-[var(--text-muted)]">
                  {bufferKind === 'acidic'
                    ? 'pH = pKa + log([Salt] / [Acid])'
                    : 'pOH = pKb + log([Salt] / [Base])'}
                </p>
              </div>
              <span
                className="font-mono-tabular text-2xl font-bold"
                style={{ color: 'var(--accent-secondary)' }}
              >
                pH {bufferRes.pH.toFixed(2)}
              </span>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] w-fit">
              {(['acidic', 'basic'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setBufferKind(k)}
                  style={
                    bufferKind === k
                      ? {
                          backgroundColor: 'var(--accent-primary)',
                          color: 'var(--accent-contrast)',
                        }
                      : undefined
                  }
                  className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                    bufferKind === k
                      ? ''
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {k} Buffer
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label htmlFor="buf-pka" className="text-[11px] font-medium text-[var(--text-secondary)]">
                  {bufferKind === 'acidic' ? 'pKa' : 'pKb'}
                </label>
                <input
                  id="buf-pka"
                  type="number"
                  step={0.05}
                  min={0.5}
                  max={13}
                  value={bufferPka}
                  onChange={(e) => setBufferPka(Number(e.target.value) || 4.76)}
                  className="w-full h-9 px-2.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] font-mono-tabular text-xs text-[var(--text-primary)]"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="buf-salt" className="text-[11px] font-medium text-[var(--text-secondary)]">
                  [Salt] (M)
                </label>
                <input
                  id="buf-salt"
                  type="number"
                  step={0.05}
                  min={0.01}
                  max={5}
                  value={bufferSalt}
                  onChange={(e) => setBufferSalt(Math.max(0.001, Number(e.target.value) || 0.1))}
                  className="w-full h-9 px-2.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] font-mono-tabular text-xs text-[var(--text-primary)]"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="buf-weak" className="text-[11px] font-medium text-[var(--text-secondary)]">
                  {bufferKind === 'acidic' ? '[Acid] (M)' : '[Base] (M)'}
                </label>
                <input
                  id="buf-weak"
                  type="number"
                  step={0.05}
                  min={0.01}
                  max={5}
                  value={bufferWeak}
                  onChange={(e) => setBufferWeak(Math.max(0.001, Number(e.target.value) || 0.1))}
                  className="w-full h-9 px-2.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] font-mono-tabular text-xs text-[var(--text-primary)]"
                />
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs text-[var(--text-secondary)] space-y-1">
              <p className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                Ratio [Salt]/[Weak] = {bufferRes.ratioSaltToAcid.toFixed(2)} · pOH = {bufferRes.pOH.toFixed(2)}
              </p>
              <p>{bufferRes.bufferCapacityNote}</p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: NERNST EQUATION & ELECTROCHEMISTRY */}
      {subTab === 'nernst' && (
        <div className="ios-card p-5 space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                Nernst Equation &amp; Galvanic Cell Potential
              </h3>
              <p className="font-mono-tabular text-xs text-[var(--text-muted)]">
                E_cell = E°_cell − (2.303RT / nF) · log₁₀(Q)
              </p>
            </div>
            <div className="text-right">
              <p
                className="font-mono-tabular text-2xl font-bold"
                style={{ color: 'var(--accent-primary)' }}
              >
                {nernstRes.eCellV >= 0 ? '+' : ''}
                {nernstRes.eCellV.toFixed(4)} V
              </p>
              <p className="text-xs font-semibold text-[var(--text-secondary)]">
                {nernstRes.verdict}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <label htmlFor="nernst-estd" className="text-[var(--text-secondary)]">
                  Standard E° (V)
                </label>
                <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                  {eStdV.toFixed(2)} V
                </span>
              </div>
              <input
                id="nernst-estd"
                type="range"
                min={-1.5}
                max={2.5}
                step={0.05}
                value={eStdV}
                onChange={(e) => setEStdV(Number(e.target.value))}
                className="w-full accent-[var(--accent-primary)]"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <label htmlFor="nernst-n" className="text-[var(--text-secondary)]">
                  Electrons (n)
                </label>
                <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                  {electronsN} e⁻
                </span>
              </div>
              <input
                id="nernst-n"
                type="range"
                min={1}
                max={6}
                step={1}
                value={electronsN}
                onChange={(e) => setElectronsN(Number(e.target.value))}
                className="w-full accent-[var(--accent-primary)]"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <label htmlFor="nernst-logq" className="text-[var(--text-secondary)]">
                  log₁₀(Q)
                </label>
                <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                  {logQ.toFixed(1)} (Q = 10^{logQ.toFixed(1)})
                </span>
              </div>
              <input
                id="nernst-logq"
                type="range"
                min={-8}
                max={8}
                step={0.5}
                value={logQ}
                onChange={(e) => setLogQ(Number(e.target.value))}
                className="w-full accent-[var(--accent-primary)]"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <label htmlFor="nernst-t" className="text-[var(--text-secondary)]">
                  Temperature (K)
                </label>
                <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                  {tempK.toFixed(1)} K
                </span>
              </div>
              <input
                id="nernst-t"
                type="range"
                min={273}
                max={373}
                step={1}
                value={tempK}
                onChange={(e) => setTempK(Number(e.target.value))}
                className="w-full accent-[var(--accent-primary)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
              <p className="text-[11px] text-[var(--text-muted)]">Standard ΔG° = −nFE°</p>
              <p className="font-mono-tabular text-base font-bold text-[var(--text-primary)] mt-0.5">
                {nernstRes.deltaGStdKj.toFixed(2)} kJ/mol
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
              <p className="text-[11px] text-[var(--text-muted)]">Actual ΔG = −nFE</p>
              <p className="font-mono-tabular text-base font-bold text-[var(--text-primary)] mt-0.5">
                {nernstRes.deltaGKj.toFixed(2)} kJ/mol
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
              <p className="text-[11px] text-[var(--text-muted)]">Equilibrium log₁₀(Kc)</p>
              <p className="font-mono-tabular text-base font-bold text-[var(--text-primary)] mt-0.5">
                {nernstRes.log10Kc.toFixed(2)}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: CHEMICAL KINETICS DECAY CURVE */}
      {subTab === 'kinetics' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-7 ios-card p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                Concentration Decay Curve [A] vs Time
              </h3>
              <span className="font-mono-tabular text-xs text-[var(--text-muted)]">
                Order n = {order} · k unit: {kinetics.rateUnit}
              </span>
            </div>

            <svg
              viewBox="0 0 520 184"
              role="img"
              aria-label={`Order ${order} concentration decay curve`}
              className="w-full h-52 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]"
            >
              <defs>
                <linearGradient id="kineticsAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--accent-primary)" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="var(--accent-primary)" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {/* Y-axis reference lines & ticks */}
              {[
                { frac: 1, label: `${initConc.toFixed(1)}M` },
                { frac: 0.5, label: `${(initConc * 0.5).toFixed(2)}` },
                { frac: 0.1, label: '10%' },
                { frac: 0, label: '0' },
              ].map((tick) => {
                const y = 150 - tick.frac * 124;
                return (
                  <g key={tick.label}>
                    <line
                      x1="48"
                      y1={y}
                      x2="496"
                      y2={y}
                      stroke="currentColor"
                      strokeOpacity={tick.frac === 0 ? 0.25 : 0.11}
                      strokeDasharray={tick.frac === 0 ? undefined : '3 3'}
                    />
                    <text
                      x="42"
                      y={y + 3.5}
                      textAnchor="end"
                      fontSize="10"
                      fill="currentColor"
                      opacity="0.62"
                      className="font-mono-tabular"
                    >
                      {tick.label}
                    </text>
                  </g>
                );
              })}

              {/* Y Axis */}
              <line x1="48" y1="22" x2="48" y2="150" stroke="currentColor" strokeOpacity="0.25" />

              {/* Area fill under decay curve */}
              <path d={kineticsChart.areaPath} fill="url(#kineticsAreaGrad)" />

              {/* Half-life t1/2 guide + marker */}
              <line
                x1={kineticsChart.halfX}
                y1="88"
                x2={kineticsChart.halfX}
                y2="150"
                stroke="#34D399"
                strokeWidth="1.5"
                strokeDasharray="3 3"
              />
              <circle
                cx={kineticsChart.halfX}
                cy="88"
                r="4.8"
                fill="#34D399"
                stroke="var(--bg-surface)"
                strokeWidth="1.8"
              />
              <text
                x={Math.min(410, kineticsChart.halfX + 8)}
                y="82"
                fontSize="10.5"
                fill="#34D399"
                className="font-mono-tabular font-bold"
              >
                t½ = {kinetics.halfLife.toFixed(1)}s
              </text>

              {/* t90% guide + marker */}
              {kineticsChart.t90X <= 492 && (
                <g>
                  <line
                    x1={kineticsChart.t90X}
                    y1="137.6"
                    x2={kineticsChart.t90X}
                    y2="150"
                    stroke="#FBBF24"
                    strokeWidth="1.4"
                    strokeDasharray="3 3"
                  />
                  <circle
                    cx={kineticsChart.t90X}
                    cy="137.6"
                    r="4"
                    fill="#FBBF24"
                    stroke="var(--bg-surface)"
                    strokeWidth="1.6"
                  />
                  <text
                    x={Math.min(462, kineticsChart.t90X)}
                    y="128"
                    textAnchor="middle"
                    fontSize="10"
                    fill="#FBBF24"
                    className="font-mono-tabular font-semibold"
                  >
                    t₉₀% ({kinetics.time90Pct.toFixed(1)}s)
                  </text>
                </g>
              )}

              {/* Decay curve stroke */}
              <path
                d={kineticsChart.linePath}
                fill="none"
                stroke="var(--accent-primary)"
                strokeWidth="3"
                strokeLinecap="round"
              />

              {/* X-axis ticks */}
              <text x="48" y="168" fontSize="10" fill="currentColor" opacity="0.6" className="font-mono-tabular">
                0s
              </text>
              <text
                x="496"
                y="168"
                textAnchor="end"
                fontSize="10"
                fill="currentColor"
                opacity="0.62"
                className="font-mono-tabular"
              >
                {kineticsChart.maxT.toFixed(1)}s (Time)
              </text>
            </svg>

            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {kinetics.jeeShortcut}
            </p>
          </div>

          <div className="lg:col-span-5 ios-card p-5 space-y-4">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
              {([0, 1, 2] as ReactionOrder[]).map((ord) => (
                <button
                  key={ord}
                  type="button"
                  onClick={() => setOrder(ord)}
                  style={
                    order === ord
                      ? {
                          backgroundColor: 'var(--accent-primary)',
                          color: 'var(--accent-contrast)',
                        }
                      : undefined
                  }
                  className={`flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    order === ord ? '' : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {ord === 0 ? 'Zero Order' : ord === 1 ? 'First Order' : 'Second Order'}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <label htmlFor="kin-a0" className="text-[var(--text-secondary)]">
                    Initial [A]₀ (M)
                  </label>
                  <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                    {initConc.toFixed(2)} M
                  </span>
                </div>
                <input
                  id="kin-a0"
                  type="range"
                  min={0.2}
                  max={4}
                  step={0.1}
                  value={initConc}
                  onChange={(e) => setInitConc(Number(e.target.value))}
                  className="w-full accent-[var(--accent-primary)]"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <label htmlFor="kin-k" className="text-[var(--text-secondary)]">
                    Rate Constant k
                  </label>
                  <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                    {rateK.toFixed(2)} {kinetics.rateUnit}
                  </span>
                </div>
                <input
                  id="kin-k"
                  type="range"
                  min={0.05}
                  max={1.5}
                  step={0.05}
                  value={rateK}
                  onChange={(e) => setRateK(Number(e.target.value))}
                  className="w-full accent-[var(--accent-primary)]"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="p-2.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                <p className="text-[11px] text-[var(--text-muted)]">t₁/₂</p>
                <p className="font-mono-tabular text-sm font-bold text-[var(--text-primary)]">
                  {kinetics.halfLife.toFixed(2)} s
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                <p className="text-[11px] text-[var(--text-muted)]">t₉₀%</p>
                <p className="font-mono-tabular text-sm font-bold text-[var(--text-primary)]">
                  {kinetics.time90Pct.toFixed(2)} s
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                <p className="text-[11px] text-[var(--text-muted)]">t₉₉%</p>
                <p className="font-mono-tabular text-sm font-bold text-[var(--text-primary)]">
                  {kinetics.time99Pct.toFixed(2)} s
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: BOHR ATOMIC MODEL & RYDBERG SPECTRUM */}
      {subTab === 'bohr' && (
        <div className="ios-card p-5 space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                Bohr Orbit &amp; Hydrogenic Spectral Transition
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Class 11 Atomic Structure · rₙ = 0.529 n²/Z Å · Eₙ = −13.6 Z²/n² eV
              </p>
            </div>
            <div className="text-right">
              <p
                className="font-mono-tabular text-xl font-bold"
                style={{ color: 'var(--accent-primary)' }}
              >
                λ = {bohr.wavelengthNm.toFixed(1)} nm
              </p>
              <p className="text-xs font-semibold text-[var(--text-secondary)]">
                {bohr.seriesName} · {bohr.spectralRegion}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <label htmlFor="bohr-z" className="text-[var(--text-secondary)]">
                  Species (Z)
                </label>
                <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                  Z = {bohrZ} ({bohrZ === 1 ? 'H' : bohrZ === 2 ? 'He⁺' : bohrZ === 3 ? 'Li²⁺' : 'Be³⁺'})
                </span>
              </div>
              <input
                id="bohr-z"
                type="range"
                min={1}
                max={4}
                step={1}
                value={bohrZ}
                onChange={(e) => setBohrZ(Number(e.target.value))}
                className="w-full accent-[var(--accent-primary)]"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <label htmlFor="bohr-n1" className="text-[var(--text-secondary)]">
                  Lower Orbit n₁
                </label>
                <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                  n₁ = {nLower}
                </span>
              </div>
              <input
                id="bohr-n1"
                type="range"
                min={1}
                max={5}
                step={1}
                value={nLower}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setNLower(next);
                  if (nUpper <= next) setNUpper(next + 1);
                }}
                className="w-full accent-[var(--accent-primary)]"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <label htmlFor="bohr-n2" className="text-[var(--text-secondary)]">
                  Upper Orbit n₂
                </label>
                <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                  n₂ = {Math.max(nLower + 1, nUpper)}
                </span>
              </div>
              <input
                id="bohr-n2"
                type="range"
                min={nLower + 1}
                max={7}
                step={1}
                value={Math.max(nLower + 1, nUpper)}
                onChange={(e) => setNUpper(Number(e.target.value))}
                className="w-full accent-[var(--accent-primary)]"
              />
            </div>
          </div>

          {/* Bohr Energy-Level Transition Diagram */}
          <div className="rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] p-3.5">
            {(() => {
              const activeUpper = Math.max(nLower + 1, nUpper);
              // Quantized visual y-map preserving 1/n^2 convergence without overlapping labels
              const levelY: Record<number, number> = {
                1: 168,
                2: 118,
                3: 84,
                4: 58,
                5: 39,
                6: 25,
                7: 13,
              };
              const yUpper = levelY[activeUpper] ?? 25;
              const yLower = levelY[nLower] ?? 118;
              const midY = (yUpper + yLower) / 2;

              return (
                <svg
                  viewBox="0 0 760 186"
                  role="img"
                  aria-label={`Bohr energy level transition from n=${activeUpper} to n=${nLower}`}
                  className="w-full h-48 overflow-visible"
                >
                  {[1, 2, 3, 4, 5, 6, 7].map((n) => {
                    const y = levelY[n];
                    const isTarget = n === nLower || n === activeUpper;
                    const energyVal = (-13.6 * bohrZ * bohrZ) / (n * n);
                    return (
                      <g key={n}>
                        <line
                          x1="62"
                          y1={y}
                          x2="646"
                          y2={y}
                          stroke={isTarget ? bohrSpectralColor : 'currentColor'}
                          strokeOpacity={isTarget ? 0.95 : 0.22}
                          strokeWidth={isTarget ? 2.4 : 1.1}
                          strokeDasharray={isTarget ? undefined : '4 4'}
                        />
                        <text
                          x="50"
                          y={y + 3.5}
                          textAnchor="end"
                          fontSize="11"
                          fill={isTarget ? 'var(--text-primary)' : 'currentColor'}
                          opacity={isTarget ? 1 : 0.58}
                          className="font-mono-tabular font-semibold"
                        >
                          n={n}
                        </text>
                        {(n <= 4 || isTarget || n === 7) && (
                          <text
                            x="660"
                            y={y + 3.5}
                            fontSize="10.5"
                            fill={isTarget ? 'var(--text-primary)' : 'currentColor'}
                            opacity={isTarget ? 0.98 : 0.58}
                            className="font-mono-tabular"
                          >
                            {energyVal.toFixed(2)} eV
                          </text>
                        )}
                      </g>
                    );
                  })}

                  {/* Photon emission arrow from n2 -> n1 */}
                  <g>
                    <line
                      x1="340"
                      y1={yUpper + 2}
                      x2="340"
                      y2={yLower - 8}
                      stroke={bohrSpectralColor}
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />
                    <polygon
                      points={`340,${yLower - 1} 333,${yLower - 12} 347,${yLower - 12}`}
                      fill={bohrSpectralColor}
                    />
                    <text
                      x="358"
                      y={midY + 4}
                      fontSize="12"
                      fill={bohrSpectralColor}
                      className="font-mono-tabular font-bold"
                    >
                      hν = {bohr.deltaEEv.toFixed(2)} eV · λ = {bohr.wavelengthNm.toFixed(1)} nm ({bohr.spectralRegion})
                    </text>
                  </g>
                </svg>
              );
            })()}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
              <p className="text-[11px] text-[var(--text-muted)]">Photon ΔE</p>
              <p className="font-mono-tabular text-sm font-bold text-[var(--text-primary)]">
                {bohr.deltaEEv.toFixed(3)} eV
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
              <p className="text-[11px] text-[var(--text-muted)]">Wavenumber ν̄</p>
              <p className="font-mono-tabular text-sm font-bold text-[var(--text-primary)]">
                {Math.round(bohr.wavenumberCmInv).toLocaleString()} cm⁻¹
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
              <p className="text-[11px] text-[var(--text-muted)]">Radii r₁ → r₂</p>
              <p className="font-mono-tabular text-sm font-bold text-[var(--text-primary)]">
                {bohr.radiusLowerAngstrom.toFixed(2)} → {bohr.radiusUpperAngstrom.toFixed(2)} Å
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
              <p className="text-[11px] text-[var(--text-muted)]">Max Emission Lines</p>
              <p className="font-mono-tabular text-sm font-bold text-[var(--text-primary)]">
                {bohr.maxSpectralLines} lines
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
