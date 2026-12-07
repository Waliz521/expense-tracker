import { Search, X, Wallet, ArrowDownLeft, Calendar } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { CustomDropdown, type DropdownOption } from './CustomDropdown';

export type IncomeKindFilter = 'all' | 'earned' | 'carryover';

export interface IncomeFilterState {
  kind: IncomeKindFilter;
  source: string;
  searchQuery: string;
  /** `current` follows the dashboard month. `all` is every month. Otherwise `YYYY-MM`. */
  month: 'current' | 'all' | string;
}

interface IncomeFiltersProps {
  filters: IncomeFilterState;
  onFiltersChange: (filters: IncomeFilterState) => void;
  sources: string[];
  months: string[];
  matchCount: number;
  totalCount: number;
  totalAmount: number;
  formatCurrency: (n: number) => string;
}

const kinds: { id: IncomeKindFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'earned', label: 'Earned' },
  { id: 'carryover', label: 'Carry-over' },
];

export function IncomeFilters({
  filters,
  onFiltersChange,
  sources,
  months,
  matchCount,
  totalCount,
  totalAmount,
  formatCurrency,
}: IncomeFiltersProps) {
  const sourceLocked = filters.kind === 'carryover';
  const isActive =
    filters.kind !== 'all' ||
    filters.source !== 'all' ||
    filters.searchQuery.trim() !== '' ||
    filters.month !== 'current';

  const monthOptions: DropdownOption<string>[] = [
    { value: 'current', label: 'This month', icon: <Calendar className="h-4 w-4" /> },
    { value: 'all', label: 'All months', icon: <Calendar className="h-4 w-4" /> },
    ...months.map((monthKey) => ({
      value: monthKey,
      label: format(parseISO(`${monthKey}-01`), 'MMMM yyyy'),
      icon: <Calendar className="h-4 w-4" />,
    })),
  ];

  const sourceOptions: DropdownOption<string>[] = [
    { value: 'all', label: 'All sources', icon: <Wallet className="h-4 w-4" /> },
    ...sources.map((source) => ({
      value: source,
      label: source,
      icon: <Wallet className="h-4 w-4" />,
    })),
  ];

  const reset = () => {
    onFiltersChange({ kind: 'all', source: 'all', searchQuery: '', month: 'current' });
  };

  return (
    <div className="mb-4 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div
          className="flex h-10 shrink-0 items-center gap-0.5 rounded-lg border border-surface-200 bg-surface-50 p-1 dark:border-surface-800 dark:bg-surface-800"
          role="group"
          aria-label="Income type"
        >
          {kinds.map((kind) => {
            const selected = filters.kind === kind.id;
            return (
              <button
                key={kind.id}
                type="button"
                aria-pressed={selected}
                onClick={() =>
                  onFiltersChange({
                    ...filters,
                    kind: kind.id,
                    source: kind.id === 'carryover' ? 'all' : filters.source,
                  })
                }
                className={`inline-flex items-center rounded-md px-2.5 py-1 text-sm font-medium transition ${
                  selected
                    ? 'bg-white text-surface-900 shadow-sm dark:bg-surface-900 dark:text-white'
                    : 'text-surface-600 hover:text-surface-900 dark:text-surface-400 dark:hover:text-surface-200'
                }`}
              >
                {kind.id === 'carryover' ? (
                  <ArrowDownLeft className={`mr-1 h-3.5 w-3.5 ${selected ? 'text-amber-600 dark:text-amber-400' : ''}`} />
                ) : null}
                {kind.label}
              </button>
            );
          })}
        </div>

        {isActive && (
          <button
            type="button"
            onClick={reset}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-surface-200 bg-white text-surface-600 transition hover:bg-surface-50 dark:border-surface-800 dark:bg-surface-900 dark:text-surface-400 dark:hover:bg-surface-800"
            aria-label="Reset income filters"
            title="Reset filters"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        <div className="min-w-0 flex-1 basis-[calc(50%-0.25rem)] sm:basis-auto sm:w-[12.5rem] sm:flex-none">
          <CustomDropdown
            options={monthOptions}
            value={filters.month}
            onChange={(month) => onFiltersChange({ ...filters, month })}
          />
        </div>

        {sourceLocked ? null : (
          <div className="min-w-0 flex-1 basis-[calc(50%-0.25rem)] sm:basis-auto sm:w-[12.5rem] sm:flex-none">
            <CustomDropdown
              options={sourceOptions}
              value={filters.source}
              onChange={(source) => onFiltersChange({ ...filters, source })}
            />
          </div>
        )}

        <div className="relative min-w-0 flex-1 basis-full sm:basis-auto sm:min-w-[12rem]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
          <input
            type="text"
            placeholder="Search source or note…"
            value={filters.searchQuery}
            onChange={(e) => onFiltersChange({ ...filters, searchQuery: e.target.value })}
            className="h-10 w-full rounded-lg border border-surface-200 bg-white py-2 pl-10 pr-3 text-sm text-surface-700 placeholder:text-surface-400 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent dark:border-surface-800 dark:bg-surface-900 dark:text-surface-300"
          />
        </div>
      </div>

      {isActive && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-green-200/80 bg-green-50 px-4 py-2.5 dark:border-green-900/40 dark:bg-green-950/30">
          <span className="text-sm font-medium text-surface-700 dark:text-surface-300">
            {matchCount} of {totalCount} {totalCount === 1 ? 'entry' : 'entries'}
          </span>
          <span className="text-lg font-bold text-green-600 dark:text-green-400">{formatCurrency(totalAmount)}</span>
        </div>
      )}
    </div>
  );
}
