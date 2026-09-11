import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { MonthlyInsightsRow } from '../../lib/insights';
import type { TooltipProps } from 'recharts';

interface ChartRow {
  name: string;
  Income: number;
  Spending: number;
  Net: number;
  noActivity: boolean;
  NoActivity: number;
}

interface InsightsMonthlyChartProps {
  monthly: MonthlyInsightsRow[];
  formatCurrency: (n: number) => string;
}

function MonthlyTooltip({
  active,
  payload,
  formatCurrency,
}: TooltipProps<number, string> & { formatCurrency: (n: number) => string }) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload as ChartRow | undefined;
  if (!row) return null;

  if (row.noActivity) {
    return (
      <div className="rounded-xl border border-surface-200 bg-white/95 px-3 py-2.5 text-sm shadow-lg backdrop-blur dark:border-surface-700 dark:bg-surface-900/95">
        <p className="font-semibold text-surface-800 dark:text-surface-200">{row.name}</p>
        <p className="mt-1 text-surface-500 dark:text-surface-400">No income or spending recorded</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-surface-200 bg-white/95 px-3 py-2.5 text-sm shadow-lg backdrop-blur dark:border-surface-700 dark:bg-surface-900/95">
      <p className="mb-2 font-semibold text-surface-800 dark:text-surface-200">{row.name}</p>
      <ul className="space-y-1">
        <li className="flex justify-between gap-6">
          <span className="text-green-600 dark:text-green-400">Income</span>
          <span className="font-medium">{formatCurrency(row.Income)}</span>
        </li>
        <li className="flex justify-between gap-6">
          <span className="text-teal-600 dark:text-teal-400">Spending</span>
          <span className="font-medium">{formatCurrency(row.Spending)}</span>
        </li>
        <li className="flex justify-between gap-6">
          <span className="text-blue-600 dark:text-blue-400">Net</span>
          <span className="font-medium">{formatCurrency(row.Net)}</span>
        </li>
      </ul>
    </div>
  );
}

export function InsightsMonthlyChart({ monthly, formatCurrency }: InsightsMonthlyChartProps) {
  const base = monthly.map((m) => {
    const noActivity = m.incomeTotal === 0 && m.expenses === 0;
    return {
      name: m.label,
      Income: m.incomeTotal,
      Spending: m.expenses,
      Net: m.net,
      noActivity,
    };
  });

  const maxVal = Math.max(...base.map((d) => Math.max(d.Income, d.Spending, Math.abs(d.Net))), 1);

  const data: ChartRow[] = base.map((d) => ({
    ...d,
    NoActivity: d.noActivity ? maxVal * 0.055 : 0,
  }));

  const hasData = data.some((d) => !d.noActivity);

  if (!hasData && data.length === 0) {
    return (
      <div className="rounded-2xl border border-surface-200 bg-white p-8 text-center dark:border-surface-800 dark:bg-surface-900">
        <p className="text-surface-500">No monthly data for this range yet.</p>
      </div>
    );
  }

  const inactiveCount = data.filter((d) => d.noActivity).length;

  return (
    <div className="rounded-2xl border border-surface-200/80 bg-white/80 p-4 shadow-sm backdrop-blur-xl dark:border-surface-800 dark:bg-surface-900/60 sm:p-5">
      <h3 className="mb-4 font-display text-base font-bold text-surface-900 dark:text-white">Monthly overview</h3>
      <p className="mb-4 text-xs text-surface-500">
        Same rules as the dashboard: income includes carry-over; spending includes all categories except Savings and
        Investments; net subtracts savings deposits and investments too.
        {inactiveCount > 0 && (
          <span className="mt-1 block text-surface-400">
            Gray bars mark months with no recorded income or spending ({inactiveCount} month
            {inactiveCount === 1 ? '' : 's'}).
          </span>
        )}
      </p>
      <div className="h-80 w-full sm:h-96">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 48 }}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-surface-200 dark:stroke-surface-700" />
            <ReferenceLine y={0} stroke="#94a3b8" strokeDasharray="3 3" />
            <XAxis
              dataKey="name"
              tick={{ fontSize: 10, fill: '#78716c' }}
              interval={0}
              angle={-40}
              textAnchor="end"
              height={56}
            />
            <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v))} />
            <Tooltip content={<MonthlyTooltip formatCurrency={formatCurrency} />} />
            <Legend />
            <Bar dataKey="NoActivity" name="No activity" fill="#d6d3d1" radius={[4, 4, 0, 0]} legendType="circle">
              {data.map((entry) => (
                <Cell key={`empty-${entry.name}`} fill={entry.noActivity ? '#d6d3d1' : 'transparent'} />
              ))}
            </Bar>
            <Bar dataKey="Income" fill="#16a34a" radius={[4, 4, 0, 0]} minPointSize={3}>
              {data.map((entry) => (
                <Cell key={`inc-${entry.name}`} fillOpacity={entry.noActivity ? 0 : 1} />
              ))}
            </Bar>
            <Bar dataKey="Spending" fill="#0d9488" radius={[4, 4, 0, 0]} minPointSize={3}>
              {data.map((entry) => (
                <Cell key={`sp-${entry.name}`} fillOpacity={entry.noActivity ? 0 : 1} />
              ))}
            </Bar>
            <Bar dataKey="Net" fill="#2563eb" radius={[4, 4, 0, 0]} minPointSize={3}>
              {data.map((entry) => (
                <Cell key={`net-${entry.name}`} fillOpacity={entry.noActivity ? 0 : 1} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
