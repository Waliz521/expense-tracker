import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Coins, RefreshCw, Search, Star, Trash2, X } from 'lucide-react';
import { CurrencyChangeModal } from './CurrencyChangeModal';
import { useCurrency } from '../context/CurrencyContext';
import { getAllCurrencyCodes, getCurrencyFlag, getCurrencyLabel, POPULAR_CURRENCIES } from '../lib/currency';

type Panel = 'currency' | 'rates';

export function CurrencySelect() {
  const {
    currency,
    setCurrency,
    rateSource,
    setRateSource,
    manualRates,
    setManualRate,
    removeManualRate,
    ratesDate,
    ratesLoading,
    ratesError,
    refreshRates,
    favoriteCurrencies,
    toggleFavorite,
    isFavorite,
  } = useCurrency();

  const [open, setOpen] = useState(false);
  const [panel, setPanel] = useState<Panel>('currency');
  const [query, setQuery] = useState('');
  const [pendingCurrency, setPendingCurrency] = useState<string | null>(null);
  const [rateFrom, setRateFrom] = useState('HKD');
  const [rateTo, setRateTo] = useState('PKR');
  const [rateValue, setRateValue] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const allCodes = useMemo(() => getAllCurrencyCodes(), []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      const favoriteSet = new Set(favoriteCurrencies);
      const popularSet = new Set<string>(POPULAR_CURRENCIES);
      const favorites = favoriteCurrencies.filter((c) => allCodes.includes(c));
      const popular = POPULAR_CURRENCIES.filter((c) => allCodes.includes(c) && !favoriteSet.has(c));
      const rest = allCodes.filter((c) => !favoriteSet.has(c) && !popularSet.has(c));
      return { favorites, popular, rest, isSearch: false };
    }
    const matches = allCodes.filter((code) => {
      const label = getCurrencyLabel(code).toLowerCase();
      return code.toLowerCase().includes(q) || label.includes(q);
    });
    return { favorites: [], popular: [], rest: matches, isSearch: true };
  }, [allCodes, query, favoriteCurrencies]);

  const manualRateEntries = useMemo(
    () =>
      Object.entries(manualRates)
        .map(([key, rate]) => {
          const [from, to] = key.split(':');
          return { from, to, rate, key };
        })
        .sort((a, b) => a.from.localeCompare(b.from) || a.to.localeCompare(b.to)),
    [manualRates]
  );

  useEffect(() => {
    if (!open) return;
    if (panel === 'currency') searchRef.current?.focus();
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery('');
        setPanel('currency');
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open, panel]);

  function requestCurrencyChange(code: string) {
    if (code === currency) {
      setOpen(false);
      return;
    }
    setOpen(false);
    setQuery('');
    setPendingCurrency(code);
  }

  function confirmCurrencyChange() {
    if (pendingCurrency) {
      setCurrency(pendingCurrency);
      setPendingCurrency(null);
      setOpen(false);
      setQuery('');
      setPanel('currency');
    }
  }

  function handleAddManualRate(e: React.FormEvent) {
    e.preventDefault();
    const rate = parseFloat(rateValue);
    if (!rateFrom || !rateTo || !Number.isFinite(rate) || rate <= 0) return;
    setManualRate(rateFrom, rateTo, rate);
    setRateValue('');
  }

  return (
    <>
      <div ref={containerRef} className="relative">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="flex h-10 items-center gap-2 rounded-xl border border-surface-200 bg-white px-3 text-sm font-medium text-surface-700 transition hover:bg-surface-50 dark:border-surface-800 dark:bg-surface-800 dark:text-surface-300 dark:hover:bg-surface-700"
          title="Display currency & exchange rates"
          aria-expanded={open}
          aria-haspopup="listbox"
        >
          <Coins className="h-4 w-4 shrink-0 text-surface-500" />
          <span>
            {currency} {getCurrencyFlag(currency)}
          </span>
          <ChevronDown className={`h-4 w-4 shrink-0 text-surface-400 transition ${open ? 'rotate-180' : ''}`} />
        </button>

        {open && (
          <div className="absolute right-0 z-50 mt-2 w-72 animate-slide-up rounded-xl border border-surface-200 bg-white shadow-xl dark:border-surface-800 dark:bg-surface-900 sm:w-96">
            <div className="flex border-b border-surface-200 dark:border-surface-800">
              <button
                type="button"
                onClick={() => setPanel('currency')}
                className={`flex-1 px-3 py-2.5 text-sm font-medium transition ${
                  panel === 'currency'
                    ? 'border-b-2 border-accent text-accent'
                    : 'text-surface-500 hover:text-surface-700 dark:hover:text-surface-300'
                }`}
              >
                Currency
              </button>
              <button
                type="button"
                onClick={() => setPanel('rates')}
                className={`flex-1 px-3 py-2.5 text-sm font-medium transition ${
                  panel === 'rates'
                    ? 'border-b-2 border-accent text-accent'
                    : 'text-surface-500 hover:text-surface-700 dark:hover:text-surface-300'
                }`}
              >
                Rates
              </button>
            </div>

            {panel === 'currency' ? (
              <>
                <p className="border-b border-surface-100 px-3 py-2 text-xs text-surface-500 dark:border-surface-800">
                  Star currencies to favourite them. Changing currency converts all saved data.
                </p>
                <div className="border-b border-surface-200 p-2 dark:border-surface-800">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
                    <input
                      ref={searchRef}
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search currency…"
                      className="w-full rounded-lg border border-surface-200 bg-surface-50 py-2 pl-9 pr-3 text-sm text-surface-900 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent dark:border-surface-700 dark:bg-surface-800 dark:text-white"
                    />
                  </div>
                </div>
                <ul className="max-h-64 overflow-y-auto p-1.5" role="listbox">
                  {filtered.favorites.length > 0 && (
                    <>
                      <li className="px-2 py-1.5 text-xs font-semibold uppercase tracking-wider text-surface-500">
                        Favourites
                      </li>
                      {filtered.favorites.map((code) => (
                        <CurrencyOption
                          key={code}
                          code={code}
                          selected={code === currency}
                          favorite={isFavorite(code)}
                          onSelect={requestCurrencyChange}
                          onToggleFavorite={toggleFavorite}
                        />
                      ))}
                    </>
                  )}
                  {filtered.popular.length > 0 && (
                    <>
                      <li className="mt-1 px-2 py-1.5 text-xs font-semibold uppercase tracking-wider text-surface-500">
                        Popular
                      </li>
                      {filtered.popular.map((code) => (
                        <CurrencyOption
                          key={code}
                          code={code}
                          selected={code === currency}
                          favorite={isFavorite(code)}
                          onSelect={requestCurrencyChange}
                          onToggleFavorite={toggleFavorite}
                        />
                      ))}
                    </>
                  )}
                  {filtered.rest.length > 0 && (
                    <>
                      {!filtered.isSearch && (
                        <li className="mt-1 px-2 py-1.5 text-xs font-semibold uppercase tracking-wider text-surface-500">
                          All
                        </li>
                      )}
                      {filtered.rest.map((code) => (
                        <CurrencyOption
                          key={code}
                          code={code}
                          selected={code === currency}
                          favorite={isFavorite(code)}
                          onSelect={requestCurrencyChange}
                          onToggleFavorite={toggleFavorite}
                        />
                      ))}
                    </>
                  )}
                  {filtered.favorites.length === 0 && filtered.popular.length === 0 && filtered.rest.length === 0 && (
                    <li className="px-3 py-4 text-center text-sm text-surface-500">No currencies found</li>
                  )}
                </ul>
              </>
            ) : (
              <div className="max-h-[28rem] overflow-y-auto p-3">
                <p className="mb-3 text-xs text-surface-500">
                  Dashboard totals convert all saved transactions into {currency} {getCurrencyFlag(currency)}.
                </p>

                <div className="mb-4 flex rounded-lg border border-surface-200 p-0.5 dark:border-surface-700">
                  <button
                    type="button"
                    onClick={() => setRateSource('api')}
                    className={`flex-1 rounded-md px-2 py-1.5 text-xs font-medium transition ${
                      rateSource === 'api'
                        ? 'bg-accent text-white'
                        : 'text-surface-600 hover:bg-surface-50 dark:text-surface-400 dark:hover:bg-surface-800'
                    }`}
                  >
                    API rates
                  </button>
                  <button
                    type="button"
                    onClick={() => setRateSource('manual')}
                    className={`flex-1 rounded-md px-2 py-1.5 text-xs font-medium transition ${
                      rateSource === 'manual'
                        ? 'bg-accent text-white'
                        : 'text-surface-600 hover:bg-surface-50 dark:text-surface-400 dark:hover:bg-surface-800'
                    }`}
                  >
                    Manual first
                  </button>
                </div>

                <div className="mb-4 flex items-center justify-between gap-2 rounded-lg bg-surface-50 px-3 py-2 dark:bg-surface-800">
                  <div className="text-xs text-surface-600 dark:text-surface-400">
                    {ratesDate ? <>Frankfurter rates from {ratesDate}</> : <>No API rates loaded yet</>}
                    {ratesError && <span className="mt-0.5 block text-red-600 dark:text-red-400">{ratesError}</span>}
                  </div>
                  <button
                    type="button"
                    onClick={() => void refreshRates()}
                    disabled={ratesLoading}
                    className="flex shrink-0 items-center gap-1 rounded-lg border border-surface-200 bg-white px-2 py-1 text-xs font-medium text-surface-700 transition hover:bg-surface-50 disabled:opacity-50 dark:border-surface-700 dark:bg-surface-900 dark:text-surface-300"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${ratesLoading ? 'animate-spin' : ''}`} />
                    Refresh
                  </button>
                </div>

                <form onSubmit={handleAddManualRate} className="space-y-2 rounded-lg border border-surface-200 p-3 dark:border-surface-700">
                  <p className="text-xs font-semibold text-surface-700 dark:text-surface-300">Custom rate</p>
                  <p className="text-xs text-surface-500">1 unit of “From” equals X units of “To”.</p>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="text-xs text-surface-500">
                      From
                      <select
                        value={rateFrom}
                        onChange={(e) => setRateFrom(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-surface-200 bg-white px-2 py-1.5 text-sm dark:border-surface-700 dark:bg-surface-800"
                      >
                        {POPULAR_CURRENCIES.map((c) => (
                          <option key={c} value={c}>
                            {c} {getCurrencyFlag(c)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="text-xs text-surface-500">
                      To
                      <select
                        value={rateTo}
                        onChange={(e) => setRateTo(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-surface-200 bg-white px-2 py-1.5 text-sm dark:border-surface-700 dark:bg-surface-800"
                      >
                        {POPULAR_CURRENCIES.map((c) => (
                          <option key={c} value={c}>
                            {c} {getCurrencyFlag(c)}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <label className="block text-xs text-surface-500">
                    Rate (1 {rateFrom} = … {rateTo})
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={rateValue}
                      onChange={(e) => setRateValue(e.target.value)}
                      placeholder="e.g. 35.5"
                      className="mt-1 w-full rounded-lg border border-surface-200 bg-white px-2 py-1.5 text-sm dark:border-surface-700 dark:bg-surface-800"
                    />
                  </label>
                  <button
                    type="submit"
                    className="w-full rounded-lg bg-accent px-3 py-2 text-xs font-semibold text-white hover:bg-accent-dark"
                  >
                    Save rate
                  </button>
                </form>

                {manualRateEntries.length > 0 && (
                  <ul className="mt-3 space-y-1">
                    <li className="text-xs font-semibold text-surface-500">Saved manual rates</li>
                    {manualRateEntries.map(({ from, to, rate, key }) => (
                      <li
                        key={key}
                        className="flex items-center justify-between gap-2 rounded-lg bg-surface-50 px-2 py-1.5 text-xs dark:bg-surface-800"
                      >
                        <span>
                          1 {from} {getCurrencyFlag(from)} = {rate} {to} {getCurrencyFlag(to)}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeManualRate(from, to)}
                          className="rounded p-1 text-surface-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20"
                          aria-label={`Remove ${from} to ${to} rate`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <div className="border-t border-surface-200 p-2 dark:border-surface-800">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setPanel('currency');
                  setQuery('');
                }}
                className="flex w-full items-center justify-center gap-1 rounded-lg py-1.5 text-xs text-surface-500 hover:bg-surface-50 dark:hover:bg-surface-800"
              >
                <X className="h-3.5 w-3.5" />
                Close
              </button>
            </div>
          </div>
        )}
      </div>

      {pendingCurrency && (
        <CurrencyChangeModal
          fromCurrency={currency}
          toCurrency={pendingCurrency}
          onConfirm={confirmCurrencyChange}
          onCancel={() => setPendingCurrency(null)}
        />
      )}
    </>
  );
}

function CurrencyOption({
  code,
  selected,
  favorite,
  onSelect,
  onToggleFavorite,
}: {
  code: string;
  selected: boolean;
  favorite: boolean;
  onSelect: (code: string) => void;
  onToggleFavorite: (code: string) => void;
}) {
  return (
    <li role="option" aria-selected={selected}>
      <div
        className={`flex w-full items-center gap-1 rounded-lg transition ${
          selected ? 'bg-accent/10 dark:bg-accent/20' : 'hover:bg-surface-50 dark:hover:bg-surface-800'
        }`}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(code);
          }}
          className="shrink-0 rounded-lg p-2 text-surface-400 transition hover:text-amber-500"
          aria-label={favorite ? 'Remove from favourites' : 'Add to favourites'}
        >
          <Star className={`h-4 w-4 ${favorite ? 'fill-amber-400 text-amber-400' : ''}`} />
        </button>
        <button
          type="button"
          onClick={() => onSelect(code)}
          className={`flex min-w-0 flex-1 items-center justify-between gap-2 py-2 pr-3 text-left text-sm ${
            selected ? 'font-medium text-accent' : 'text-surface-700 dark:text-surface-300'
          }`}
        >
          <span className="truncate">{getCurrencyLabel(code)}</span>
          {selected && <Check className="h-4 w-4 shrink-0 text-accent" />}
        </button>
      </div>
    </li>
  );
}
