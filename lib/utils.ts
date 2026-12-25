import { Expense, ExpenseSummary } from '@/types/expense';
import {
  startOfMonth,
  endOfMonth,
  startOfYear,
  endOfYear,
  format,
} from 'date-fns';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function calculateExpenseSummary(
  expenses: Expense[],
  startDate: Date,
  endDate: Date
): ExpenseSummary {
  const summary: ExpenseSummary = {
    total: 0,
    byCategory: {
      food: 0,
      transport: 0,
      other: 0,
    },
    bySubCategory: {},
    period: {
      start: startDate,
      end: endDate,
    },
  };

  expenses.forEach((expense) => {
    summary.total += expense.amount;
    summary.byCategory[expense.category] += expense.amount;

    if (expense.subCategory) {
      summary.bySubCategory[expense.subCategory] = (summary.bySubCategory[expense.subCategory] || 0) + expense.amount;
    }
  });

  return summary;
}

export function getMonthDateRange(date: Date): { start: Date; end: Date } {
  return {
    start: startOfMonth(date),
    end: endOfMonth(date),
  };
}

export function getYearDateRange(date: Date): { start: Date; end: Date } {
  return {
    start: startOfYear(date),
    end: endOfYear(date),
  };
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
  }).format(amount);
}

export function formatDate(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

export function formatDateDisplay(date: Date): string {
  return format(date, 'dd/MM/yyyy');
}

export function groupExpensesByDate(expenses: Expense[]): Map<string, Expense[]> {
  const map = new Map<string, Expense[]>();
  expenses.forEach((expense) => {
    const key = formatDate(expense.date);
    const list = map.get(key) || [];
    list.push(expense);
    map.set(key, list);
  });
  return map;
}

export function getExpensesForDay(
  expensesByDate: Map<string, Expense[]>,
  date: Date
): Expense[] {
  return expensesByDate.get(formatDate(date)) || [];
}

export function getDayTotal(
  expensesByDate: Map<string, Expense[]>,
  date: Date
): number {
  return getExpensesForDay(expensesByDate, date).reduce((s, e) => s + e.amount, 0);
}

export function computeBudgetProgress(
  budgets: import('@/types/budget').Budget[],
  summary: ExpenseSummary
): import('@/types/budget').BudgetProgress[] {
  return budgets.map((budget) => {
    const spent =
      budget.category === 'total'
        ? summary.total
        : summary.byCategory[budget.category as keyof typeof summary.byCategory] || 0;
    const percentage = budget.amount > 0 ? (spent / budget.amount) * 100 : 0;
    const remaining = Math.max(0, budget.amount - spent);
    let status: 'ok' | 'warning' | 'exceeded' = 'ok';
    if (percentage >= 100) status = 'exceeded';
    else if (percentage >= budget.alertThreshold) status = 'warning';
    return { budget, spent, percentage, remaining, status };
  });
}
