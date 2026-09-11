export const BREAKDOWN_CHART_MAX_BARS = 12;
const BAR_ROW_PX = 36;

export interface BreakdownBarRow {
  key: string;
  name: string;
  total: number;
  count: number;
  percentage: number;
  fill: string;
}

export function truncateAxisLabel(label: string, max = 22): string {
  if (label.length <= max) return label;
  return `${label.slice(0, max - 1)}…`;
}

/** Top groups for the chart; remaining rows roll into one “Other” bar. */
export function collapseBreakdownForChart(
  rows: BreakdownBarRow[],
  maxBars = BREAKDOWN_CHART_MAX_BARS,
  otherFill = '#d6d3d1'
): BreakdownBarRow[] {
  if (rows.length <= maxBars) return rows;

  const visibleCount = maxBars - 1;
  const top = rows.slice(0, visibleCount);
  const rest = rows.slice(visibleCount);
  const otherTotal = rest.reduce((s, r) => s + r.total, 0);
  const otherCount = rest.reduce((s, r) => s + r.count, 0);
  const otherPct = rest.reduce((s, r) => s + r.percentage, 0);

  return [
    ...top,
    {
      key: '__other__',
      name: `Other (${rest.length} groups)`,
      total: otherTotal,
      count: otherCount,
      percentage: otherPct,
      fill: otherFill,
    },
  ];
}

export function breakdownChartHeight(barCount: number): number {
  return Math.min(Math.max(barCount * BAR_ROW_PX + 40, 180), 440);
}
