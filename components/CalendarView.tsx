'use client';

import { memo, useMemo } from 'react';
import { Expense } from '@/types/expense';
import { getExpenseDotClass } from '@/lib/constants';
import { formatCurrency, getDayTotal, getExpensesForDay } from '@/lib/utils';
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  addDays,
  isSameMonth,
  isSameDay,
  addMonths,
  subMonths,
} from 'date-fns';
import { es } from 'date-fns/locale';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

interface CalendarViewProps {
  expensesByDate: Map<string, Expense[]>;
  selectedDate: Date;
  onDateSelect: (date: Date) => void;
  onMonthChange: (date: Date) => void;
  currentMonth: Date;
}

export const CalendarView = memo(function CalendarView({
  expensesByDate,
  selectedDate,
  onDateSelect,
  onMonthChange,
  currentMonth: propCurrentMonth,
}: CalendarViewProps) {
  const days = useMemo(() => {
    const ms = startOfMonth(propCurrentMonth);
    const me = endOfMonth(ms);
    const sd = startOfWeek(ms, { weekStartsOn: 1 });
    const ed = endOfWeek(me, { weekStartsOn: 1 });
    const result: Date[] = [];
    let day = sd;
    while (day <= ed) {
      result.push(day);
      day = addDays(day, 1);
    }
    return result;
  }, [propCurrentMonth]);

  const monthStart = startOfMonth(propCurrentMonth);
  const weekDays = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

  const handlePrevMonth = () => {
    onMonthChange(subMonths(propCurrentMonth, 1));
  };

  const handleNextMonth = () => {
    onMonthChange(addMonths(propCurrentMonth, 1));
  };

  const handleToday = () => {
    const today = new Date();
    onDateSelect(today);
    onMonthChange(today);
  };

  const variants = {
    enter: (direction: number) => ({
      x: direction > 0 ? 200 : -200,
      opacity: 0,
    }),
    center: { x: 0, opacity: 1 },
    exit: (direction: number) => ({
      x: direction < 0 ? 200 : -200,
      opacity: 0,
    }),
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-3 md:p-4 overflow-hidden">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mb-4">
        <h2 className="text-lg md:text-2xl font-bold capitalize text-gray-900 bg-gray-50 px-3 py-2 rounded-lg w-full sm:w-auto text-center sm:text-left">
          {format(propCurrentMonth, 'MMMM yyyy', { locale: es })}
        </h2>
        <div className="flex gap-2 w-full sm:w-auto justify-between sm:justify-end">
          <button
            type="button"
            onClick={handleToday}
            className="flex-1 sm:flex-none min-h-[44px] justify-center px-4 py-2 text-sm bg-blue-500 text-white rounded-lg hover:bg-blue-600 flex items-center gap-2"
          >
            <CalendarIcon size={16} />
            Hoy
          </button>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="min-h-[44px] min-w-[44px] p-2 hover:bg-gray-100 rounded-lg border border-gray-100 flex items-center justify-center"
              aria-label="Mes anterior"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              onClick={handleNextMonth}
              className="min-h-[44px] min-w-[44px] p-2 hover:bg-gray-100 rounded-lg border border-gray-100 flex items-center justify-center"
              aria-label="Mes siguiente"
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-0.5 mb-1">
        {weekDays.map((day) => (
          <div key={day} className="text-center font-bold text-gray-500 py-1 text-[10px] md:text-sm uppercase">
            {day}
          </div>
        ))}
      </div>

      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={propCurrentMonth.toString()}
          variants={variants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ x: { type: 'spring', stiffness: 300, damping: 30 }, opacity: { duration: 0.2 } }}
          className="grid grid-cols-7 gap-0.5 md:gap-1"
        >
          {days.map((day) => {
            const dayExpenses = getExpensesForDay(expensesByDate, day);
            const dayTotal = getDayTotal(expensesByDate, day);
            const isSelected = isSameDay(day, selectedDate);
            const isCurrentMonth = isSameMonth(day, monthStart);
            const isToday = isSameDay(day, new Date());

            return (
              <button
                key={day.toISOString()}
                type="button"
                onClick={() => onDateSelect(day)}
                className={cn(
                  'min-h-[52px] md:min-h-[90px] p-0.5 md:p-1 border rounded-lg transition-colors flex flex-col items-center justify-start gap-0.5',
                  isCurrentMonth ? 'bg-white border-gray-200' : 'bg-gray-50/50 border-gray-100 text-gray-300 opacity-50',
                  isSelected && 'ring-2 ring-blue-500 bg-blue-50 z-10',
                  isToday && !isSelected && 'ring-2 ring-green-500'
                )}
              >
                <span
                  className={cn(
                    'text-[10px] md:text-sm font-semibold w-6 h-6 md:w-7 md:h-7 flex items-center justify-center rounded-full',
                    isToday ? 'bg-green-600 text-white' :
                      isSelected ? 'bg-blue-600 text-white' :
                        isCurrentMonth ? 'text-gray-700' : 'text-gray-300'
                  )}
                >
                  {format(day, 'd')}
                </span>

                {dayExpenses.length > 0 && isCurrentMonth && (
                  <div className="w-full flex flex-col items-center">
                    <span className="md:hidden text-[9px] font-bold text-blue-700 truncate max-w-full px-0.5">
                      {dayTotal > 0 ? formatCurrency(dayTotal).replace('ARS', '').trim() : ''}
                    </span>
                    <span className="hidden md:block text-[10px] font-bold text-blue-700 truncate w-full text-center">
                      {formatCurrency(dayTotal)}
                    </span>
                    <div className="flex gap-0.5 justify-center flex-wrap mt-0.5">
                      {dayExpenses.slice(0, 3).map((exp) => (
                        <div
                          key={exp.id}
                          className={cn('w-1.5 h-1.5 rounded-full', getExpenseDotClass(exp.category, exp.subCategory))}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </button>
            );
          })}
        </motion.div>
      </AnimatePresence>
    </div>
  );
});
