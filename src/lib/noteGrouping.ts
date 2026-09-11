import type { ExpenseEntry } from './db';
import { getEntryCurrency } from './currency';
import type { ConvertFn } from './exchangeRates';
import type { CategoryId } from './categories';

export const EMPTY_NOTE_LABEL = 'No description';

/** Categories that use stricter note grouping (min shared words, food stopwords). */
export const FOOD_NOTE_GROUPING_CATEGORIES: CategoryId[] = ['food_dining'];

const FOOD_EXTRA_STOP_WORDS = new Set(['chicken']);
const FOOD_MIN_SHARED_TOKENS = 3;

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
  return [...new Set(tokens)];
}

function tokenizeFood(note: string): string[] {
  return tokenize(note, FOOD_EXTRA_STOP_WORDS);
}

function isFoodGroupingCategory(categoryId: CategoryId): boolean {
  return FOOD_NOTE_GROUPING_CATEGORIES.includes(categoryId);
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

function countSharedTokens(a: string[], b: string[]): number {
  const setB = new Set(b);
  let n = 0;
  for (const t of a) {
    if (setB.has(t)) n += 1;
  }
  return n;
}

function titleCaseToken(token: string): string {
  if (!token) return token;
  return token.charAt(0).toUpperCase() + token.slice(1);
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

function unionByMinSharedTokens(
  rows: ExpenseEntry[],
  uf: UnionFind,
  tokenizeFn: (note: string) => string[],
  minShared: number
): void {
  const tokenSets = rows.map((r) => tokenizeFn(r.note));

  for (let i = 0; i < rows.length; i++) {
    if (tokenSets[i].length === 0) continue;
    for (let j = i + 1; j < rows.length; j++) {
      if (tokenSets[j].length === 0) continue;
      if (countSharedTokens(tokenSets[i], tokenSets[j]) >= minShared) {
        uf.union(i, j);
      }
    }
  }

  const emptyOwner = new Map<string, number>();
  for (let i = 0; i < rows.length; i++) {
    if (tokenSets[i].length > 0) continue;
    const emptyKey = noteGroupKey(rows[i].note);
    const prev = emptyOwner.get(emptyKey);
    if (prev !== undefined) uf.union(i, prev);
    else emptyOwner.set(emptyKey, i);
  }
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

  const foodMode = isFoodGroupingCategory(categoryId);
  const tokenizeFn = foodMode ? tokenizeFood : tokenize;

  const uf = new UnionFind(rows.length);
  if (foodMode) {
    unionByMinSharedTokens(rows, uf, tokenizeFn, FOOD_MIN_SHARED_TOKENS);
  } else {
    unionBySharedToken(rows, uf, tokenizeFn);
  }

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
