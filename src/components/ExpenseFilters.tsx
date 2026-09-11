import { useMemo, useState } from 'react';
import { Filter, X, Search, Calendar, Layers } from 'lucide-react';
import { EXPENSE_CATEGORIES } from '../lib/categories';
import type { CategoryId } from '../lib/categories';
import {
  ALL_TIME_FILTER,
  CUSTOM_RANGE_FILTER,
  isDateScopeDay,
  PICK_DAY_FILTER,
} from '../lib/dateFilters';
import { CustomDropdown, type DropdownOption } from './CustomDropdown';
import { CategoryIcon } from './icons';
import { DatePickerInput } from './DatePickerInput';
import { useCurrency } from '../context/CurrencyContext';
import { format, parseISO, endOfMonth } from 'date-fns';
import type { ExpenseEntry } from '../lib/db';

export interface ExpenseFilters {
  categoryId: CategoryId | 'all';
  searchQuery: string;
  sortBy: 'date' | 'amount' | 'category' | 'note';
  sortOrder: 'asc' | 'desc';
  includeSavings: boolean;
  dateScopeFilter: 'today' | 'month' | 'all' | typeof ALL_TIME_FILTER | typeof CUSTOM_RANGE_FILTER | string;
  customRangeFrom: string;
  customRangeTo: string;
}

interface ExpenseFiltersProps {
  filters: ExpenseFilters;
  onFiltersChange: (filters: ExpenseFilters) => void;
  expenseCount: number;
  totalAmount: number;
  formatCurrency: (n: number) => string;
  availableMonths: string[];
  viewYear: number;
  viewMonth: number;
  expenses: ExpenseEntry[];
}

const controlWrap =
  'min-w-0 flex-1 basis-[calc(50%-0.25rem)] sm:basis-auto sm:flex-none sm:w-[11.5rem] lg:w-[12.5rem]';
const controlBtn =
  'flex h-10 w-full items-center gap-2 rounded-lg border px-3 text-sm font-medium transition';

