import type { ExpenseEntry } from './db';
import { getEntryCurrency } from './currency';
import type { ConvertFn } from './exchangeRates';
import type { CategoryId } from './categories';

export const EMPTY_NOTE_LABEL = 'No description';

/** Categories that group by restaurant / venue (leading words in the note). */
export const FOOD_NOTE_GROUPING_CATEGORIES: CategoryId[] = ['food_dining'];

const FOOD_EXTRA_STOP_WORDS = new Set(['chicken']);

/** Second word is usually a dish — not part of the venue name. */
const FOOD_DISH_WORDS = new Set([
  'anda',
  'bun',
  'burger',
  'combo',
  'deal',
  'family',
  'fries',
  'large',
  'meal',
  'medium',
  'peach',
  'piece',
  'pizza',
  'regular',
  'rice',
  'roll',
  'second',
  'shawarma',
  'small',
  'wrap',
  'zinger',
  'platter',
  'bucket',
  'broast',
  'karahi',
  'biryani',
  'tikka',
  'boti',
  'seekh',
  'paratha',
  'naan',
  'chai',
  'coffee',
  'latte',
  'shake',
  'juice',
  'salad',
  'pasta',
  'steak',
  'wings',
  'nuggets',
  'sandwich',
  'bbq',
  'grill',
  'extra',
  'double',
  'triple',
  'single',
  'half',
  'full',
  'order',
  'delivery',
  'takeaway',
]);

const STOP_WORDS = new Set([
  'a',
  'an',
  'the',
  'and',
  'or',
  'for',
  'from',
  'to',
  'of',
  'in',
  'on',
  'at',
  'me',
  'my',
  'pro',
  'plus',
  'premium',
  'sub',
  'subscription',
  'subscriptions',
  'monthly',
  'freelancer',
  'freelance',
  'package',
  'connects',
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
  'jan',
  'feb',
  'mar',
  'apr',
  'jun',
  'jul',
  'aug',
  'sep',
  'oct',
  'nov',
  'dec',
]);

function tokenize(note: string, extraStopWords?: Set<string>): string[] {
  const normalized = note
    .toLowerCase()
    .replace(/['']/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  if (!normalized) return [];
  const tokens = normalized.split(/\s+/).filter((t) => {
    if (t.length < 2) return false;
    if (STOP_WORDS.has(t)) return false;
    if (extraStopWords?.has(t)) return false;
    return true;
  });
  return tokens;
}

function tokenizeFood(note: string): string[] {
  return tokenize(note, FOOD_EXTRA_STOP_WORDS);
}

function isFoodGroupingCategory(categoryId: CategoryId): boolean {
  return FOOD_NOTE_GROUPING_CATEGORIES.includes(categoryId);
}

function extractFoodHead(note: string): string {
  const trimmed = note.trim();
  const segment = trimmed.split(/\s*[-–—|:|,]\s*/)[0]?.trim();
  return segment || trimmed;
}

/** Group key: restaurant / chain (leading word or two), not random dish words. */
function foodVenueGroupKey(note: string): string {
  const tokens = tokenizeFood(extractFoodHead(note));
  if (tokens.length === 0) {
    const k = noteGroupKey(note);
    return k === '' ? '__empty__' : `__note__${k}`;
  }
  if (tokens.length === 1) {
    return `__single__${tokens[0]}`;
  }
  if (tokens.length >= 2 && !FOOD_DISH_WORDS.has(tokens[1])) {
    return `${tokens[0]} ${tokens[1]}`;
  }
  return tokens[0];
}

function titleCaseToken(token: string): string {
  if (!token) return token;
  return token.charAt(0).toUpperCase() + token.slice(1);
}

function venueKeyToShortLabel(venueKey: string): string {
  if (venueKey.startsWith('__single__')) {
    return titleCaseToken(venueKey.slice('__single__'.length));
  }
  if (venueKey.startsWith('__note__')) {
    const raw = venueKey.slice('__note__'.length);
    return raw.length > 48 ? `${raw.slice(0, 45)}…` : raw;
  }
  if (venueKey === '__empty__') return EMPTY_NOTE_LABEL;
  return venueKey.split(' ').map(titleCaseToken).join(' ');
}

/** 2–3 word label from notes in the group (restaurant + context, not one random dish word). */
function labelForFoodGroup(members: { note: string; amount: number }[], venueKey: string): string {
  const prefixTotals = new Map<string, number>();

  for (const m of members) {
    const tokens = tokenizeFood(extractFoodHead(m.note));
    if (tokens.length >= 2) {
      const len = Math.min(3, tokens.length);
      const prefix = tokens.slice(0, len).map(titleCaseToken).join(' ');
      prefixTotals.set(prefix, (prefixTotals.get(prefix) ?? 0) + m.amount);
    }
  }

  if (prefixTotals.size > 0) {
    let best = '';
    let bestSum = -1;
    for (const [prefix, sum] of prefixTotals) {
      if (sum > bestSum) {
        bestSum = sum;
        best = prefix;
      }
    }
    return best;
  }

  return venueKeyToShortLabel(venueKey);
}

class UnionFind {
  private parent: number[];

  constructor(size: number) {
    this.parent = Array.from({ length: size }, (_, i) => i);
  }

  find(i: number): number {
    if (this.parent[i] !== i) this.parent[i] = this.find(this.parent[i]);
    return this.parent[i];
  }

  union(a: number, b: number): void {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) this.parent[rb] = ra;
  }
}

