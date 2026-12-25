'use client';

import { Calendar, Receipt, BarChart3, User } from 'lucide-react';
import { cn } from '@/lib/utils';

export type MobileTab = 'calendar' | 'expenses' | 'analytics' | 'profile';

interface MobileNavProps {
  activeTab: MobileTab;
  onTabChange: (tab: MobileTab) => void;
}

const tabs: { id: MobileTab; label: string; icon: typeof Calendar }[] = [
  { id: 'calendar', label: 'Calendario', icon: Calendar },
  { id: 'expenses', label: 'Gastos', icon: Receipt },
  { id: 'analytics', label: 'Análisis', icon: BarChart3 },
  { id: 'profile', label: 'Perfil', icon: User },
];

export function MobileNav({ activeTab, onTabChange }: MobileNavProps) {
  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-200 shadow-[0_-2px_10px_rgba(0,0,0,0.06)] pb-safe">
      <div className="flex items-stretch justify-around max-w-lg mx-auto">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => onTabChange(id)}
            className={cn(
              'flex flex-col items-center justify-center gap-0.5 flex-1 min-h-[56px] py-2 transition-colors',
              activeTab === id ? 'text-blue-600' : 'text-gray-500 hover:text-gray-700'
            )}
            aria-current={activeTab === id ? 'page' : undefined}
          >
            <Icon size={22} strokeWidth={activeTab === id ? 2.5 : 2} />
            <span className="text-[10px] font-medium">{label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}
