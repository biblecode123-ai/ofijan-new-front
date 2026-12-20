/**
 * Charts on quiz questions: the data an author types in the CMS and the
 * geometry to draw it as SVG. Pure functions so the CMS preview and the
 * website player draw exactly the same chart. Keep this file identical in
 * ofijan-cms and ofijan-new-front.
 */

export type QuizChartType = "bar" | "line" | "pie";

export interface QuizChartSeries {
  name: string;
  values: number[];
}

export interface QuizChartSpec {
  type: QuizChartType;
  title?: string;
  x_label?: string;
  y_label?: string;
  labels: string[];
  series: QuizChartSeries[];
}

export interface QuizTableSpec {
  caption?: string;
  headers: string[];
  rows: string[][];
}

export interface QuizMedia {
  chart?: QuizChartSpec | null;
  table?: QuizTableSpec | null;
}

/** Categorical colours in fixed order (validated light palette). */
export const CHART_COLORS = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#6a4ce2", "#ec4647"];

export const CHART_LIMITS = { labels: 20, series: 5, pieSlices: 8, tableColumns: 8, tableRows: 30 };

export function chartColor(index: number): string {
  return CHART_COLORS[index] ?? CHART_COLORS[CHART_COLORS.length - 1];
}

/** "1200" -> "1,200", "0.5" -> "0.5", trims float noise. */
export function formatChartValue(value: number): string {
  if (!Number.isFinite(value)) return "";
  const rounded = Math.round(value * 1000) / 1000;
  return rounded.toLocaleString("en-US", { maximumFractionDigits: 3 });
}

