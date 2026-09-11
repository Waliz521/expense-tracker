/** True when the filter value is a specific calendar day (YYYY-MM-DD). */
export function isDateScopeDay(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export const PICK_DAY_FILTER = '__pick_day__';
export const ALL_TIME_FILTER = 'alltime';
export const CUSTOM_RANGE_FILTER = 'custom';

export function isRangeScopeFilter(value: string): boolean {
  return value === ALL_TIME_FILTER || value === CUSTOM_RANGE_FILTER;
}
