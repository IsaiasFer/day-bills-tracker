'use client';

import { AnalyticsData } from '@/lib/analyticsService';
import { formatCurrency, formatDateDisplay } from '@/lib/utils';
import { SUB_CATEGORY_CONFIG } from '@/lib/constants';
import { TrendChart } from './TrendChart';
import { TrendingUp, TrendingDown, Minus, Calendar, BarChart2 } from 'lucide-react';
import { ViewMode } from '@/types/expense';

interface AnalyticsPanelProps {
  data: AnalyticsData;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  loading?: boolean;
}

export function AnalyticsPanel({
  data,
  viewMode,
  onViewModeChange,
  loading,
}: AnalyticsPanelProps) {
  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-32 bg-gray-100 rounded-xl" />
        <div className="h-48 bg-gray-100 rounded-xl" />
      </div>
    );
  }

  const { comparison, weeklyDistribution, topSubCategories, dailyAverage, mostExpensiveDay } =
    data;
  const maxWeekly = Math.max(...weeklyDistribution.map((w) => w.total), 1);

  const ComparisonIcon =
    comparison.direction === 'up'
      ? TrendingUp
      : comparison.direction === 'down'
        ? TrendingDown
        : Minus;

  const comparisonColor =
    comparison.direction === 'up'
      ? 'text-red-600'
      : comparison.direction === 'down'
        ? 'text-green-600'
        : 'text-gray-600';

  return (
    <div className="space-y-4">
      <div className="flex gap-2 flex-wrap">
        {(['month', 'year'] as ViewMode[]).map((mode) => (
          <button
            key={mode}
            type="button"
            onClick={() => onViewModeChange(mode)}
            className={`min-h-[36px] px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
              viewMode === mode
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {mode === 'month' ? 'Mes' : 'Año'}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
        <div className="flex items-center gap-2 mb-2">
          <ComparisonIcon className={comparisonColor} size={20} />
          <span className={`font-semibold ${comparisonColor}`}>
            {comparison.direction === 'same'
              ? 'Similar al período anterior'
              : `${Math.abs(comparison.deltaPercent).toFixed(0)}% ${
                  comparison.direction === 'up' ? 'más' : 'menos'
                } que el período anterior`}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-gray-500">Actual</p>
            <p className="text-lg font-bold text-gray-900">
              {formatCurrency(comparison.currentTotal)}
            </p>
          </div>
          <div>
            <p className="text-gray-500">Anterior</p>
            <p className="text-lg font-bold text-gray-600">
              {formatCurrency(comparison.previousTotal)}
            </p>
          </div>
        </div>
      </div>

      <TrendChart trends={data.trends} />

      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white rounded-xl border border-gray-100 p-4">
          <div className="flex items-center gap-1 text-gray-500 text-xs mb-1">
            <BarChart2 size={14} />
            Promedio diario
          </div>
          <p className="text-xl font-bold text-gray-900">{formatCurrency(dailyAverage)}</p>
          <p className="text-xs text-gray-400">{data.daysWithExpenses} días con gastos</p>
        </div>
        {mostExpensiveDay && (
          <div className="bg-white rounded-xl border border-gray-100 p-4">
            <div className="flex items-center gap-1 text-gray-500 text-xs mb-1">
              <Calendar size={14} />
              Día más caro
            </div>
            <p className="text-xl font-bold text-gray-900">
              {formatCurrency(mostExpensiveDay.total)}
            </p>
            <p className="text-xs text-gray-400">{formatDateDisplay(mostExpensiveDay.date)}</p>
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
        <h3 className="font-bold text-gray-800 mb-3">Distribución semanal</h3>
        <div className="flex items-end gap-1 h-24">
          {weeklyDistribution.map((w) => (
            <div key={w.day} className="flex-1 flex flex-col items-center gap-1">
              <div
                className="w-full bg-indigo-400 rounded-t min-h-[2px]"
                style={{ height: `${Math.max((w.total / maxWeekly) * 100, 2)}%` }}
              />
              <span className="text-[10px] text-gray-500">{w.day}</span>
            </div>
          ))}
        </div>
      </div>

      {topSubCategories.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          <h3 className="font-bold text-gray-800 mb-3">Top subcategorías</h3>
          <div className="space-y-2">
            {topSubCategories.map((item, i) => {
              const label =
                SUB_CATEGORY_CONFIG[item.key as keyof typeof SUB_CATEGORY_CONFIG]?.label ||
                item.key;
              return (
                <div key={item.key} className="flex items-center justify-between text-sm">
                  <span className="text-gray-700">
                    {i + 1}. {label}
                  </span>
                  <span className="font-semibold text-gray-900">{formatCurrency(item.amount)}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
