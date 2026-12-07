import React, { useEffect, useState } from 'react';
import { Calendar, ChevronRight, Sparkles } from 'lucide-react';
import type { Trip, AppSettings } from '../types';
import { getPendingClosingMonths } from '../services/monthlyClosingService';
import { MonthlyClosingModal } from './MonthlyClosingModal';

interface MonthlyClosingBannerProps {
  trips: Trip[];
  settings: AppSettings;
  onRefreshData: () => Promise<void>;
  onClearMonthTrips?: (monthKey: string) => Promise<void>;
}

export const MonthlyClosingBanner: React.FC<MonthlyClosingBannerProps> = ({
  trips,
  settings,
  onRefreshData,
  onClearMonthTrips,
}) => {
  const [pendingMonths, setPendingMonths] = useState<{ monthKey: string; monthLabel: string; trips: Trip[] }[]>([]);
  const [selectedMonth, setSelectedMonth] = useState<{ monthKey: string; monthLabel: string; trips: Trip[] } | null>(null);

  useEffect(() => {
    getPendingClosingMonths(trips).then((res) => {
      setPendingMonths(res);
    });
  }, [trips]);

  if (pendingMonths.length === 0) return null;

  const target = pendingMonths[0]; // Pega o mês pendente mais antigo

  return (
    <>
      <div className="bg-gradient-to-r from-amber-500 via-amber-600 to-orange-600 text-white p-3.5 rounded-2xl shadow-md border border-amber-300 flex items-center justify-between">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-white text-amber-900 flex items-center justify-center font-black shrink-0 shadow-xs">
            <Calendar className="w-5 h-5 text-amber-700" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-black text-xs uppercase tracking-wider text-amber-100">
                Fechamento de Mês Pendente
              </span>
            </div>
            <p className="text-xs font-bold text-white truncate">
              {target.monthLabel} ({target.trips.length} viagens)
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setSelectedMonth(target)}
          className="py-2 px-3 bg-white text-amber-950 hover:bg-amber-50 rounded-xl text-xs font-black shadow-sm active:scale-95 transition flex items-center gap-1 shrink-0"
        >
          <span>Fazer Fechamento</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <MonthlyClosingModal
        isOpen={selectedMonth !== null}
        pendingMonth={selectedMonth}
        settings={settings}
        onClose={() => setSelectedMonth(null)}
        onRefreshData={onRefreshData}
        onClearMonthTrips={onClearMonthTrips}
      />
    </>
  );
};
