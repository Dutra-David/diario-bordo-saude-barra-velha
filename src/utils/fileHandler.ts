/**
 * Gerenciador universal de arquivos para Envio de Relatórios ao Google Drive,
 * E-mail, WhatsApp e Download no aparelho.
 * Integração automática com Capacitativa Nativa (Filesystem + Share).
 */

import { saveFileToDevice, shareFileNative, isNativePlatform, type SaveResult, type ShareResult } from './nativeFile';

/**
 * Salva ou baixa o arquivo no aparelho do usuário.
 * Em APK Android: grava diretamente na pasta Documents do celular.
 * Em Web: executa download tradicional via browser.
 */
export async function downloadBlob(blob: Blob, filename: string): Promise<SaveResult> {
  return saveFileToDevice(blob, filename);
}

/**
 * Abre o relatório diretamente em nova aba/janela ou aciona visualização
 */
export function openPdfBlobInNewTabOrApp(blob: Blob, filename?: string): string {
  const url = URL.createObjectURL(blob);
  const win = window.open(url, '_blank');
  if (!win) {
    const name = filename || 'relatorio.txt';
    saveFileToDevice(blob, name);
  }
  return url;
}

export function isShareSupported(): boolean {
  if (isNativePlatform()) return true;
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
}

export function canShareFile(file: File): boolean {
  if (isNativePlatform()) return true;
  if (!isShareSupported()) return false;
  if (!navigator.canShare) return true;
  try {
    return navigator.canShare({ files: [file] });
  } catch {
    return false;
  }
}

/**
 * Compartilha o arquivo diretamente pelo menu nativo do celular
 * (WhatsApp com anexo REAL, Google Drive, Gmail, etc.)
 */
export async function shareFileOnly(
  blob: Blob,
  filename: string,
  options?: { toEmail?: string; subject?: string; body?: string }
): Promise<ShareResult & { uri?: string; path?: string }> {
  if (isNativePlatform()) {
    const res = await shareFileNative(blob, filename, {
      title: filename,
      text: options?.body || `Relatório do Diário de Bordo Saúde Barra Velha: ${filename}`,
      dialogTitle: 'Enviar relatório para...',
    });
    return res;
  }

  // Web Fallback
  try {
    const mimeType = blob.type || 'text/plain';
    const file = new File([blob], filename, { type: mimeType });

    if (isShareSupported()) {
      let canShare = true;
      if (typeof navigator.canShare === 'function') {
        try {
          canShare = navigator.canShare({ files: [file] });
        } catch {
          canShare = true;
        }
      }

      if (canShare) {
        await navigator.share({
          files: [file],
          title: filename,
        });
        return { success: true };
      }
    }

    // Download em browser
    await saveFileToDevice(blob, filename);
    openEmailClient(options?.toEmail, options?.subject, options?.body);

    return {
      success: true,
      fallbackUsed: true,
      error: 'Arquivo salvo na pasta Downloads do navegador.'
    };
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') {
      return { success: true, cancelled: true };
    }
    await saveFileToDevice(blob, filename);
    return {
      success: true,
      fallbackUsed: true,
      error: 'Relatório baixado no dispositivo.'
    };
  }
}

export function shareOrDownload(blob: Blob, filename: string): void {
  shareFileOnly(blob, filename);
}

/**
 * Abre o cliente de e-mail (Gmail, Outlook, etc.)
 */
export function openEmailClient(toEmail?: string, subject?: string, body?: string): void {
  const cleanEmail = (toEmail || '').trim();
  const encSubject = encodeURIComponent(subject || 'Relatório Diário de Bordo Saúde Barra Velha');
  const encBody = encodeURIComponent(
    body ||
      'Segue o relatório mensal oficial do Diário de Bordo do Transporte Sanitário de Barra Velha.'
  );
  const mailtoUrl = cleanEmail
    ? `mailto:${cleanEmail}?subject=${encSubject}&body=${encBody}`
    : `mailto:?subject=${encSubject}&body=${encBody}`;

  try {
    const a = document.createElement('a');
    a.href = mailtoUrl;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => document.body.removeChild(a), 500);
  } catch {
    window.location.href = mailtoUrl;
  }
}

/**
 * Monta a URL universal do WhatsApp
 */
export function getWhatsAppChatUrl(phone?: string, text?: string): string {
  const cleanPhone = (phone || '').replace(/\D/g, '');
  const encodedText = text ? encodeURIComponent(text) : '';
  if (cleanPhone) {
    const fullPhone = cleanPhone.length <= 11 ? `55${cleanPhone}` : cleanPhone;
    return `https://wa.me/${fullPhone}${encodedText ? `?text=${encodedText}` : ''}`;
  }
  return encodedText ? `https://wa.me/?text=${encodedText}` : `https://wa.me/`;
}

/**
 * Abre o WhatsApp diretamente
 */
export function openWhatsAppChatDirect(phone?: string, text?: string): void {
  const url = getWhatsAppChatUrl(phone, text);
  try {
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => document.body.removeChild(a), 500);
  } catch {
    window.location.href = url;
  }
}

/**
 * Retorna o link da pasta do Google Drive
 */
export function getGoogleDriveUrl(folderUrl?: string): string {
  if (folderUrl && folderUrl.trim()) {
    let clean = folderUrl.trim();
    if (!clean.startsWith('http://') && !clean.startsWith('https://')) {
      clean = `https://${clean}`;
    }
    return clean;
  }
  return 'https://drive.google.com/drive/my-drive';
}

/**
 * Abre a pasta do Google Drive
 */
export function openGoogleDriveDirect(folderUrl?: string): void {
  const url = getGoogleDriveUrl(folderUrl);
  try {
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => document.body.removeChild(a), 500);
  } catch {
    window.location.href = url;
  }
}

// Aliases para compatibilidade
export const shareFileOrBlob = (blob: Blob, filename: string) => shareFileOnly(blob, filename);
export const shareBlob = shareFileOrBlob;
export const openWhatsAppDirect = openWhatsAppChatDirect;
export const openWhatsApp = openWhatsAppChatDirect;
export const openGoogleDrive = openGoogleDriveDirect;
