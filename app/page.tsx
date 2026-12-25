'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { Expense, ExpenseCategory, SubCategory, ViewMode } from '@/types/expense';
import { Budget } from '@/types/budget';
import { expenseService } from '@/lib/expenseService';
import { budgetService } from '@/lib/budgetService';
import {
  calculateExpenseSummary,
  getMonthDateRange,
  groupExpensesByDate,
  getExpensesForDay,
  computeBudgetProgress,
} from '@/lib/utils';
import { buildAnalytics, getAnalyticsDateRange } from '@/lib/analyticsService';
import { generateInsights, getBudgetRemainingMessage } from '@/lib/recommendationEngine';
import { CalendarView } from '@/components/CalendarView';
import { ExpenseForm } from '@/components/ExpenseForm';
import { ExpenseList } from '@/components/ExpenseList';
import { SummaryPanel } from '@/components/SummaryPanel';
import { MobileNav, MobileTab } from '@/components/MobileNav';
import { ConfirmDialog, AlertBanner } from '@/components/ConfirmDialog';
import { BudgetSettings } from '@/components/BudgetSettings';
import { InsightsPanel } from '@/components/InsightsPanel';
import { CalendarSkeleton, ExpenseListSkeleton, SummarySkeleton } from '@/components/LoadingSkeleton';
import { Plus, Wallet } from 'lucide-react';
import { startOfMonth, endOfMonth } from 'date-fns';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

const AnalyticsPanel = dynamic(
  () => import('@/components/analytics/AnalyticsPanel').then((m) => m.AnalyticsPanel),
  { loading: () => <div className="h-48 bg-gray-100 rounded-xl animate-pulse" /> }
);

