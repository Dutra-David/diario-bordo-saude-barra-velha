import React, { useState } from 'react';
import { Download, Sparkles, X, ExternalLink, RefreshCw } from 'lucide-react';
import { useAppUpdateChecker } from '../hooks/useAppUpdateChecker';
import { APP_VERSION } from '../types';

export const AppUpdateBanner: React.FC = () => {
  const { hasUpdate, latestVersion, downloadUrl, releaseNotes, isChecking, checkAgain } =
    useAppUpdateChecker();
  const [dismissed, setDismissed] = useState(false);

  if (dismissed || !hasUpdate) return null;

  return (
    <div className="fixed top-3 left-3 right-3 z-50 animate-in slide-in-from-top duration-300">
      <div className="bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-900 text-white p-3.5 rounded-2xl shadow-2xl border border-amber-400/50 flex flex-col gap-2.5 max-w-md mx-auto">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-400 text-blue-950 flex items-center justify-center font-black shrink-0 shadow-md">
              <Sparkles className="w-5 h-5 text-blue-950" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-xs tracking-tight uppercase text-amber-300">
                  Nova Versão Disponível!
                </span>
                <span className="bg-amber-400 text-blue-950 text-[10px] font-black px-1.5 py-0.2 rounded-md">
                  v{latestVersion}
                </span>
              </div>
              <p className="text-[11px] text-blue-100 font-medium leading-tight mt-0.5">
                Sua versão atual é v{APP_VERSION}. Baixe o novo APK para atualizar.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="p-1 rounded-lg text-blue-200 hover:text-white hover:bg-blue-800 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {releaseNotes && (
          <p className="text-[10px] text-blue-200/90 italic bg-blue-950/40 p-2 rounded-lg border border-blue-800/50">
            {releaseNotes}
          </p>
        )}

        <div className="flex items-center gap-2 pt-1">
          <a
            href={downloadUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 py-2 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-blue-950 text-xs font-black flex items-center justify-center gap-2 shadow-md active:scale-98 transition"
          >
            <Download className="w-4 h-4 text-blue-950" />
            <span>Baixar Atualização (APK)</span>
          </a>

          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="py-2 px-3 rounded-xl bg-blue-950/60 hover:bg-blue-950 text-blue-200 text-xs font-bold transition"
          >
            Depois
          </button>
        </div>
      </div>
    </div>
  );
};
