import { ChevronDown, LayoutGrid } from 'lucide-react';
import { getCategoryById, type CategoryId } from '../../lib/categories';
import { CategoryIcon } from '../icons';
import type { CategorySummary } from '../../types/expense';

interface InsightCategoryCardsProps {
  byCategory: CategorySummary[];
  formatCurrency: (n: number) => string;
  selectedCategoryId: CategoryId | null;
  onSelectCategory: (categoryId: CategoryId | null) => void;
}

export function InsightCategoryCards({
  byCategory,
  formatCurrency,
  selectedCategoryId,
  onSelectCategory,
}: InsightCategoryCardsProps) {
  if (byCategory.length === 0) return null;

  return (
    <section className="space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400/20 to-accent/10 ring-1 ring-teal-500/20 backdrop-blur-sm">
          <LayoutGrid className="h-4 w-4 text-teal-700 dark:text-teal-400" />
        </div>
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-surface-900 dark:text-white">By category</h2>
          <p className="text-xs text-surface-500">Tap a category to see grouped totals from your notes</p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {byCategory.map((c) => {
          const cat = getCategoryById(c.categoryId);
          const isOpen = selectedCategoryId === c.categoryId;

          return (
            <button
              key={c.categoryId}
              type="button"
              onClick={() => onSelectCategory(isOpen ? null : c.categoryId)}
              className={`group relative overflow-hidden rounded-2xl border bg-gradient-to-br p-[1px] text-left shadow-sm transition duration-300 hover:-translate-y-0.5 hover:shadow-md dark:shadow-black/20 ${
                isOpen
                  ? 'border-accent/50 ring-2 ring-accent/30'
                  : 'border-surface-200/80 dark:border-surface-700'
              }`}
            >
              <div className="relative rounded-[15px] bg-gradient-to-br from-white/90 via-white/80 to-surface-50/80 p-4 backdrop-blur-xl dark:from-surface-900/80 dark:via-surface-900/70 dark:to-surface-800/50">
                <div className="pointer-events-none absolute -right-4 -top-4 h-20 w-20 rounded-full bg-teal-400/15 blur-2xl transition group-hover:scale-110" />
                <div className="relative flex items-start justify-between gap-2">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-500/10 ring-1 ring-teal-500/15 dark:bg-teal-400/10">
                    <CategoryIcon name={cat.icon} className="h-4 w-4 text-teal-700 dark:text-teal-400" />
                  </div>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-surface-400 transition-transform duration-300 ${isOpen ? 'rotate-180 text-accent' : ''}`}
                    aria-hidden
                  />
                </div>
                <p className="relative mt-3 text-[11px] font-semibold uppercase tracking-wider text-teal-800/70 dark:text-teal-300/80">
                  {cat.label}
                </p>
                <p className="relative mt-1.5 font-display text-lg font-bold text-surface-900 dark:text-white">
                  {formatCurrency(c.total)}
                </p>
                <p className="relative mt-1 text-[11px] text-surface-500">
                  {c.percentage.toFixed(0)}% of spending · {c.count} transaction{c.count === 1 ? '' : 's'}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
