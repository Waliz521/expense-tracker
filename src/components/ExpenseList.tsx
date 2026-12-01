import { useEffect, useMemo, useState } from 'react';
import { format } from 'date-fns';
import { Trash2, Pencil, X, Layers } from 'lucide-react';
import { getCategoryById, getCategoriesByGroup, isWealthCategory, type CategoryId } from '../lib/categories';
import { isSavingsWithdrawal } from '../lib/savings';
import { getEntryCurrency } from '../lib/currency';
import { CategoryIcon } from './icons';
import { TableSortHeader } from './TableSortHeader';
import { EditExpenseModal } from './EditExpenseModal';
import type { ExpenseEntry } from '../lib/db';
import type { ExpenseFilters } from './ExpenseFilters';

interface ExpenseListProps {
  expenses: ExpenseEntry[];
  onEdit: (
    id: string,
    updates: {
      date: string;
      amount: number;
      categoryId: CategoryId;
      note: string;
      paidFromSavings?: boolean;
      excludeFromDailyChart?: boolean;
    }
  ) => Promise<void>;
  onBulkEdit: (
    ids: string[],
    updates: Partial<Pick<ExpenseEntry, 'categoryId' | 'paidFromSavings' | 'excludeFromDailyChart'>>
  ) => Promise<void>;
  onDelete: (id: string) => void | Promise<void>;
  onBulkDelete: (ids: string[]) => Promise<void>;
  formatEntry: (amount: number, fromCurrency?: string) => string;
  sortBy: ExpenseFilters['sortBy'];
  sortOrder: ExpenseFilters['sortOrder'];
  onSortChange: (column: ExpenseFilters['sortBy']) => void;
}

