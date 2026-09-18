"use client";
import { useState } from 'react';
type HeatmapDay = { date: string; active_seconds: number };
const formatDayLabel = (date: string) => {
  const d = new Date(date);
  return Number.isNaN(d.getTime()) ? date : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};

/**
 * Lightweight SVG area sparkline for daily study time — no chart library.
 * Stretches full-width via a non-uniform viewBox; strokes stay crisp with
 * vectorEffect="non-scaling-stroke", and the peak-day marker is an HTML
 * overlay so it isn't distorted by the scaling.
 */
function StudyTimeSparkline({ days, formatValue }: { days: StudyDay[]; formatValue: (seconds: number) => string }) {
  const gradientId = `study-spark-${React.useId().replace(/[^a-zA-Z0-9]/g, '')}`;
const HEATMAP_COLORS = ['#ebedf0', '#9be9a8', '#40c463', '#30a14e', '#216e39'];

const heatmapLevelFor = (seconds: number) => {
  if (seconds >= 7200) return 4;
  if (seconds >= 3600) return 3;
  if (seconds >= 1800) return 2;
  if (seconds >= 60) return 1;
  return 0;
};

/** Parses a "YYYY-MM-DD" key as a LOCAL date (new Date() would treat it as UTC and shift the day). */
const parseDateKey = (date: string) => {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y || 1970, (m ?? 1) - 1, d ?? 1);
};

const isoDateOf = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/**
 * 12-week GitHub-style heatmap of daily study activity — columns are weeks
 * (Sun–Sat rows) ending today, future days in the current week render as
 * blanks. Colors are inline styles so no Tailwind class is needed per level.
 */
