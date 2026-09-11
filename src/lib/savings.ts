import type { ExpenseEntry } from './db.types';
import { isInvestmentCategory, isSavingsCategory, isWealthCategory } from './categories';
import { getEntryCurrency } from './currency';
import type { ConvertFn } from '../lib/exchangeRates';

/** Expense paid from previously saved money (not from current income). */
export function isSavingsWithdrawal(e: Pick<ExpenseEntry, 'paidFromSavings' | 'categoryId'>): boolean {
  return !!e.paidFromSavings && !isWealthCategory(e.categoryId);
}

function cv(amount: number, entry: { currency?: string }, convert: ConvertFn): number {
  return convert(amount, getEntryCurrency(entry));
}

export function sumSavingsDeposits(expenses: ExpenseEntry[], convert: ConvertFn): number {
  return expenses
    .filter((e) => isSavingsCategory(e.categoryId))
    .reduce((s, e) => s + cv(e.amount, e, convert), 0);
}

export function sumSavingsWithdrawals(expenses: ExpenseEntry[], convert: ConvertFn): number {
  return expenses.filter(isSavingsWithdrawal).reduce((s, e) => s + cv(e.amount, e, convert), 0);
}

export function netSavingsFlow(expenses: ExpenseEntry[], convert: ConvertFn): number {
  return sumSavingsDeposits(expenses, convert) - sumSavingsWithdrawals(expenses, convert);
}

export function sumExpensesForNet(expenses: ExpenseEntry[], convert: ConvertFn): number {
  return expenses
    .filter((e) => !isWealthCategory(e.categoryId) && !isSavingsWithdrawal(e))
    .reduce((s, e) => s + cv(e.amount, e, convert), 0);
}

/** All non-wealth spending (includes paid-from-savings), matches dashboard “expenses” total. */
export function sumLivingExpenses(expenses: ExpenseEntry[], convert: ConvertFn): number {
  return expenses
    .filter((e) => !isWealthCategory(e.categoryId))
    .reduce((s, e) => s + cv(e.amount, e, convert), 0);
}

export function computeMonthNet(incomeTotal: number, expenses: ExpenseEntry[], convert: ConvertFn): number {
  const investments = expenses
    .filter((e) => isInvestmentCategory(e.categoryId))
    .reduce((s, e) => s + cv(e.amount, e, convert), 0);
  return incomeTotal - sumExpensesForNet(expenses, convert) - sumSavingsDeposits(expenses, convert) - investments;
}
