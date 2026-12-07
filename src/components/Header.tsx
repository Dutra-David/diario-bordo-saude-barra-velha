import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { APP_VERSION, APP_VERSION_DATE } from '../types';

interface HeaderProps {
  title?: string;
  subtitle?: string;
}

export const Header: React.FC<HeaderProps> = ({
  title = 'Diário de Bordo',
  subtitle = 'Transporte Sanitário • Barra Velha (SC)',
}) => {
  return (
    <>
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:p-2 focus:bg-amber-400 focus:text-blue-950 font-bold">
        Pular para o conteúdo
      </a>
      <header className="bg-blue-900 text-white shadow-md sticky top-0 z-30 px-4 py-3 select-none">
      <div className="max-w-md mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-blue-800 border border-blue-700 flex items-center justify-center shadow-inner overflow-hidden shrink-0">
            <img src="/favicon.svg" alt="Ambulância" className="w-8 h-8 object-contain" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <h1 className="text-base font-extrabold tracking-tight leading-tight">{title}</h1>
              <div className="flex items-center gap-1.5">
                <span className="bg-amber-400 text-blue-950 font-black text-[11px] px-2 py-0.5 rounded-md tracking-wide shadow-xs leading-none">
                  Versão 6
                </span>
                <span className="text-[10px] text-amber-200 font-bold leading-none">
                  {APP_VERSION_DATE}
                </span>
              </div>
            </div>
            <p className="text-xs text-blue-200 leading-none mt-0.5">{subtitle}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-blue-950/70 border border-blue-800 text-[11px] text-emerald-300 font-medium">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span>Offline OK</span>
        </div>
      </div>
    </header>
    </>
  );
};