function labelForGroup(
  members: { note: string; amount: number }[],
  tokenizeFn: (note: string) => string[] = tokenize
): string {
  const tokenTotals = new Map<string, number>();
  for (const m of members) {
    const tokens = tokenizeFn(m.note);
    if (tokens.length === 0) continue;
    for (const t of tokens) {
      tokenTotals.set(t, (tokenTotals.get(t) ?? 0) + m.amount);
    }
  }
  if (tokenTotals.size > 0) {
    let best = '';
    let bestSum = -1;
    for (const [t, sum] of tokenTotals) {
      if (sum > bestSum) {
        bestSum = sum;
        best = t;
      }
    }
    return titleCaseToken(best);
  }
  const trimmed = members[0]?.note.trim().replace(/\s+/g, ' ');
  if (!trimmed) return EMPTY_NOTE_LABEL;
  return trimmed.length > 48 ? `${trimmed.slice(0, 45)}…` : trimmed;
}

function unionBySharedToken(rows: ExpenseEntry[], uf: UnionFind, tokenizeFn: (note: string) => string[]): void {
  const tokenOwner = new Map<string, number>();

  for (let i = 0; i < rows.length; i++) {
    const tokens = tokenizeFn(rows[i].note);
    if (tokens.length === 0) {
      const emptyKey = `__empty_${noteGroupKey(rows[i].note)}`;
      const prev = tokenOwner.get(emptyKey);
      if (prev !== undefined) uf.union(i, prev);
      else tokenOwner.set(emptyKey, i);
      continue;
    }
    for (const t of tokens) {
      const prev = tokenOwner.get(t);
      if (prev !== undefined) uf.union(i, prev);
      else tokenOwner.set(t, i);
    }
  }
}

function buildFoodVenueBreakdown(
  rows: ExpenseEntry[],
  cv: (e: ExpenseEntry) => number,
  categoryTotal: number
): NoteGroupSummary[] {
  const map = new Map<string, { members: { note: string; amount: number }[]; total: number; count: number }>();

  for (const row of rows) {
    const venueKey = foodVenueGroupKey(row.note);
    const amount = cv(row);
    const cur = map.get(venueKey) ?? { members: [], total: 0, count: 0 };
    cur.members.push({ note: row.note, amount });
    cur.total += amount;
    cur.count += 1;
    map.set(venueKey, cur);
  }

  return Array.from(map.entries())
    .map(([venueKey, { members, total, count }]) => {
      const label = labelForFoodGroup(members, venueKey);
      return {
        key: venueKey.replace(/\s+/g, '-'),
        label,
        total,
        count,
        percentage: categoryTotal > 0 ? (total / categoryTotal) * 100 : 0,
      };
    })
    .sort((a, b) => b.total - a.total);
}

export interface NoteGroupSummary {
  key: string;
  label: string;
  total: number;
  count: number;
  percentage: number;
}

export function buildNoteBreakdownForCategory(
  expenses: ExpenseEntry[],
  categoryId: CategoryId,
  convert: ConvertFn
): NoteGroupSummary[] {
  const cv = (e: ExpenseEntry) => convert(e.amount, getEntryCurrency(e));
  const rows = expenses.filter((e) => e.categoryId === categoryId);
  const categoryTotal = rows.reduce((s, e) => s + cv(e), 0);
  if (rows.length === 0) return [];

  if (isFoodGroupingCategory(categoryId)) {
    return buildFoodVenueBreakdown(rows, cv, categoryTotal);
  }

  const tokenizeFn = tokenize;
  const uf = new UnionFind(rows.length);
  unionBySharedToken(rows, uf, tokenizeFn);

  const groups = new Map<number, { members: { note: string; amount: number }[]; total: number; count: number }>();
  for (let i = 0; i < rows.length; i++) {
    const root = uf.find(i);
    const amount = cv(rows[i]);
    const cur = groups.get(root) ?? { members: [], total: 0, count: 0 };
    cur.members.push({ note: rows[i].note, amount });
    cur.total += amount;
    cur.count += 1;
    groups.set(root, cur);
  }

  return Array.from(groups.values())
    .map(({ members, total, count }) => {
      const label = labelForGroup(members, tokenizeFn);
      const key = label.toLowerCase().replace(/\s+/g, '-');
      return {
        key,
        label,
        total,
        count,
        percentage: categoryTotal > 0 ? (total / categoryTotal) * 100 : 0,
      };
    })
    .sort((a, b) => b.total - a.total);
}

export function noteGroupKey(note: string): string {
  const trimmed = note.trim().replace(/\s+/g, ' ');
  return trimmed === '' ? '' : trimmed.toLowerCase();
}

export function noteDisplayLabel(note: string): string {
  const trimmed = note.trim().replace(/\s+/g, ' ');
  return trimmed === '' ? EMPTY_NOTE_LABEL : trimmed;
}
