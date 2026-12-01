import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
} from 'recharts';
import { format, parseISO } from 'date-fns';
import { getCategoryById } from '../lib/categories';
import type { CategorySummary, DailyTotal, DailyCategoryTotal } from '../types/expense';

const CHART_COLORS = [
  '#0d9488',
  '#dc2626',
  '#ea580c',
  '#ca8a04',
  '#16a34a',
  '#2563eb',
  '#7c3aed',
  '#c026d3',
  '#db2777',
  '#64748b',
  '#0891b2',
  '#65a30d',
];

interface CategoryBarPoint {
  name: string;
  shortName: string;
  value: number;
  percentage: number;
  fill: string;
}

interface DailyBarPoint {
  date: string;
  day: string;
  total: number;
  count: number;
  byCategory: DailyCategoryTotal[];
}

function truncateLabel(label: string, max = 16): string {
  if (label.length <= max) return label;
  return `${label.slice(0, max - 1)}…`;
}

function CategoryBarTooltip({
  active,
  payload,
  formatCurrency,
}: {
  active?: boolean;
  payload?: Array<{ payload: CategoryBarPoint }>;
  formatCurrency: (n: number) => string;
}) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;

  return (
    <div className="rounded-xl border border-surface-200 bg-white px-3 py-2.5 text-sm shadow-lg dark:border-surface-700 dark:bg-surface-900">
      <p className="font-semibold text-surface-900 dark:text-white">{point.name}</p>
      <p className="mt-0.5 text-surface-600 dark:text-surface-400">
        {formatCurrency(point.value)} · {point.percentage.toFixed(1)}%
      </p>
    </div>
  );
}

function DailyBarTooltip({
  active,
  payload,
  formatCurrency,
}: {
  active?: boolean;
  payload?: Array<{ payload: DailyBarPoint }>;
  formatCurrency: (n: number) => string;
}) {
  if (!active || !payload?.length) return null;

  const point = payload[0].payload;

  return (
    <div className="max-w-xs rounded-xl border border-surface-200 bg-white px-3 py-2.5 text-sm shadow-lg dark:border-surface-700 dark:bg-surface-900">
      <p className="font-semibold text-surface-900 dark:text-white">
        {format(parseISO(point.date), 'MMM d, yyyy')}
      </p>
      <p className="mt-0.5 font-medium text-accent">Spent: {formatCurrency(point.total)}</p>
      {point.byCategory.length > 0 && (
        <ul className="mt-2 space-y-1 border-t border-surface-100 pt-2 dark:border-surface-800">
          {point.byCategory.map((c) => (
            <li key={c.categoryId} className="flex items-center justify-between gap-4 text-xs">
              <span className="text-surface-600 dark:text-surface-400">{getCategoryById(c.categoryId).label}</span>
              <span className="shrink-0 font-medium text-surface-800 dark:text-surface-200">
                {formatCurrency(c.total)}{' '}
                <span className="text-surface-500">({c.percentage.toFixed(0)}%)</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

interface DashboardChartsProps {
  byCategory: CategorySummary[];
  daily: DailyTotal[];
  total: number;
  formatCurrency: (n: number) => string;
}

export function DashboardCharts({ byCategory, daily, total: _total, formatCurrency }: DashboardChartsProps) {
  const categoryData: CategoryBarPoint[] = byCategory.map((c, i) => {
    const name = getCategoryById(c.categoryId).label;
    return {
      name,
      shortName: truncateLabel(name),
      value: c.total,
      percentage: c.percentage,
      fill: CHART_COLORS[i % CHART_COLORS.length],
    };
  });

  const barData: DailyBarPoint[] = daily.map((d) => ({
    date: d.date,
    day: format(parseISO(d.date), 'd'),
    total: d.total,
    count: d.count,
    byCategory: d.byCategory,
  }));

  const chartHeight = Math.max(Math.min(Math.max(categoryData.length * 36 + 48, 320), 480), 400);

  return (
    <div className="grid items-stretch gap-4 sm:gap-6 lg:grid-cols-2">
      <div className="flex h-full min-w-0 flex-col rounded-2xl border border-surface-200 bg-white p-4 shadow-sm dark:border-surface-800 dark:bg-surface-900 sm:p-5">
        <h3 className="mb-1 shrink-0 font-display text-base font-bold text-surface-900 dark:text-white">Spending by category</h3>
        <p className="mb-4 shrink-0 text-xs text-surface-500 dark:text-surface-400">
          Horizontal bars ranked by spend — easier to compare when there are many categories.
        </p>
        {categoryData.length === 0 ? (
          <div className="flex items-center justify-center text-surface-500" style={{ height: chartHeight }}>
            No data this month
          </div>
        ) : (
          <div className="w-full" style={{ height: chartHeight }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={categoryData}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
                barCategoryGap="18%"
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} className="stroke-surface-200 dark:stroke-surface-700" />
                <XAxis
                  type="number"
                  tick={{ fontSize: 10, fill: 'currentColor' }}
                  tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v))}
                  className="text-surface-500"
                />
                <YAxis
                  type="category"
                  dataKey="shortName"
                  width={108}
                  tick={{ fontSize: 11, fill: 'currentColor' }}
                  interval={0}
                  className="text-surface-500"
                />
                <Tooltip
                  cursor={{ fill: 'rgba(13, 148, 136, 0.06)' }}
                  content={<CategoryBarTooltip formatCurrency={formatCurrency} />}
                />
                <Bar dataKey="value" radius={[0, 6, 6, 0]} maxBarSize={26} name="Spent">
                  {categoryData.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="flex h-full min-w-0 flex-col rounded-2xl border border-surface-200 bg-white p-4 shadow-sm dark:border-surface-800 dark:bg-surface-900 sm:p-5">
        <h3 className="mb-1 shrink-0 font-display text-base font-bold text-surface-900 dark:text-white">Daily spending</h3>
        <p className="mb-4 shrink-0 text-xs text-surface-500 dark:text-surface-400">
          Bars exclude rent, gifts, tax, debt repayment, and donations; those still appear in the breakdown above.
          Axis shows day of month.
        </p>
        {barData.length === 0 ? (
          <div className="flex items-center justify-center text-surface-500" style={{ height: chartHeight }}>
            No data this month
          </div>
        ) : (
          <div className="w-full" style={{ height: chartHeight }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 12, right: 8, left: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-surface-200 dark:stroke-surface-700" />
                <XAxis
                  dataKey="day"
                  tick={{ fontSize: 10, fill: 'currentColor' }}
                  interval={0}
                  minTickGap={2}
                  className="text-surface-500"
                />
                <YAxis
                  tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : v.toString())}
                  tick={{ fontSize: 10, fill: 'currentColor' }}
                  width={32}
                  className="text-surface-500"
                />
                <Tooltip
                  cursor={{ fill: 'rgba(13, 148, 136, 0.08)' }}
                  content={<DailyBarTooltip formatCurrency={formatCurrency} />}
                />
                <Bar dataKey="total" fill="#0d9488" radius={[4, 4, 0, 0]} name="Spent" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
