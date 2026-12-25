'use client';

export function CalendarSkeleton() {
  return (
    <div className="bg-white rounded-lg shadow-lg p-4 animate-pulse">
      <div className="flex justify-between mb-6">
        <div className="h-8 bg-gray-200 rounded w-40" />
        <div className="flex gap-2">
          <div className="h-8 bg-gray-200 rounded w-16" />
          <div className="h-8 bg-gray-200 rounded w-20" />
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: 35 }).map((_, i) => (
          <div key={i} className="min-h-[52px] bg-gray-100 rounded-lg" />
        ))}
      </div>
    </div>
  );
}

export function ExpenseListSkeleton() {
  return (
    <div className="space-y-3 animate-pulse">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="flex gap-3 p-3 bg-white border border-gray-100 rounded-lg">
          <div className="w-10 h-10 bg-gray-200 rounded-full shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="h-4 bg-gray-200 rounded w-1/2" />
            <div className="h-3 bg-gray-100 rounded w-1/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SummarySkeleton() {
  return (
    <div className="bg-white rounded-lg shadow-lg p-6 animate-pulse space-y-4">
      <div className="h-6 bg-gray-200 rounded w-48" />
      <div className="h-20 bg-gray-100 rounded-lg" />
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="h-24 bg-gray-50 rounded-lg border border-gray-100" />
      ))}
    </div>
  );
}
