import React, { useMemo, useState } from 'react';
import { CheckCircle2, FlaskConical, Search, XCircle } from 'lucide-react';
import {
  findDistinguishingTests,
  ORGANIC_LAB_TESTS,
  ORGANIC_TEST_CLASSES,
  type OrganicClassId,
} from '../chemistry/organicLabTests';

const QUICK_JEE_PAIRS: Array<{ label: string; a: OrganicClassId; b: OrganicClassId }> = [
  { label: 'Acetaldehyde vs Benzaldehyde', a: 'aliphatic-aldehyde', b: 'aromatic-aldehyde' },
  { label: 'Phenol vs Carboxylic Acid', a: 'phenol', b: 'carboxylic-acid' },
  { label: '1° vs 2° vs 3° Amine', a: 'amine-1-aliphatic', b: 'amine-3' },
  { label: 'Aniline vs Ethanamine', a: 'amine-1-aromatic', b: 'amine-1-aliphatic' },
  { label: 'Acetone vs Pentan-3-one', a: 'methyl-ketone', b: 'other-ketone' },
  { label: 'Formic vs Acetic Acid', a: 'formic-acid', b: 'carboxylic-acid' },
];

export const OrganicLabTestMatrix: React.FC = () => {
  const [classA, setClassA] = useState<OrganicClassId>('aliphatic-aldehyde');
  const [classB, setClassB] = useState<OrganicClassId>('aromatic-aldehyde');
  const [searchQuery, setSearchQuery] = useState('');

  const metaA = useMemo(
    () => ORGANIC_TEST_CLASSES.find((c) => c.id === classA) ?? ORGANIC_TEST_CLASSES[0],
    [classA],
  );
  const metaB = useMemo(
    () => ORGANIC_TEST_CLASSES.find((c) => c.id === classB) ?? ORGANIC_TEST_CLASSES[1],
    [classB],
  );

  const distinguishing = useMemo(
    () => findDistinguishingTests(classA, classB),
    [classA, classB],
  );

  const filteredAllTests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return ORGANIC_LAB_TESTS;
    return ORGANIC_LAB_TESTS.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.reagent.toLowerCase().includes(q) ||
        t.positiveObservation.toLowerCase().includes(q) ||
        t.jeeExceptionNote.toLowerCase().includes(q),
    );
  }, [searchQuery]);

  return (
    <div className="space-y-6">
      {/* Interactive Compound-Pair Differentiator */}
      <div className="ios-card p-5 space-y-4">
        <div className="space-y-1">
          <h2 className="font-display text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
            <FlaskConical
              className="w-4 h-4 shrink-0"
              style={{ color: 'var(--accent-primary)' }}
            />
            <span>JEE Organic Functional Group Differentiator</span>
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Pick any two Class 11 / 12 compound classes to see every textbook wet-lab test that cleanly distinguishes them, including JEE Advanced exceptions.
          </p>
        </div>

        {/* Pair Selectors */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label
              htmlFor="lab-test-class-a"
              className="text-xs font-semibold text-[var(--text-secondary)]"
            >
              Compound A
            </label>
            <select
              id="lab-test-class-a"
              value={classA}
              onChange={(e) => setClassA(e.target.value as OrganicClassId)}
              className="w-full h-10 px-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)]"
            >
              {ORGANIC_TEST_CLASSES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label} — {c.example}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="lab-test-class-b"
              className="text-xs font-semibold text-[var(--text-secondary)]"
            >
              Compound B
            </label>
            <select
              id="lab-test-class-b"
              value={classB}
              onChange={(e) => setClassB(e.target.value as OrganicClassId)}
              className="w-full h-10 px-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)]"
            >
              {ORGANIC_TEST_CLASSES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label} — {c.example}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Classic JEE Pair Quick Buttons */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-[var(--text-muted)] mr-1">Classic JEE pairs:</span>
          {QUICK_JEE_PAIRS.map((pair) => (
            <button
              key={pair.label}
              type="button"
              onClick={() => {
                setClassA(pair.a);
                setClassB(pair.b);
              }}
              className="px-2.5 py-1 rounded-lg bg-[var(--bg-surface-muted)] hover:border-[var(--accent-primary)] border border-[var(--border-hairline)] text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              {pair.label}
            </button>
          ))}
        </div>

        {/* Distinguishing Results */}
        {classA === classB ? (
          <p className="text-xs text-[var(--text-muted)] p-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
            Select two different compound classes above to compare their lab test responses.
          </p>
        ) : distinguishing.length === 0 ? (
          <p className="text-xs text-[var(--text-secondary)] p-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
            No single binary test in the core matrix separates these two classes—use boiling point, derivative melting point, or IR/NMR spectroscopy.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3" data-testid="distinguishing-tests-list">
            {distinguishing.map(({ test, positiveForA, positiveForB }) => (
              <div
                key={test.id}
                className="p-4 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-strong)] space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                    {test.name}
                  </h3>
                  <span className="text-[11px] font-mono-tabular text-[var(--text-muted)] shrink-0">
                    {test.classLevel}
                  </span>
                </div>

                <p className="font-mono-tabular text-xs text-[var(--text-primary)]">
                  Reagent: {test.reagent}
                </p>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] flex items-center gap-1.5 min-w-0">
                    {positiveForA ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                    )}
                    <span className="truncate font-medium text-[var(--text-primary)]">
                      {metaA.label}: {positiveForA ? 'Positive' : 'Negative'}
                    </span>
                  </div>
                  <div className="p-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] flex items-center gap-1.5 min-w-0">
                    {positiveForB ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                    )}
                    <span className="truncate font-medium text-[var(--text-primary)]">
                      {metaB.label}: {positiveForB ? 'Positive' : 'Negative'}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-[var(--text-secondary)]">
                  <strong className="text-[var(--text-primary)]">Positive result:</strong>{' '}
                  {test.positiveObservation}
                </p>
                <p className="text-[11px] text-amber-700 dark:text-[#FBBF24] leading-relaxed">
                  JEE Exception: {test.jeeExceptionNote}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Complete Searchable Qualitative Analysis Reference */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
            Complete JEE Qualitative Lab Tests ({filteredAllTests.length})
          </h3>
          <div className="relative w-full sm:w-72">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter test, reagent, or exception..."
              aria-label="Filter organic lab tests"
              className="w-full h-9 pl-8 pr-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredAllTests.map((t) => (
            <div key={t.id} className="ios-card p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <p className="font-display text-xs font-bold text-[var(--text-primary)]">
                  {t.name}
                </p>
                <span className="font-mono-tabular text-[10px] text-[var(--text-muted)] shrink-0">
                  {t.classLevel}
                </span>
              </div>
              <p className="font-mono-tabular text-[11px]" style={{ color: 'var(--accent-primary)' }}>
                {t.reagent}
              </p>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {t.positiveObservation}
              </p>
              <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
                {t.jeeExceptionNote}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
