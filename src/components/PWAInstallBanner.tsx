import React, { useEffect, useState } from 'react';
import { Smartphone, Download, Check, X, Share } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export const PWAInstallBanner: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    // Detecta se já está rodando como app instalado na tela inicial
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIOSDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIOS(isIOSDevice);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  if (isInstalled || dismissed) {
    return null;
  }

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === 'accepted') {
          setIsInstalled(true);
          setDeferredPrompt(null);
        }
      } catch (err) {
        console.error('Erro no prompt de instalação:', err);
        setShowModal(true);
      }
    } else {
      setShowModal(true);
    }
  };

  return (
    <>
      {/* Banner Superior Destacado para o Motorista */}
      <div className="bg-gradient-to-r from-blue-950 via-blue-900 to-indigo-950 text-white px-3 py-2 border-b border-blue-700/80 shadow-inner">
        <div className="max-w-md mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-blue-800 border border-amber-400/80 p-0.5 shrink-0 flex items-center justify-center shadow-xs">
              <img src="/favicon.svg" alt="Ícone Ambulância" className="w-full h-full object-contain" />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-extrabold text-amber-300 block leading-tight truncate">
                Colocar Ambulância na Tela Inicial
              </span>
              <span className="text-[10px] text-blue-200 block leading-none mt-0.5 truncate">
                Ícone oficial do transporte no celular
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleInstallClick}
              className="bg-amber-400 hover:bg-amber-300 active:bg-amber-500 text-blue-950 text-[11px] font-black px-2.5 py-1.5 rounded-lg shadow-sm flex items-center gap-1 transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Instalar Ícone</span>
            </button>
            <button
              type="button"
              onClick={() => setDismissed(true)}
              className="p-1 text-blue-300 hover:text-white"
              title="Fechar"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Modal explicativo passo-a-passo */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl border border-slate-200">
            <div className="bg-blue-900 text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-blue-800 border border-amber-400 p-1 flex items-center justify-center shrink-0">
                  <img src="/favicon.svg" alt="Ambulância" className="w-full h-full object-contain" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base leading-tight">Ícone da Ambulância</h3>
                  <p className="text-xs text-blue-200 mt-0.5">Como colocar na tela principal do celular</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 text-blue-200 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 space-y-3.5 text-xs text-slate-700">
              <div className="flex items-center justify-center py-2">
                <div className="flex flex-col items-center gap-1.5 p-3 bg-blue-50 rounded-2xl border border-blue-200">
                  <img src="/icon-192.png" alt="Ícone da Ambulância" className="w-16 h-16 rounded-2xl shadow-md border-2 border-amber-400" />
                  <span className="font-black text-blue-950 text-xs">Diário Saúde</span>
                  <span className="text-[10px] text-blue-700 font-semibold">Ícone da Ambulância de Barra Velha</span>
                </div>
              </div>

              {isIOS ? (
                <div className="space-y-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <span className="font-bold text-slate-900 block">No iPhone / iPad (Safari):</span>
                  <ol className="list-decimal pl-4 space-y-1.5 text-[11px] leading-relaxed text-slate-600">
                    <li>Toque no botão de <strong>Compartilhar</strong> (ícone do quadrado com seta para cima na barra inferior do Safari).</li>
                    <li>Role para baixo e toque em <strong>"Adicionar à Tela de Início"</strong>.</li>
                    <li>Toque em <strong>"Adicionar"</strong> no canto superior. Pronto! O ícone da ambulância aparecerá na tela inicial.</li>
                  </ol>
                </div>
              ) : (
                <div className="space-y-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <span className="font-bold text-slate-900 block">No Celular Android (Google Chrome):</span>
                  <ol className="list-decimal pl-4 space-y-1.5 text-[11px] leading-relaxed text-slate-600">
                    <li>Toque nos <strong>3 pontinhos (⋮)</strong> no canto superior direito do Chrome.</li>
                    <li>Toque em <strong>"Instalar aplicativo"</strong> ou <strong>"Adicionar à tela inicial"</strong>.</li>
                    <li>Confirme em <strong>"Instalar"</strong>. O aplicativo será instalado com o ícone da ambulância na tela do seu celular!</li>
                  </ol>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="w-full h-11 bg-blue-900 text-white rounded-xl font-bold text-xs active:bg-blue-800 transition"
              >
                Entendido, Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
