import {
  eachMonthOfInterval,
  format,
  parseISO,
  startOfMonth,
  subMonths,
} from 'date-fns';
import type { ExpenseEntry, IncomeEntry } from './db';
import { isCarriedOverIncome } from './carryOver';
import {
  CATEGORY_IDS,
  getCategoryById,
  isInvestmentCategory,
  isWealthCategory,
  type CategoryId,
} from './categories';
import { getEntryCurrency } from './currency';
import {
  computeMonthNet,
  netSavingsFlow,
  sumLivingExpenses,
} from './savings';
import type { ConvertFn } from './exchangeRates';
import type { CategorySummary } from '../types/expense';

export type InsightsRangePreset = 'all' | 'last12' | 'custom';

export function getInsightsRangeDates(
  preset: InsightsRangePreset,
  customFrom?: string,
  customTo?: string
): { from: string; to: string } {
  const today = format(new Date(), 'yyyy-MM-dd');
  if (preset === 'all') {
    return { from: '2000-01-01', to: today };
  }
  if (preset === 'last12') {
    const start = startOfMonth(subMonths(new Date(), 11));
    return { from: format(start, 'yyyy-MM-dd'), to: today };
  }
  const from = customFrom ?? today;
  const to = customTo ?? today;
  return { from: from <= to ? from : to, to: from <= to ? to : from };
}

export function isEarnedIncome(entry: IncomeEntry): boolean {
  return !isCarriedOverIncome(entry.source);
}

export interface MonthlyInsightsRow {
  monthKey: string;
  label: string;
  incomeEarned: number;
  carryOver: number;
  /** Earned + carry-over — matches dashboard income for net. */
  incomeTotal: number;
  expenses: number;
  net: number;
}

export interface InsightCardData {
  id: string;
  title: string;
  value: string;
  detail: string;
  tone: 'default' | 'green' | 'blue' | 'amber';
}

export interface IncomeSourceSummary {
  source: string;
  total: number;
  count: number;
  percentage: number;
}

export interface InsightsResult {
  from: string;
  to: string;
  monthCount: number;
  incomeEarned: number;
  carryOverTotal: number;
  savingsPoolAtEnd: number;
  totalExpenses: number;
  totalNet: number;
  avgMonthlySpend: number;
  monthly: MonthlyInsightsRow[];
  byCategory: CategorySummary[];
  byIncomeSource: IncomeSourceSummary[];
  cards: InsightCardData[];
}

function monthKeyFromDate(date: string): string {
  const day = date.slice(0, 10);
  const [y, m] = day.split('-');
  if (!y || !m) return date.slice(0, 7);
  return `${y}-${m.padStart(2, '0')}`;
}

function enumerateMonthKeys(from: string, to: string): string[] {
  const start = startOfMonth(parseISO(from));
  const end = startOfMonth(parseISO(to));
  if (start > end) return [];
  return eachMonthOfInterval({ start, end }).map((d) => format(d, 'yyyy-MM'));
}

