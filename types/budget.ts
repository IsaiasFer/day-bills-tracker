import { ExpenseCategory } from './expense';

export type BudgetCategory = ExpenseCategory | 'total';

export interface Budget {
  id: string;
  userId: string;
  category: BudgetCategory;
  amount: number;
  period: 'monthly';
  alertThreshold: number;
}

export interface BudgetProgress {
  budget: Budget;
  spent: number;
  percentage: number;
  remaining: number;
  status: 'ok' | 'warning' | 'exceeded';
}