export default function Home() {
  const { user, loading: authLoading, logout } = useAuth();
  const router = useRouter();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [analyticsExpenses, setAnalyticsExpenses] = useState<Expense[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | undefined>();
  const [loading, setLoading] = useState(true);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [mobileTab, setMobileTab] = useState<MobileTab>('calendar');
  const [viewMode, setViewMode] = useState<ViewMode>('month');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [dismissedAlerts, setDismissedAlerts] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
  }, [user, authLoading, router]);

  const loadExpenses = useCallback(async () => {
    if (!user) return;
    try {
      setLoading(true);
      const startDate = startOfMonth(currentMonth);
      const endDate = endOfMonth(currentMonth);
      const data = await expenseService.getExpensesByDateRange(startDate, endDate, user.uid);
      setExpenses(data);
    } catch (error) {
      console.error('Error loading expenses:', error);
    } finally {
      setLoading(false);
    }
  }, [user, currentMonth]);

  const loadBudgets = useCallback(async () => {
    if (!user) return;
    try {
      const data = await budgetService.getBudgets(user.uid);
      setBudgets(data);
    } catch (error) {
      console.error('Error loading budgets:', error);
    }
  }, [user]);

  const loadAnalyticsExpenses = useCallback(async () => {
    if (!user) return;
    try {
      setAnalyticsLoading(true);
      const { start, end } = getAnalyticsDateRange(currentMonth, 6);
      const data = await expenseService.getExpensesByDateRange(start, end, user.uid);
      setAnalyticsExpenses(data);
    } catch (error) {
      console.error('Error loading analytics:', error);
    } finally {
      setAnalyticsLoading(false);
    }
  }, [user, currentMonth]);

  useEffect(() => {
    if (user) {
      loadExpenses();
      loadBudgets();
    }
  }, [user, loadExpenses, loadBudgets]);

  useEffect(() => {
    if (user && mobileTab === 'analytics') {
      loadAnalyticsExpenses();
    }
  }, [user, mobileTab, loadAnalyticsExpenses]);

  const expensesByDate = useMemo(() => groupExpensesByDate(expenses), [expenses]);

  const dayExpenses = useMemo(
    () => getExpensesForDay(expensesByDate, selectedDate),
    [expensesByDate, selectedDate]
  );

  const monthRange = useMemo(() => getMonthDateRange(currentMonth), [currentMonth]);

  const summary = useMemo(
    () => calculateExpenseSummary(expenses, monthRange.start, monthRange.end),
    [expenses, monthRange]
  );

  const budgetProgress = useMemo(
    () => computeBudgetProgress(budgets, summary),
    [budgets, summary]
  );

  const insights = useMemo(
    () => generateInsights(expenses, currentMonth, budgetProgress),
    [expenses, currentMonth, budgetProgress]
  );

  const analyticsData = useMemo(
    () => buildAnalytics(analyticsExpenses.length > 0 ? analyticsExpenses : expenses, currentMonth, viewMode),
    [analyticsExpenses, expenses, currentMonth, viewMode]
  );

  const activeAlerts = budgetProgress.filter(
    (bp) => (bp.status === 'warning' || bp.status === 'exceeded') &&
      !dismissedAlerts.has(bp.budget.category)
  );

  const openAddForm = useCallback(() => {
    setEditingExpense(undefined);
    setShowExpenseForm(true);
  }, []);

  const handleAddExpense = async (
    category: ExpenseCategory,
    amount: number,
    title?: string,
    description?: string,
    subCategory?: SubCategory
  ) => {
    if (!user) {
      toast.error('No hay usuario logueado');
      return;
    }

    try {
      if (editingExpense) {
        await expenseService.updateExpense(editingExpense.id, {
          category,
          amount,
          title: title || '',
          description: description || '',
          subCategory,
          date: selectedDate,
        });
        toast.success('Gasto actualizado correctamente');
      } else {
        await expenseService.addExpense(selectedDate, category, amount, user.uid, title, description, subCategory);
        toast.success('Gasto agregado correctamente');
        const msg = getBudgetRemainingMessage(category, budgetProgress);
        if (msg) toast.info(msg, { duration: 4000 });
      }
      await loadExpenses();
      setShowExpenseForm(false);
      setEditingExpense(undefined);
    } catch (error) {
      console.error('Error saving expense:', error);
      toast.error(editingExpense ? 'Error al actualizar el gasto' : 'Error al agregar el gasto');
    }
  };

  const handleDeleteExpense = async (id: string) => {
    setDeleteId(id);
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    try {
      await expenseService.deleteExpense(deleteId);
      await loadExpenses();
      toast.success('Gasto eliminado');
    } catch (error) {
      console.error('Error deleting expense:', error);
      toast.error('Error al eliminar el gasto');
    } finally {
      setDeleteId(null);
    }
  };

  const handleEditExpense = (expense: Expense) => {
    setEditingExpense(expense);
    setSelectedDate(new Date(expense.date));
    setShowExpenseForm(true);
  };

  if (authLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-xl text-gray-600">Cargando...</div>
      </div>
    );
  }

  const calendarSection = loading ? (
    <CalendarSkeleton />
  ) : (
    <CalendarView
      expensesByDate={expensesByDate}
      selectedDate={selectedDate}
      onDateSelect={setSelectedDate}
      onMonthChange={setCurrentMonth}
      currentMonth={currentMonth}
    />
  );

  const expensesSection = (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 md:p-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <h2 className="text-lg md:text-xl font-bold text-gray-800">
          <span className="block text-sm font-normal text-gray-500 mb-1">Gastos del día</span>
          {selectedDate.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })}
        </h2>
        <button
          type="button"
          onClick={openAddForm}
          className="hidden md:flex w-full sm:w-auto min-h-[44px] items-center justify-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus size={20} />
          <span className="font-medium">Agregar Gasto</span>
        </button>
      </div>
      {loading ? (
        <ExpenseListSkeleton />
      ) : (
        <ExpenseList
          expenses={dayExpenses}
          onDelete={handleDeleteExpense}
          onEdit={handleEditExpense}
          onAdd={openAddForm}
        />
      )}
    </div>
  );

  const summarySection = loading ? (
    <SummarySkeleton />
  ) : (
    <SummaryPanel summary={summary} budgetProgress={budgetProgress} />
  );

  const analyticsSection = (
    <div className="space-y-4">
      <InsightsPanel insights={insights} />
      <AnalyticsPanel
        data={analyticsData}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        loading={analyticsLoading && mobileTab === 'analytics'}
      />
    </div>
  );

  const profileSection = (
    <div className="space-y-4">
      <BudgetSettings userId={user.uid} budgets={budgets} onBudgetsChange={loadBudgets} />
      <div className="bg-white rounded-xl border border-gray-100 p-4">
        <p className="text-sm text-gray-600 mb-2">Sesión</p>
        <p className="font-medium text-gray-900">{user.displayName}</p>
        <p className="text-sm text-gray-500">{user.email}</p>
        <button
          type="button"
          onClick={logout}
          className="mt-4 min-h-[44px] w-full px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
        >
          Cerrar sesión
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 pb-nav-safe">
      <header className="bg-blue-600 text-white shadow-lg sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 py-3 md:py-5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="bg-white/10 p-2 rounded-lg">
                <Wallet className="w-6 h-6" />
              </div>
              <h1 className="text-lg md:text-2xl font-bold">Control de Gastos</h1>
            </div>
            <span className="hidden md:inline text-sm opacity-90">
              Hola, {user.displayName?.split(' ')[0]}
            </span>
          </div>
        </div>
      </header>

      {activeAlerts.length > 0 && (
        <div className="max-w-7xl mx-auto px-3 md:px-4 pt-3 space-y-2">
          {activeAlerts.map((bp) => (
            <AlertBanner
              key={bp.budget.category}
              variant={bp.status === 'exceeded' ? 'error' : 'warning'}
              message={
                bp.status === 'exceeded'
                  ? `Superaste el presupuesto de ${bp.budget.category === 'total' ? 'total' : bp.budget.category} (${bp.percentage.toFixed(0)}%)`
                  : `Llevás el ${bp.percentage.toFixed(0)}% del presupuesto de ${bp.budget.category === 'total' ? 'total' : bp.budget.category}`
              }
              onDismiss={() =>
                setDismissedAlerts((s) => new Set(s).add(bp.budget.category))
              }
            />
          ))}
        </div>
      )}

      <main className="max-w-7xl mx-auto px-3 md:px-4 py-4 md:py-6">
        {/* Mobile: tab views */}
        <div className="lg:hidden space-y-4">
          {mobileTab === 'calendar' && (
            <>
              {calendarSection}
              {!loading && insights.length > 0 && <InsightsPanel insights={insights} compact />}
            </>
          )}
          {mobileTab === 'expenses' && expensesSection}
          {mobileTab === 'analytics' && analyticsSection}
          {mobileTab === 'profile' && profileSection}
        </div>

        {/* Desktop: grid layout */}
        <div className="hidden lg:grid grid-cols-3 gap-6">
          <div className="col-span-2 space-y-6">
            {calendarSection}
            {expensesSection}
          </div>
          <div className="space-y-6">
            {summarySection}
            <InsightsPanel insights={insights} compact />
          </div>
        </div>
      </main>

      {/* FAB mobile */}
      <button
        type="button"
        onClick={openAddForm}
        className="lg:hidden fixed right-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-40 w-14 h-14 bg-blue-600 text-white rounded-full shadow-lg flex items-center justify-center hover:bg-blue-700 active:scale-95 transition-transform"
        aria-label="Agregar gasto"
      >
        <Plus size={28} />
      </button>

      <MobileNav activeTab={mobileTab} onTabChange={setMobileTab} />

      {showExpenseForm && (
        <ExpenseForm
          date={selectedDate}
          onSubmit={handleAddExpense}
          onClose={() => {
            setShowExpenseForm(false);
            setEditingExpense(undefined);
          }}
          editingExpense={editingExpense}
        />
      )}

      <ConfirmDialog
        open={deleteId !== null}
        title="Eliminar gasto"
        message="¿Estás seguro de que querés eliminar este gasto? Esta acción no se puede deshacer."
        confirmLabel="Eliminar"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