export function buildInsights(
  expenses: ExpenseEntry[],
  income: IncomeEntry[],
  expensesThroughEnd: ExpenseEntry[],
  convert: ConvertFn,
  from: string,
  to: string,
  formatCurrency: (n: number) => string
): InsightsResult {
  const cvExpense = (e: ExpenseEntry) => convert(e.amount, getEntryCurrency(e));
  const cvIncome = (i: IncomeEntry) => convert(i.amount, getEntryCurrency(i));

  const inRange = (date: string) => date >= from && date <= to;
  const rangeExpenses = expenses.filter((e) => inRange(e.date));
  const rangeIncome = income.filter((i) => inRange(i.date));

  const earnedIncomeEntries = rangeIncome.filter(isEarnedIncome);
  const carryOverEntries = rangeIncome.filter((i) => !isEarnedIncome(i));

  const incomeEarned = earnedIncomeEntries.reduce((s, i) => s + cvIncome(i), 0);
  const carryOverTotal = carryOverEntries.reduce((s, i) => s + cvIncome(i), 0);
  const savingsPoolAtEnd = netSavingsFlow(expensesThroughEnd, convert);
  const totalExpenses = sumLivingExpenses(rangeExpenses, convert);
  const totalNet = computeMonthNet(incomeEarned + carryOverTotal, rangeExpenses, convert);

  const monthKeys = enumerateMonthKeys(from, to);
  const monthly: MonthlyInsightsRow[] = monthKeys.map((monthKey) => {
    const monthExpenses = rangeExpenses.filter((e) => monthKeyFromDate(e.date) === monthKey);
    const monthEarned = earnedIncomeEntries.filter((i) => monthKeyFromDate(i.date) === monthKey);
    const monthCarry = carryOverEntries.filter((i) => monthKeyFromDate(i.date) === monthKey);
    const earned = monthEarned.reduce((s, i) => s + cvIncome(i), 0);
    const carry = monthCarry.reduce((s, i) => s + cvIncome(i), 0);
    const incomeTotal = earned + carry;
    const exp = sumLivingExpenses(monthExpenses, convert);
    const net = computeMonthNet(incomeTotal, monthExpenses, convert);
    const [y, m] = monthKey.split('-').map(Number);
    const label = format(new Date(y, m - 1, 1), 'MMM yyyy');
    return {
      monthKey,
      label,
      incomeEarned: earned,
      carryOver: carry,
      incomeTotal,
      expenses: exp,
      net,
    };
  });

  const expenseEntries = rangeExpenses.filter((e) => !isWealthCategory(e.categoryId));
  const expenseTotal = expenseEntries.reduce((s, e) => s + cvExpense(e), 0);

  const byCategoryMap = new Map<string, { total: number; count: number }>();
  for (const id of CATEGORY_IDS) {
    if (!isWealthCategory(id)) {
      byCategoryMap.set(id, { total: 0, count: 0 });
    }
  }
  for (const e of expenseEntries) {
    const cur = byCategoryMap.get(e.categoryId) ?? { total: 0, count: 0 };
    cur.total += cvExpense(e);
    cur.count += 1;
    byCategoryMap.set(e.categoryId, cur);
  }

  const byCategory: CategorySummary[] = Array.from(byCategoryMap.entries())
    .map(([categoryId, { total: catTotal, count }]) => ({
      categoryId: categoryId as CategoryId,
      total: catTotal,
      count,
      percentage: expenseTotal > 0 ? (catTotal / expenseTotal) * 100 : 0,
    }))
    .filter((c) => c.total > 0)
    .sort((a, b) => b.total - a.total);

  const bySourceMap = new Map<string, { total: number; count: number }>();
  for (const i of earnedIncomeEntries) {
    const cur = bySourceMap.get(i.source) ?? { total: 0, count: 0 };
    cur.total += cvIncome(i);
    cur.count += 1;
    bySourceMap.set(i.source, cur);
  }
  const byIncomeSource: IncomeSourceSummary[] = Array.from(bySourceMap.entries())
    .map(([source, { total: sourceTotal, count }]) => ({
      source,
      total: sourceTotal,
      count,
      percentage: incomeEarned > 0 ? (sourceTotal / incomeEarned) * 100 : 0,
    }))
    .sort((a, b) => b.total - a.total);

  const monthsWithSpend = monthly.filter((m) => m.expenses > 0);
  const avgMonthlySpend =
    monthsWithSpend.length > 0
      ? monthsWithSpend.reduce((s, m) => s + m.expenses, 0) / monthsWithSpend.length
      : 0;

  const busiestMonth = [...monthly].sort((a, b) => b.expenses - a.expenses)[0];
  const topCategory = byCategory[0];
  const largestExpense = [...rangeExpenses]
    .filter((e) => !isWealthCategory(e.categoryId))
    .sort((a, b) => cvExpense(b) - cvExpense(a))[0];

  const investmentsTotal = rangeExpenses
    .filter((e) => isInvestmentCategory(e.categoryId))
    .reduce((s, e) => s + cvExpense(e), 0);

  const poolLabel = format(parseISO(to), 'MMM d, yyyy');

  const cards: InsightCardData[] = [
    {
      id: 'spent',
      title: 'Total spending',
      value: formatCurrency(totalExpenses),
      detail: `${monthKeys.length} month${monthKeys.length === 1 ? '' : 's'} in range`,
      tone: 'default',
    },
    {
      id: 'earned',
      title: 'Income earned',
      value: formatCurrency(incomeEarned),
      detail:
        carryOverTotal > 0
          ? `${formatCurrency(carryOverTotal)} from prior months excluded`
          : 'Carry-over not counted as new income',
      tone: 'green',
    },
    {
      id: 'wealth',
      title: 'Savings & investments',
      value:
        savingsPoolAtEnd !== 0 || investmentsTotal > 0
          ? `${formatCurrency(savingsPoolAtEnd)} saved · ${formatCurrency(investmentsTotal)} invested`
          : '—',
      detail: `Saved as of ${poolLabel} · investments in range`,
      tone: 'green',
    },
    {
      id: 'busiest',
      title: 'Highest-spend month',
      value: busiestMonth && busiestMonth.expenses > 0 ? formatCurrency(busiestMonth.expenses) : '—',
      detail: busiestMonth && busiestMonth.expenses > 0 ? busiestMonth.label : 'No spending in range',
      tone: 'blue',
    },
    {
      id: 'category',
      title: 'Top category',
      value: topCategory ? formatCurrency(topCategory.total) : '—',
      detail: topCategory
        ? `${getCategoryById(topCategory.categoryId).label} · ${topCategory.percentage.toFixed(0)}% of spend`
        : 'No categories yet',
      tone: 'default',
    },
  ];

  if (largestExpense) {
    const amt = cvExpense(largestExpense);
    cards[4].detail = `${getCategoryById(largestExpense.categoryId).label} · largest single expense ${formatCurrency(amt)}`;
  }

  return {
    from,
    to,
    monthCount: monthKeys.length,
    incomeEarned,
    carryOverTotal,
    savingsPoolAtEnd,
    totalExpenses,
    totalNet,
    avgMonthlySpend,
    monthly,
    byCategory,
    byIncomeSource,
    cards,
  };
}
