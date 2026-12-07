import { useEffect, useState, useCallback } from 'react';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt(): Promise<void>;
}

declare global {
  interface WindowEventMap {
    beforeinstallprompt: BeforeInstallPromptEvent;
  }
}

export interface PWAUpdateState {
  updateAvailable: boolean;
  isInstallable: boolean;
  installPrompt: BeforeInstallPromptEvent | null;
}

export function usePWAUpdate(): PWAUpdateState & {
  applyUpdate: () => void;
  installApp: () => Promise<void>;
  dismissUpdate: () => void;
  dismissInstall: () => void;
} {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [isInstallable, setIsInstallable] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null);

  const applyUpdate = useCallback(() => {
    if (registration?.waiting) {
      registration.waiting.postMessage({ type: 'SKIP_WAITING' });
    }
    window.location.reload();
  }, [registration]);

  const dismissUpdate = useCallback(() => {
    setUpdateAvailable(false);
  }, []);

  const installApp = useCallback(async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setInstallPrompt(null);
      setIsInstallable(false);
    }
  }, [installPrompt]);

  const dismissInstall = useCallback(() => {
    setInstallPrompt(null);
    setIsInstallable(false);
  }, []);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;

    // Registrar SW e detectar updates
    navigator.serviceWorker.ready.then((reg) => {
      setRegistration(reg);

      // Verificar se há update waiting
      if (reg.waiting) {
        setUpdateAvailable(true);
      }

      // Escutar mudanças no SW
      reg.addEventListener('updatefound', () => {
        const newWorker = reg.installing;
        if (!newWorker) return;

        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            setUpdateAvailable(true);
          }
        });
      });

      // Escutar mensagem do SW (quando skipWaiting é chamado)
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        window.location.reload();
      });
    });

    // Detectar install prompt
    const handleBeforeInstallPrompt = (e: BeforeInstallPromptEvent) => {
      e.preventDefault();
      setInstallPrompt(e);
      setIsInstallable(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt as EventListener);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt as EventListener);
    };
  }, []);

  return {
    updateAvailable,
    isInstallable,
    installPrompt,
    applyUpdate,
    installApp,
    dismissUpdate,
    dismissInstall,
  };
}