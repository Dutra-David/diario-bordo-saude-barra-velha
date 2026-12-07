/**
 * Camada de arquivos NATIVA (Capacitor Filesystem + Share).
 *
 * PROBLEMA QUE ESTA CAMADA RESOLVE:
 *   Dentro do WebView do APK, `a.download` é IGNORADO pelo Android.
 *   O Blob é criado em memória e descartado — o arquivo nunca chega ao disco.
 *   Por isso "o anexo não era localizado".
 *
 * SOLUÇÃO:
 *   1. Salvar o Blob em Directory.Documents via Filesystem.writeFile (base64).
 *   2. Retornar o caminho real salvo (ex.: /storage/emulated/0/Documents/...).
 *   3. Compartilhar via Share.share({ files: [uri] }) — anexo REAL no WhatsApp/Gmail.
 */

import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

export interface SaveResult {
  success: boolean;
  uri?: string;
  path?: string;
  filename?: string;
  error?: string;
}

export interface ShareResult {
  success: boolean;
  cancelled?: boolean;
  fallbackUsed?: boolean;
  error?: string;
}

/** Detecta se está rodando dentro de um app nativo (Android/iOS via Capacitor). */
export function isNativePlatform(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

/** Converte um Blob para base64 (necessário para Filesystem.writeFile). */
async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('Falha ao converter blob para base64'));
        return;
      }
      // result vem como "data:<mime>;base64,<dados>"
      const commaIndex = result.indexOf(',');
      resolve(commaIndex >= 0 ? result.substring(commaIndex + 1) : result);
    };
    reader.onerror = () => reject(reader.error || new Error('Erro de leitura do blob'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Salva o arquivo no armazenamento do aparelho.
 *
 * Em NATIVO (APK): salva em Directory.Documents → caminho REAL e visível
 *                   ao usuário (app Arquivos / pasta Downloads).
 * Em WEB:          delega para download tradicional (funciona no Chrome).
 */
export async function saveFileToDevice(
  blob: Blob,
  filename: string
): Promise<SaveResult> {
  // ---------- WEB (navegador) ----------
  if (!isNativePlatform()) {
    try {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 2000);
      return { success: true, filename, path: `Downloads/${filename}` };
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Falha no download',
      };
    }
  }

  // ---------- NATIVO (APK Android) ----------
  try {
    const base64 = await blobToBase64(blob);

    // 1ª tentativa: Directory.Documents (visível ao usuário)
    try {
      const res = await Filesystem.writeFile({
        path: filename,
        data: base64,
        directory: Directory.Documents,
        recursive: true,
      });
      return {
        success: true,
        uri: res.uri,
        path: res.uri.replace('file://', ''),
        filename,
      };
    } catch (docErr) {
      // 2ª tentativa: Directory.External (fallback em alguns aparelhos)
      console.warn('[nativeFile] Documents falhou, tentando External:', docErr);
      const res = await Filesystem.writeFile({
        path: filename,
        data: base64,
        directory: Directory.External,
        recursive: true,
      });
      return {
        success: true,
        uri: res.uri,
        path: res.uri.replace('file://', ''),
        filename,
      };
    }
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error
          ? `Falha ao salvar no aparelho: ${err.message}`
          : 'Falha ao salvar no aparelho',
    };
  }
}

/**
 * Compartilha um arquivo com anexo REAL (WhatsApp, Gmail, Drive, etc.).
 *
 * Em NATIVO: salva no dispositivo e usa Share.share({ files: [uri] }).
 *            Isso gera anexo de verdade no WhatsApp/Gmail.
 * Em WEB:    tenta Web Share API; se indisponível, baixa o arquivo.
 */
export async function shareFileNative(
  blob: Blob,
  filename: string,
  options?: { title?: string; text?: string; dialogTitle?: string }
): Promise<ShareResult> {
  // ---------- WEB ----------
  if (!isNativePlatform()) {
    try {
      const mimeType = blob.type || 'text/plain';
      const file = new File([blob], filename, { type: mimeType });
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        let canShare = true;
        if (typeof navigator.canShare === 'function') {
          try {
            canShare = navigator.canShare({ files: [file] });
          } catch {
            canShare = true;
          }
        }
        if (canShare) {
          await navigator.share({ files: [file], title: filename });
          return { success: true };
        }
      }
      return {
        success: false,
        error: 'Compartilhamento direto não suportado neste navegador.',
      };
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return { success: true, cancelled: true };
      }
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Falha ao compartilhar',
      };
    }
  }

  // ---------- NATIVO ----------
  try {
    // Precisamos do arquivo no disco para compartilhar como anexo
    const saved = await saveFileToDevice(blob, filename);
    if (!saved.success || !saved.uri) {
      return {
        success: false,
        error: saved.error || 'Não foi possível preparar o arquivo para envio.',
      };
    }

    const canShare = await Share.canShare();
    if (!canShare.value) {
      return {
        success: false,
        fallbackUsed: true,
        error: `Arquivo salvo em: ${saved.path}. Compartilhamento direto indisponível neste aparelho.`,
      };
    }

    await Share.share({
      title: options?.title || filename,
      text: options?.text || `Relatório: ${filename}`,
      url: saved.uri,
      files: [saved.uri],
      dialogTitle: options?.dialogTitle || 'Enviar relatório para...',
    });

    return { success: true };
  } catch (err: unknown) {
    // Usuário cancelou o seletor nativo
    if (
      err instanceof Error &&
      /cancel/i.test(err.message)
    ) {
      return { success: true, cancelled: true };
    }
    return {
      success: false,
      error:
        err instanceof Error
          ? `Falha ao compartilhar: ${err.message}`
          : 'Falha ao compartilhar arquivo',
    };
  }
}

/** Lê o conteúdo de um arquivo salvo (texto puro) — usado para diagnóstico. */
export async function readSavedFile(filename: string): Promise<string | null> {
  if (!isNativePlatform()) return null;
  try {
    const res = await Filesystem.readFile({
      path: filename,
      directory: Directory.Documents,
      encoding: Encoding.UTF8,
    });
    return typeof res.data === 'string' ? res.data : null;
  } catch {
    return null;
  }
}

/** Lista os relatórios já salvos na pasta Documents do aparelho. */
export async function listSavedReports(): Promise<string[]> {
  if (!isNativePlatform()) return [];
  try {
    const res = await Filesystem.readdir({
      path: '',
      directory: Directory.Documents,
    });
    return res.files
      .map((f) => (typeof f === 'string' ? f : f.name))
      .filter((name) => /\.(txt|xlsx|csv)$/i.test(name));
  } catch {
    return [];
  }
}

/** Verifica se o Filesystem está realmente gravando (health check). */
export async function checkFilesystemHealth(): Promise<{
  canWrite: boolean;
  path?: string;
  error?: string;
}> {
  if (!isNativePlatform()) {
    return { canWrite: true, path: 'Web (Downloads)' };
  }
  try {
    const probe = new Blob(['healthcheck'], { type: 'text/plain' });
    const res = await saveFileToDevice(probe, `.healthcheck_${Date.now()}.txt`);
    if (res.success) {
      return { canWrite: true, path: res.path };
    }
    return { canWrite: false, error: res.error };
  } catch (err) {
    return {
      canWrite: false,
      error: err instanceof Error ? err.message : 'Erro desconhecido',
    };
  }
}
