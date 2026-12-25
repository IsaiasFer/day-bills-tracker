'use client';

import { useState } from 'react';
import { Budget, BudgetCategory } from '@/types/budget';
import { budgetService } from '@/lib/budgetService';
import { formatCurrency } from '@/lib/utils';
import { toast } from 'sonner';
import { Save, Wallet } from 'lucide-react';

interface BudgetSettingsProps {
  userId: string;
  budgets: Budget[];
  onBudgetsChange: () => void;
}

const CATEGORIES: { key: BudgetCategory; label: string }[] = [
  { key: 'total', label: 'Total mensual' },
  { key: 'food', label: 'Comida' },
  { key: 'transport', label: 'Transporte' },
  { key: 'other', label: 'Otros' },
];

export function BudgetSettings({ userId, budgets, onBudgetsChange }: BudgetSettingsProps) {
  const [values, setValues] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    CATEGORIES.forEach(({ key }) => {
      const b = budgets.find((x) => x.category === key);
      init[key] = b ? String(b.amount) : '';
    });
    return init;
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      for (const { key } of CATEGORIES) {
        const amount = parseFloat(values[key] || '0');
        if (amount > 0) {
          await budgetService.upsertBudget(userId, key, amount);
        } else {
          const existing = budgets.find((b) => b.category === key);
          if (existing) await budgetService.deleteBudget(existing.id);
        }
      }
      toast.success('Presupuestos guardados');
      onBudgetsChange();
    } catch {
      toast.error('Error al guardar presupuestos');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 md:p-6">
      <div className="flex items-center gap-2 mb-4">
        <Wallet className="text-blue-600" size={22} />
        <h3 className="text-lg font-bold text-gray-800">Presupuestos mensuales</h3>
      </div>
      <p className="text-sm text-gray-500 mb-4">
        Configura límites por categoría. Recibirás alertas in-app al acercarte al límite (80%).
      </p>
      <div className="space-y-3">
        {CATEGORIES.map(({ key, label }) => (
          <div key={key}>
            <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
              <input
                type="number"
                min="0"
                step="100"
                placeholder="Sin límite"
                value={values[key]}
                onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))}
                className="w-full min-h-[44px] pl-7 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={handleSave}
        disabled={saving}
        className="mt-4 w-full min-h-[44px] flex items-center justify-center gap-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50"
      >
        <Save size={18} />
        {saving ? 'Guardando...' : 'Guardar presupuestos'}
      </button>
    </div>
  );
}

export function BudgetProgressBars({
  progress,
}: {
  progress: import('@/types/budget').BudgetProgress[];
}) {
  if (progress.length === 0) return null;

  const labels: Record<string, string> = {
    total: 'Total',
    food: 'Comida',
    transport: 'Transporte',
    other: 'Otros',
  };

  return (
    <div className="space-y-3 mt-4 pt-4 border-t border-gray-100">
      <h4 className="text-sm font-semibold text-gray-700">Presupuestos</h4>
      {progress.map((bp) => {
        const barColor =
          bp.status === 'exceeded'
            ? 'bg-red-500'
            : bp.status === 'warning'
              ? 'bg-amber-500'
              : 'bg-blue-500';
        return (
          <div key={bp.budget.category}>
            <div className="flex justify-between text-xs text-gray-600 mb-1">
              <span>{labels[bp.budget.category]}</span>
              <span>
                {formatCurrency(bp.spent)} / {formatCurrency(bp.budget.amount)}
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all ${barColor}`}
                style={{ width: `${Math.min(bp.percentage, 100)}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
