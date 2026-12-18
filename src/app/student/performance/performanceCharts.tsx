"use client";

import React, { useState } from 'react';

export interface StudyDay { date: string; active_seconds: number }
export interface HeatmapDay { date: string; active_seconds: number }

/** "2026-03-07" → "Mar 7" (falls back to the raw string when unparseable). */
export const formatDayLabel = (date: string) => {
  const d = new Date(date);
  return Number.isNaN(d.getTime()) ? date : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};

/** Lightweight SVG area sparkline for daily study time (no chart library). */
export function StudyTimeSparkline({ days, formatValue }: { days: StudyDay[]; formatValue: (seconds: number) => string }) {
  const gradientId = `study-spark-${React.useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const W = 100, H = 40;
  const maxSeconds = Math.max(0, ...days.map((d) => d.active_seconds ?? 0));
  const hasActivity = maxSeconds > 0;
  const points = days.map((day, i) => ({
    x: days.length > 1 ? (i / (days.length - 1)) * W : W / 2,
    y: H - 2 - (maxSeconds > 0 ? ((day.active_seconds ?? 0) / maxSeconds) * (H - 4) : 0),
    day,
  }));
  const fallbackY = points[0]?.y ?? H - 2;
  const plotted = points.length >= 2 ? points : [
    { x: 0, y: fallbackY, day: days[0] ?? { date: '', active_seconds: 0 } },
    { x: W, y: fallbackY, day: days[0] ?? { date: '', active_seconds: 0 } },
  ];
  const linePath = plotted.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' ');
  const areaPath = `M 0 ${H} ${plotted.map((p) => `L ${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' ')} L ${W} ${H} Z`;
  const peakPoint = hasActivity
    ? points.reduce((best, p) => ((p.day.active_seconds ?? 0) > (best.day.active_seconds ?? 0) ? p : best), points[0])
    : null;

  return (
    <div>
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="block w-full h-28" role="img" aria-label="Daily study time trend">
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#594fb6" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#594fb6" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          <path d={areaPath} fill={`url(#${gradientId})`} />
          <path d={linePath} fill="none" stroke={hasActivity ? '#594fb6' : '#d7d5e6'} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <div className="absolute inset-0 flex">
          {points.map((p, i) => (
            <div key={i} className="flex-1 h-full" title={`${formatDayLabel(p.day.date)}: ${formatValue(p.day.active_seconds ?? 0)}`} />
          ))}
        </div>
        {peakPoint && (
          <div
            className="absolute w-2.5 h-2.5 -ml-[5px] -mt-[5px] rounded-full bg-primary ring-2 ring-white pointer-events-none"
            style={{ left: `${(peakPoint.x / W) * 100}%`, top: `${(peakPoint.y / H) * 100}%` }}
            title={`Peak day: ${formatDayLabel(peakPoint.day.date)} (${formatValue(peakPoint.day.active_seconds ?? 0)})`}
          />
        )}
      </div>
      <div className="flex justify-between text-xs text-ink-soft/70 mt-2">
        <span>{days[0] ? formatDayLabel(days[0].date) : ''}</span>
        <span>{days.length > 0 ? formatDayLabel(days[days.length - 1].date) : ''}</span>
      </div>
    </div>
  );
}

/** Brand 5-step intensity scale: 0, <30m, 30–59m, 1–2h, 2h+. */
const HEATMAP_COLORS = ['#eeedf7', '#d9d5f1', '#b1a9e8', '#7b6fd8', '#463c9b'];
const heatmapLevelFor = (seconds: number) => {
  if (seconds >= 7200) return 4;
  if (seconds >= 3600) return 3;
  if (seconds >= 1800) return 2;
  if (seconds >= 60) return 1;
  return 0;
};
const parseDateKey = (date: string) => {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y || 1970, (m ?? 1) - 1, d ?? 1);
};
const isoDateOf = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** 12-week heatmap of daily study activity ending today. */
export function StudyHeatmap({ days, formatValue }: { days: HeatmapDay[]; formatValue: (seconds: number) => string }) {
  const WEEKS = 12;
  const [hoveredWeek, setHoveredWeek] = useState<number | null>(null);
  const [tooltip, setTooltip] = useState<{ x: number; y: number; date: string; seconds: number } | null>(null);

  const handleCellEnter = (week: number, cell: { date: string; seconds: number }, e: React.MouseEvent<HTMLDivElement>) => {
    setHoveredWeek(week);
    const grid = e.currentTarget.closest('[data-heatmap-grid]') as HTMLElement | null;
    const rect = grid ? grid.getBoundingClientRect() : e.currentTarget.getBoundingClientRect();
    const cellRect = e.currentTarget.getBoundingClientRect();
    setTooltip({ x: cellRect.left - rect.left + cellRect.width / 2, y: cellRect.top - rect.top, date: cell.date, seconds: cell.seconds });
  };
  const clearHover = () => { setHoveredWeek(null); setTooltip(null); };
  const byDate = new Map(days.map((d) => [d.date, d.active_seconds ?? 0]));

  const end = new Date();
  end.setHours(0, 0, 0, 0);
  const firstSunday = new Date(end);
  firstSunday.setDate(firstSunday.getDate() - firstSunday.getDay() - (WEEKS - 1) * 7);

  const columns: Array<Array<{ date: string; seconds: number } | null>> = [];
  const monthLabels: string[] = [];
  let lastLabeledMonth = '';
  for (let w = 0; w < WEEKS; w++) {
    const col: Array<{ date: string; seconds: number } | null> = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(firstSunday);
      d.setDate(d.getDate() + w * 7 + i);
      if (d > end) col.push(null);
      else {
        const key = isoDateOf(d);
        col.push({ date: key, seconds: byDate.get(key) ?? 0 });
      }
    }
    const month = col[0] ? parseDateKey(col[0].date).toLocaleDateString(undefined, { month: 'short' }) : '';
    if (month && month !== lastLabeledMonth) { monthLabels.push(month); lastLabeledMonth = month; }
    else monthLabels.push('');
    columns.push(col);
  }

  const cells = columns.flat().filter((c): c is { date: string; seconds: number } => c !== null);
  const totalSeconds = cells.reduce((sum, c) => sum + c.seconds, 0);
  const activeDays = cells.filter((c) => c.seconds > 0).length;

  return (
    <div className="overflow-x-auto">
      <div className="flex min-w-max" role="img" aria-label="12-week study activity heatmap">
        <div className="flex flex-col mr-1 w-7 shrink-0">
          <div className="h-4 mb-1" />
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d, i) => (
            <div key={d} className="h-3 mb-[3px] flex items-center text-[10px] leading-none text-ink-soft/60">{i % 2 === 1 ? d : ''}</div>
          ))}
        </div>
        <div className="relative">
          <div className="flex gap-[3px] mb-1 h-4">
            {monthLabels.map((label, w) => (
              <div key={w} className="w-3 text-[10px] leading-4 text-ink-soft/60 whitespace-nowrap">{label}</div>
            ))}
          </div>
          <div className="relative flex gap-[3px]" data-heatmap-grid onMouseLeave={clearHover}>
            {hoveredWeek !== null && (
              <div aria-hidden className="absolute -top-[3px] -bottom-[3px] w-4 rounded-[3px] bg-primary/10 pointer-events-none" style={{ left: hoveredWeek * 15 - 2 }} />
            )}
            {columns.map((col, w) => (
              <div
                key={w}
                className={`relative flex flex-col gap-[3px] rounded-[3px] transition-colors ${hoveredWeek === w ? 'bg-primary/10' : ''}`}
                onMouseEnter={() => { if (col.some((c) => c !== null)) setHoveredWeek(w); }}
              >
                {col.map((cell, i) =>
                  cell === null ? <div key={i} className="w-3 h-3" /> : (
                    <div
                      key={i}
                      className="w-3 h-3 rounded-[2px] cursor-pointer"
                      style={{ backgroundColor: HEATMAP_COLORS[heatmapLevelFor(cell.seconds)] }}
                      onMouseEnter={(e) => handleCellEnter(w, cell, e)}
                      onMouseLeave={clearHover}
                    />
                  ),
                )}
              </div>
            ))}
            {tooltip && (
              <div
                role="tooltip"
                className="absolute z-20 pointer-events-none px-2.5 py-1.5 rounded-lg bg-ink text-white text-xs whitespace-nowrap shadow-lg"
                style={{ left: tooltip.x, top: tooltip.y - 8, transform: 'translate(-50%, -100%)' }}
              >
                {formatDayLabel(tooltip.date)}: <span className="font-semibold">{tooltip.seconds > 0 ? formatValue(tooltip.seconds) : 'No study activity'}</span>
                <div className="absolute left-1/2 -translate-x-1/2 top-full w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-ink" />
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between mt-4 flex-wrap gap-2">
        <p className="text-xs text-ink-soft">
          Total: <span className="font-semibold text-ink">{formatValue(totalSeconds)}</span>
          <span className="mx-2 text-line">•</span>
          Active days: <span className="font-semibold text-ink">{activeDays}/{cells.length}</span>
        </p>
        <div className="flex items-center gap-1 text-[10px] text-ink-soft/70">
          Less
          {HEATMAP_COLORS.map((color) => <span key={color} className="w-3 h-3 rounded-[2px] inline-block" style={{ backgroundColor: color }} />)}
          More
        </div>
      </div>
    </div>
  );
}
