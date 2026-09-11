import { supabase } from './supabase';
import type { ExpenseEntry, IncomeEntry } from './db.types';
import { DEFAULT_CURRENCY } from './currency';
import type { CategoryId } from './categories';

const EXPENSES_TABLE = 'expenses';
const INCOME_TABLE = 'income';

/** PostgREST returns at most 1000 rows per request unless paginated. */
const PAGE_SIZE = 1000;

function normalizeDate(value: string): string {
  return value.slice(0, 10);
}

function toEntry(row: {
  id: string;
  date: string;
  amount: number;
  category_id: string;
  note: string;
  paid_from_savings?: boolean | null;
  exclude_from_daily_chart?: boolean | null;
  currency?: string | null;
  created_at: string;
}): ExpenseEntry {
  return {
    id: row.id,
    date: normalizeDate(String(row.date)),
    amount: Number(row.amount),
    categoryId: row.category_id as CategoryId,
    note: row.note ?? '',
    paidFromSavings: row.paid_from_savings ?? false,
    excludeFromDailyChart: row.exclude_from_daily_chart ?? false,
    currency: row.currency ?? DEFAULT_CURRENCY,
    createdAt: new Date(row.created_at).getTime(),
  };
}

export async function addExpenseSupabase(
  entry: Omit<ExpenseEntry, 'id' | 'createdAt'>
): Promise<ExpenseEntry> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not signed in');

  const { data, error } = await supabase
    .from(EXPENSES_TABLE)
    .insert({
      user_id: user.id,
      date: entry.date,
      amount: entry.amount,
      category_id: entry.categoryId,
      note: entry.note,
      paid_from_savings: entry.paidFromSavings ?? false,
      exclude_from_daily_chart: entry.excludeFromDailyChart ?? false,
      currency: entry.currency ?? DEFAULT_CURRENCY,
    })
    .select('id, date, amount, category_id, note, paid_from_savings, exclude_from_daily_chart, currency, created_at')
    .single();

  if (error) throw error;
  return toEntry(data);
}

export async function updateExpenseSupabase(
  id: string,
  updates: Partial<Omit<ExpenseEntry, 'id' | 'createdAt'>>
): Promise<void> {
  const body: Record<string, unknown> = {};
  if (updates.date != null) body.date = updates.date;
  if (updates.amount != null) body.amount = updates.amount;
  if (updates.categoryId != null) body.category_id = updates.categoryId;
  if (updates.note != null) body.note = updates.note;
  if (updates.paidFromSavings != null) body.paid_from_savings = updates.paidFromSavings;
  if (updates.excludeFromDailyChart != null) body.exclude_from_daily_chart = updates.excludeFromDailyChart;
  if (updates.currency != null) body.currency = updates.currency;

  const { error } = await supabase.from(EXPENSES_TABLE).update(body).eq('id', id);
  if (error) throw error;
}

export async function deleteExpenseSupabase(id: string): Promise<void> {
  const { error } = await supabase.from(EXPENSES_TABLE).delete().eq('id', id);
  if (error) throw error;
}

export async function getExpensesByMonthSupabase(
  year: number,
  month: number
): Promise<ExpenseEntry[]> {
  const start = `${year}-${String(month).padStart(2, '0')}-01`;
  const lastDay = new Date(year, month, 0).getDate();
  const end = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;

  const { data, error } = await supabase
    .from(EXPENSES_TABLE)
    .select('id, date, amount, category_id, note, paid_from_savings, exclude_from_daily_chart, currency, created_at')
    .gte('date', start)
    .lte('date', end)
    .order('date', { ascending: false });

  if (error) throw error;
  return (data ?? []).map(toEntry);
}

export async function getExpensesByDateRangeSupabase(from: string, to: string): Promise<ExpenseEntry[]> {
  const select =
    'id, date, amount, category_id, note, paid_from_savings, exclude_from_daily_chart, currency, created_at';
  const all: ExpenseEntry[] = [];
  let offset = 0;

  while (true) {
    const { data, error } = await supabase
      .from(EXPENSES_TABLE)
      .select(select)
      .gte('date', from)
      .lte('date', to)
      .order('date', { ascending: false })
      .range(offset, offset + PAGE_SIZE - 1);

    if (error) throw error;
    const batch = (data ?? []).map(toEntry);
    all.push(...batch);
    if (batch.length < PAGE_SIZE) break;
    offset += PAGE_SIZE;
  }

  return all;
}

// Income functions
function toIncomeEntry(row: {
  id: string;
  date: string;
  amount: number;
  source: string;
  note: string;
  currency?: string | null;
  created_at: string;
}): IncomeEntry {
  return {
    id: row.id,
    date: normalizeDate(String(row.date)),
    amount: Number(row.amount),
    source: row.source,
    note: row.note ?? '',
    currency: row.currency ?? DEFAULT_CURRENCY,
    createdAt: new Date(row.created_at).getTime(),
  };
}

export async function addIncomeSupabase(
  entry: Omit<IncomeEntry, 'id' | 'createdAt'>
): Promise<IncomeEntry> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not signed in');

  const { data, error } = await supabase
    .from(INCOME_TABLE)
    .insert({
      user_id: user.id,
      date: entry.date,
      amount: entry.amount,
      source: entry.source,
      note: entry.note,
      currency: entry.currency ?? DEFAULT_CURRENCY,
    })
    .select('id, date, amount, source, note, currency, created_at')
    .single();

  if (error) throw error;
  return toIncomeEntry(data);
}

export async function updateIncomeSupabase(
  id: string,
  updates: Partial<Omit<IncomeEntry, 'id' | 'createdAt'>>
): Promise<void> {
  const body: Record<string, unknown> = {};
  if (updates.date != null) body.date = updates.date;
  if (updates.amount != null) body.amount = updates.amount;
  if (updates.source != null) body.source = updates.source;
  if (updates.note != null) body.note = updates.note;
  if (updates.currency != null) body.currency = updates.currency;

  const { error } = await supabase.from(INCOME_TABLE).update(body).eq('id', id);
  if (error) throw error;
}

export async function deleteIncomeSupabase(id: string): Promise<void> {
  const { error } = await supabase.from(INCOME_TABLE).delete().eq('id', id);
  if (error) throw error;
}

export async function getIncomeByMonthSupabase(
  year: number,
  month: number
): Promise<IncomeEntry[]> {
  const start = `${year}-${String(month).padStart(2, '0')}-01`;
  const lastDay = new Date(year, month, 0).getDate();
  const end = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;

  const { data, error } = await supabase
    .from(INCOME_TABLE)
    .select('id, date, amount, source, note, currency, created_at')
    .gte('date', start)
    .lte('date', end)
    .order('date', { ascending: false });

  if (error) throw error;
  return (data ?? []).map(toIncomeEntry);
}

export async function getIncomeByDateRangeSupabase(from: string, to: string): Promise<IncomeEntry[]> {
  const select = 'id, date, amount, source, note, currency, created_at';
  const all: IncomeEntry[] = [];
  let offset = 0;

  while (true) {
    const { data, error } = await supabase
      .from(INCOME_TABLE)
      .select(select)
      .gte('date', from)
      .lte('date', to)
      .order('date', { ascending: false })
      .range(offset, offset + PAGE_SIZE - 1);

    if (error) throw error;
    const batch = (data ?? []).map(toIncomeEntry);
    all.push(...batch);
    if (batch.length < PAGE_SIZE) break;
    offset += PAGE_SIZE;
  }

  return all;
}
