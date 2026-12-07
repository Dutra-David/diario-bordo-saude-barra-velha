import React from 'react';
import { ClipboardList, Clock, FileSpreadsheet, Users, HardDrive } from 'lucide-react';

export type TabKey = 'trips' | 'overtime' | 'report' | 'registrations' | 'settings';

interface BottomNavProps {
  currentTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  activeTripCount?: number;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  currentTab,
  onSelectTab,
}) => {
  const tabs = [
    { key: 'trips' as TabKey, label: 'Viagens', icon: ClipboardList },
    { key: 'overtime' as TabKey, label: 'Horas Extras', icon: Clock },
    { key: 'report' as TabKey, label: 'Relatório', icon: FileSpreadsheet },
    { key: 'registrations' as TabKey, label: 'Cadastros', icon: Users },
    { key: 'settings' as TabKey, label: 'Ajustes', icon: HardDrive },
  ];

  return (
    <nav role="navigation" aria-label="Navegação principal" className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 z-30 shadow-lg pb-safe">
      <div className="max-w-md mx-auto grid grid-cols-5 h-16">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = currentTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => onSelectTab(tab.key)}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-1 transition-all active:scale-95 ${
                isActive
                  ? 'text-blue-900 font-bold bg-blue-50/70 border-t-2 border-blue-900'
                  : 'text-slate-500 font-medium hover:text-slate-800'
              }`}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5px]' : 'stroke-2'}`} aria-hidden="true" />
              <span className="text-[10px] leading-tight tracking-tight text-center truncate w-full px-0.5">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
