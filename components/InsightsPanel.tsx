'use client';

import { Insight } from '@/lib/recommendationEngine';
import { Lightbulb, ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';

interface InsightsPanelProps {
  insights: Insight[];
  compact?: boolean;
}

const severityStyles = {
  high: 'border-red-200 bg-red-50',
  medium: 'border-amber-200 bg-amber-50',
  low: 'border-blue-200 bg-blue-50',
};

export function InsightsPanel({ insights, compact = false }: InsightsPanelProps) {
  const [expanded, setExpanded] = useState(!compact);
  const visible = compact ? insights.slice(0, 1) : insights;

  if (insights.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-100 p-4 text-sm text-gray-500 text-center">
        Sin recomendaciones por ahora. Sigue registrando gastos para obtener insights.
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
      <button
        type="button"
        onClick={() => compact && setExpanded(!expanded)}
        className={cn(
          'w-full flex items-center justify-between p-4',
          compact && 'cursor-pointer hover:bg-gray-50'
        )}
      >
        <div className="flex items-center gap-2">
          <Lightbulb className="text-amber-500" size={20} />
          <h3 className="font-bold text-gray-800">Recomendaciones</h3>
          <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
            {insights.length}
          </span>
        </div>
        {compact && (expanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />)}
      </button>
      {(expanded || !compact) && (
        <div className="px-4 pb-4 space-y-2">
          {visible.map((insight) => (
            <div
              key={insight.id}
              className={cn('p-3 rounded-lg border text-sm', severityStyles[insight.severity])}
            >
              <p className="font-semibold text-gray-900">{insight.title}</p>
              <p className="text-gray-700 mt-0.5">{insight.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
