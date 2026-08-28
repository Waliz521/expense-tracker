import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_CURRENCY,
  formatCurrencyAmount,
  getCurrencyLabel,
  getEntryCurrency,
  getStoredFavoriteCurrencies,
  isValidCurrencyCode,
  setStoredFavoriteCurrencies,
} from '../lib/currency';
import {
  convertAmount,
  fetchApiRates,
  getCachedApiRates,
  getStoredManualRates,
  getStoredRateSource,
  loadApiRates,
  manualRateKey,
  setStoredManualRates,
  setStoredRateSource,
  type ConvertFn,
  type EurRates,
  type RateSource,
} from '../lib/exchangeRates';

export type { ConvertFn } from '../lib/exchangeRates';

const STORAGE_KEY = 'expense-tracker-currency';

function getStoredCurrency(): string {
  if (typeof window === 'undefined') return DEFAULT_CURRENCY;
  const stored = localStorage.getItem(STORAGE_KEY)?.toUpperCase();
  if (stored && isValidCurrencyCode(stored)) return stored;
  return DEFAULT_CURRENCY;
}

interface CurrencyContextValue {
  /** Display currency — totals and new entries use this. */
  currency: string;
  setCurrency: (code: string) => void;
  formatCurrency: (amount: number) => string;
  /** Convert from entry currency and format for display. */
  formatEntry: (amount: number, fromCurrency?: string) => string;
  convertToDisplay: ConvertFn;
  currencyLabel: string;
  rateSource: RateSource;
  setRateSource: (source: RateSource) => void;
  manualRates: Record<string, number>;
  setManualRate: (from: string, to: string, rate: number) => void;
  removeManualRate: (from: string, to: string) => void;
  ratesDate: string | null;
  ratesLoading: boolean;
  ratesError: string | null;
  refreshRates: () => Promise<void>;
  eurRates: EurRates | null;
  favoriteCurrencies: string[];
  toggleFavorite: (code: string) => void;
  isFavorite: (code: string) => boolean;
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [currency, setCurrencyState] = useState<string>(getStoredCurrency);
  const [rateSource, setRateSourceState] = useState<RateSource>(getStoredRateSource);
  const [manualRates, setManualRatesState] = useState<Record<string, number>>(getStoredManualRates);
  const [eurRates, setEurRates] = useState<EurRates | null>(() => getCachedApiRates()?.rates ?? null);
  const [ratesDate, setRatesDate] = useState<string | null>(() => getCachedApiRates()?.date ?? null);
  const [ratesLoading, setRatesLoading] = useState(false);
  const [ratesError, setRatesError] = useState<string | null>(null);
  const [favoriteCurrencies, setFavoriteCurrencies] = useState<string[]>(getStoredFavoriteCurrencies);

  const setCurrency = useCallback((code: string) => {
    const upper = code.toUpperCase();
    if (!isValidCurrencyCode(upper)) return;
    setCurrencyState(upper);
    localStorage.setItem(STORAGE_KEY, upper);
  }, []);

  const setRateSource = useCallback((source: RateSource) => {
    setRateSourceState(source);
    setStoredRateSource(source);
  }, []);

  const persistManualRates = useCallback((rates: Record<string, number>) => {
    setManualRatesState(rates);
    setStoredManualRates(rates);
  }, []);

  const setManualRate = useCallback(
    (from: string, to: string, rate: number) => {
      if (rate <= 0) return;
      const key = manualRateKey(from, to);
      persistManualRates({ ...manualRates, [key]: rate });
    },
    [manualRates, persistManualRates]
  );

  const removeManualRate = useCallback(
    (from: string, to: string) => {
      const key = manualRateKey(from, to);
      const next = { ...manualRates };
      delete next[key];
      persistManualRates(next);
    },
    [manualRates, persistManualRates]
  );

  const toggleFavorite = useCallback((code: string) => {
    const upper = code.toUpperCase();
    setFavoriteCurrencies((prev) => {
      const next = prev.includes(upper) ? prev.filter((c) => c !== upper) : [...prev, upper];
      setStoredFavoriteCurrencies(next);
      return next;
    });
  }, []);

  const isFavorite = useCallback(
    (code: string) => favoriteCurrencies.includes(code.toUpperCase()),
    [favoriteCurrencies]
  );

  const refreshRates = useCallback(async () => {
    setRatesLoading(true);
    setRatesError(null);
    try {
      const { rates, date } = await fetchApiRates();
      setEurRates(rates);
      setRatesDate(date);
    } catch (err) {
      setRatesError(err instanceof Error ? err.message : 'Failed to load rates');
      const cached = getCachedApiRates();
      if (cached) {
        setEurRates(cached.rates);
        setRatesDate(cached.date);
      }
    } finally {
      setRatesLoading(false);
    }
  }, []);

  useEffect(() => {
    loadApiRates()
      .then(({ rates, date }) => {
        setEurRates(rates);
        setRatesDate(date);
      })
      .catch(() => {
        const cached = getCachedApiRates();
        if (cached) {
          setEurRates(cached.rates);
          setRatesDate(cached.date);
        }
      });
  }, []);

  const convertToDisplay = useCallback<ConvertFn>(
    (amount, fromCurrency) =>
      convertAmount(amount, fromCurrency, currency, { rateSource, manualRates, eurRates }),
    [currency, rateSource, manualRates, eurRates]
  );

  const formatCurrency = useCallback(
    (amount: number) => formatCurrencyAmount(amount, currency),
    [currency]
  );

  const formatEntry = useCallback(
    (amount: number, fromCurrency?: string) => {
      const from = fromCurrency ?? currency;
      return formatCurrencyAmount(convertToDisplay(amount, from), currency);
    },
    [convertToDisplay, currency]
  );

  const currencyLabel = useMemo(() => getCurrencyLabel(currency), [currency]);

  const value = useMemo(
    () => ({
      currency,
      setCurrency,
      formatCurrency,
      formatEntry,
      convertToDisplay,
      currencyLabel,
      rateSource,
      setRateSource,
      manualRates,
      setManualRate,
      removeManualRate,
      ratesDate,
      ratesLoading,
      ratesError,
      refreshRates,
      eurRates,
      favoriteCurrencies,
      toggleFavorite,
      isFavorite,
    }),
    [
      currency,
      setCurrency,
      formatCurrency,
      formatEntry,
      convertToDisplay,
      currencyLabel,
      rateSource,
      setRateSource,
      manualRates,
      setManualRate,
      removeManualRate,
      ratesDate,
      ratesLoading,
      ratesError,
      refreshRates,
      eurRates,
      favoriteCurrencies,
      toggleFavorite,
      isFavorite,
    ]
  );

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency() {
  const ctx = useContext(CurrencyContext);
  if (!ctx) throw new Error('useCurrency must be used within CurrencyProvider');
  return ctx;
}

export { getEntryCurrency };
