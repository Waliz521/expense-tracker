import { useEffect, useMemo, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { Layout } from '../components/Layout';
import { AuthScreen } from '../components/AuthScreen';
import { useAuthOptional } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { isSupabaseConfigured } from '../lib/supabase';
import { getInsightsRangeDates, type InsightsRangePreset } from '../lib/insights';
import { useInsightsData } from '../hooks/useInsightsData';
import { InsightsRangePicker } from '../components/insights/InsightsRangePicker';
import { InsightBreakdownPanel, type InsightDrillState } from '../components/insights/InsightBreakdownPanel';
import type { CategoryId } from '../lib/categories';
import { InsightCards } from '../components/insights/InsightCards';
import { InsightCategoryCards } from '../components/insights/InsightCategoryCards';
import { CategoryNoteBreakdownPanel } from '../components/insights/CategoryNoteBreakdownPanel';
import { InsightsMonthlyChart } from '../components/insights/InsightsMonthlyChart';
import { Loader2 } from 'lucide-react';

export default function InsightsPage() {
  const auth = useAuthOptional();
  const { formatCurrency, convertToDisplay } = useCurrency();

  const [preset, setPreset] = useState<InsightsRangePreset>('last12');
  const [customFrom, setCustomFrom] = useState(() => format(new Date(new Date().getFullYear(), 0, 1), 'yyyy-MM-dd'));
  const [customTo, setCustomTo] = useState(() => format(new Date(), 'yyyy-MM-dd'));

  const { from, to } = useMemo(
    () => getInsightsRangeDates(preset, customFrom, customTo),
    [preset, customFrom, customTo]
  );

  const rangeLabel = useMemo(() => {
    const fromLabel = format(parseISO(from), 'MMM d, yyyy');
    const toLabel = format(parseISO(to), 'MMM d, yyyy');
    return `${fromLabel} – ${toLabel}`;
  }, [from, to]);

  const { loading, error, insights, expenses } = useInsightsData(from, to, convertToDisplay, formatCurrency);
  const [activeDrill, setActiveDrill] = useState<InsightDrillState | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<CategoryId | null>(null);

  useEffect(() => {
    setActiveDrill(null);
    setSelectedCategoryId(null);
  }, [from, to]);

  useEffect(() => {
    if (selectedCategoryId) {
      requestAnimationFrame(() => {
        document.getElementById('category-note-breakdown')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }
  }, [selectedCategoryId]);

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
    <Layout activeNav="insights">
      <div className="space-y-8 animate-fade-in">
        <div>
          <h1 className="font-display text-2xl font-bold text-surface-900 dark:text-white">Insights</h1>
          <p className="mt-1 text-sm text-surface-600 dark:text-surface-400">
            Explore spending and income across months. Carry-over from previous months is not counted as earned income.
          </p>
        </div>

        <InsightsRangePicker
          preset={preset}
          onPresetChange={setPreset}
          customFrom={customFrom}
          customTo={customTo}
          onCustomFromChange={setCustomFrom}
          onCustomToChange={setCustomTo}
          rangeLabel={rangeLabel}
        />

        {loading ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-surface-200 bg-white py-16 dark:border-surface-800 dark:bg-surface-900">
            <Loader2 className="h-6 w-6 animate-spin text-accent" />
            <span className="text-surface-600 dark:text-surface-400">Loading your history…</span>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-300">
            {error}
          </div>
        ) : (
          <>
            <InsightCards cards={insights.cards} activeDrill={activeDrill} onDrillChange={setActiveDrill} />

            {activeDrill && (
              <InsightBreakdownPanel
                drill={activeDrill}
                rangeLabel={rangeLabel}
                formatCurrency={formatCurrency}
                byCategory={insights.byCategory}
                byIncomeSource={insights.byIncomeSource}
                onClose={() => setActiveDrill(null)}
              />
            )}

            <InsightCategoryCards
              byCategory={insights.byCategory}
              formatCurrency={formatCurrency}
              selectedCategoryId={selectedCategoryId}
              onSelectCategory={setSelectedCategoryId}
            />

            {selectedCategoryId && (
              <div id="category-note-breakdown">
                <CategoryNoteBreakdownPanel
                  categoryId={selectedCategoryId}
                  rangeLabel={rangeLabel}
                  formatCurrency={formatCurrency}
                  convert={convertToDisplay}
                  expenses={expenses}
                  onClose={() => setSelectedCategoryId(null)}
                />
              </div>
            )}

            {insights.avgMonthlySpend > 0 && (
              <p className="text-center text-sm text-surface-500">
                Average monthly spending (months with activity):{' '}
                <span className="font-semibold text-surface-800 dark:text-surface-200">
                  {formatCurrency(insights.avgMonthlySpend)}
                </span>
              </p>
            )}

            <InsightsMonthlyChart monthly={insights.monthly} formatCurrency={formatCurrency} />
          </>
        )}
      </div>
    </Layout>
  );
}