export function ExpenseList({
  expenses,
  onEdit,
  onBulkEdit,
  onDelete,
  onBulkDelete,
  formatEntry,
  sortBy,
  sortOrder,
  onSortChange,
}: ExpenseListProps) {
  const [editing, setEditing] = useState<ExpenseEntry | null>(null);
  const [pendingDelete, setPendingDelete] = useState<ExpenseEntry | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const [showBulkCategory, setShowBulkCategory] = useState(false);
  const [pendingBulkDelete, setPendingBulkDelete] = useState(false);

  const expenseIds = useMemo(() => expenses.map((e) => e.id), [expenses]);

  useEffect(() => {
    setSelectedIds((prev) => {
      const next = new Set([...prev].filter((id) => expenseIds.includes(id)));
      return next.size === prev.size ? prev : next;
    });
  }, [expenseIds]);

  const allVisibleSelected = expenses.length > 0 && expenses.every((e) => selectedIds.has(e.id));
  const someSelected = selectedIds.size > 0;
  const selectedCount = selectedIds.size;

  function toggleOne(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAllVisible() {
    if (allVisibleSelected) {
      setSelectedIds(new Set());
      return;
    }
    setSelectedIds(new Set(expenseIds));
  }

  function clearSelection() {
    setSelectedIds(new Set());
    setShowBulkCategory(false);
    setPendingBulkDelete(false);
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await Promise.resolve(onDelete(pendingDelete.id));
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  async function applyBulkCategory(categoryId: CategoryId) {
    const ids = [...selectedIds];
    if (ids.length === 0) return;
    setBulkBusy(true);
    try {
      const updates: Partial<Pick<ExpenseEntry, 'categoryId' | 'paidFromSavings'>> = { categoryId };
      if (isWealthCategory(categoryId)) updates.paidFromSavings = false;
      await onBulkEdit(ids, updates);
      clearSelection();
    } finally {
      setBulkBusy(false);
    }
  }

  async function applyBulkFlag(field: 'paidFromSavings' | 'excludeFromDailyChart', value: boolean) {
    const ids = [...selectedIds];
    if (ids.length === 0) return;
    setBulkBusy(true);
    try {
      await onBulkEdit(ids, { [field]: value });
      clearSelection();
    } finally {
      setBulkBusy(false);
    }
  }

  async function confirmBulkDelete() {
    const ids = [...selectedIds];
    if (ids.length === 0) return;
    setBulkBusy(true);
    try {
      await onBulkDelete(ids);
      clearSelection();
    } finally {
      setBulkBusy(false);
    }
  }

  const categoryGroups = getCategoriesByGroup();

  if (expenses.length === 0) {
    return (
      <div className="rounded-2xl border border-surface-200 bg-white p-8 text-center dark:border-surface-800 dark:bg-surface-900">
        <p className="text-surface-500 dark:text-surface-400">
          No expenses match your filters. Try adjusting your search or filter criteria.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-surface-200 bg-white shadow-sm dark:border-surface-800 dark:bg-surface-900 overflow-hidden">
      {someSelected && (
        <div className="sticky top-0 z-10 flex flex-wrap items-center gap-2 border-b border-accent/20 bg-accent/5 px-3 py-2.5 dark:bg-accent/10 sm:px-4">
          <span className="mr-1 text-sm font-semibold text-surface-800 dark:text-surface-200">
            {selectedCount} selected
          </span>
          <button
            type="button"
            disabled={bulkBusy}
            onClick={() => {
              setPendingBulkDelete(false);
              setShowBulkCategory((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-surface-200 bg-white px-3 py-1.5 text-xs font-medium text-surface-700 transition hover:bg-surface-50 disabled:opacity-50 dark:border-surface-700 dark:bg-surface-900 dark:text-surface-300"
          >
            <Layers className="h-3.5 w-3.5" />
            Change category
          </button>
          <button
            type="button"
            disabled={bulkBusy}
            onClick={() => void applyBulkFlag('paidFromSavings', true)}
            className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800 transition hover:bg-amber-100 disabled:opacity-50 dark:border-amber-900/40 dark:bg-amber-900/20 dark:text-amber-300"
          >
            Mark from savings
          </button>
          <button
            type="button"
            disabled={bulkBusy}
            onClick={() => void applyBulkFlag('paidFromSavings', false)}
            className="rounded-lg border border-surface-200 bg-white px-3 py-1.5 text-xs font-medium text-surface-700 transition hover:bg-surface-50 disabled:opacity-50 dark:border-surface-700 dark:bg-surface-900 dark:text-surface-300"
          >
            Clear from savings
          </button>
          <button
            type="button"
            disabled={bulkBusy}
            onClick={() => {
              setShowBulkCategory(false);
              setPendingBulkDelete(true);
            }}
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 transition hover:bg-red-100 disabled:opacity-50 dark:border-red-900/40 dark:bg-red-900/20 dark:text-red-300"
          >
            Delete
          </button>
          <button
            type="button"
            disabled={bulkBusy}
            onClick={clearSelection}
            className="ml-auto inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-surface-500 hover:text-surface-800 dark:hover:text-surface-200"
          >
            <X className="h-3.5 w-3.5" />
            Clear
          </button>
        </div>
      )}

      {showBulkCategory && someSelected && (
        <div className="max-h-56 overflow-y-auto border-b border-surface-200 bg-surface-50 px-3 py-3 dark:border-surface-800 dark:bg-surface-800/60 sm:px-4">
          <p className="mb-2 text-xs font-medium text-surface-500">Apply category to {selectedCount} expense{selectedCount === 1 ? '' : 's'}</p>
          <div className="space-y-3">
            {Object.entries(categoryGroups).map(([group, cats]) => (
              <div key={group}>
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-surface-400">{group}</p>
                <div className="flex flex-wrap gap-1.5">
                  {cats.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      disabled={bulkBusy}
                      onClick={() => void applyBulkCategory(cat.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-surface-200 bg-white px-2.5 py-1.5 text-xs font-medium text-surface-700 transition hover:border-accent/40 hover:bg-accent/5 disabled:opacity-50 dark:border-surface-700 dark:bg-surface-900 dark:text-surface-300"
                    >
                      <CategoryIcon name={cat.icon} className="h-3.5 w-3.5 text-accent" />
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[440px] text-left text-sm">
          <thead>
            <tr className="border-b border-surface-200 bg-surface-50 dark:border-surface-800 dark:bg-surface-800">
              <th className="w-10 px-3 py-3 sm:px-4">
                <input
                  type="checkbox"
                  checked={allVisibleSelected}
                  onChange={toggleAllVisible}
                  className="h-4 w-4 rounded border-surface-300 text-accent focus:ring-accent"
                  aria-label="Select all visible expenses"
                />
              </th>
              <TableSortHeader
                label="Date"
                column="date"
                active={sortBy === 'date'}
                order={sortOrder}
                onSort={onSortChange}
              />
              <TableSortHeader
                label="Category"
                column="category"
                active={sortBy === 'category'}
                order={sortOrder}
                onSort={onSortChange}
              />
              <TableSortHeader
                label="Note"
                column="note"
                active={sortBy === 'note'}
                order={sortOrder}
                onSort={onSortChange}
              />
              <TableSortHeader
                label="Amount"
                column="amount"
                active={sortBy === 'amount'}
                order={sortOrder}
                onSort={onSortChange}
                align="right"
              />
              <th className="w-24 px-4 py-3 text-right font-semibold text-surface-700 dark:text-surface-300">Actions</th>
            </tr>
          </thead>
          <tbody>
            {expenses.map((e) => {
              const cat = getCategoryById(e.categoryId);
              const isSelected = selectedIds.has(e.id);
              return (
                <tr
                  key={e.id}
                  className={`border-b border-surface-100 transition dark:border-surface-800 ${
                    isSelected
                      ? 'bg-accent/5 dark:bg-accent/10'
                      : 'hover:bg-surface-50 dark:hover:bg-surface-800/50'
                  }`}
                >
                  <td className="px-3 py-3 sm:px-4">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleOne(e.id)}
                      className="h-4 w-4 rounded border-surface-300 text-accent focus:ring-accent"
                      aria-label={`Select expense ${e.note || cat.label}`}
                    />
                  </td>
                  <td className="px-4 py-3 text-surface-700 dark:text-surface-300">
                    {format(new Date(e.date), 'MMM d, yyyy')}
                  </td>
                  <td className="px-4 py-3">
                    <span className="flex flex-wrap items-center gap-2">
                      <CategoryIcon name={cat.icon} className="h-4 w-4 text-accent" />
                      {cat.label}
                      {isSavingsWithdrawal(e) && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                          From savings
                        </span>
                      )}
                      {e.excludeFromDailyChart && (
                        <span className="rounded-full bg-surface-200 px-2 py-0.5 text-xs font-medium text-surface-600 dark:bg-surface-700 dark:text-surface-300">
                          Hidden from chart
                        </span>
                      )}
                    </span>
                  </td>
                  <td className="max-w-[180px] truncate px-4 py-3 text-surface-600 dark:text-surface-400" title={e.note}>
                    {e.note || '—'}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-surface-900 dark:text-white">
                    {formatEntry(e.amount, getEntryCurrency(e))}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setEditing(e)}
                        className="rounded-lg p-2 text-surface-400 transition hover:bg-accent/10 hover:text-accent dark:hover:bg-accent/20 dark:hover:text-accent-light"
                        aria-label="Edit"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDelete(e)}
                        className="rounded-lg p-2 text-surface-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20 dark:hover:text-red-400"
                        aria-label="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {editing && (
        <EditExpenseModal expense={editing} onSave={onEdit} onClose={() => setEditing(null)} />
      )}
      {pendingDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => !deleting && setPendingDelete(null)} aria-hidden />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-expense-title"
            className="relative w-full max-w-md animate-slide-up rounded-2xl border border-surface-200 bg-white shadow-2xl dark:border-surface-800 dark:bg-surface-900"
          >
            <div className="border-b border-surface-200 px-5 py-4 dark:border-surface-800">
              <h3 id="delete-expense-title" className="font-display text-lg font-bold text-surface-900 dark:text-white">
                Delete this expense?
              </h3>
              <p className="mt-2 text-sm text-surface-600 dark:text-surface-400">
                This cannot be undone. Only proceed if you&apos;re sure you want to remove this entry.
              </p>
            </div>
            <div className="space-y-2 border-b border-surface-100 px-5 py-4 dark:border-surface-800">
              <div className="flex justify-between text-sm">
                <span className="text-surface-500 dark:text-surface-400">Date</span>
                <span className="font-medium text-surface-900 dark:text-white">
                  {format(new Date(pendingDelete.date), 'MMM d, yyyy')}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-surface-500 dark:text-surface-400">Category</span>
                <span className="font-medium text-surface-900 dark:text-white">{getCategoryById(pendingDelete.categoryId).label}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-surface-500 dark:text-surface-400">Amount</span>
                <span className="font-semibold text-surface-900 dark:text-white">
                  {formatEntry(pendingDelete.amount, getEntryCurrency(pendingDelete))}
                </span>
              </div>
              {pendingDelete.note ? (
                <div className="text-sm">
                  <span className="text-surface-500 dark:text-surface-400">Note</span>
                  <p className="mt-1 rounded-lg bg-surface-50 px-3 py-2 text-surface-800 dark:bg-surface-800 dark:text-surface-200">
                    {pendingDelete.note}
                  </p>
                </div>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-3 px-5 py-4">
              <button
                type="button"
                disabled={deleting}
                onClick={() => void confirmDelete()}
                className="rounded-xl bg-red-600 px-5 py-2.5 font-semibold text-white shadow-lg shadow-red-600/25 transition hover:bg-red-700 disabled:opacity-50 dark:bg-red-600 dark:hover:bg-red-500"
              >
                {deleting ? 'Deleting…' : 'Yes, delete expense'}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setPendingDelete(null)}
                className="rounded-xl border border-surface-200 bg-white px-5 py-2.5 font-medium text-surface-700 hover:bg-surface-50 dark:border-surface-800 dark:bg-surface-800 dark:text-surface-300 dark:hover:bg-surface-700"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
      {pendingBulkDelete && someSelected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => !bulkBusy && setPendingBulkDelete(false)} aria-hidden />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="bulk-delete-title"
            className="relative w-full max-w-md animate-slide-up rounded-2xl border border-surface-200 bg-white shadow-2xl dark:border-surface-800 dark:bg-surface-900"
          >
            <div className="border-b border-surface-200 px-5 py-4 dark:border-surface-800">
              <h3 id="bulk-delete-title" className="font-display text-lg font-bold text-surface-900 dark:text-white">
                Delete {selectedCount} expense{selectedCount === 1 ? '' : 's'}?
              </h3>
              <p className="mt-2 text-sm text-surface-600 dark:text-surface-400">
                This cannot be undone. All selected rows will be removed.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 px-5 py-4">
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => void confirmBulkDelete()}
                className="rounded-xl bg-red-600 px-5 py-2.5 font-semibold text-white shadow-lg shadow-red-600/25 transition hover:bg-red-700 disabled:opacity-50"
              >
                {bulkBusy ? 'Deleting…' : `Yes, delete ${selectedCount}`}
              </button>
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => setPendingBulkDelete(false)}
                className="rounded-xl border border-surface-200 bg-white px-5 py-2.5 font-medium text-surface-700 hover:bg-surface-50 dark:border-surface-800 dark:bg-surface-800 dark:text-surface-300 dark:hover:bg-surface-700"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
