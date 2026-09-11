import { Sparkles, TrendingDown, TrendingUp, PiggyBank, PieChart, Calendar, ChevronDown } from 'lucide-react';
import type { InsightCardData } from '../../lib/insights';
import type { InsightCardDrillId, InsightDrillState } from './InsightBreakdownPanel';

const DRILLABLE: InsightCardDrillId[] = ['spent', 'earned'];

const ICONS: Record<string, typeof PiggyBank> = {
  spent: TrendingDown,
  earned: TrendingUp,
  wealth: PiggyBank,
  busiest: Calendar,
  category: PieChart,
};

const CARD_THEME: Record<
  string,
  {
    glow: string;
    surface: string;
    border: string;
    iconWrap: string;
    icon: string;
    title: string;
    value: string;
  }
> = {
  spent: {
    glow: 'bg-rose-400/25 dark:bg-rose-500/20',
    surface: 'from-rose-50/90 via-white/80 to-white/70 dark:from-rose-950/40 dark:via-surface-900/50 dark:to-surface-900/30',
    border: 'border-rose-200/60 dark:border-rose-500/25',
    iconWrap: 'bg-rose-500/10 ring-1 ring-rose-500/20 dark:bg-rose-400/10 dark:ring-rose-400/20',
    icon: 'text-rose-600 dark:text-rose-400',
    title: 'text-rose-700/70 dark:text-rose-300/80',
    value: 'text-rose-800 dark:text-rose-200',
  },
  earned: {
    glow: 'bg-emerald-400/25 dark:bg-emerald-500/20',
    surface: 'from-emerald-50/90 via-white/80 to-white/70 dark:from-emerald-950/40 dark:via-surface-900/50 dark:to-surface-900/30',
    border: 'border-emerald-200/60 dark:border-emerald-500/25',
    iconWrap: 'bg-emerald-500/10 ring-1 ring-emerald-500/20 dark:bg-emerald-400/10 dark:ring-emerald-400/20',
    icon: 'text-emerald-600 dark:text-emerald-400',
    title: 'text-emerald-700/70 dark:text-emerald-300/80',
    value: 'text-emerald-800 dark:text-emerald-200',
  },
  wealth: {
    glow: 'bg-violet-400/25 dark:bg-violet-500/20',
    surface: 'from-violet-50/90 via-white/80 to-teal-50/60 dark:from-violet-950/40 dark:via-surface-900/50 dark:to-teal-950/30',
    border: 'border-violet-200/60 dark:border-violet-500/25',
    iconWrap: 'bg-violet-500/10 ring-1 ring-violet-500/20 dark:bg-violet-400/10 dark:ring-violet-400/20',
    icon: 'text-violet-600 dark:text-violet-400',
    title: 'text-violet-700/70 dark:text-violet-300/80',
    value: 'text-violet-800 dark:text-violet-200',
  },
  busiest: {
    glow: 'bg-sky-400/25 dark:bg-sky-500/20',
    surface: 'from-sky-50/90 via-white/80 to-white/70 dark:from-sky-950/40 dark:via-surface-900/50 dark:to-surface-900/30',
    border: 'border-sky-200/60 dark:border-sky-500/25',
    iconWrap: 'bg-sky-500/10 ring-1 ring-sky-500/20 dark:bg-sky-400/10 dark:ring-sky-400/20',
    icon: 'text-sky-600 dark:text-sky-400',
    title: 'text-sky-700/70 dark:text-sky-300/80',
    value: 'text-sky-800 dark:text-sky-200',
  },
  category: {
    glow: 'bg-amber-400/25 dark:bg-amber-500/20',
    surface: 'from-amber-50/90 via-white/80 to-orange-50/50 dark:from-amber-950/40 dark:via-surface-900/50 dark:to-orange-950/20',
    border: 'border-amber-200/60 dark:border-amber-500/25',
    iconWrap: 'bg-amber-500/10 ring-1 ring-amber-500/20 dark:bg-amber-400/10 dark:ring-amber-400/20',
    icon: 'text-amber-600 dark:text-amber-400',
    title: 'text-amber-800/70 dark:text-amber-300/80',
    value: 'text-amber-900 dark:text-amber-100',
  },
};

