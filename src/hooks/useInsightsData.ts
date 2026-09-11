import { useEffect, useMemo, useState } from 'react';
import { getExpensesByDateRange, getIncomeByDateRange } from '../lib/db';
import { buildInsights } from '../lib/insights';
import type { ConvertFn } from '../lib/exchangeRates';
import type { ExpenseEntry } from '../lib/db';

export function useInsightsData(from: string, to: string, convert: ConvertFn, formatCurrency: (n: number) => string) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expenses, setExpenses] = useState<ExpenseEntry[]>([]);
  const [income, setIncome] = useState<Awaited<ReturnType<typeof getIncomeByDateRange>>>([]);
  const [expensesThroughEnd, setExpensesThroughEnd] = useState<ExpenseEntry[]>([]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    Promise.all([
      getExpensesByDateRange(from, to),
      getIncomeByDateRange(from, to),
      getExpensesByDateRange('2000-01-01', to),
    ])
      .then(([e, i, allToEnd]) => {
        if (!cancelled) {
          setExpenses(e);
          setIncome(i);
          setExpensesThroughEnd(allToEnd);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load data');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [from, to]);

  const insights = useMemo(
    () => buildInsights(expenses, income, expensesThroughEnd, convert, from, to, formatCurrency),
    [expenses, income, expensesThroughEnd, convert, from, to, formatCurrency]
  );

  return { loading, error, insights, expenses };
}
