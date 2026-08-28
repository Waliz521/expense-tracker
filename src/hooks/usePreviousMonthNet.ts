import { useState, useEffect, useCallback } from 'react';
import { getExpensesByMonth, getIncomeByMonth } from '../lib/db';
import { computeMonthNet } from '../lib/savings';
import { getEntryCurrency } from '../lib/currency';
import type { ConvertFn } from '../lib/exchangeRates';
import { format } from 'date-fns';

/** Previous calendar month relative to the dashboard month being viewed. */
export async function fetchPreviousMonthClosingBalance(
  viewYear: number,
  viewMonth: number,
  convert: ConvertFn
): Promise<number> {
  const prevMonth = viewMonth === 1 ? 12 : viewMonth - 1;
  const prevYear = viewMonth === 1 ? viewYear - 1 : viewYear;

  const [prevIncome, prevExpenses] = await Promise.all([
    getIncomeByMonth(prevYear, prevMonth),
    getExpensesByMonth(prevYear, prevMonth),
  ]);

  const prevIncomeTotal = prevIncome.reduce((s, i) => s + convert(i.amount, getEntryCurrency(i)), 0);
  return computeMonthNet(prevIncomeTotal, prevExpenses, convert);
}

export function usePreviousMonthNet(year: number, month: number, convert: ConvertFn) {
  const [computedNet, setComputedNet] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const prevMonth = month === 1 ? 12 : month - 1;
  const prevYear = month === 1 ? year - 1 : year;
  const prevMonthLabel = format(new Date(prevYear, prevMonth - 1), 'MMMM yyyy');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const prevNet = await fetchPreviousMonthClosingBalance(year, month, convert);
      setComputedNet(prevNet);
    } catch {
      setComputedNet(null);
    } finally {
      setLoading(false);
    }
  }, [year, month, convert]);

  useEffect(() => {
    load();
  }, [load]);

  const net = computedNet !== null && computedNet > 0 ? computedNet : null;

  return { net, computedNet, loading, prevMonthLabel, refresh: load };
}
