import { format, getDay, subMonths, startOfMonth, endOfMonth } from 'date-fns';
import { Expense, ExpenseCategory } from '@/types/expense';
import { BudgetProgress } from '@/types/budget';
import { calculateExpenseSummary, formatCurrency } from './utils';
import { CATEGORY_CONFIG, SUB_CATEGORY_CONFIG } from './constants';
import { daysSinceLastExpense } from './analyticsService';

export type InsightSeverity = 'high' | 'medium' | 'low';

export interface Insight {
  id: string;
  severity: InsightSeverity;
  title: string;
  message: string;
}

const CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  food: 'Comida',
  transport: 'Transporte',
  other: 'Otros',
};

export function generateInsights(
  expenses: Expense[],
  currentMonth: Date,
  budgetProgress: BudgetProgress[]
): Insight[] {
  const insights: Insight[] = [];
  const range = {
    start: startOfMonth(currentMonth),
    end: endOfMonth(currentMonth),
  };
  const summary = calculateExpenseSummary(expenses, range.start, range.end);

  // Budget alerts
  budgetProgress.forEach((bp) => {
    if (bp.status === 'exceeded') {
      const label =
        bp.budget.category === 'total'
          ? 'total'
          : CATEGORY_LABELS[bp.budget.category as ExpenseCategory];
      insights.push({
        id: `budget-exceeded-${bp.budget.category}`,
        severity: 'high',
        title: 'Presupuesto superado',
        message: `Superaste el presupuesto de ${label} (${formatCurrency(bp.spent)} de ${formatCurrency(bp.budget.amount)}).`,
      });
    } else if (bp.status === 'warning') {
      const label =
        bp.budget.category === 'total'
          ? 'total'
          : CATEGORY_LABELS[bp.budget.category as ExpenseCategory];
      insights.push({
        id: `budget-warning-${bp.budget.category}`,
        severity: 'high',
        title: 'Cerca del límite',
        message: `Llevás el ${bp.percentage.toFixed(0)}% del presupuesto de ${label}. Te quedan ${formatCurrency(bp.remaining)}.`,
      });
    }
  });

  // Category dominance
  (['food', 'transport', 'other'] as ExpenseCategory[]).forEach((cat) => {
    if (summary.total > 0) {
      const pct = (summary.byCategory[cat] / summary.total) * 100;
      if (pct > 40) {
        insights.push({
          id: `category-dominance-${cat}`,
          severity: 'medium',
          title: `${CATEGORY_LABELS[cat]} domina tus gastos`,
          message: `${CATEGORY_LABELS[cat]} representa el ${pct.toFixed(0)}% de tus gastos este mes.`,
        });
      }
    }
  });

  // Subcategory growth vs previous month
  const prevRange = {
    start: startOfMonth(subMonths(currentMonth, 1)),
    end: endOfMonth(subMonths(currentMonth, 1)),
  };
  const prevSummary = calculateExpenseSummary(expenses, prevRange.start, prevRange.end);

  Object.entries(summary.bySubCategory).forEach(([sub, amount]) => {
    const prev = prevSummary.bySubCategory[sub] || 0;
    if (prev > 0 && amount > prev * 1.2) {
      const label = SUB_CATEGORY_CONFIG[sub as keyof typeof SUB_CATEGORY_CONFIG]?.label || sub;
      const growth = ((amount - prev) / prev) * 100;
      insights.push({
        id: `subgrowth-${sub}`,
        severity: 'medium',
        title: `${label} en alza`,
        message: `${label} subió ${growth.toFixed(0)}% respecto al mes pasado.`,
      });
    }
  });

  // End of month concentration
  const monthExpenses = expenses.filter(
    (e) => e.date >= range.start && e.date <= range.end
  );
  if (monthExpenses.length > 0 && summary.total > 0) {
    const lastWeekStart = new Date(range.end);
    lastWeekStart.setDate(lastWeekStart.getDate() - 7);
    const lastWeekTotal = monthExpenses
      .filter((e) => e.date >= lastWeekStart)
      .reduce((s, e) => s + e.amount, 0);
    const pct = (lastWeekTotal / summary.total) * 100;
    if (pct > 50) {
      insights.push({
        id: 'end-month-concentration',
        severity: 'low',
        title: 'Gastos concentrados',
        message: `El ${pct.toFixed(0)}% de tus gastos fueron en la última semana del mes.`,
      });
    }
  }

  // Days without logging
  const daysSince = daysSinceLastExpense(expenses);
  if (daysSince !== null && daysSince >= 2) {
    insights.push({
      id: 'logging-streak',
      severity: 'low',
      title: 'Registro pendiente',
      message: `Llevás ${daysSince} día${daysSince > 1 ? 's' : ''} sin registrar gastos.`,
    });
  }

  // Recurring pattern (e.g. Uber on Fridays)
  const byDayAndSub = new Map<string, number[]>();
  monthExpenses.forEach((e) => {
    if (!e.subCategory) return;
    const key = `${getDay(e.date)}-${e.subCategory}`;
    const arr = byDayAndSub.get(key) || [];
    arr.push(e.amount);
    byDayAndSub.set(key, arr);
  });
  byDayAndSub.forEach((amounts, key) => {
    if (amounts.length >= 2) {
      const [dayStr, sub] = key.split('-');
      const dayNames = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
      const label = SUB_CATEGORY_CONFIG[sub as keyof typeof SUB_CATEGORY_CONFIG]?.label || sub;
      const avg = amounts.reduce((a, b) => a + b, 0) / amounts.length;
      insights.push({
        id: `pattern-${key}`,
        severity: 'low',
        title: 'Patrón detectado',
        message: `Detectamos gastos de ${label} los ${dayNames[Number(dayStr)]}s (~${formatCurrency(avg)} promedio).`,
      });
    }
  });

  const severityOrder: Record<InsightSeverity, number> = {
    high: 0,
    medium: 1,
    low: 2,
  };

  return insights
    .sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity])
    .slice(0, 5);
}

export function getBudgetRemainingMessage(
  category: ExpenseCategory,
  budgetProgress: BudgetProgress[]
): string | null {
  const bp = budgetProgress.find((b) => b.budget.category === category);
  if (!bp || bp.budget.amount <= 0) return null;
  if (bp.remaining <= 0) {
    return `Superaste el presupuesto de ${CATEGORY_LABELS[category]}.`;
  }
  return `Te quedan ${formatCurrency(bp.remaining)} en ${CATEGORY_LABELS[category]}.`;
}
