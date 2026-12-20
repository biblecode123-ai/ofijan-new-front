import { test } from "node:test";
import assert from "node:assert/strict";
import { barLayout, chartColor, formatChartValue, lineLayout, niceScale, pieLayout, plotBox, type QuizChartSpec } from "./quizChart.ts";

const chart: QuizChartSpec = {
  type: "bar",
  labels: ["Jan", "Feb", "Mar"],
  series: [
    { name: "A", values: [10, 20, 30] },
    { name: "B", values: [5, -5, 15] },
  ],
};

test("axis steps are round and include zero", () => {
  assert.deepEqual(niceScale(3, 97), { min: 0, max: 100, step: 20, ticks: [0, 20, 40, 60, 80, 100] });
  assert.ok(niceScale(-12, 30).ticks[0] <= -12);
});

test("grouped bars keep a 2px gap and sit inside the plot", () => {
  const box = plotBox(640, 300, chart);
  const { bars, baseline } = barLayout(chart, box);
  assert.equal(bars.length, 6);
  assert.ok(Math.abs(bars[1].x - (bars[0].x + bars[0].width) - 2) < 1e-9);
  const negative = bars.find((b) => b.value === -5)!;
  assert.ok(Math.abs(negative.y - baseline) < 1e-9);
  for (const b of bars) assert.ok(b.x >= box.left && b.x + b.width <= 640 - box.right);
});

test("lines span the plot and pies split by share", () => {
  const box = plotBox(640, 300, chart);
  const { lines } = lineLayout({ ...chart, type: "line" }, box);
  assert.equal(lines[0].points[0].x, box.left);
  assert.equal(lines[0].points[2].x, 640 - box.right);
  const slices = pieLayout({ type: "pie", labels: ["x", "y", "z"], series: [{ name: "s", values: [1, 3, 0] }] }, 100, 100, 80);
  assert.deepEqual(slices.map((s) => Math.round(s.percent)), [25, 75]);
  assert.equal(slices[0].color, chartColor(0));
});

test("values are formatted for labels", () => {
  assert.equal(formatChartValue(1200), "1,200");
  assert.equal(formatChartValue(0.1 + 0.2), "0.3");
});
