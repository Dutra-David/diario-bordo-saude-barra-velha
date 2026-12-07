import { useState, useEffect } from 'react';
import { APP_VERSION } from '../types';

interface UpdateCheckResult {
  hasUpdate: boolean;
  latestVersion: string;
  downloadUrl: string;
  releaseNotes?: string;
  isChecking: boolean;
  error?: string;
}

const GITHUB_REPO_OWNER = 'Dutra-David';
const GITHUB_REPO_NAME = 'diario-bordo-saude-barra-velha';

/**
 * Comparador de versões semânticas (ex: "1.15.14" > "1.15.13")
 */
function isVersionNewer(remoteVer: string, localVer: string): boolean {
  try {
    const cleanRemote = remoteVer.replace(/^v/i, '').trim();
    const cleanLocal = localVer.replace(/^v/i, '').trim();

    const remoteParts = cleanRemote.split('.').map(Number);
    const localParts = cleanLocal.split('.').map(Number);

    for (let i = 0; i < Math.max(remoteParts.length, localParts.length); i++) {
      const r = remoteParts[i] || 0;
      const l = localParts[i] || 0;
      if (r > l) return true;
      if (r < l) return false;
    }
    return false;
  } catch {
    return false;
  }
}

export function useAppUpdateChecker(): UpdateCheckResult & { checkAgain: () => Promise<void> } {
  const [hasUpdate, setHasUpdate] = useState(false);
  const [latestVersion, setLatestVersion] = useState(APP_VERSION);
  const [downloadUrl, setDownloadUrl] = useState('');
  const [releaseNotes, setReleaseNotes] = useState('');
  const [isChecking, setIsChecking] = useState(false);
  const [error, setError] = useState<string | undefined>();

  const checkUpdates = async () => {
    setIsChecking(true);
    setError(undefined);

    try {
      // 1. Tenta consultar a versão do arquivo no GitHub main
      const rawUrl = `https://raw.githubusercontent.com/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/main/src/types/index.ts?t=${Date.now()}`;
      const res = await fetch(rawUrl);

      if (res.ok) {
        const text = await res.text();
        const match = text.match(/export const APP_VERSION = ['"]([^'"]+)['"]/);
        if (match && match[1]) {
          const remoteVersion = match[1];
          if (isVersionNewer(remoteVersion, APP_VERSION)) {
            setHasUpdate(true);
            setLatestVersion(remoteVersion);
            setDownloadUrl(
              `https://github.com/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/raw/main/Diario_Saude_BV_v${remoteVersion}.apk`
            );
            setReleaseNotes(`Nova versão ${remoteVersion} com melhorias e correções disponivel.`);
            setIsChecking(false);
            return;
          }
        }
      }

      // 2. Se a consulta raw der ok mas versão for igual
      setHasUpdate(false);
      setLatestVersion(APP_VERSION);
    } catch (err) {
      setError('Não foi possível verificar atualizações no momento.');
    } finally {
      setIsChecking(false);
    }
  };

  useEffect(() => {
    checkUpdates();
  }, []);

  return {
    hasUpdate,
    latestVersion,
    downloadUrl,
    releaseNotes,
    isChecking,
    error,
    checkAgain: checkUpdates,
  };
}