/** Round axis bounds and an even step that covers [min, max], always including 0. */
export function niceScale(min: number, max: number, maxTicks = 5): { min: number; max: number; step: number; ticks: number[] } {
  let lo = Math.min(0, min);
  let hi = Math.max(0, max);
  if (lo === hi) hi = lo + 1;
  const rough = (hi - lo) / Math.max(1, maxTicks);
  const magnitude = Math.pow(10, Math.floor(Math.log10(rough)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= rough) ?? 10 * magnitude;
  lo = Math.floor(lo / step) * step;
  hi = Math.ceil(hi / step) * step;
  const ticks: number[] = [];
  for (let t = lo; t <= hi + step / 2; t += step) ticks.push(Math.round(t / step) * step);
  return { min: lo, max: hi, step, ticks };
}

export interface PlotBox {
  width: number;
  height: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export function plotBox(width: number, height: number, chart: QuizChartSpec): PlotBox {
  return {
    width,
    height,
    left: chart.y_label ? 64 : 48,
    right: 16,
    top: 16,
    bottom: chart.x_label ? 56 : 40,
  };
}

export interface BarMark {
  x: number;
  y: number;
  width: number;
  height: number;
  value: number;
  label: string;
  series: string;
  seriesIndex: number;
}

export interface AxisTick {
  value: number;
  y: number;
}

export interface CategoryTick {
  label: string;
  x: number;
}

function valueExtent(chart: QuizChartSpec): [number, number] {
  const all = chart.series.flatMap((s) => s.values.slice(0, chart.labels.length).filter(Number.isFinite));
  if (all.length === 0) return [0, 1];
  return [Math.min(...all), Math.max(...all)];
}

function yScale(chart: QuizChartSpec, box: PlotBox) {
  const [lo, hi] = valueExtent(chart);
  const scale = niceScale(lo, hi);
  const innerH = box.height - box.top - box.bottom;
  const y = (v: number) => box.top + innerH - ((v - scale.min) / (scale.max - scale.min)) * innerH;
  return { scale, y, ticks: scale.ticks.map((value) => ({ value, y: y(value) })) };
}

/** Grouped bars: one group per label, one bar per series, 2px gap between bars. */
export function barLayout(chart: QuizChartSpec, box: PlotBox): { bars: BarMark[]; yTicks: AxisTick[]; categories: CategoryTick[]; baseline: number } {
  const { y, ticks } = yScale(chart, box);
  const innerW = box.width - box.left - box.right;
  const n = Math.max(1, chart.labels.length);
  const groupW = innerW / n;
  const seriesCount = Math.max(1, chart.series.length);
  const groupInner = groupW * 0.72;
  const gap = 2;
  const barW = Math.max(2, (groupInner - gap * (seriesCount - 1)) / seriesCount);
  const baseline = y(0);
  const bars: BarMark[] = [];
  chart.labels.forEach((label, i) => {
    const groupX = box.left + i * groupW + (groupW - groupInner) / 2;
    chart.series.forEach((s, si) => {
      const value = Number.isFinite(s.values[i]) ? s.values[i] : 0;
      const top = y(Math.max(0, value));
      const bottom = y(Math.min(0, value));
      bars.push({
        x: groupX + si * (barW + gap),
        y: top,
        width: barW,
        height: Math.max(0, bottom - top),
        value,
        label,
        series: s.name,
        seriesIndex: si,
      });
    });
  });
  const categories = chart.labels.map((label, i) => ({ label, x: box.left + i * groupW + groupW / 2 }));
  return { bars, yTicks: ticks, categories, baseline };
}

export interface LinePoint {
  x: number;
  y: number;
  value: number;
  label: string;
}

export function lineLayout(chart: QuizChartSpec, box: PlotBox): { lines: Array<{ name: string; seriesIndex: number; path: string; points: LinePoint[] }>; yTicks: AxisTick[]; categories: CategoryTick[] } {
  const { y, ticks } = yScale(chart, box);
  const innerW = box.width - box.left - box.right;
  const n = chart.labels.length;
  const x = (i: number) => (n <= 1 ? box.left + innerW / 2 : box.left + (i / (n - 1)) * innerW);
  const lines = chart.series.map((s, seriesIndex) => {
    const points = chart.labels.map((label, i) => {
      const value = Number.isFinite(s.values[i]) ? s.values[i] : 0;
      return { x: x(i), y: y(value), value, label };
    });
    const path = points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(" ");
    return { name: s.name, seriesIndex, path, points };
  });
  return { lines, yTicks: ticks, categories: chart.labels.map((label, i) => ({ label, x: x(i) })) };
}

export interface PieSlice {
  path: string;
  label: string;
  value: number;
  percent: number;
  color: string;
  labelX: number;
  labelY: number;
}

/** Donut slices from the first series, clockwise from 12 o'clock. */
export function pieLayout(chart: QuizChartSpec, cx: number, cy: number, radius: number, inner = radius * 0.55): PieSlice[] {
  const values = (chart.series[0]?.values ?? []).slice(0, chart.labels.length).map((v) => (Number.isFinite(v) && v > 0 ? v : 0));
  const total = values.reduce((a, b) => a + b, 0);
  if (total <= 0) return [];
  const point = (r: number, angle: number) => [cx + r * Math.sin(angle), cy - r * Math.cos(angle)];
  let start = 0;
  const slices: PieSlice[] = [];
  values.forEach((value, i) => {
    if (value <= 0) return;
    const sweep = (value / total) * Math.PI * 2;
    // A full circle can't be one arc; stop just short of it.
    const end = start + Math.min(sweep, Math.PI * 2 - 1e-4);
    const large = end - start > Math.PI ? 1 : 0;
    const [x1, y1] = point(radius, start);
    const [x2, y2] = point(radius, end);
    const [x3, y3] = point(inner, end);
    const [x4, y4] = point(inner, start);
    const f = (n: number) => n.toFixed(2);
    const path = `M${f(x1)},${f(y1)} A${f(radius)},${f(radius)} 0 ${large} 1 ${f(x2)},${f(y2)} L${f(x3)},${f(y3)} A${f(inner)},${f(inner)} 0 ${large} 0 ${f(x4)},${f(y4)} Z`;
    const [labelX, labelY] = point((radius + inner) / 2, start + sweep / 2);
    slices.push({ path, label: chart.labels[i] ?? "", value, percent: (value / total) * 100, color: chartColor(i), labelX, labelY });
    start += sweep;
  });
  return slices;
}

/** Shorten an axis label so it fits under its bar group. */
export function fitLabel(label: string, maxChars: number): string {
  if (label.length <= maxChars) return label;
  return `${label.slice(0, Math.max(1, maxChars - 1))}…`;
}

/** True when the chart has something to draw. */
export function chartHasData(chart: QuizChartSpec | null | undefined): chart is QuizChartSpec {
  return !!chart && chart.labels.length > 0 && chart.series.length > 0;
}
