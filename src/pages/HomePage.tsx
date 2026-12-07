import { useState, useMemo, useCallback, useEffect } from 'react';
import { useExpenses, useMonthRange } from '../hooks/useExpenses';
import { useIncome } from '../hooks/useIncome';
import { fetchPreviousMonthClosingBalance, usePreviousMonthNet } from '../hooks/usePreviousMonthNet';
import { useIncomeSummary } from '../hooks/useIncomeSummary';
import { useMonthSummary } from '../hooks/useMonthSummary';
import { useAuthOptional } from '../context/AuthContext';
import { isSupabaseConfigured } from '../lib/supabase';
import { Layout } from '../components/Layout';
import { AddExpense } from '../components/AddExpense';
import { AddIncome } from '../components/AddIncome';
import { ExpenseList } from '../components/ExpenseList';
import { IncomeList, type IncomeSortBy } from '../components/IncomeList';
import { IncomeFilters, type IncomeFilterState } from '../components/IncomeFilters';
import { DashboardSummary, CategoryBreakdownTable } from '../components/DashboardSummary';
import { DashboardCharts } from '../components/DashboardCharts';
import { AuthScreen } from '../components/AuthScreen';
import { MigrateLocalBanner } from '../components/MigrateLocalBanner';
import { ExpenseFilters, type ExpenseFilters as ExpenseFiltersType } from '../components/ExpenseFilters';
import { CarryOverBanner } from '../components/CarryOverBanner';
import { ReportModal } from '../components/ReportModal';
import { isWealthCategory, getCategoryById } from '../lib/categories';
import { computeMonthNet } from '../lib/savings';
import { useSavingsPool } from '../hooks/useYearSavings';
import { getCarriedOverSourceLabel, isCarriedOverIncome } from '../lib/carryOver';
import { ALL_TIME_FILTER, isDateScopeDay, isRangeScopeFilter } from '../lib/dateFilters';
import { getExpensesByDateRange, getIncomeByDateRange } from '../lib/db';
import type { IncomeEntry } from '../lib/db';
import { getEntryCurrency } from '../lib/currency';
import { useCurrency } from '../context/CurrencyContext';
import { FileText, RefreshCw, CheckCircle2, Info } from 'lucide-react';
import { format } from 'date-fns';

