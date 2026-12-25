import {
  subMonths,
  startOfMonth,
  endOfMonth,
  format,
  getDay,
  isSameDay,
  differenceInCalendarDays,
} from 'date-fns';
import { es } from 'date-fns/locale';
import { Expense, ExpenseSummary, ViewMode } from '@/types/expense';
import { calculateExpenseSummary, getMonthDateRange, getYearDateRange } from './utils';

export interface MonthTrend {
  label: string;
  month: Date;
  total: number;
  summary: ExpenseSummary;
}

export interface MonthComparison {
  currentTotal: number;
  previousTotal: number;
  deltaPercent: number;
  direction: 'up' | 'down' | 'same';
}

export interface WeeklyDistribution {
  day: string;
  total: number;
}

export interface AnalyticsData {
  trends: MonthTrend[];
  comparison: MonthComparison;
  weeklyDistribution: WeeklyDistribution[];
  topSubCategories: { key: string; label: string; amount: number }[];
  dailyAverage: number;
  mostExpensiveDay: { date: Date; total: number } | null;
  daysWithExpenses: number;
}

const WEEK_DAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

function getDateRangeForView(date: Date, viewMode: ViewMode) {
  if (viewMode === 'year') return getYearDateRange(date);
  return getMonthDateRange(date);
}

export function buildAnalytics(
  allExpenses: Expense[],
  referenceDate: Date,
  viewMode: ViewMode = 'month'
): AnalyticsData {
  const trends: MonthTrend[] = [];
  for (let i = 5; i >= 0; i--) {
    const month = subMonths(referenceDate, i);
    const range = getMonthDateRange(month);
    const monthExpenses = allExpenses.filter(
      (e) => e.date >= range.start && e.date <= range.end
    );
    trends.push({
      label: format(month, 'MMM yy', { locale: es }),
      month,
      total: monthExpenses.reduce((s, e) => s + e.amount, 0),
      summary: calculateExpenseSummary(monthExpenses, range.start, range.end),
    });
  }

  const currentRange = getDateRangeForView(referenceDate, viewMode);
  const currentExpenses = allExpenses.filter(
    (e) => e.date >= currentRange.start && e.date <= currentRange.end
  );
  const currentSummary = calculateExpenseSummary(
    currentExpenses,
    currentRange.start,
    currentRange.end
  );

  const prevRef = viewMode === 'year' ? subMonths(referenceDate, 12) : subMonths(referenceDate, 1);
  const prevRange = getDateRangeForView(prevRef, viewMode);
  const prevExpenses = allExpenses.filter(
    (e) => e.date >= prevRange.start && e.date <= prevRange.end
  );
  const prevTotal = prevExpenses.reduce((s, e) => s + e.amount, 0);

  let deltaPercent = 0;
  if (prevTotal > 0) {
    deltaPercent = ((currentSummary.total - prevTotal) / prevTotal) * 100;
  } else if (currentSummary.total > 0) {
    deltaPercent = 100;
  }

  const weeklyTotals = Array(7).fill(0);
  currentExpenses.forEach((e) => {
    weeklyTotals[getDay(e.date)] += e.amount;
  });
  const weeklyDistribution = WEEK_DAYS.map((day, i) => ({
    day,
    total: weeklyTotals[i],
  }));

  const subEntries = Object.entries(currentSummary.bySubCategory)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([key, amount]) => ({ key, label: key, amount }));

  const dayTotals = new Map<string, number>();
  currentExpenses.forEach((e) => {
    const key = format(e.date, 'yyyy-MM-dd');
    dayTotals.set(key, (dayTotals.get(key) || 0) + e.amount);
  });

  let mostExpensiveDay: { date: Date; total: number } | null = null;
  dayTotals.forEach((total, key) => {
    if (!mostExpensiveDay || total > mostExpensiveDay.total) {
      mostExpensiveDay = { date: new Date(key + 'T12:00:00'), total };
    }
  });

  const daysWithExpenses = dayTotals.size;
  const dailyAverage =
    daysWithExpenses > 0 ? currentSummary.total / daysWithExpenses : 0;

  return {
    trends,
    comparison: {
      currentTotal: currentSummary.total,
      previousTotal: prevTotal,
      deltaPercent,
      direction:
        deltaPercent > 1 ? 'up' : deltaPercent < -1 ? 'down' : 'same',
    },
    weeklyDistribution,
    topSubCategories: subEntries,
    dailyAverage,
    mostExpensiveDay,
    daysWithExpenses,
  };
}

export function getAnalyticsDateRange(referenceDate: Date, monthsBack = 6) {
  const end = endOfMonth(referenceDate);
  const start = startOfMonth(subMonths(referenceDate, monthsBack - 1));
  return { start, end };
}

export function daysSinceLastExpense(expenses: Expense[]): number | null {
  if (expenses.length === 0) return null;
  const sorted = [...expenses].sort((a, b) => b.date.getTime() - a.date.getTime());
  const last = sorted[0].date;
  const today = new Date();
  if (isSameDay(last, today)) return 0;
  return differenceInCalendarDays(today, last);
}
