import React, { useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { JEE_SYLLABUS_CHAPTERS } from '../data/jeeSyllabus';

interface StudioMasteryChartProps {
  masteredTopicIds: string[];
  organicQuestionCount: number;
  inorganicQuestionCount: number;
  physicalQuestionCount: number;
  flashcardCount: number;
  onOpenOrganic: () => void;
}

export const StudioMasteryChart: React.FC<StudioMasteryChartProps> = ({
  masteredTopicIds,
  organicQuestionCount,
  inorganicQuestionCount,
  physicalQuestionCount,
  flashcardCount,
  onOpenOrganic,
}) => {
  const [selectedIdx, setSelectedIdx] = useState<number>(2);

  const chapterData = useMemo(() => {
    const masteredSet = new Set(masteredTopicIds);
    const slice = JEE_SYLLABUS_CHAPTERS.slice(0, 8);
    const maxTopics = Math.max(...slice.map((c) => c.topics.length), 1);

    return slice.map((ch, idx) => {
      const done = ch.topics.filter((t) => masteredSet.has(t.id)).length;
      const masteryPct = Math.round((done / Math.max(1, ch.topics.length)) * 100);
      const weightPct = Math.round((ch.topics.length / maxTopics) * 100);
      return {
        idx,
        code: `C${ch.number}`,
        shortTitle: ch.title.replace(/^Chapter \d+:\s*/i, '').split(/[:(—-]/)[0].trim(),
        topicCount: ch.topics.length,
        done,
        masteryPct,
        weightPct,
      };
    });
  }, [masteredTopicIds]);

  const active = chapterData[selectedIdx] ?? chapterData[0];

  // SVG chart geometry (viewBox 0 0 420 156)
  const plotLeft = 34;
  const plotRight = 406;
  const plotTop = 16;
  const plotBottom = 126;
  const plotW = plotRight - plotLeft;
  const plotH = plotBottom - plotTop;
  const stepX = plotW / chapterData.length;

  // Smooth quadratic trend line across syllabus density + mastery
  const points = chapterData.map((d, i) => {
    const cx = plotLeft + stepX * i + stepX / 2;
    const displayVal = d.masteryPct > 0 ? d.masteryPct : Math.max(22, Math.round(d.weightPct * 0.72));
    const cy = plotBottom - (displayVal / 100) * plotH;
    return { cx, cy, displayVal, ...d };
  });

  const smoothCurvePath = useMemo(() => {
    if (points.length === 0) return '';
    return points.reduce((acc, pt, idx) => {
      if (idx === 0) return `M ${pt.cx.toFixed(1)} ${pt.cy.toFixed(1)}`;
      const prev = points[idx - 1];
      const midX = ((prev.cx + pt.cx) / 2).toFixed(1);
      return `${acc} C ${midX} ${prev.cy.toFixed(1)}, ${midX} ${pt.cy.toFixed(1)}, ${pt.cx.toFixed(1)} ${pt.cy.toFixed(1)}`;
    }, '');
  }, [points]);

  const areaPath = useMemo(() => {
    if (!smoothCurvePath || points.length === 0) return '';
    const first = points[0];
    const last = points[points.length - 1];
    return `${smoothCurvePath} L ${last.cx.toFixed(1)} ${plotBottom} L ${first.cx.toFixed(1)} ${plotBottom} Z`;
  }, [smoothCurvePath, points]);

  const totalItems =
    organicQuestionCount + inorganicQuestionCount + physicalQuestionCount + flashcardCount;

  return (
    <div className="ios-card p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[var(--text-muted)]">
            03 · Syllabus Progress
          </p>
          <h2 className="font-editorial text-xl font-medium text-[var(--text-primary)] mt-0.5">
            Organic Mastery Curve
          </h2>
          <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)] mt-1 min-w-0">
            <span className="font-medium text-[var(--text-primary)] truncate">
              {active.code} {active.shortTitle}
            </span>
            <span aria-hidden="true" className="shrink-0">·</span>
            <span className="font-mono-tabular whitespace-nowrap shrink-0">
              {active.done}/{active.topicCount} ({active.masteryPct}%)
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenOrganic}
          className="text-xs font-semibold hover:underline underline-offset-4 whitespace-nowrap shrink-0 flex items-center gap-0.5 cursor-pointer"
          style={{ color: 'var(--accent-primary)' }}
        >
          <span>All 14</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Precision SVG Area + Column Graph */}
      <div className="pt-1">
        <svg
          viewBox="0 0 420 154"
          className="w-full h-36 overflow-visible"
          role="img"
          aria-label="Organic chemistry chapter syllabus density and mastery progress chart"
        >
          <defs>
            <linearGradient id="studioMasteryAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent-primary)" stopOpacity="0.28" />
              <stop offset="100%" stopColor="var(--accent-primary)" stopOpacity="0.01" />
            </linearGradient>
            <linearGradient id="studioBarActiveGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent-secondary)" stopOpacity="0.95" />
              <stop offset="100%" stopColor="var(--accent-primary)" stopOpacity="0.88" />
            </linearGradient>
          </defs>

          {/* Horizontal Y-Axis Reference Grid */}
          {[0, 50, 100].map((tick) => {
            const y = plotBottom - (tick / 100) * plotH;
            return (
              <g key={tick}>
                <line
                  x1={plotLeft}
                  y1={y}
                  x2={plotRight}
                  y2={y}
                  stroke="currentColor"
                  strokeOpacity={tick === 0 ? 0.2 : 0.1}
                  strokeDasharray={tick === 0 ? undefined : '3 3'}
                />
                <text
                  x={plotLeft - 6}
                  y={y + 3}
                  textAnchor="end"
                  fill="currentColor"
                  opacity="0.55"
                  className="text-[9px] font-mono-tabular"
                >
                  {tick}%
                </text>
              </g>
            );
          })}

          {/* Area fill beneath syllabus weight curve */}
          <path d={areaPath} fill="url(#studioMasteryAreaGrad)" />

          {/* Column bars & interactive hit zones */}
          {points.map((pt) => {
            const isSelected = pt.idx === selectedIdx;
            const barW = 16;
            const barH = Math.max(8, plotBottom - pt.cy);
            return (
              <g
                key={pt.code}
                className="cursor-pointer"
                onMouseEnter={() => setSelectedIdx(pt.idx)}
                onClick={() => setSelectedIdx(pt.idx)}
              >
                <rect
                  x={pt.cx - stepX / 2}
                  y={plotTop}
                  width={stepX}
                  height={plotH + 24}
                  fill="transparent"
                />
                <rect
                  x={pt.cx - barW / 2}
                  y={pt.cy}
                  width={barW}
                  height={barH}
                  rx="5"
                  fill={
                    pt.masteryPct > 0 || isSelected
                      ? 'url(#studioBarActiveGrad)'
                      : 'var(--accent-primary)'
                  }
                  opacity={pt.masteryPct > 0 ? 0.95 : isSelected ? 0.8 : 0.24}
                />
                <text
                  x={pt.cx}
                  y={plotBottom + 16}
                  textAnchor="middle"
                  fill={isSelected ? 'var(--text-primary)' : 'currentColor'}
                  opacity={isSelected ? 1 : 0.6}
                  className="text-[9.5px] font-mono-tabular font-semibold"
                >
                  {pt.code}
                </text>
              </g>
            );
          })}

          {/* Smooth trend curve */}
          <path
            d={smoothCurvePath}
            fill="none"
            stroke="var(--accent-secondary)"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Highlighted data node */}
          {points.map((pt) => {
            const isSelected = pt.idx === selectedIdx;
            return (
              <g key={`node-${pt.code}`} pointerEvents="none">
                {isSelected && (
                  <circle
                    cx={pt.cx}
                    cy={pt.cy}
                    r="8"
                    fill="var(--accent-primary)"
                    fillOpacity="0.24"
                  />
                )}
                <circle
                  cx={pt.cx}
                  cy={pt.cy}
                  r={isSelected ? 4.2 : 2.6}
                  fill={isSelected ? 'var(--accent-secondary)' : 'var(--bg-surface)'}
                  stroke="var(--accent-primary)"
                  strokeWidth="1.8"
                />
              </g>
            );
          })}
        </svg>
      </div>

      {/* JEE Practice Bank Proportional Bar */}
      <div className="space-y-1.5 pt-0.5">
        <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
          <span>JEE Bank Distribution</span>
          <span className="font-mono-tabular font-semibold text-[var(--text-secondary)]">
            {totalItems} total items
          </span>
        </div>
        <div className="h-2 rounded-full overflow-hidden flex gap-0.5 bg-[var(--bg-surface-muted)]">
          <div
            style={{ width: `${(organicQuestionCount / totalItems) * 100}%` }}
            className="bg-indigo-500 h-full"
            title={`Organic: ${organicQuestionCount} Qs`}
          />
          <div
            style={{ width: `${(inorganicQuestionCount / totalItems) * 100}%` }}
            className="bg-cyan-500 h-full"
            title={`Inorganic: ${inorganicQuestionCount} Qs`}
          />
          <div
            style={{ width: `${(physicalQuestionCount / totalItems) * 100}%` }}
            className="bg-emerald-500 h-full"
            title={`Physical: ${physicalQuestionCount} Qs`}
          />
          <div
            style={{ width: `${(flashcardCount / totalItems) * 100}%` }}
            className="bg-amber-500 h-full"
            title={`Stereo Cards: ${flashcardCount}`}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] text-[var(--text-muted)]">
          <span className="tabular-nums">Org {organicQuestionCount}</span>
          <span className="tabular-nums">Inorg {inorganicQuestionCount}</span>
          <span className="tabular-nums">Phys {physicalQuestionCount}</span>
          <span className="tabular-nums">SRS {flashcardCount}</span>
        </div>
      </div>
    </div>
  );
};
