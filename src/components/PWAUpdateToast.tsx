import React, { useEffect } from 'react';
import { Download, RefreshCw, X, Sparkles, AlertCircle } from 'lucide-react';
import { usePWAUpdate } from '../hooks/usePWAUpdate';
import { APP_VERSION, APP_VERSION_DATE } from '../types';

export function PWAUpdateToast() {
  const { updateAvailable, isInstallable, applyUpdate, dismissUpdate, installApp, dismissInstall } = usePWAUpdate();

  // Auto-dismiss install prompt after 30s
  useEffect(() => {
    if (!isInstallable) return;
    const timer = setTimeout(() => dismissInstall(), 30000);
    return () => clearTimeout(timer);
  }, [isInstallable, dismissInstall]);

  if (!updateAvailable && !isInstallable) return null;

  return (
    <>
      {/* Toast de Atualização Disponível */}
      {updateAvailable && (
        <div className="fixed bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 sm:left-auto sm:w-96 z-50 animate-in slide-in-from-bottom-2">
          <div className="bg-gradient-to-r from-blue-900 to-indigo-900 text-white rounded-2xl shadow-2xl border border-blue-700 p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-blue-800 border border-blue-700 flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5 text-amber-300 animate-pulse" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-black text-sm truncate">Nova versão disponível!</h3>
                  <p className="text-[11px] text-blue-200 mt-0.5 truncate">
                    Versão {APP_VERSION} ({APP_VERSION_DATE}) pronta para uso.
                  </p>
                </div>
              </div>
              <button
                onClick={dismissUpdate}
                className="p-1.5 text-blue-200 hover:text-white hover:bg-blue-800 rounded-lg transition shrink-0"
                title="Dispensar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                onClick={applyUpdate}
                className="flex-1 h-11 bg-amber-400 hover:bg-amber-300 text-blue-950 font-black text-sm rounded-xl flex items-center justify-center gap-2 shadow-lg transition active:scale-[0.98]"
              >
                <RefreshCw className="w-5 h-5" />
                <span>Atualizar Agora</span>
              </button>
              <button
                onClick={dismissUpdate}
                className="h-11 px-4 bg-white/10 hover:bg-white/20 text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 transition"
              >
                <span className="hidden sm:inline">Depois</span>
              </button>
            </div>

            <p className="text-[10px] text-blue-200 text-center border-t border-blue-800 pt-2">
              O app será recarregado automaticamente. Seus dados locais são preservados.
            </p>
          </div>
        </div>
      )}

      {/* Toast de Instalação (PWA) */}
      {isInstallable && !updateAvailable && (
        <div className="fixed bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 sm:left-auto sm:w-96 z-50 animate-in slide-in-from-bottom-2">
          <div className="bg-gradient-to-r from-emerald-900 to-teal-900 text-white rounded-2xl shadow-2xl border border-emerald-700 p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-emerald-800 border border-emerald-700 flex items-center justify-center shrink-0">
                  <Download className="w-5 h-5 text-amber-300" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-black text-sm truncate">Instalar Diário de Bordo</h3>
                  <p className="text-[11px] text-emerald-200 mt-0.5 truncate">
                    Adicione à tela inicial para acesso rápido offline.
                  </p>
                </div>
              </div>
              <button
                onClick={dismissInstall}
                className="p-1.5 text-emerald-200 hover:text-white hover:bg-emerald-800 rounded-lg transition shrink-0"
                title="Dispensar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                onClick={installApp}
                className="flex-1 h-11 bg-amber-400 hover:bg-amber-300 text-emerald-950 font-black text-sm rounded-xl flex items-center justify-center gap-2 shadow-lg transition active:scale-[0.98]"
              >
                <Download className="w-5 h-5" />
                <span>Instalar App</span>
              </button>
              <button
                onClick={dismissInstall}
                className="h-11 px-4 bg-white/10 hover:bg-white/20 text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 transition"
              >
                <span className="hidden sm:inline">Agora Não</span>
              </button>
            </div>

            <p className="text-[10px] text-emerald-200 text-center border-t border-emerald-800 pt-2">
              Funciona 100% offline após instalação. Ícone na tela inicial do celular.
            </p>
          </div>
        </div>
      )}

      {/* Indicador sutil no header quando há update */}
      {(updateAvailable || isInstallable) && (
        <div className="fixed top-4 right-4 z-40 sm:top-6 sm:right-6 animate-in fade-in">
          <div className="bg-slate-900/90 backdrop-blur-sm text-white rounded-full px-3 py-1.5 flex items-center gap-2 shadow-lg border border-slate-700">
            <AlertCircle className="w-4 h-4 text-amber-400 animate-pulse" />
            <span className="text-xs font-bold hidden sm:inline">
              {updateAvailable ? 'Atualização disponível' : 'Instalar app'}
            </span>
          </div>
        </div>
      )}
    </>
  );
}

export default PWAUpdateToast;