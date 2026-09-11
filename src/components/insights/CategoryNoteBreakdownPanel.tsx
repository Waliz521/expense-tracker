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

const NOTE_FILLS = ['#d97706', '#f59e0b', '#fbbf24', '#fcd34d', '#fde68a'];

interface ChartRow {
  key: string;
  name: string;
  total: number;
  count: number;
  percentage: number;
  fill: string;
}

function BreakdownTooltip({
  active,
  payload,
  formatCurrency,
}: TooltipProps<number, string> & { formatCurrency: (n: number) => string }) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload as ChartRow | undefined;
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
  const livingExpenses = useMemo(
    () => expenses.filter((e) => !isWealthCategory(e.categoryId)),
    [expenses]
  );

  const chartData: ChartRow[] = useMemo(() => {
    const notes = buildNoteBreakdownForCategory(livingExpenses, categoryId, convert);
    return notes.map((n, i) => ({
      key: n.key,
      name: n.label,
      total: n.total,
      count: n.count,
      percentage: n.percentage,
      fill: NOTE_FILLS[i % NOTE_FILLS.length],
    }));
  }, [livingExpenses, categoryId, convert]);

  const catLabel = getCategoryById(categoryId).label;
  const chartHeight = Math.min(Math.max(chartData.length * 40 + 48, 160), 520);

  return (
    <div
      className="animate-fade-in overflow-hidden rounded-2xl border border-amber-200/60 bg-gradient-to-br from-amber-50/90 via-white/80 to-white/70 shadow-sm backdrop-blur-xl dark:border-amber-500/25 dark:from-amber-950/40 dark:via-surface-900/50 dark:to-surface-900/30"
      role="region"
      aria-label={`${catLabel} breakdown`}
    >
      <div className="flex items-start justify-between gap-3 border-b border-amber-200/50 px-4 py-3 dark:border-amber-500/20">
        <div>
          <h3 className="font-display text-base font-bold text-amber-900 dark:text-amber-200">{catLabel}</h3>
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
      <p className="px-4 pb-3 pt-2 text-xs text-surface-500 dark:text-surface-400">
        {FOOD_NOTE_GROUPING_CATEGORIES.includes(categoryId)
          ? 'Food notes merge only when at least 3 words match; “chicken” is ignored for grouping.'
          : 'Totals grouped when notes share the same word (e.g. all entries mentioning Cursor).'}
      </p>

      {chartData.length === 0 ? (
        <p className="px-4 pb-6 text-sm text-surface-500">No expenses in this category for this range.</p>
      ) : (
        <>
          <div className="px-2 pb-4 sm:px-4" style={{ height: chartHeight }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
                barCategoryGap="20%"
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
                  width={120}
                  tick={{ fontSize: 11, fill: '#57534e' }}
                  interval={0}
                />
                <Tooltip content={<BreakdownTooltip formatCurrency={formatCurrency} />} cursor={{ fill: 'rgba(0,0,0,0.04)' }} />
                <Bar dataKey="total" radius={[0, 6, 6, 0]} maxBarSize={28} animationDuration={550} animationEasing="ease-out">
                  {chartData.map((entry) => (
                    <Cell key={entry.key} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <ul className="border-t border-amber-200/50 px-4 py-3 dark:border-amber-500/20">
            {chartData.map((row) => (
              <li key={row.key} className="flex items-center justify-between gap-3 py-1.5 text-sm">
                <span className="truncate text-surface-700 dark:text-surface-300">{row.name}</span>
                <span className="shrink-0 font-medium text-surface-900 dark:text-white">
                  {formatCurrency(row.total)}
                  <span className="ml-2 text-xs font-normal text-surface-500">{row.percentage.toFixed(0)}%</span>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
