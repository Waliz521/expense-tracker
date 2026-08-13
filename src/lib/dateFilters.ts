/** True when the filter value is a specific calendar day (YYYY-MM-DD). */
export function isDateScopeDay(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export const PICK_DAY_FILTER = '__pick_day__';
