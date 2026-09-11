import { format } from 'date-fns';
import { CalendarRange } from 'lucide-react';
import { DatePickerInput } from '../DatePickerInput';
import type { InsightsRangePreset } from '../../lib/insights';

interface InsightsRangePickerProps {
  preset: InsightsRangePreset;
  onPresetChange: (preset: InsightsRangePreset) => void;
  customFrom: string;
  customTo: string;
  onCustomFromChange: (v: string) => void;
  onCustomToChange: (v: string) => void;
  rangeLabel: string;
}

const PRESETS: { id: InsightsRangePreset; label: string }[] = [
  { id: 'all', label: 'All time' },
  { id: 'last12', label: 'Last 12 months' },
  { id: 'custom', label: 'Custom' },
];

export function InsightsRangePicker({
  preset,
  onPresetChange,
  customFrom,
  customTo,
  onCustomFromChange,
  onCustomToChange,
  rangeLabel,
}: InsightsRangePickerProps) {
  const today = format(new Date(), 'yyyy-MM-dd');

  return (
    <div className="rounded-2xl border border-surface-200 bg-white p-4 shadow-sm dark:border-surface-800 dark:bg-surface-900 sm:p-5">
      <div className="flex flex-wrap items-center gap-3">
        <CalendarRange className="h-5 w-5 text-accent" />
        <span className="font-display text-sm font-semibold text-surface-800 dark:text-surface-200">Date range</span>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onPresetChange(p.id)}
              className={`rounded-xl px-3 py-1.5 text-sm font-medium transition ${
                preset === p.id
                  ? 'bg-accent text-white shadow-md shadow-accent/20'
                  : 'border border-surface-200 bg-surface-50 text-surface-700 hover:bg-surface-100 dark:border-surface-700 dark:bg-surface-800 dark:text-surface-300'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {preset === 'custom' && (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-surface-500">From</label>
            <DatePickerInput value={customFrom} onChange={onCustomFromChange} maxDate={customTo || today} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-surface-500">To</label>
            <DatePickerInput value={customTo} onChange={onCustomToChange} minDate={customFrom} maxDate={today} />
          </div>
        </div>
      )}

      <p className="mt-3 text-xs text-surface-500 dark:text-surface-400">{rangeLabel}</p>
    </div>
  );
}
