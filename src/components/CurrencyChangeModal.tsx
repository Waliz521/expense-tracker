import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, RefreshCw, X } from 'lucide-react';
import { useCurrency } from '../context/CurrencyContext';
import { getCurrencyFlag } from '../lib/currency';
import { convertAmount, getCachedApiRates, manualRateKey } from '../lib/exchangeRates';

interface CurrencyChangeModalProps {
  fromCurrency: string;
  toCurrency: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function CurrencyChangeModal({ fromCurrency, toCurrency, onConfirm, onCancel }: CurrencyChangeModalProps) {
  const {
    rateSource,
    setRateSource,
    setManualRate,
    ratesDate,
    ratesLoading,
    ratesError,
    refreshRates,
    manualRates,
    eurRates,
  } = useCurrency();

  const [manualRate, setManualRateValue] = useState('');
  const [useManualForPair, setUseManualForPair] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const canPreviewManual = useManualForPair && Number.isFinite(parseFloat(manualRate)) && parseFloat(manualRate) > 0;

  const previewConverted = useMemo(() => {
    const sampleAmount = 100;
    const rates = eurRates ?? getCachedApiRates()?.rates ?? null;
    const effectiveManual = { ...manualRates };
    if (canPreviewManual) {
      effectiveManual[manualRateKey(fromCurrency, toCurrency)] = parseFloat(manualRate);
    }
    return convertAmount(sampleAmount, fromCurrency, toCurrency, {
      rateSource: useManualForPair ? 'manual' : rateSource,
      manualRates: effectiveManual,
      eurRates: rates,
    });
  }, [canPreviewManual, manualRate, fromCurrency, toCurrency, manualRates, eurRates, rateSource, useManualForPair]);

  async function handleConfirm() {
    setConfirming(true);
    try {
      if (useManualForPair) {
        const rate = parseFloat(manualRate);
        if (!Number.isFinite(rate) || rate <= 0) return;
        setManualRate(fromCurrency, toCurrency, rate);
        setRateSource('manual');
      } else {
        setRateSource('api');
        await refreshRates();
      }
      onConfirm();
    } finally {
      setConfirming(false);
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onCancel} aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="currency-change-title"
        className="relative my-auto w-full max-w-md animate-slide-up rounded-2xl border border-surface-200 bg-white shadow-2xl dark:border-surface-800 dark:bg-surface-900"
      >
        <div className="flex items-start justify-between border-b border-surface-200 px-5 py-4 dark:border-surface-800">
          <div>
            <h3 id="currency-change-title" className="font-display text-lg font-bold text-surface-900 dark:text-white">
              Set exchange rates first
            </h3>
            <p className="mt-1 text-sm text-surface-600 dark:text-surface-400">
              All saved expenses and income will convert to your new display currency.
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg p-2 text-surface-500 hover:bg-surface-100 dark:hover:bg-surface-800"
            aria-label="Cancel"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-4">
          <div className="flex items-center justify-center gap-3 rounded-xl bg-surface-50 px-4 py-3 dark:bg-surface-800">
            <span className="text-sm font-semibold text-surface-700 dark:text-surface-300">
              {fromCurrency} {getCurrencyFlag(fromCurrency)}
            </span>
            <span className="text-surface-400">→</span>
            <span className="text-sm font-semibold text-accent">
              {toCurrency} {getCurrencyFlag(toCurrency)}
            </span>
          </div>

          <div className="flex rounded-lg border border-surface-200 p-0.5 dark:border-surface-700">
            <button
              type="button"
              onClick={() => setUseManualForPair(false)}
              className={`flex-1 rounded-md px-2 py-2 text-xs font-medium transition ${
                !useManualForPair
                  ? 'bg-accent text-white'
                  : 'text-surface-600 hover:bg-surface-50 dark:text-surface-400 dark:hover:bg-surface-800'
              }`}
            >
              Use API rates
            </button>
            <button
              type="button"
              onClick={() => setUseManualForPair(true)}
              className={`flex-1 rounded-md px-2 py-2 text-xs font-medium transition ${
                useManualForPair
                  ? 'bg-accent text-white'
                  : 'text-surface-600 hover:bg-surface-50 dark:text-surface-400 dark:hover:bg-surface-800'
              }`}
            >
              Enter rate manually
            </button>
          </div>

          {!useManualForPair ? (
            <div className="rounded-lg border border-surface-200 p-3 dark:border-surface-700">
              <p className="text-xs text-surface-600 dark:text-surface-400">
                Live rates convert every saved transaction (PKR, HKD, USD, etc.) into {toCurrency}.
              </p>
              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="text-xs text-surface-500">
                  {ratesDate ? `Last updated ${ratesDate}` : 'Rates not loaded yet'}
                </span>
                <button
                  type="button"
                  onClick={() => void refreshRates()}
                  disabled={ratesLoading}
                  className="flex items-center gap-1 rounded-lg border border-surface-200 px-2 py-1 text-xs font-medium hover:bg-surface-50 disabled:opacity-50 dark:border-surface-700"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${ratesLoading ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
              </div>
              {ratesError && <p className="mt-2 text-xs text-red-600 dark:text-red-400">{ratesError}</p>}
            </div>
          ) : (
            <div className="space-y-2 rounded-lg border border-surface-200 p-3 dark:border-surface-700">
              <label className="block text-xs font-medium text-surface-700 dark:text-surface-300">
                1 {fromCurrency} = … {toCurrency}
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={manualRate}
                onChange={(e) => setManualRateValue(e.target.value)}
                placeholder="e.g. 0.028"
                className="w-full rounded-lg border border-surface-200 bg-white px-3 py-2 text-sm dark:border-surface-700 dark:bg-surface-800"
                autoFocus
              />
              <p className="text-xs text-surface-500">
                Other currency pairs still use API rates unless you add them under Rates.
              </p>
            </div>
          )}

          <p className="text-center text-xs text-surface-500">
            Example: 100 {fromCurrency} ≈ {previewConverted.toFixed(2)} {toCurrency}
          </p>
        </div>

        <div className="flex gap-3 border-t border-surface-200 px-5 py-4 dark:border-surface-800">
          <button
            type="button"
            onClick={() => void handleConfirm()}
            disabled={confirming || (useManualForPair && !canPreviewManual)}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent-dark disabled:opacity-50"
          >
            {confirming ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Switch to {toCurrency} {getCurrencyFlag(toCurrency)}
          </button>
          <button
            type="button"
            onClick={onCancel}
            disabled={confirming}
            className="rounded-xl border border-surface-200 px-4 py-2.5 text-sm font-medium text-surface-700 hover:bg-surface-50 dark:border-surface-800 dark:text-surface-300"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
