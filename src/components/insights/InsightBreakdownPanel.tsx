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
import { getCategoryById, type CategoryId } from '../../lib/categories';
import type { IncomeSourceSummary } from '../../lib/insights';
import type { CategorySummary } from '../../types/expense';

export type InsightCardDrillId = 'spent' | 'earned';

export type InsightDrillState = { type: 'spent' } | { type: 'earned' };

interface ChartRow {
  key: string;
  name: string;
  total: number;
  count: number;
  percentage: number;
  fill: string;
}

const SPEND_FILLS = ['#e11d48', '#f43f5e', '#fb7185', '#fda4af', '#fecdd3'];
const EARN_FILLS = ['#059669', '#10b981', '#34d399', '#6ee7b7', '#a7f3d0'];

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

interface InsightBreakdownPanelProps {
  drill: InsightDrillState;
  rangeLabel: string;
  formatCurrency: (n: number) => string;
  byCategory: CategorySummary[];
  byIncomeSource: IncomeSourceSummary[];
  onClose: () => void;
}

export function InsightBreakdownPanel({
  drill,
  rangeLabel,
  formatCurrency,
  byCategory,
  byIncomeSource,
  onClose,
}: InsightBreakdownPanelProps) {
  const isSpending = drill.type === 'spent';

  const chartData: ChartRow[] = useMemo(() => {
    if (isSpending) {
      return byCategory.map((c, i) => ({
        key: c.categoryId,
        name: getCategoryById(c.categoryId as CategoryId).label,
        total: c.total,
        count: c.count,
        percentage: c.percentage,
        fill: SPEND_FILLS[i % SPEND_FILLS.length],
      }));
    }
    return byIncomeSource.map((s, i) => ({
      key: s.source,
      name: s.source,
      total: s.total,
      count: s.count,
      percentage: s.percentage,
      fill: EARN_FILLS[i % EARN_FILLS.length],
    }));
  }, [isSpending, byCategory, byIncomeSource]);

  const chartHeight = Math.min(Math.max(chartData.length * 40 + 48, 160), 520);
  const title = isSpending ? 'Spending by category' : 'Income by source';
  const subtitle = isSpending
    ? 'Living expenses summed for the range (excludes savings & investments).'
    : 'Earned income only — carry-over from prior months is excluded.';
  const accent = isSpending ? 'rose' : 'emerald';

  if (chartData.length === 0) {
    return (
      <div
        className="animate-fade-in overflow-hidden rounded-2xl border border-surface-200/80 bg-white/80 shadow-sm backdrop-blur-xl dark:border-surface-800 dark:bg-surface-900/60"
        role="region"
        aria-label={title}
      >
        <PanelHeader title={title} rangeLabel={rangeLabel} onClose={onClose} accent={accent} />
        <p className="px-4 pb-6 text-sm text-surface-500">No data to show for this range.</p>
      </div>
    );
  }

  return (
    <div
      className="animate-fade-in overflow-hidden rounded-2xl border border-surface-200/80 bg-white/80 shadow-sm backdrop-blur-xl dark:border-surface-800 dark:bg-surface-900/60"
      role="region"
      aria-label={title}
    >
      <PanelHeader title={title} rangeLabel={rangeLabel} onClose={onClose} accent={accent} />
      <p className="px-4 pb-3 text-xs text-surface-500 dark:text-surface-400">{subtitle}</p>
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
      <ul className="border-t border-surface-200/80 px-4 py-3 dark:border-surface-800">
        {chartData.slice(0, 10).map((row) => (
          <li key={row.key} className="flex items-center justify-between gap-3 py-1.5 text-sm">
            <span className="truncate text-surface-700 dark:text-surface-300">{row.name}</span>
            <span className="shrink-0 font-medium text-surface-900 dark:text-white">
              {formatCurrency(row.total)}
              <span className="ml-2 text-xs font-normal text-surface-500">{row.percentage.toFixed(0)}%</span>
            </span>
          </li>
        ))}
        {chartData.length > 10 && (
          <li className="pt-1 text-xs text-surface-500">+ {chartData.length - 10} more in chart above</li>
        )}
      </ul>
    </div>
  );
}

function PanelHeader({
  title,
  rangeLabel,
  onClose,
  accent,
}: {
  title: string;
  rangeLabel: string;
  onClose: () => void;
  accent: 'rose' | 'emerald';
}) {
  const accentClass =
    accent === 'rose' ? 'text-rose-700 dark:text-rose-300' : 'text-emerald-700 dark:text-emerald-300';

  return (
    <div className="flex items-start justify-between gap-3 border-b border-surface-200/80 px-4 py-3 dark:border-surface-800">
      <div>
        <h3 className={`font-display text-base font-bold ${accentClass}`}>{title}</h3>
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
  );
}
