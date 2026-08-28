export const DEFAULT_CURRENCY = 'PKR';

const FAVORITES_STORAGE_KEY = 'expense-tracker-favorite-currencies';

/** ISO 4217 → ISO 3166-1 alpha-2 for flag emojis (non-obvious codes mapped explicitly). */
const CURRENCY_COUNTRY: Record<string, string> = {
  PKR: 'PK',
  USD: 'US',
  EUR: 'EU',
  GBP: 'GB',
  HKD: 'HK',
  AED: 'AE',
  SAR: 'SA',
  INR: 'IN',
  CAD: 'CA',
  AUD: 'AU',
  CNY: 'CN',
  JPY: 'JP',
  CHF: 'CH',
  SGD: 'SG',
  MYR: 'MY',
  BHD: 'BH',
  QAR: 'QA',
  KWD: 'KW',
  OMR: 'OM',
  TRY: 'TR',
  BDT: 'BD',
  NZD: 'NZ',
  SEK: 'SE',
  NOK: 'NO',
  DKK: 'DK',
  PLN: 'PL',
  THB: 'TH',
  IDR: 'ID',
  PHP: 'PH',
  VND: 'VN',
  EGP: 'EG',
  ZAR: 'ZA',
  BRL: 'BR',
  MXN: 'MX',
  KRW: 'KR',
  ILS: 'IL',
  RUB: 'RU',
  ARS: 'AR',
  CLP: 'CL',
  COP: 'CO',
  PEN: 'PE',
  UAH: 'UA',
  CZK: 'CZ',
  HUF: 'HU',
  RON: 'RO',
  BGN: 'BG',
  HRK: 'HR',
  ISK: 'IS',
  TWD: 'TW',
  LKR: 'LK',
  NPR: 'NP',
  AFN: 'AF',
  IQD: 'IQ',
  JOD: 'JO',
  LBP: 'LB',
  MAD: 'MA',
  TND: 'TN',
  DZD: 'DZ',
  NGN: 'NG',
  KES: 'KE',
  GHS: 'GH',
  XAF: 'CM',
  XOF: 'SN',
};

export function getStoredFavoriteCurrencies(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as string[];
    return parsed.filter((c) => typeof c === 'string' && /^[A-Z]{3}$/.test(c));
  } catch {
    return [];
  }
}

export function setStoredFavoriteCurrencies(codes: string[]): void {
  localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(codes));
}

function countryCodeToFlag(countryCode: string): string {
  if (countryCode === 'EU') return '🇪🇺';
  const upper = countryCode.toUpperCase();
  if (upper.length !== 2) return '💱';
  return String.fromCodePoint(...[...upper].map((c) => 127397 + c.charCodeAt(0)));
}

export function getCurrencyFlag(code: string): string {
  const country = CURRENCY_COUNTRY[code] ?? code.slice(0, 2);
  return countryCodeToFlag(country);
}

export function getEntryCurrency(entry: { currency?: string }): string {
  return entry.currency ?? DEFAULT_CURRENCY;
}

/** Shown first in the currency picker for quick access. */
export const POPULAR_CURRENCIES = [
  'PKR',
  'USD',
  'EUR',
  'GBP',
  'HKD',
  'AED',
  'SAR',
  'INR',
  'CAD',
  'AUD',
  'CNY',
  'JPY',
  'CHF',
  'SGD',
  'MYR',
  'BHD',
  'QAR',
  'KWD',
  'OMR',
  'TRY',
  'BDT',
] as const;

const FALLBACK_CURRENCIES = [
  ...POPULAR_CURRENCIES,
  'NZD',
  'HKD',
  'SEK',
  'NOK',
  'DKK',
  'PLN',
  'THB',
  'IDR',
  'PHP',
  'VND',
  'EGP',
  'ZAR',
  'BRL',
  'MXN',
  'KRW',
  'ILS',
  'RUB',
];

let displayNames: Intl.DisplayNames | null = null;

function getDisplayNames(): Intl.DisplayNames | null {
  if (displayNames) return displayNames;
  try {
    displayNames = new Intl.DisplayNames(['en'], { type: 'currency' });
    return displayNames;
  } catch {
    return null;
  }
}

export function getCurrencyLabel(code: string): string {
  const names = getDisplayNames();
  const name = names?.of(code);
  const flag = getCurrencyFlag(code);
  return name ? `${code} — ${name} ${flag}` : `${code} ${flag}`;
}

export function getAllCurrencyCodes(): string[] {
  if (typeof Intl !== 'undefined' && 'supportedValuesOf' in Intl) {
    try {
      return [...(Intl as typeof Intl & { supportedValuesOf: (key: string) => string[] }).supportedValuesOf('currency')].sort();
    } catch {
      // fall through
    }
  }
  return [...FALLBACK_CURRENCIES].sort();
}

export function isValidCurrencyCode(code: string): boolean {
  if (!/^[A-Z]{3}$/.test(code)) return false;
  try {
    new Intl.NumberFormat(undefined, { style: 'currency', currency: code }).format(0);
    return true;
  } catch {
    return false;
  }
}

export function formatCurrencyAmount(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: ['JPY', 'KRW', 'VND'].includes(currency) ? 0 : 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString()}`;
  }
}
