export type RateSource = 'api' | 'manual';

export type EurRates = Record<string, number>;

const RATES_CACHE_KEY = 'expense-tracker-eur-rates';
const RATES_DATE_KEY = 'expense-tracker-eur-rates-date';
const MANUAL_RATES_KEY = 'expense-tracker-manual-rates';
const RATE_SOURCE_KEY = 'expense-tracker-rate-source';
const CACHE_MAX_AGE_MS = 24 * 60 * 60 * 1000;

export function manualRateKey(from: string, to: string): string {
  return `${from.toUpperCase()}:${to.toUpperCase()}`;
}

export function getStoredRateSource(): RateSource {
  if (typeof window === 'undefined') return 'api';
  return localStorage.getItem(RATE_SOURCE_KEY) === 'manual' ? 'manual' : 'api';
}

export function setStoredRateSource(source: RateSource): void {
  localStorage.setItem(RATE_SOURCE_KEY, source);
}

export function getStoredManualRates(): Record<string, number> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(MANUAL_RATES_KEY);
    return raw ? (JSON.parse(raw) as Record<string, number>) : {};
  } catch {
    return {};
  }
}

export function setStoredManualRates(rates: Record<string, number>): void {
  localStorage.setItem(MANUAL_RATES_KEY, JSON.stringify(rates));
}

export function getCachedApiRates(): { rates: EurRates; date: string } | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(RATES_CACHE_KEY);
    const date = localStorage.getItem(RATES_DATE_KEY);
    const cachedAt = localStorage.getItem(`${RATES_CACHE_KEY}-at`);
    if (!raw || !date || !cachedAt) return null;
    if (Date.now() - Number(cachedAt) > CACHE_MAX_AGE_MS) return null;
    return { rates: JSON.parse(raw) as EurRates, date };
  } catch {
    return null;
  }
}

export function setCachedApiRates(rates: EurRates, date: string): void {
  localStorage.setItem(RATES_CACHE_KEY, JSON.stringify(rates));
  localStorage.setItem(RATES_DATE_KEY, date);
  localStorage.setItem(`${RATES_CACHE_KEY}-at`, String(Date.now()));
}

/** Frankfurter — free, no API key. Rates are EUR-based. */
export async function fetchApiRates(): Promise<{ rates: EurRates; date: string }> {
  const res = await fetch('https://api.frankfurter.app/latest');
  if (!res.ok) throw new Error('Could not fetch exchange rates');
  const data = (await res.json()) as { date: string; rates: Record<string, number> };
  const rates: EurRates = { EUR: 1, ...data.rates };
  setCachedApiRates(rates, data.date);
  return { rates, date: data.date };
}

export async function loadApiRates(): Promise<{ rates: EurRates; date: string }> {
  const cached = getCachedApiRates();
  if (cached) return cached;
  return fetchApiRates();
}

export function convertWithEurRates(amount: number, from: string, to: string, eurRates: EurRates): number {
  if (from === to) return amount;
  const rFrom = from === 'EUR' ? 1 : eurRates[from];
  const rTo = to === 'EUR' ? 1 : eurRates[to];
  if (!rFrom || !rTo) return amount;
  return amount * (rTo / rFrom);
}

export function convertAmount(
  amount: number,
  from: string,
  to: string,
  options: {
    rateSource: RateSource;
    manualRates: Record<string, number>;
    eurRates: EurRates | null;
  }
): number {
  if (from === to) return amount;
  const key = manualRateKey(from, to);
  if (options.manualRates[key] != null && options.manualRates[key] > 0) {
    return amount * options.manualRates[key];
  }
  if (options.rateSource === 'manual') {
    // Manual mode without this pair — fall back to API if available
    if (options.eurRates) return convertWithEurRates(amount, from, to, options.eurRates);
    return amount;
  }
  if (options.eurRates) return convertWithEurRates(amount, from, to, options.eurRates);
  return amount;
}

export type ConvertFn = (amount: number, fromCurrency: string) => number;