export function ExpenseFilters({
  filters,
  onFiltersChange,
  expenseCount,
  totalAmount,
  formatCurrency,
  availableMonths,
  viewYear,
  viewMonth,
  expenses,
}: ExpenseFiltersProps) {
  const { currency } = useCurrency();
  const [isOpen, setIsOpen] = useState(false);
  const [showDayPicker, setShowDayPicker] = useState(false);
  const [showCustomRange, setShowCustomRange] = useState(false);

  const monthKey = `${viewYear}-${String(viewMonth).padStart(2, '0')}`;
  const monthStart = `${monthKey}-01`;
  const monthEnd = format(endOfMonth(new Date(viewYear, viewMonth - 1)), 'yyyy-MM-dd');

  const daysWithExpenses = useMemo(() => {
    const daySet = new Set<string>();
    for (const e of expenses) {
      if (e.date.startsWith(monthKey)) daySet.add(e.date);
    }
    return Array.from(daySet).sort().reverse();
  }, [expenses, monthKey]);

  const updateFilter = <K extends keyof ExpenseFilters>(key: K, value: ExpenseFilters[K]) => {
    onFiltersChange({ ...filters, [key]: value });
  };

  const hasActiveFilters =
    filters.categoryId !== 'all' ||
    filters.searchQuery !== '' ||
    filters.dateScopeFilter !== 'today' ||
    filters.sortBy !== 'date' ||
    filters.sortOrder !== 'desc' ||
    !filters.includeSavings;

  const resetFilters = () => {
    setShowDayPicker(false);
    setShowCustomRange(false);
    const today = format(new Date(), 'yyyy-MM-dd');
    onFiltersChange({
      categoryId: 'all',
      searchQuery: '',
      dateScopeFilter: 'today',
      customRangeFrom: monthStart,
      customRangeTo: today,
      sortBy: 'date',
      sortOrder: 'desc',
      includeSavings: true,
    });
  };

  const customRangeLabel =
    filters.dateScopeFilter === CUSTOM_RANGE_FILTER
      ? `${format(parseISO(filters.customRangeFrom), 'MMM d, yyyy')} – ${format(parseISO(filters.customRangeTo), 'MMM d, yyyy')}`
      : 'Custom range…';

  const categoryOptions: DropdownOption<CategoryId | 'all'>[] = [
    { value: 'all', label: 'All Categories', icon: <Layers className="h-4 w-4" /> },
    ...EXPENSE_CATEGORIES.map((cat) => ({
      value: cat.id as CategoryId,
      label: cat.label,
      icon: <CategoryIcon name={cat.icon} className="h-4 w-4" />,
    })),
  ];

  const dateScopeOptions: DropdownOption<string>[] = [
    { value: 'today', label: 'Today', icon: <Calendar className="h-4 w-4" /> },
    { value: 'month', label: 'This Month', icon: <Calendar className="h-4 w-4" /> },
    { value: ALL_TIME_FILTER, label: 'All time', icon: <Calendar className="h-4 w-4" /> },
    { value: CUSTOM_RANGE_FILTER, label: customRangeLabel, icon: <Calendar className="h-4 w-4" /> },
    ...daysWithExpenses.map((date) => ({
      value: date,
      label: format(parseISO(date), 'MMM d, yyyy'),
      icon: <Calendar className="h-4 w-4" />,
    })),
    { value: PICK_DAY_FILTER, label: 'Choose a day…', icon: <Calendar className="h-4 w-4" /> },
    ...(availableMonths.length > 1
      ? [
          { value: 'all', label: 'All Months', icon: <Calendar className="h-4 w-4" /> },
          ...availableMonths.map((monthStr) => {
            const date = parseISO(`${monthStr}-01`);
            return { value: monthStr, label: format(date, 'MMMM yyyy'), icon: <Calendar className="h-4 w-4" /> };
          }),
        ]
      : []),
  ];

  const dateDropdownValue =
    showDayPicker || (isDateScopeDay(filters.dateScopeFilter) && !daysWithExpenses.includes(filters.dateScopeFilter))
      ? PICK_DAY_FILTER
      : filters.dateScopeFilter;

  const pickedDayValue = isDateScopeDay(filters.dateScopeFilter)
    ? filters.dateScopeFilter
    : monthStart;

  const sortOptions: DropdownOption<string>[] = [
    { value: 'date-desc', label: 'Date (Newest)', icon: <Calendar className="h-4 w-4" /> },
    { value: 'date-asc', label: 'Date (Oldest)', icon: <Calendar className="h-4 w-4" /> },
    { value: 'amount-desc', label: 'Amount (High to Low)', icon: <span className="text-xs font-semibold">{currency}</span> },
    { value: 'amount-asc', label: 'Amount (Low to High)', icon: <span className="text-xs font-semibold">{currency}</span> },
    { value: 'category-asc', label: 'Category (A-Z)', icon: <Layers className="h-4 w-4" /> },
    { value: 'category-desc', label: 'Category (Z-A)', icon: <Layers className="h-4 w-4" /> },
    { value: 'note-asc', label: 'Note (A-Z)', icon: <Search className="h-4 w-4" /> },
    { value: 'note-desc', label: 'Note (Z-A)', icon: <Search className="h-4 w-4" /> },
  ];

  return (
    <div className="mb-4 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            className={`${controlBtn} w-auto shrink-0 ${
              isOpen || hasActiveFilters
                ? 'border-accent bg-accent/10 text-accent dark:bg-accent/20'
                : 'border-surface-200 bg-white text-surface-700 hover:bg-surface-50 dark:border-surface-800 dark:bg-surface-900 dark:text-surface-300 dark:hover:bg-surface-800'
            }`}
          >
            <Filter className="h-4 w-4 shrink-0" />
            Filters
            {hasActiveFilters && (
              <span className="rounded-full bg-accent px-1.5 py-0.5 text-xs text-white">{expenseCount}</span>
            )}
          </button>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className={`${controlBtn} w-10 shrink-0 justify-center border-surface-200 bg-white text-surface-600 hover:bg-surface-50 dark:border-surface-800 dark:bg-surface-900 dark:text-surface-400 dark:hover:bg-surface-800`}
              aria-label="Reset filters"
              title="Reset filters"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className={controlWrap}>
          <CustomDropdown
            options={categoryOptions}
            value={filters.categoryId}
            onChange={(value) => updateFilter('categoryId', value)}
          />
        </div>

        <div className={controlWrap}>
          <CustomDropdown
            options={dateScopeOptions}
            value={dateDropdownValue}
            onChange={(value) => {
              if (value === PICK_DAY_FILTER) {
                setShowDayPicker(true);
                setShowCustomRange(false);
                if (!isDateScopeDay(filters.dateScopeFilter)) {
                  updateFilter('dateScopeFilter', format(new Date(), 'yyyy-MM-dd'));
                }
                return;
              }
              if (value === CUSTOM_RANGE_FILTER) {
                setShowDayPicker(false);
                setShowCustomRange(true);
                onFiltersChange({
                  ...filters,
                  dateScopeFilter: CUSTOM_RANGE_FILTER,
                });
                return;
              }
              setShowDayPicker(false);
              setShowCustomRange(false);
              updateFilter('dateScopeFilter', value);
            }}
          />
        </div>

        <div className="relative min-w-0 flex-1 basis-full sm:basis-auto sm:min-w-[12rem] lg:min-w-[14rem]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
          <input
            type="text"
            placeholder="Search by note…"
            value={filters.searchQuery}
            onChange={(e) => updateFilter('searchQuery', e.target.value)}
            className="h-10 w-full rounded-lg border border-surface-200 bg-white py-2 pl-10 pr-3 text-sm text-surface-700 placeholder:text-surface-400 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent dark:border-surface-800 dark:bg-surface-900 dark:text-surface-300"
          />
        </div>

        <div className={controlWrap}>
          <CustomDropdown
            options={sortOptions}
            value={`${filters.sortBy}-${filters.sortOrder}`}
            onChange={(value) => {
              const [sortBy, sortOrder] = value.split('-') as [ExpenseFilters['sortBy'], ExpenseFilters['sortOrder']];
              onFiltersChange({ ...filters, sortBy, sortOrder });
            }}
          />
        </div>
      </div>

      {showDayPicker && (
        <div className="max-w-xs">
          <p className="mb-1 text-xs font-medium text-surface-500 dark:text-surface-400">Pick a day in this month</p>
          <DatePickerInput
            value={pickedDayValue}
            onChange={(date) => {
              if (date) updateFilter('dateScopeFilter', date);
            }}
            minDate={monthStart}
            maxDate={monthEnd}
          />
        </div>
      )}

      {(showCustomRange || filters.dateScopeFilter === CUSTOM_RANGE_FILTER) && (
        <div className="flex max-w-xl flex-col gap-3 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1">
            <p className="mb-1 text-xs font-medium text-surface-500 dark:text-surface-400">From</p>
            <DatePickerInput
              value={filters.customRangeFrom}
              onChange={(date) => {
                if (date) onFiltersChange({ ...filters, customRangeFrom: date, dateScopeFilter: CUSTOM_RANGE_FILTER });
              }}
              minDate="2000-01-01"
              maxDate={filters.customRangeTo}
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="mb-1 text-xs font-medium text-surface-500 dark:text-surface-400">To</p>
            <DatePickerInput
              value={filters.customRangeTo}
              onChange={(date) => {
                if (date) onFiltersChange({ ...filters, customRangeTo: date, dateScopeFilter: CUSTOM_RANGE_FILTER });
              }}
              minDate={filters.customRangeFrom}
              maxDate={format(new Date(), 'yyyy-MM-dd')}
            />
          </div>
        </div>
      )}

      {filters.categoryId !== 'all' && expenseCount > 0 && (
        <div className="rounded-lg border border-accent/20 bg-accent/5 px-4 py-2.5 dark:bg-accent/10">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-surface-700 dark:text-surface-300">
              Total for {categoryOptions.find((opt) => opt.value === filters.categoryId)?.label}:
            </span>
            <span className="text-lg font-bold text-accent dark:text-accent-light">{formatCurrency(totalAmount)}</span>
          </div>
        </div>
      )}

      {isOpen && (
        <div className="rounded-lg border border-surface-200 bg-white p-4 dark:border-surface-800 dark:bg-surface-900">
          <label className="flex items-center gap-2 text-sm text-surface-700 dark:text-surface-300">
            <input
              type="checkbox"
              checked={filters.includeSavings}
              onChange={(e) => updateFilter('includeSavings', e.target.checked)}
              className="h-4 w-4 rounded border-surface-300 text-accent focus:ring-accent"
            />
            <span>Include Savings & Investments</span>
          </label>
        </div>
      )}
    </div>
  );
}
