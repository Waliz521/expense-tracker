import { ChevronUp, ChevronDown } from 'lucide-react';

interface TableSortHeaderProps<T extends string> {
  label: string;
  column: T;
  active: boolean;
  order: 'asc' | 'desc';
  onSort: (column: T) => void;
  align?: 'right';
}

export function TableSortHeader<T extends string>({
  label,
  column,
  active,
  order,
  onSort,
  align,
}: TableSortHeaderProps<T>) {
  return (
    <th
      scope="col"
      className={`px-4 py-3 font-semibold text-surface-700 dark:text-surface-300 ${align === 'right' ? 'text-right' : 'text-left'}`}
    >
      <button
        type="button"
        onClick={() => onSort(column)}
        className={`inline-flex items-center gap-1 rounded-lg px-1 py-0.5 transition hover:bg-surface-100 dark:hover:bg-surface-700/80 ${align === 'right' ? 'ml-auto' : ''}`}
        aria-sort={active ? (order === 'asc' ? 'ascending' : 'descending') : 'none'}
      >
        <span>{label}</span>
        {active ? (
          order === 'asc' ? (
            <ChevronUp className="h-4 w-4 shrink-0 text-accent" aria-hidden />
          ) : (
            <ChevronDown className="h-4 w-4 shrink-0 text-accent" aria-hidden />
          )
        ) : (
          <span className="inline-flex flex-col opacity-40" aria-hidden>
            <ChevronUp className="-mb-1.5 h-3 w-3" />
            <ChevronDown className="h-3 w-3" />
          </span>
        )}
      </button>
    </th>
  );
}
