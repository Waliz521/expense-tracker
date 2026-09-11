import { useMemo } from 'react';
import { X } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { TooltipProps } from 'recharts';
import { getCategoryById, isWealthCategory, type CategoryId } from '../../lib/categories';
import type { ExpenseEntry } from '../../lib/db';
import { buildNoteBreakdownForCategory, FOOD_NOTE_GROUPING_CATEGORIES } from '../../lib/noteGrouping';
import type { ConvertFn } from '../../lib/exchangeRates';
import { getCategoryCardTheme } from '../../lib/categoryCardThemes';
import {
  breakdownChartHeight,
  collapseBreakdownForChart,
  truncateAxisLabel,
  type BreakdownBarRow,
} from './breakdownChartUtils';

function BreakdownTooltip({
  active,
  payload,
  formatCurrency,
}: TooltipProps<number, string> & { formatCurrency: (n: number) => string }) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload as BreakdownBarRow | undefined;
  if (!row) return null;

  return (
    <div className="rounded-xl border border-surface-200 bg-white/95 px-3 py-2.5 text-sm shadow-lg backdrop-blur dark:border-surface-700 dark:bg-surface-900/95">
      <p className="font-semibold text-surface-800 dark:text-surface-200">{row.name}</p>
      <p className="mt-1 font-medium text-surface-900 dark:text-white">{formatCurrency(row.total)}</p>
      <p className="mt-0.5 text-xs text-surface-500">
        {row.percentage.toFixed(1)}% · {row.count} transaction{row.count === 1 ? '' : 's'}
      </p>
    </div>
  );
}

interface CategoryNoteBreakdownPanelProps {
  categoryId: CategoryId;
  rangeLabel: string;
  formatCurrency: (n: number) => string;
  convert: ConvertFn;
  expenses: ExpenseEntry[];
  onClose: () => void;
}

export function CategoryNoteBreakdownPanel({
  categoryId,
  rangeLabel,
  formatCurrency,
  convert,
  expenses,
  onClose,
}: CategoryNoteBreakdownPanelProps) {
  const theme = getCategoryCardTheme(categoryId);

  const livingExpenses = useMemo(
    () => expenses.filter((e) => !isWealthCategory(e.categoryId)),
    [expenses]
  );

  const allRows: BreakdownBarRow[] = useMemo(() => {
    const notes = buildNoteBreakdownForCategory(livingExpenses, categoryId, convert);
    return notes.map((n, i) => ({
      key: `${n.key}-${i}`,
      name: n.label,
      total: n.total,
      count: n.count,
      percentage: n.percentage,
      fill: theme.chartFills[i % theme.chartFills.length],
    }));
  }, [livingExpenses, categoryId, convert, theme.chartFills]);

  const chartData = useMemo(
    () => collapseBreakdownForChart(allRows, undefined, theme.chartOtherFill),
    [allRows, theme.chartOtherFill]
  );
  const chartHeight = breakdownChartHeight(chartData.length);
  const catLabel = getCategoryById(categoryId).label;
  const chartNote =
    allRows.length > chartData.length
      ? `Chart shows top ${chartData.length - 1} groups; scroll the list for all ${allRows.length}.`
      : null;

  return (
    <div
      className={`animate-fade-in overflow-hidden rounded-2xl border bg-gradient-to-br shadow-sm backdrop-blur-xl ${theme.border} ${theme.panelSurface}`}
      role="region"
      aria-label={`${catLabel} breakdown`}
    >
      <div className={`flex items-start justify-between gap-3 border-b px-4 py-3 ${theme.panelHeaderBorder}`}>
        <div>
          <h3 className={`font-display text-base font-bold ${theme.headerTitle}`}>{catLabel}</h3>
          <p className="mt-0.5 text-xs text-surface-500">{rangeLabel}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-surface-500 transition hover:bg-surface-100 hover:text-surface-800 dark:hover:bg-surface-800 dark:hover:text-surface-200"
          aria-label="Close breakdown"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <p className="px-4 pb-1 pt-2 text-xs text-surface-500 dark:text-surface-400">
        {FOOD_NOTE_GROUPING_CATEGORIES.includes(categoryId)
          ? 'Food totals group by place: start notes with the restaurant name, then what you ordered (e.g. “Cheezious zinger”). “Chicken” is ignored when reading words.'
          : 'Totals grouped when notes share the same word (e.g. all entries mentioning Cursor).'}
      </p>
      {chartNote && <p className="px-4 pb-2 text-xs text-surface-400">{chartNote}</p>}

      {allRows.length === 0 ? (
        <p className="px-4 pb-6 text-sm text-surface-500">No expenses in this category for this range.</p>
      ) : (
        <>
          <div className="px-2 pb-4 sm:px-4" style={{ height: chartHeight }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
                barCategoryGap="24%"
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} className="stroke-surface-200 dark:stroke-surface-700" />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11, fill: '#78716c' }}
                  tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v))}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={148}
                  tick={{ fontSize: 11, fill: '#57534e' }}
                  interval={0}
                  tickFormatter={(v) => truncateAxisLabel(String(v))}
                />
                <Tooltip content={<BreakdownTooltip formatCurrency={formatCurrency} />} cursor={{ fill: 'rgba(0,0,0,0.04)' }} />
                <Bar dataKey="total" radius={[0, 6, 6, 0]} maxBarSize={26} animationDuration={550} animationEasing="ease-out">
                  {chartData.map((entry) => (
                    <Cell key={entry.key} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className={`border-t ${theme.panelSectionBorder}`}>
            <p className="px-4 pb-2 pt-3 text-xs font-semibold uppercase tracking-wide text-surface-500">
              All groups ({allRows.length})
            </p>
            <ul className="max-h-72 overflow-y-auto px-4 pb-3 sm:max-h-80">
              {allRows.map((row) => (
                <li key={row.key} className="flex items-center justify-between gap-3 border-b border-surface-100 py-2 text-sm last:border-0 dark:border-surface-800">
                  <span className="min-w-0 truncate text-surface-700 dark:text-surface-300" title={row.name}>
                    {row.name}
                  </span>
                  <span className="shrink-0 font-medium text-surface-900 dark:text-white">
                    {formatCurrency(row.total)}
                    <span className="ml-2 text-xs font-normal text-surface-500">{row.percentage.toFixed(0)}%</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
