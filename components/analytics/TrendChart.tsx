'use client';

import { MonthTrend } from '@/lib/analyticsService';
import { formatCurrency } from '@/lib/utils';

interface TrendChartProps {
  trends: MonthTrend[];
}

export function TrendChart({ trends }: TrendChartProps) {
  const max = Math.max(...trends.map((t) => t.total), 1);

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 md:p-6">
      <h3 className="font-bold text-gray-800 mb-4">Tendencia (6 meses)</h3>
      <div className="flex items-end justify-between gap-2 h-40">
        {trends.map((t) => (
          <div key={t.label} className="flex-1 flex flex-col items-center gap-1">
            <span className="text-[10px] text-gray-500 font-medium truncate w-full text-center">
              {formatCurrency(t.total).replace(/\s/g, '\u00a0')}
            </span>
            <div
              className="w-full bg-blue-500 rounded-t-md min-h-[4px] transition-all"
              style={{ height: `${Math.max((t.total / max) * 100, 2)}%` }}
              title={`${t.label}: ${formatCurrency(t.total)}`}
            />
            <span className="text-[10px] text-gray-600 font-medium">{t.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