const FALLBACK_THEME = CARD_THEME.spent;

export function InsightCards({
  cards,
  activeDrill,
  onDrillChange,
}: {
  cards: InsightCardData[];
  activeDrill: InsightDrillState | null;
  onDrillChange: (id: InsightDrillState | null) => void;
}) {
  return (
    <div>
      <div className="mb-5 flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-accent/20 to-teal-400/10 ring-1 ring-accent/20 backdrop-blur-sm">
          <Sparkles className="h-4 w-4 text-accent" />
        </div>
        <h2 className="font-display text-xl font-bold tracking-tight text-surface-900 dark:text-white">Insights</h2>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {cards.map((card, index) => {
          const Icon = ICONS[card.id] ?? PiggyBank;
          const theme = CARD_THEME[card.id] ?? FALLBACK_THEME;
          const isWealth = card.id === 'wealth';
          const drillId = DRILLABLE.includes(card.id as InsightCardDrillId) ? (card.id as InsightCardDrillId) : null;
          const isDrillOpen = drillId != null && activeDrill?.type === drillId;

          return (
            <div
              key={card.id}
              role={drillId ? 'button' : undefined}
              tabIndex={drillId ? 0 : undefined}
              onClick={
                drillId
                  ? () => onDrillChange(isDrillOpen ? null : { type: drillId })
                  : undefined
              }
              onKeyDown={
                drillId
                  ? (e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onDrillChange(isDrillOpen ? null : { type: drillId });
                      }
                    }
                  : undefined
              }
              className={`group relative overflow-hidden rounded-2xl border bg-gradient-to-br p-[1px] shadow-sm transition duration-300 dark:shadow-black/20 ${theme.border} ${
                drillId ? 'cursor-pointer hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent' : ''
              } ${isDrillOpen ? 'ring-2 ring-accent/40 shadow-lg' : ''}`}
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <div
                className={`relative h-full rounded-[15px] bg-gradient-to-br p-4 backdrop-blur-xl ${theme.surface}`}
              >
                <div
                  className={`pointer-events-none absolute -right-6 -top-6 h-28 w-28 rounded-full blur-2xl transition group-hover:scale-110 ${theme.glow}`}
                />
                <div className="pointer-events-none absolute inset-0 rounded-[15px] bg-white/40 dark:bg-white/[0.02]" />

                <div className="relative">
                  <div className="mb-3 flex items-start justify-between gap-2">
                    <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl backdrop-blur-sm ${theme.iconWrap}`}>
                      <Icon className={`h-4 w-4 ${theme.icon}`} />
                    </div>
                    {drillId && (
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-surface-400 transition-transform duration-300 ${isDrillOpen ? 'rotate-180 text-accent' : ''}`}
                        aria-hidden
                      />
                    )}
                  </div>
                  <p className={`text-[11px] font-semibold uppercase tracking-wider ${theme.title}`}>{card.title}</p>
                  {isWealth && card.value.includes('·') ? (
                    <div className={`mt-2 space-y-1 font-display text-sm font-bold leading-snug sm:text-base ${theme.value}`}>
                      {card.value.split('·').map((part) => (
                        <p key={part.trim()}>{part.trim()}</p>
                      ))}
                    </div>
                  ) : (
                    <p className={`mt-2 font-display text-lg font-bold leading-tight tracking-tight sm:text-xl ${theme.value}`}>
                      {card.value}
                    </p>
                  )}
                  <p className="mt-2.5 text-[11px] leading-relaxed text-surface-600/90 dark:text-surface-400">
                    {card.detail}
                    {drillId && (
                      <span className="mt-1 block text-surface-500/90">
                        {isDrillOpen ? 'Tap to collapse breakdown' : 'Tap for breakdown by ' + (drillId === 'spent' ? 'category' : 'source')}
                      </span>
                    )}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