export default function HomePage() {
  const { formatCurrency, formatEntry, convertToDisplay, currency } = useCurrency();
  const auth = useAuthOptional();
  const { year, month, setMonth } = useMonthRange();
  const {
    expenses,
    loading,
    addExpense,
    updateExpense,
    bulkUpdateExpenses,
    deleteExpense,
    bulkDeleteExpenses,
    refresh,
  } = useExpenses(year, month);
  const { income, loading: incomeLoading, addIncome, updateIncome, deleteIncome, refresh: refreshIncome } = useIncome(year, month);
  const { total, savings, investments, byCategory, daily } = useMonthSummary(expenses, convertToDisplay);
  const { total: incomeTotal } = useIncomeSummary(income, convertToDisplay);
  const net = useMemo(() => computeMonthNet(incomeTotal, expenses, convertToDisplay), [incomeTotal, expenses, convertToDisplay]);
  const { pool: savingsPool, loading: savingsPoolLoading, refresh: refreshSavingsPool } = useSavingsPool(year, month, convertToDisplay);

  useEffect(() => {
    refreshSavingsPool();
  }, [expenses, refreshSavingsPool]);
  const {
    net: prevMonthNet,
    loading: prevMonthLoading,
    prevMonthLabel,
    refresh: refreshPrevMonthNet,
  } = usePreviousMonthNet(year, month, convertToDisplay);

  const [carryBusy, setCarryBusy] = useState(false);
  const [recalcBusy, setRecalcBusy] = useState(false);
  const [recalcFeedback, setRecalcFeedback] = useState<{ type: 'unchanged' | 'updated' | 'removed'; message: string } | null>(null);

  const [incomeSortBy, setIncomeSortBy] = useState<IncomeSortBy>('date');
  const [incomeSortOrder, setIncomeSortOrder] = useState<'asc' | 'desc'>('desc');
  const [incomeFilters, setIncomeFilters] = useState<IncomeFilterState>({
    kind: 'all',
    source: 'all',
    searchQuery: '',
    month: 'current',
  });
  const [allIncome, setAllIncome] = useState<IncomeEntry[]>([]);
  const [allIncomeLoading, setAllIncomeLoading] = useState(true);

  const carriedOverAmount = useMemo(
    () => income.filter((i) => isCarriedOverIncome(i.source)).reduce((s, i) => s + i.amount, 0),
    [income]
  );

  const alreadyCarriedOverFromPrev = useMemo(
    () => income.some((i) => i.source === getCarriedOverSourceLabel(prevMonthLabel)),
    [income, prevMonthLabel]
  );

  const [reportOpen, setReportOpen] = useState(false);
  const [filters, setFilters] = useState<ExpenseFiltersType>(() => {
    const today = format(new Date(), 'yyyy-MM-dd');
    const now = new Date();
    const monthStart = format(new Date(now.getFullYear(), now.getMonth(), 1), 'yyyy-MM-dd');
    return {
      categoryId: 'all',
      searchQuery: '',
      dateScopeFilter: 'today',
      customRangeFrom: monthStart,
      customRangeTo: today,
      sortBy: 'date',
      sortOrder: 'desc',
      includeSavings: true,
    };
  });

  const [rangeExpenses, setRangeExpenses] = useState<typeof expenses>([]);
  const [rangeLoading, setRangeLoading] = useState(false);

  const loadRangeExpenses = useCallback(async () => {
    if (!isRangeScopeFilter(filters.dateScopeFilter)) {
      setRangeExpenses([]);
      return;
    }
    setRangeLoading(true);
    try {
      const today = format(new Date(), 'yyyy-MM-dd');
      let from =
        filters.dateScopeFilter === ALL_TIME_FILTER ? '2000-01-01' : filters.customRangeFrom;
      let to = filters.dateScopeFilter === ALL_TIME_FILTER ? today : filters.customRangeTo;
      if (from > to) [from, to] = [to, from];
      const list = await getExpensesByDateRange(from, to);
      setRangeExpenses(list);
    } finally {
      setRangeLoading(false);
    }
  }, [filters.dateScopeFilter, filters.customRangeFrom, filters.customRangeTo]);

  useEffect(() => {
    void loadRangeExpenses();
  }, [loadRangeExpenses]);

  // Get available months from expenses
  const availableMonths = useMemo(() => {
    const monthSet = new Set<string>();
    expenses.forEach((e) => {
      const [year, month] = e.date.split('-');
      monthSet.add(`${year}-${month}`);
    });
    return Array.from(monthSet).sort().reverse(); // Most recent first
  }, [expenses]);

  const usesRangeExpenses = isRangeScopeFilter(filters.dateScopeFilter);
  const expensesLoading = loading || (usesRangeExpenses && rangeLoading);

  // Filter and sort expenses
  const filteredExpenses = useMemo(() => {
    let filtered = usesRangeExpenses ? [...rangeExpenses] : [...expenses];

    // Filter by savings inclusion
    if (!filters.includeSavings) {
      filtered = filtered.filter((e) => !isWealthCategory(e.categoryId));
    }

    // Filter by date scope (today = current date only, month = whole month)
    if (!usesRangeExpenses) {
      const todayStr = format(new Date(), 'yyyy-MM-dd');
      if (filters.dateScopeFilter === 'today') {
        filtered = filtered.filter((e) => e.date === todayStr);
      } else if (isDateScopeDay(filters.dateScopeFilter)) {
        filtered = filtered.filter((e) => e.date === filters.dateScopeFilter);
      } else if (filters.dateScopeFilter !== 'month' && filters.dateScopeFilter !== 'all') {
        filtered = filtered.filter((e) => {
          const [y, m] = e.date.split('-');
          return `${y}-${m}` === filters.dateScopeFilter;
        });
      }
    }

    // Filter by category
    if (filters.categoryId !== 'all') {
      filtered = filtered.filter((e) => e.categoryId === filters.categoryId);
    }

    // Filter by search query
    if (filters.searchQuery.trim()) {
      const query = filters.searchQuery.toLowerCase();
      filtered = filtered.filter((e) => e.note.toLowerCase().includes(query));
    }

    // Sort expenses
    filtered.sort((a, b) => {
      let comparison = 0;

      switch (filters.sortBy) {
        case 'date':
          comparison = a.date.localeCompare(b.date);
          break;
        case 'amount':
          comparison = a.amount - b.amount;
          break;
        case 'category':
          const catA = getCategoryById(a.categoryId).label;
          const catB = getCategoryById(b.categoryId).label;
          comparison = catA.localeCompare(catB);
          break;
        case 'note':
          comparison = (a.note || '').toLowerCase().localeCompare((b.note || '').toLowerCase());
          break;
      }

      return filters.sortOrder === 'asc' ? comparison : -comparison;
    });

    return filtered;
  }, [expenses, rangeExpenses, filters, usesRangeExpenses]);

  // Calculate total amount for filtered expenses
  const filteredTotalAmount = useMemo(() => {
    return filteredExpenses.reduce(
      (sum, e) => sum + convertToDisplay(e.amount, e.currency ?? 'PKR'),
      0
    );
  }, [filteredExpenses, convertToDisplay]);

  useEffect(() => {
    let cancelled = false;
    setAllIncomeLoading(true);
    getIncomeByDateRange('2000-01-01', '2100-12-31')
      .then((list) => {
        if (!cancelled) setAllIncome(list);
      })
      .finally(() => {
        if (!cancelled) setAllIncomeLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [income]);

  const incomeMonths = useMemo(() => {
    const monthSet = new Set<string>();
    for (const entry of allIncome) monthSet.add(entry.date.slice(0, 7));
    return Array.from(monthSet).sort((a, b) => b.localeCompare(a));
  }, [allIncome]);

  const incomeInScope = useMemo(() => {
    if (incomeFilters.month === 'current') return income;
    if (incomeFilters.month === 'all') return allIncome;
    return allIncome.filter((entry) => entry.date.slice(0, 7) === incomeFilters.month);
  }, [income, allIncome, incomeFilters.month]);

  const earnedIncomeSources = useMemo(() => {
    const sources = new Set<string>();
    for (const entry of incomeInScope) {
      if (!isCarriedOverIncome(entry.source)) sources.add(entry.source);
    }
    return Array.from(sources).sort((a, b) => a.localeCompare(b));
  }, [incomeInScope]);

  useEffect(() => {
    if (incomeFilters.source !== 'all' && !earnedIncomeSources.includes(incomeFilters.source)) {
      setIncomeFilters((current) => ({ ...current, source: 'all' }));
    }
  }, [earnedIncomeSources, incomeFilters.source]);

  const filteredIncome = useMemo(() => {
    let list = [...incomeInScope];

    if (incomeFilters.kind === 'earned') {
      list = list.filter((entry) => !isCarriedOverIncome(entry.source));
    } else if (incomeFilters.kind === 'carryover') {
      list = list.filter((entry) => isCarriedOverIncome(entry.source));
    }

    if (incomeFilters.kind !== 'carryover' && incomeFilters.source !== 'all') {
      list = list.filter((entry) => entry.source === incomeFilters.source);
    }

    const query = incomeFilters.searchQuery.trim().toLowerCase();
    if (query) {
      list = list.filter(
        (entry) =>
          entry.source.toLowerCase().includes(query) || (entry.note || '').toLowerCase().includes(query)
      );
    }

    list.sort((a, b) => {
      let comparison = 0;
      switch (incomeSortBy) {
        case 'date':
          comparison = a.date.localeCompare(b.date);
          break;
        case 'amount':
          comparison = a.amount - b.amount;
          break;
        case 'source':
          comparison = a.source.localeCompare(b.source);
          break;
        case 'note':
          comparison = (a.note || '').toLowerCase().localeCompare((b.note || '').toLowerCase());
          break;
      }
      return incomeSortOrder === 'asc' ? comparison : -comparison;
    });
    return list;
  }, [incomeInScope, incomeFilters, incomeSortBy, incomeSortOrder]);

  const filteredIncomeTotal = useMemo(
    () => filteredIncome.reduce((sum, entry) => sum + convertToDisplay(entry.amount, getEntryCurrency(entry)), 0),
    [filteredIncome, convertToDisplay]
  );

  const defaultDate = format(new Date(), 'yyyy-MM-dd');
  const firstDayOfMonth = `${year}-${String(month).padStart(2, '0')}-01`;

  const handleAddExpense = useCallback(
    async (entry: Parameters<typeof addExpense>[0]) => {
      const created = await addExpense({ ...entry, currency });
      if (usesRangeExpenses) await loadRangeExpenses();
      return created;
    },
    [addExpense, currency, usesRangeExpenses, loadRangeExpenses]
  );

  const handleAddIncome = useCallback(
    async (entry: Parameters<typeof addIncome>[0]) => {
      const created = await addIncome({ ...entry, currency });
      const list = await getIncomeByDateRange('2000-01-01', '2100-12-31');
      setAllIncome(list);
      return created;
    },
    [addIncome, currency]
  );

  const handleCarryOver = useCallback(async () => {
    if (prevMonthNet == null || prevMonthNet <= 0) return;
    setCarryBusy(true);
    try {
      await addIncome({
        date: firstDayOfMonth,
        amount: prevMonthNet,
        source: getCarriedOverSourceLabel(prevMonthLabel),
        note: `Carried over from ${prevMonthLabel}`,
        currency,
      });
      await refreshPrevMonthNet();
    } finally {
      setCarryBusy(false);
    }
  }, [addIncome, prevMonthNet, prevMonthLabel, firstDayOfMonth, refreshPrevMonthNet, currency]);

  const handleRecalculateCarryOver = useCallback(async () => {
    if (!alreadyCarriedOverFromPrev || recalcBusy) return;
    setRecalcBusy(true);
    setRecalcFeedback(null);
    try {
      const balance = await fetchPreviousMonthClosingBalance(year, month, convertToDisplay);
      const label = getCarriedOverSourceLabel(prevMonthLabel);
      const entry = income.find((i) => i.source === label);
      const target = Math.max(0, balance);
      const previousAmount = entry ? convertToDisplay(entry.amount, getEntryCurrency(entry)) : 0;

      if (!entry) {
        setRecalcFeedback({ type: 'unchanged', message: 'No carry-over entry found for this month.' });
        return;
      }

      if (target <= 0) {
        await deleteIncome(entry.id);
        setRecalcFeedback({ type: 'removed', message: 'Carry-over removed — previous month had no surplus.' });
      } else if (Math.round(entry.amount * 100) !== Math.round(target * 100)) {
        await updateIncome(entry.id, { amount: target, currency });
        setRecalcFeedback({
          type: 'updated',
          message: `Carry-over updated from ${formatCurrency(previousAmount)} to ${formatCurrency(target)}.`,
        });
      } else {
        setRecalcFeedback({
          type: 'unchanged',
          message: `Carry-over is already up to date at ${formatCurrency(target)}.`,
        });
      }

      await refreshIncome();
      await refreshPrevMonthNet();
    } finally {
      setRecalcBusy(false);
    }
  }, [
    alreadyCarriedOverFromPrev,
    recalcBusy,
    year,
    month,
    refreshPrevMonthNet,
    prevMonthLabel,
    income,
    deleteIncome,
    updateIncome,
    convertToDisplay,
    currency,
    formatCurrency,
  ]);

  useEffect(() => {
    if (!recalcFeedback) return;
    const timer = window.setTimeout(() => setRecalcFeedback(null), 5000);
    return () => window.clearTimeout(timer);
  }, [recalcFeedback]);

  const handleIncomeSort = useCallback((column: IncomeSortBy) => {
    if (incomeSortBy === column) {
      setIncomeSortOrder((order) => (order === 'asc' ? 'desc' : 'asc'));
      return;
    }
    const defaultOrder: Record<IncomeSortBy, 'asc' | 'desc'> = {
      date: 'desc',
      amount: 'desc',
      source: 'asc',
      note: 'asc',
    };
    setIncomeSortBy(column);
    setIncomeSortOrder(defaultOrder[column]);
  }, [incomeSortBy]);

  const handleExpenseSort = useCallback((column: ExpenseFiltersType['sortBy']) => {
    setFilters((f) => {
      if (f.sortBy === column) {
        return { ...f, sortOrder: f.sortOrder === 'asc' ? 'desc' : 'asc' };
      }
      const defaultOrder: Record<ExpenseFiltersType['sortBy'], 'asc' | 'desc'> = {
        date: 'desc',
        amount: 'desc',
        category: 'asc',
        note: 'asc',
      };
      return { ...f, sortBy: column, sortOrder: defaultOrder[column] };
    });
  }, []);

  // When editing an expense and changing its date: switch month view if date moved to another month,
  // and switch to "This Month" filter so the updated expense stays visible
  const handleUpdateExpense = useCallback(
    async (
      id: string,
      updates: {
        date?: string;
        amount?: number;
        categoryId?: import('../lib/categories').CategoryId;
        note?: string;
        paidFromSavings?: boolean;
        excludeFromDailyChart?: boolean;
      }
    ) => {
      const original = expenses.find((e) => e.id === id);
      await updateExpense(id, updates);
      if (usesRangeExpenses) await loadRangeExpenses();

      if (updates.date && original && updates.date !== original.date) {
        const [newYear, newMonth] = updates.date.split('-').map(Number);
        if (newYear !== year || newMonth !== month) {
          setMonth(newYear, newMonth);
        }
        if (filters.dateScopeFilter === 'today' || isDateScopeDay(filters.dateScopeFilter)) {
          setFilters((f) => ({ ...f, dateScopeFilter: updates.date! }));
        }
      }
    },
    [updateExpense, expenses, year, month, setMonth, filters.dateScopeFilter, usesRangeExpenses, loadRangeExpenses]
  );

  const handleDeleteExpense = useCallback(
    async (id: string) => {
      await deleteExpense(id);
      if (usesRangeExpenses) await loadRangeExpenses();
    },
    [deleteExpense, usesRangeExpenses, loadRangeExpenses]
  );

  const handleBulkEditExpenses = useCallback(
    async (
      ids: string[],
      updates: Partial<Pick<(typeof expenses)[number], 'categoryId' | 'paidFromSavings' | 'excludeFromDailyChart'>>
    ) => {
      await bulkUpdateExpenses(ids, updates);
      if (usesRangeExpenses) await loadRangeExpenses();
      await refreshSavingsPool();
    },
    [bulkUpdateExpenses, usesRangeExpenses, loadRangeExpenses, refreshSavingsPool]
  );

  const handleBulkDeleteExpenses = useCallback(
    async (ids: string[]) => {
      await bulkDeleteExpenses(ids);
      if (usesRangeExpenses) await loadRangeExpenses();
      await refreshSavingsPool();
    },
    [bulkDeleteExpenses, usesRangeExpenses, loadRangeExpenses, refreshSavingsPool]
  );

  const requireAuth = isSupabaseConfigured && auth && !auth.user && !auth.loading;
  if (requireAuth) return <AuthScreen />;
  if (auth?.loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-100 dark:bg-surface-900">
        <p className="text-surface-500">Loading…</p>
      </div>
    );
  }

  return (
    <Layout activeNav="dashboard" year={year} month={month} onMonthChange={setMonth}>
      <div className="space-y-8">
        {isSupabaseConfigured && auth?.user && (
          <MigrateLocalBanner onDone={refresh} />
        )}
        {/* Dashboard */}
        <section className="animate-fade-in">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
            <h2 className="font-display text-lg font-bold text-surface-900 dark:text-white">Dashboard</h2>
            <div className={`grid w-full gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:gap-3 ${alreadyCarriedOverFromPrev ? 'grid-cols-2' : 'grid-cols-1'}`}>
              {alreadyCarriedOverFromPrev ? (
                <button
                  type="button"
                  disabled={recalcBusy}
                  onClick={() => void handleRecalculateCarryOver()}
                  className="flex items-center justify-center gap-2 rounded-xl border border-surface-200 bg-white px-3 py-2.5 text-sm font-medium text-surface-700 shadow-sm transition hover:-translate-y-0.5 hover:border-accent/40 hover:bg-surface-50 hover:shadow-md active:translate-y-0 disabled:opacity-60 dark:border-surface-800 dark:bg-surface-800 dark:text-surface-300 dark:hover:border-accent/30 dark:hover:bg-surface-700"
                >
                  <RefreshCw className={`h-4 w-4 shrink-0 ${recalcBusy ? 'animate-spin' : ''}`} />
                  <span className="truncate">Recalculate carry-over</span>
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setReportOpen(true)}
                className="flex items-center justify-center gap-2 rounded-xl border border-surface-200 bg-white px-3 py-2.5 text-sm font-medium text-surface-700 shadow-sm transition hover:-translate-y-0.5 hover:border-accent/40 hover:bg-surface-50 hover:shadow-md active:translate-y-0 dark:border-surface-800 dark:bg-surface-800 dark:text-surface-300 dark:hover:border-accent/30 dark:hover:bg-surface-700"
              >
                <FileText className="h-4 w-4 shrink-0" />
                <span className="truncate">Generate Report</span>
              </button>
            </div>
          </div>
          {recalcFeedback && (
            <div
              className={`mb-4 flex items-start gap-2 rounded-xl border px-4 py-3 text-sm animate-slide-up ${
                recalcFeedback.type === 'updated'
                  ? 'border-green-200 bg-green-50 text-green-800 dark:border-green-900/50 dark:bg-green-900/20 dark:text-green-300'
                  : recalcFeedback.type === 'removed'
                    ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/50 dark:bg-amber-900/20 dark:text-amber-300'
                    : 'border-surface-200 bg-surface-50 text-surface-700 dark:border-surface-700 dark:bg-surface-800 dark:text-surface-300'
              }`}
              role="status"
            >
              {recalcFeedback.type === 'updated' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <Info className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{recalcFeedback.message}</span>
            </div>
          )}
          {!prevMonthLoading && (
            <CarryOverBanner
              amount={prevMonthNet ?? 0}
              fromMonth={prevMonthLabel}
              onCarryOver={handleCarryOver}
              alreadyCarriedOver={alreadyCarriedOverFromPrev}
              formatCurrency={formatCurrency}
              busy={carryBusy}
            />
          )}
          <DashboardSummary
            year={year}
            total={total}
            savings={savings}
            investments={investments}
            income={incomeTotal}
            net={net}
            savingsPool={savingsPool}
            savingsPoolLoading={savingsPoolLoading}
            carriedOver={carriedOverAmount}
            formatCurrency={formatCurrency}
          />
          <div className="mt-6">
            <DashboardCharts
              byCategory={byCategory}
              daily={daily}
              total={total}
              formatCurrency={formatCurrency}
            />
          </div>
          <div className="mt-6">
            <CategoryBreakdownTable byCategory={byCategory} formatCurrency={formatCurrency} />
          </div>
          {reportOpen && (
            <ReportModal onClose={() => setReportOpen(false)} />
          )}
        </section>

        {/* Income & Expenses Section */}
        <section className="animate-fade-in">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
            <h2 className="font-display text-lg font-bold text-surface-900 dark:text-white">Transactions</h2>
            <div className="flex flex-wrap items-center gap-3">
              <AddIncome defaultDate={defaultDate} onAdd={handleAddIncome} />
              <AddExpense defaultDate={defaultDate} onAdd={handleAddExpense} />
            </div>
          </div>

          {/* Income List */}
          <div className="mb-8">
            <h3 className="mb-4 font-display text-base font-semibold text-surface-700 dark:text-surface-300">Income</h3>
            <IncomeFilters
              filters={incomeFilters}
              onFiltersChange={setIncomeFilters}
              sources={earnedIncomeSources}
              months={incomeMonths}
              matchCount={filteredIncome.length}
              totalCount={incomeInScope.length}
              totalAmount={filteredIncomeTotal}
              formatCurrency={formatCurrency}
            />
            {(incomeFilters.month === 'current' ? incomeLoading : allIncomeLoading) ? (
              <div className="rounded-2xl border border-surface-200 bg-white p-8 text-center text-surface-500 dark:border-surface-800 dark:bg-surface-900">
                Loading…
              </div>
            ) : (
              <IncomeList
                income={filteredIncome}
                onEdit={updateIncome}
                onDelete={deleteIncome}
                formatEntry={formatEntry}
                sortBy={incomeSortBy}
                sortOrder={incomeSortOrder}
                onSortChange={handleIncomeSort}
                emptyMessage={
                  incomeInScope.length > 0 || incomeFilters.month !== 'current' || incomeFilters.kind !== 'all' || incomeFilters.source !== 'all' || incomeFilters.searchQuery.trim() !== ''
                    ? 'No income matches these filters.'
                    : 'No income entries this month. Add one above.'
                }
              />
            )}
          </div>

          {/* Expenses List */}
          <div>
            <h3 className="mb-4 font-display text-base font-semibold text-surface-700 dark:text-surface-300">Expenses</h3>
            {expensesLoading ? (
              <div className="rounded-2xl border border-surface-200 bg-white p-8 text-center text-surface-500 dark:border-surface-800 dark:bg-surface-900">
                Loading…
              </div>
            ) : (
              <>
                <ExpenseFilters
                  filters={filters}
                  onFiltersChange={setFilters}
                  expenseCount={filteredExpenses.length}
                  totalAmount={filteredTotalAmount}
                  formatCurrency={formatCurrency}
                  availableMonths={availableMonths}
                  viewYear={year}
                  viewMonth={month}
                  expenses={usesRangeExpenses ? rangeExpenses : expenses}
                />
                <ExpenseList
                  expenses={filteredExpenses}
                  onEdit={handleUpdateExpense}
                  onBulkEdit={handleBulkEditExpenses}
                  onDelete={handleDeleteExpense}
                  onBulkDelete={handleBulkDeleteExpenses}
                  formatEntry={formatEntry}
                  sortBy={filters.sortBy}
                  sortOrder={filters.sortOrder}
                  onSortChange={handleExpenseSort}
                />
              </>
            )}
          </div>
        </section>
      </div>
    </Layout>
  );
}
