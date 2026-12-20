import React from "react";
import {
  barLayout,
  chartColor,
  chartHasData,
  fitLabel,
  formatChartValue,
  lineLayout,
  pieLayout,
  plotBox,
  type QuizChartSpec,
} from "@/shared/lib/quizChart";

/**
 * Draws a quiz question's chart as SVG. Keep this file identical in
 * ofijan-cms and ofijan-new-front so the preview matches what students see.
 * Text uses currentColor so it follows the page's light or dark theme.
 */
const W = 640;
const H = 300;

function Legend({ chart }: { chart: QuizChartSpec }) {
  if (chart.series.length < 2) return null;
  return (
    <ul className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs" aria-label="Legend">
      {chart.series.map((s, i) => (
        <li key={i} className="inline-flex items-center gap-1.5">
          <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: chartColor(i) }} />
          {s.name}
        </li>
      ))}
    </ul>
  );
}

function DataTable({ chart }: { chart: QuizChartSpec }) {
  return (
    <details className="mt-2 text-xs">
      <summary className="cursor-pointer select-none opacity-70">Show the numbers</summary>
      <div className="mt-1 overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr>
              <th className="border-b px-2 py-1 font-semibold">{chart.x_label || "Label"}</th>
              {chart.series.map((s, i) => (
                <th key={i} className="border-b px-2 py-1 text-right font-semibold">
                  {s.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {chart.labels.map((label, li) => (
              <tr key={li}>
                <td className="border-b px-2 py-1">{label}</td>
                {chart.series.map((s, si) => (
                  <td key={si} className="border-b px-2 py-1 text-right tabular-nums">
                    {formatChartValue(s.values[li] ?? 0)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

function Axes({
  box,
  yTicks,
  categories,
  chart,
}: {
  box: ReturnType<typeof plotBox>;
  yTicks: Array<{ value: number; y: number }>;
  categories: Array<{ label: string; x: number }>;
  chart: QuizChartSpec;
}) {
  const maxChars = Math.max(3, Math.floor((W - box.left - box.right) / Math.max(1, categories.length) / 7));
  return (
    <g fontSize={12} fill="currentColor">
      {yTicks.map((t) => (
        <g key={t.value}>
          <line x1={box.left} x2={W - box.right} y1={t.y} y2={t.y} stroke="currentColor" strokeOpacity={t.value === 0 ? 0.45 : 0.12} />
          <text x={box.left - 8} y={t.y} textAnchor="end" dominantBaseline="middle" fillOpacity={0.7}>
            {formatChartValue(t.value)}
          </text>
        </g>
      ))}
      {categories.map((c, i) => (
        <text key={i} x={c.x} y={H - box.bottom + 18} textAnchor="middle" fillOpacity={0.8}>
          <title>{c.label}</title>
          {fitLabel(c.label, maxChars)}
        </text>
      ))}
      {chart.x_label && (
        <text x={box.left + (W - box.left - box.right) / 2} y={H - 10} textAnchor="middle" fontWeight={600} fillOpacity={0.8}>
          {chart.x_label}
        </text>
      )}
      {chart.y_label && (
        <text
          transform={`translate(14 ${box.top + (H - box.top - box.bottom) / 2}) rotate(-90)`}
          textAnchor="middle"
          fontWeight={600}
          fillOpacity={0.8}
        >
          {chart.y_label}
        </text>
      )}
    </g>
  );
}

export function QuizChart({ chart, className }: { chart: QuizChartSpec | null | undefined; className?: string }) {
  if (!chartHasData(chart)) return null;
  const title = chart.title?.trim();
  const description = `${chart.type} chart${title ? `: ${title}` : ""}`;

  let body: React.ReactNode;
  if (chart.type === "pie") {
    const slices = pieLayout(chart, W / 2, H / 2, 120);
    body = (
      <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
        <svg viewBox={`${W / 2 - 130} ${H / 2 - 130} 260 260`} className="h-56 w-56 shrink-0" role="img" aria-label={description}>
          {slices.map((s, i) => (
            <path key={i} d={s.path} fill={s.color} stroke="var(--quiz-chart-surface, #fff)" strokeWidth={2}>
              <title>{`${s.label}: ${formatChartValue(s.value)} (${s.percent.toFixed(1)}%)`}</title>
            </path>
          ))}
        </svg>
        <ul className="space-y-1 text-sm">
          {slices.map((s, i) => (
            <li key={i} className="flex items-center gap-2">
              <span aria-hidden className="inline-block h-3 w-3 rounded-sm" style={{ background: s.color }} />
              <span>{s.label}</span>
              <span className="tabular-nums opacity-70">
                {formatChartValue(s.value)} ({s.percent.toFixed(1)}%)
              </span>
            </li>
          ))}
        </ul>
      </div>
    );
  } else if (chart.type === "line") {
    const box = plotBox(W, H, chart);
    const { lines, yTicks, categories } = lineLayout(chart, box);
    const totalPoints = lines.reduce((n, l) => n + l.points.length, 0);
    const showValues = totalPoints <= 16;
    body = (
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={description}>
        <Axes box={box} yTicks={yTicks} categories={categories} chart={chart} />
        {lines.map((line) => (
          <g key={line.seriesIndex}>
            <path d={line.path} fill="none" stroke={chartColor(line.seriesIndex)} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            {line.points.map((p, i) => (
              <g key={i}>
                <circle cx={p.x} cy={p.y} r={4} fill={chartColor(line.seriesIndex)} stroke="var(--quiz-chart-surface, #fff)" strokeWidth={2} />
                {/* Larger invisible target for the hover tip. */}
                <circle cx={p.x} cy={p.y} r={12} fill="transparent">
                  <title>{`${line.name}, ${p.label}: ${formatChartValue(p.value)}`}</title>
                </circle>
                {showValues && (
                  <text x={p.x} y={p.y - 10} textAnchor="middle" fontSize={11} fill="currentColor" fillOpacity={0.85}>
                    {formatChartValue(p.value)}
                  </text>
                )}
              </g>
            ))}
          </g>
        ))}
      </svg>
    );
  } else {
    const box = plotBox(W, H, chart);
    const { bars, yTicks, categories } = barLayout(chart, box);
    const showValues = bars.length <= 16;
    body = (
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={description}>
        <Axes box={box} yTicks={yTicks} categories={categories} chart={chart} />
        {bars.map((b, i) => {
          const r = Math.min(4, b.width / 2, b.height);
          const up = b.value >= 0;
          // Round only the data end; the baseline end stays square.
          const d = up
            ? `M${b.x},${b.y + b.height} V${b.y + r} Q${b.x},${b.y} ${b.x + r},${b.y} H${b.x + b.width - r} Q${b.x + b.width},${b.y} ${b.x + b.width},${b.y + r} V${b.y + b.height} Z`
            : `M${b.x},${b.y} V${b.y + b.height - r} Q${b.x},${b.y + b.height} ${b.x + r},${b.y + b.height} H${b.x + b.width - r} Q${b.x + b.width},${b.y + b.height} ${b.x + b.width},${b.y + b.height - r} V${b.y} Z`;
          return (
            <g key={i}>
              <path d={d} fill={chartColor(b.seriesIndex)}>
                <title>{`${chart.series.length > 1 ? `${b.series}, ` : ""}${b.label}: ${formatChartValue(b.value)}`}</title>
              </path>
              {showValues && (
                <text
                  x={b.x + b.width / 2}
                  y={up ? b.y - 6 : b.y + b.height + 14}
                  textAnchor="middle"
                  fontSize={11}
                  fill="currentColor"
                  fillOpacity={0.85}
                >
                  {formatChartValue(b.value)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    );
  }

  return (
    <figure className={className} data-testid="quiz-chart">
      {title && <figcaption className="mb-2 text-center text-sm font-semibold">{title}</figcaption>}
      {body}
      {chart.type !== "pie" && <Legend chart={chart} />}
      <DataTable chart={chart} />
    </figure>
  );
}

export default QuizChart;
