import { useState } from 'react';
import { format } from 'date-fns';
import { TrendingUp, Layers, PiggyBank, ChevronDown, X } from 'lucide-react';
import type { CategorySummary } from '../types/expense';
import { getCategoryById } from '../lib/categories';
import { CategoryIcon } from './icons';
import { useCurrency } from '../context/CurrencyContext';
import { useYearWealth, type MonthlyWealthTotal, type WealthKind } from '../hooks/useYearSavings';
import { INVESTMENT_HOLDINGS } from '../lib/investmentHoldings';

interface DashboardSummaryProps {
  year: number;
  total: number;
  savings: number;
  investments: number;
  income: number;
  net: number;
  savingsPool?: number | null;
  savingsPoolLoading?: boolean;
  carriedOver?: number;
  formatCurrency: (n: number) => string;
}

function formatCompactAmount(n: number): string {
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n);
  if (abs >= 100_000) return `${sign}${(abs / 1000).toFixed(0)}k`;
  if (abs >= 1_000) return `${sign}${(abs / 1000).toFixed(1)}k`;
  return `${sign}${Math.round(abs)}`;
}

function WealthMonthGrid({
  year,
  byMonth,
  loading,
  tone,
  emptyLabel,
  formatCurrency,
  onOpenYear,
}: {
  year: number;
  byMonth: MonthlyWealthTotal[];
  loading: boolean;
  tone: 'green' | 'blue';
  emptyLabel: string;
  formatCurrency: (n: number) => string;
  onOpenYear: () => void;
}) {
  const chip =
    tone === 'green'
      ? 'bg-green-50/80 ring-green-100 dark:bg-green-950/30 dark:ring-green-900/40'
      : 'bg-blue-50/80 ring-blue-100 dark:bg-blue-950/30 dark:ring-blue-900/40';
  const valueTone =
    tone === 'green' ? 'text-green-700 dark:text-green-400' : 'text-blue-700 dark:text-blue-400';
  const negTone = 'text-red-600 dark:text-red-400';

  return (
    <div className="mt-3 flex min-h-0 flex-1 flex-col">
      <div className="mb-1.5 flex shrink-0 items-center justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-surface-400">{year} by month</p>
        <button
          type="button"
          onClick={onOpenYear}
          className={`text-[11px] font-medium transition ${
            tone === 'green'
              ? 'text-green-700 hover:text-green-800 dark:text-green-400'
              : 'text-blue-700 hover:text-blue-800 dark:text-blue-400'
          }`}
        >
          Full year
        </button>
      </div>
      {loading ? (
        <p className="text-xs text-surface-400">Loading months…</p>
      ) : byMonth.length === 0 ? (
        <p className="text-xs text-surface-400">{emptyLabel}</p>
      ) : (
        <div className="grid grid-cols-3 content-start gap-1.5 sm:grid-cols-4">
          {byMonth.map((m) => (
            <div
              key={m.month}
              className={`rounded-lg px-2 py-1.5 ring-1 ring-inset ${chip}`}
              title={`${m.label}: ${formatCurrency(m.total)}`}
            >
              <p className="text-[10px] font-semibold uppercase tracking-wide text-surface-500 dark:text-surface-400">
                {format(new Date(year, m.month - 1, 1), 'MMM')}
              </p>
              <p className={`mt-0.5 text-xs font-bold tabular-nums ${m.total < 0 ? negTone : valueTone}`}>
                {formatCompactAmount(m.total)}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const WEALTH_META: Record<WealthKind, { title: string; subtitle: string; empty: string; color: string }> = {
  savings: {
    title: 'Savings',
    subtitle: 'Net savings this year (deposits minus paid-from-savings spending)',
    empty: 'No savings recorded for {year} yet.',
    color: 'text-green-600 dark:text-green-400',
  },
  investments: {
    title: 'Investments',
    subtitle: 'Total from Investments expenses this year',
    empty: 'No investments recorded for {year} yet.',
    color: 'text-blue-600 dark:text-blue-400',
  },
};

function YearWealthModal({
  year,
  kind,
  formatCurrency,
  onClose,
}: {
  year: number;
  kind: WealthKind;
  formatCurrency: (n: number) => string;
  onClose: () => void;
}) {
  const { convertToDisplay } = useCurrency();
  const { yearTotal, byMonth, loading } = useYearWealth(year, kind, true, convertToDisplay);
  const meta = WEALTH_META[kind];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={`year-${kind}-title`}
        className="relative w-full max-w-md animate-slide-up rounded-2xl border border-surface-200 bg-white shadow-2xl dark:border-surface-800 dark:bg-surface-900"
      >
        <div className="flex items-start justify-between border-b border-surface-200 px-5 py-4 dark:border-surface-800">
          <div>
            <h3 id={`year-${kind}-title`} className="font-display text-lg font-bold text-surface-900 dark:text-white">
              {meta.title} in {year}
            </h3>
            <p className="mt-1 text-sm text-surface-500 dark:text-surface-400">{meta.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-surface-500 transition hover:bg-surface-100 hover:text-surface-700 dark:hover:bg-surface-800 dark:hover:text-surface-300"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="px-5 py-4">
          {loading ? (
            <p className="py-6 text-center text-sm text-surface-500">Loading…</p>
          ) : (
            <>
              <p className={`font-display text-3xl font-bold ${meta.color}`}>{formatCurrency(yearTotal)}</p>
              {byMonth.length > 0 ? (
                <ul className="mt-4 max-h-56 space-y-2 overflow-y-auto">
                  {byMonth.map((m) => (
                    <li
                      key={m.month}
                      className="flex items-center justify-between rounded-lg bg-surface-50 px-3 py-2 text-sm dark:bg-surface-800"
                    >
                      <span className="font-medium text-surface-700 dark:text-surface-300">{m.label}</span>
                      <span className={`font-semibold ${meta.color}`}>{formatCurrency(m.total)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 text-sm text-surface-500 dark:text-surface-400">
                  {meta.empty.replace('{year}', String(year))}
                </p>
              )}
            </>
          )}
        </div>
        <div className="border-t border-surface-200 px-5 py-4 dark:border-surface-800">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl border border-surface-200 bg-white px-5 py-2.5 font-medium text-surface-700 hover:bg-surface-50 dark:border-surface-800 dark:bg-surface-800 dark:text-surface-300 dark:hover:bg-surface-700"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export function DashboardSummary({
  year,
  total,
  savings,
  investments,
  income,
  net,
  savingsPool = null,
  savingsPoolLoading = false,
  carriedOver = 0,
  formatCurrency,
}: DashboardSummaryProps) {
  const [yearModal, setYearModal] = useState<WealthKind | null>(null);
  const { currency, convertToDisplay } = useCurrency();
  const netAmount = net;
  const savingsYear = useYearWealth(year, 'savings', true, convertToDisplay);
  const investmentsYear = useYearWealth(year, 'investments', true, convertToDisplay);

  const cardClass =
    'min-w-0 rounded-2xl border border-surface-200 bg-white p-4 shadow-sm dark:border-surface-800 dark:bg-surface-900 sm:p-5';
  const amountClass = 'font-display text-lg font-bold leading-tight sm:text-xl lg:text-2xl';

  return (
    <>
      <div className="space-y-4">
        {/* Primary metrics — 3 columns on large screens */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className={cardClass}>
            <div className="flex items-start gap-3">
              <div className="shrink-0 rounded-xl bg-green-500/10 p-2.5 dark:bg-green-500/20 sm:p-3">
                <span className="text-sm font-bold text-green-600 dark:text-green-400 sm:text-base">{currency}</span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-surface-500 dark:text-surface-400">Income</p>
                <p className={`${amountClass} text-green-600 dark:text-green-400`}>{formatCurrency(income)}</p>
                {carriedOver > 0 && (
                  <p className="mt-0.5 text-xs text-amber-600 dark:text-amber-400">
                    incl. {formatCurrency(carriedOver)} from previous month
                  </p>
                )}
              </div>
            </div>
          </div>
          <div className={cardClass}>
            <div className="flex items-start gap-3">
              <div className="shrink-0 rounded-xl bg-accent/10 p-2.5 dark:bg-accent/20 sm:p-3">
                <TrendingUp className="h-5 w-5 text-accent sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-surface-500 dark:text-surface-400">Total expenses</p>
                <p className={`${amountClass} text-surface-900 dark:text-white`}>{formatCurrency(total)}</p>
              </div>
            </div>
          </div>
          <div className={`${cardClass} sm:col-span-2 lg:col-span-1`}>
            <div className="flex items-start gap-3">
              <div
                className={`shrink-0 rounded-xl p-2.5 sm:p-3 ${netAmount >= 0 ? 'bg-green-500/10 dark:bg-green-500/20' : 'bg-red-500/10 dark:bg-red-500/20'}`}
              >
                <Layers
                  className={`h-5 w-5 sm:h-6 sm:w-6 ${netAmount >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-surface-500 dark:text-surface-400">Net</p>
                <p className={`${amountClass} ${netAmount >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                  {formatCurrency(netAmount)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Equal-height wealth cards: grid stretch + flex column, footer tables pinned */}
        <div className="grid items-stretch gap-4 sm:grid-cols-2">
          <div className={`${cardClass} flex h-full flex-col`}>
            <div className="flex shrink-0 items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3">
                <div className="shrink-0 rounded-xl bg-green-500/10 p-2.5 dark:bg-green-500/20 sm:p-3">
                  <PiggyBank className="h-5 w-5 text-green-600 dark:text-green-400 sm:h-6 sm:w-6" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-surface-500 dark:text-surface-400">Savings</p>
                  <p className={`${amountClass} text-green-600 dark:text-green-400`}>{formatCurrency(savings)}</p>
                  <p className="mt-0.5 text-[11px] text-surface-400">This month&apos;s net flow</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setYearModal('savings')}
                className="shrink-0 flex items-center gap-0.5 text-xs font-medium text-green-700 transition hover:text-green-800 dark:text-green-400 dark:hover:text-green-300"
              >
                {year}
                <ChevronDown className="h-3.5 w-3.5 shrink-0" />
              </button>
            </div>
            <WealthMonthGrid
              year={year}
              byMonth={savingsYear.byMonth}
              loading={savingsYear.loading}
              tone="green"
              emptyLabel="No savings months yet"
              formatCurrency={formatCurrency}
              onOpenYear={() => setYearModal('savings')}
            />
            <div className="mt-3 shrink-0 overflow-hidden rounded-xl border border-green-100 bg-green-50/40 dark:border-green-900/40 dark:bg-green-950/20">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-green-100 text-left text-[11px] uppercase tracking-wide text-surface-500 dark:border-green-900/40 dark:text-surface-400">
                    <th className="px-3 py-2 font-semibold">Metric</th>
                    <th className="px-3 py-2 text-right font-semibold">Value</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-green-100/80 dark:border-green-900/30">
                    <td className="px-3 py-2.5 text-surface-600 dark:text-surface-300">Pool balance</td>
                    <td className="px-3 py-2.5 text-right font-display text-base font-bold tabular-nums text-surface-900 dark:text-white">
                      {savingsPoolLoading
                        ? '…'
                        : savingsPool != null
                          ? formatCurrency(savingsPool)
                          : '—'}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2.5 text-surface-600 dark:text-surface-300">Month flow</td>
                    <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-green-700 dark:text-green-400">
                      {formatCurrency(savings)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className={`${cardClass} flex h-full flex-col`}>
            <div className="flex shrink-0 items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3">
                <div className="shrink-0 rounded-xl bg-blue-500/10 p-2.5 dark:bg-blue-500/20 sm:p-3">
                  <TrendingUp className="h-5 w-5 text-blue-600 dark:text-blue-400 sm:h-6 sm:w-6" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-surface-500 dark:text-surface-400">Investments</p>
                  <p className={`${amountClass} text-blue-600 dark:text-blue-400`}>{formatCurrency(investments)}</p>
                  <p className="mt-0.5 text-[11px] text-surface-400">Logged this month</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setYearModal('investments')}
                className="shrink-0 flex items-center gap-0.5 text-xs font-medium text-blue-700 transition hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
              >
                {year}
                <ChevronDown className="h-3.5 w-3.5 shrink-0" />
              </button>
            </div>
            <WealthMonthGrid
              year={year}
              byMonth={investmentsYear.byMonth}
              loading={investmentsYear.loading}
              tone="blue"
              emptyLabel="No investment months yet"
              formatCurrency={formatCurrency}
              onOpenYear={() => setYearModal('investments')}
            />
            <div className="mt-3 shrink-0 overflow-hidden rounded-xl border border-blue-100 bg-blue-50/40 dark:border-blue-900/40 dark:bg-blue-950/20">
              <table className="w-full table-fixed text-sm">
                <thead>
                  <tr className="border-b border-blue-100 text-left text-[11px] uppercase tracking-wide text-surface-500 dark:border-blue-900/40 dark:text-surface-400">
                    <th className="w-[30%] px-3 py-2 font-semibold">Symbol</th>
                    <th className="w-[45%] px-3 py-2 font-semibold">Name</th>
                    <th className="w-[25%] px-3 py-2 text-right font-semibold">Shares</th>
                  </tr>
                </thead>
                <tbody>
                  {INVESTMENT_HOLDINGS.map((h, i) => (
                    <tr
                      key={h.symbol}
                      className={
                        i < INVESTMENT_HOLDINGS.length - 1
                          ? 'border-b border-blue-100/80 dark:border-blue-900/30'
                          : undefined
                      }
                    >
                      <td className="truncate px-3 py-2.5 font-semibold text-surface-900 dark:text-white">{h.symbol}</td>
                      <td className="truncate px-3 py-2.5 text-surface-500 dark:text-surface-400" title={h.name}>
                        {h.name ?? '—'}
                      </td>
                      <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-blue-700 dark:text-blue-300">
                        {h.shares.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-blue-100 bg-blue-50/80 dark:border-blue-900/40 dark:bg-blue-950/40">
                    <td colSpan={2} className="px-3 py-2 text-xs font-medium text-surface-500 dark:text-surface-400">
                      Total holdings
                    </td>
                    <td className="px-3 py-2 text-right text-sm font-bold tabular-nums text-blue-800 dark:text-blue-200">
                      {INVESTMENT_HOLDINGS.reduce((s, h) => s + h.shares, 0).toLocaleString()} sh
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      </div>
      {yearModal && (
        <YearWealthModal
          year={year}
          kind={yearModal}
          formatCurrency={formatCurrency}
          onClose={() => setYearModal(null)}
        />
      )}
    </>
  );
}

export function CategoryBreakdownTable({
  byCategory,
  formatCurrency,
}: {
  byCategory: CategorySummary[];
  formatCurrency: (n: number) => string;
}) {
  if (byCategory.length === 0) return null;

  return (
    <div className="rounded-2xl border border-surface-200 bg-white shadow-sm dark:border-surface-800 dark:bg-surface-900 overflow-hidden">
      <h3 className="border-b border-surface-200 bg-surface-50 px-4 py-3 font-display text-base font-bold text-surface-900 dark:border-surface-800 dark:bg-surface-800 dark:text-white">
        Category breakdown
      </h3>
      <div className="max-h-64 overflow-y-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-surface-200 bg-surface-50/80 dark:border-surface-800 dark:bg-surface-800/80">
              <th className="px-4 py-2 font-semibold text-surface-700 dark:text-surface-300">Category</th>
              <th className="px-4 py-2 text-right font-semibold text-surface-700 dark:text-surface-300">Amount</th>
              <th className="px-4 py-2 text-right font-semibold text-surface-700 dark:text-surface-300">Share</th>
            </tr>
          </thead>
          <tbody>
            {byCategory.map((c) => {
              const cat = getCategoryById(c.categoryId);
              return (
                <tr key={c.categoryId} className="border-b border-surface-100 dark:border-surface-800">
                  <td className="px-4 py-2.5">
                    <span className="flex items-center gap-2">
                      <CategoryIcon name={cat.icon} className="h-4 w-4 text-accent" />
                      {cat.label}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right font-medium text-surface-900 dark:text-white">
                    {formatCurrency(c.total)}
                  </td>
                  <td className="px-4 py-2.5 text-right text-surface-600 dark:text-surface-400">
                    {c.percentage.toFixed(1)}%
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