function StudyHeatmap({ days, formatValue }: { days: HeatmapDay[]; formatValue: (seconds: number) => string }) {
  const WEEKS = 12;

  /** Index of the hovered week column (null = none hovered). Drives both the
   *  column highlight and the floating tooltip — one shared hover state so a
   *  single `onMouseLeave` on the grid hides everything. */
  const [hoveredWeek, setHoveredWeek] = useState<number | null>(null);
  /** Tooltip position + content (only set while a cell is hovered). */
  const [tooltip, setTooltip] = useState<{ x: number; y: number; date: string; seconds: number } | null>(null);

  const handleCellEnter = (week: number, cell: { date: string; seconds: number }, e: React.MouseEvent<HTMLDivElement>) => {
    setHoveredWeek(week);
    const grid = e.currentTarget.closest('[data-heatmap-grid]') as HTMLElement | null;
    const rect = grid ? grid.getBoundingClientRect() : e.currentTarget.getBoundingClientRect();
    const cellRect = e.currentTarget.getBoundingClientRect();
    setTooltip({
      // Anchor near the pointer (above the cell), relative to the grid so the
      // absolutely-positioned tooltip stays glued to the heatmap when scrolled.
      x: cellRect.left - rect.left + cellRect.width / 2,
      y: cellRect.top - rect.top,
      date: cell.date,
      seconds: cell.seconds,
    });
  };

  const handleCellLeave = () => {
    setHoveredWeek(null);
    setTooltip(null);
  };

  const handleGridLeave = () => {
    setHoveredWeek(null);
    setTooltip(null);
  };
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
      if (d > end) {
        col.push(null);
      } else {
        const key = isoDateOf(d);
        col.push({ date: key, seconds: byDate.get(key) ?? 0 });
      }
    }
    // Label a column when its week opens a new month (GitHub-style). Compare
    // against the last LABELED month, not the previous column — consecutive
    // week-start Sundays often fall in the same month.
    const month = col[0] ? parseDateKey(col[0].date).toLocaleDateString(undefined, { month: 'short' }) : '';
    if (month && month !== lastLabeledMonth) {
      monthLabels.push(month);
      lastLabeledMonth = month;
    } else {
      monthLabels.push('');
    }
    columns.push(col);
  }

  const cells = columns.flat().filter((c): c is { date: string; seconds: number } => c !== null);
  const totalSeconds = cells.reduce((sum, c) => sum + c.seconds, 0);
  const activeDays = cells.filter((c) => c.seconds > 0).length;

  return (
    <div className="overflow-x-auto">
      <div className="flex min-w-max" role="img" aria-label="12-week study activity heatmap">
        {/* Weekday gutter — labels on Mon/Wed/Fri rows, spacer matches the month-label row height */}
        <div className="flex flex-col mr-1 w-7 shrink-0">
          <div className="h-4 mb-1" />
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d, i) => (
            <div key={d} className="h-3 mb-[3px] flex items-center text-[10px] leading-none text-gray-400">
              {i % 2 === 1 ? d : ''}
            </div>
          ))}
        </div>
        <div className="relative">
          <div className="flex gap-[3px] mb-1 h-4">
            {monthLabels.map((label, w) => (
              <div key={w} className="w-3 text-[10px] leading-4 text-gray-400 whitespace-nowrap">{label}</div>
            ))}
          </div>
          <div className="relative flex gap-[3px]" data-heatmap-grid onMouseLeave={handleGridLeave}>
            {/* Week-column highlight — a single absolutely-positioned band sits
                behind the hovered column (one element instead of 84 re-styled
                cells, so hovering repaints almost nothing). */}
            {hoveredWeek !== null && (
              <div
                aria-hidden
                className="absolute -top-[3px] -bottom-[3px] w-4 rounded-[3px] bg-primary/10 pointer-events-none"
                style={{ left: hoveredWeek * 15 - 2 }}
              />
            )}
            {columns.map((col, w) => (
              <div
                key={w}
                className={`relative flex flex-col gap-[3px] rounded-[3px] transition-colors ${
                  hoveredWeek === w ? 'bg-primary/10' : ''
                }`}
                onMouseEnter={(e) => {
                  // Only activate on the real cells (blanks shouldn't highlight).
                  if (col.some((c) => c !== null)) setHoveredWeek(w);
                }}
              >
                {col.map((cell, i) =>
                  cell === null ? (
                    <div key={i} className="w-3 h-3" />
                  ) : (
                    <div
                      key={i}
                      className="w-3 h-3 rounded-[2px] cursor-pointer"
                      style={{ backgroundColor: HEATMAP_COLORS[heatmapLevelFor(cell.seconds)] }}
                      onMouseEnter={(e) => handleCellEnter(w, cell, e)}
                      onMouseLeave={handleCellLeave}
                    />
                  ),
                )}
              </div>
            ))}
            {/* Floating tooltip — replaces the native `title` so it can be
                styled, positioned above the hovered cell, and never lags. */}
            {tooltip && (
              <div
                role="tooltip"
                className="absolute z-20 pointer-events-none -translate-x-1/2 px-2.5 py-1.5 rounded-lg bg-gray-900 text-white text-xs whitespace-nowrap shadow-lg"
                style={{
                  left: tooltip.x,
                  top: tooltip.y - 8,
                  transform: 'translate(-50%, -100%)',
                }}
              >
                {formatDayLabel(tooltip.date)}:{' '}
                <span className="font-semibold">
                  {tooltip.seconds > 0 ? formatValue(tooltip.seconds) : 'No study activity'}
                </span>
                <div className="absolute left-1/2 -translate-x-1/2 top-full w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-gray-900" />
              </div>
            )}
          </div>
        </div>

export default function HeatmapHoverTestPage() {
  const days: HeatmapDay[] = Array.from({ length: 84 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (83 - i));
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return { date: key, active_seconds: [0, 300, 900, 2400, 5400][Math.floor(Math.random() * 5)] };
  });
  const formatValue = (s: number) => {
    const m = Math.round(s / 60);
    return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`;
  };
  return (
    <div className="p-10 bg-white min-h-screen">
      <h1 className="text-lg font-bold mb-4">Heatmap hover test</h1>
      <StudyHeatmap days={days} formatValue={formatValue} />
    </div>
  );
}
