import { describe, it, expect, vi, beforeEach } from 'vitest';
import { downloadBlob, openPdfBlobInNewTabOrApp, shareFileOnly, shareOrDownload, openEmailClient, getWhatsAppChatUrl, openWhatsAppChatDirect, openGoogleDriveDirect, isShareSupported, canShareFile } from '../utils/fileHandler';

describe('fileHandler.ts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    document.body.innerHTML = '';
    global.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
    global.URL.revokeObjectURL = vi.fn();
  });

  describe('downloadBlob', () => {
    it('should create download link and trigger click', () => {
      const blob = new Blob(['test'], { type: 'text/plain' });
      downloadBlob(blob, 'test.txt');

      expect(document.body.querySelector('a')).toBeTruthy();
      const link = document.body.querySelector('a') as HTMLAnchorElement;
      expect(link.href).toBe('blob:mock-url');
      expect(link.download).toBe('test.txt');
    });

    it('should clean up after timeout', () => {
      vi.useFakeTimers();
      const blob = new Blob(['test'], { type: 'text/plain' });
      downloadBlob(blob, 'test.txt');

      expect(document.body.querySelector('a')).toBeTruthy();

      vi.advanceTimersByTime(2000);
      expect(document.body.querySelector('a')).toBeFalsy();
      expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock-url');
      vi.useRealTimers();
    });
  });

  describe('openPdfBlobInNewTabOrApp', () => {
    it('should create blob URL and attempt window.open', () => {
      const blob = new Blob(['pdf'], { type: 'application/pdf' });
      // Mock window.open to avoid happy-dom blob URL parsing issues
      vi.stubGlobal('window', { open: vi.fn().mockReturnValue({}) });
      const url = openPdfBlobInNewTabOrApp(blob, 'test.pdf');

      expect(URL.createObjectURL).toHaveBeenCalled();
      expect(url).toBe('blob:mock-url');
    });

    it('should return blob URL even when window.open blocked', () => {
      vi.stubGlobal('window', { open: vi.fn().mockReturnValue(null) });
      const blob = new Blob(['pdf'], { type: 'application/pdf' });
      const url = openPdfBlobInNewTabOrApp(blob, 'test.pdf');

      expect(url).toBe('blob:mock-url');
    });
  });

  describe('isShareSupported', () => {
    it('should return true when navigator.share exists', () => {
      expect(isShareSupported()).toBe(true);
    });
  });

  describe('canShareFile', () => {
    it('should return true when canShare not available', () => {
      const file = new File(['test'], 'test.pdf', { type: 'application/pdf' });
      expect(canShareFile(file)).toBe(true);
    });

    it('should call navigator.canShare when available', () => {
      const file = new File(['test'], 'test.pdf', { type: 'application/pdf' });
      navigator.canShare = vi.fn().mockReturnValue(true);
      expect(canShareFile(file)).toBe(true);
      expect(navigator.canShare).toHaveBeenCalledWith({ files: [file] });
    });
  });

  describe('shareFileOnly', () => {
    it('should call navigator.share with file', async () => {
      const blob = new Blob(['pdf'], { type: 'application/pdf' });
      navigator.share = vi.fn().mockResolvedValue(undefined);

      const result = await shareFileOnly(blob, 'test.pdf');

      expect(navigator.share).toHaveBeenCalledWith({
        files: [expect.any(File)],
        title: 'test.pdf',
      });
      expect(result.success).toBe(true);
    });

    it('should return cancelled on AbortError', async () => {
      const blob = new Blob(['pdf'], { type: 'application/pdf' });
      navigator.share = vi.fn().mockRejectedValue(new DOMException('Aborted', 'AbortError'));

      const result = await shareFileOnly(blob, 'test.pdf');

      expect(result.success).toBe(true);
      expect(result.cancelled).toBe(true);
    });

    it('should return error on failure', async () => {
      const blob = new Blob(['pdf'], { type: 'application/pdf' });
      navigator.share = vi.fn().mockRejectedValue(new Error('Share failed'));

      const result = await shareFileOnly(blob, 'test.pdf');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Share failed');
    });
  });

  describe('shareOrDownload', () => {
    it('should call navigator.share when supported', () => {
      const blob = new Blob(['pdf'], { type: 'application/pdf' });
      navigator.share = vi.fn().mockResolvedValue(undefined);

      shareOrDownload(blob, 'test.pdf');

      expect(navigator.share).toHaveBeenCalled();
    });

    it('should fallback to downloadBlob when share not supported', () => {
      vi.stubGlobal('navigator', { share: undefined });
      const blob = new Blob(['pdf'], { type: 'application/pdf' });

      shareOrDownload(blob, 'test.pdf');

      expect(document.body.querySelector('a')).toBeTruthy();
    });
  });

  describe('openEmailClient', () => {
    it('should create mailto link', () => {
      openEmailClient('test@example.com', 'Subject', 'Body');

      const link = document.body.querySelector('a') as HTMLAnchorElement;
      expect(link.href).toContain('mailto:test@example.com');
      expect(link.href).toContain('subject=Subject');
      expect(link.href).toContain('body=Body');
    });

    it('should work without email', () => {
      openEmailClient(undefined, 'Subject', 'Body');

      const link = document.body.querySelector('a') as HTMLAnchorElement;
      expect(link.href).toContain('mailto:?subject=Subject');
    });
  });

  describe('getWhatsAppChatUrl', () => {
    it('should format Brazilian phone with 55 prefix using wa.me', () => {
      const url = getWhatsAppChatUrl('11999999999', 'Hello');
      expect(url).toContain('wa.me/5511999999999');
      expect(url).toContain('text=Hello');
    });

    it('should handle phone with 11 digits (already with DDD)', () => {
      const url = getWhatsAppChatUrl('5511999999999', 'Hello');
      expect(url).toContain('wa.me/5511999999999');
    });

    it('should work without phone', () => {
      const url = getWhatsAppChatUrl(undefined, 'Hello');
      expect(url).toContain('text=Hello');
      expect(url).not.toContain('phone=');
    });

    it('should clean non-digits from phone', () => {
      const url = getWhatsAppChatUrl('(11) 99999-9999', 'Hello');
      expect(url).toContain('wa.me/5511999999999');
    });
  });

  describe('openWhatsAppChatDirect', () => {
    it('should open WhatsApp URL in new tab using wa.me', () => {
      openWhatsAppChatDirect('11999999999', 'Hello');

      const link = document.body.querySelector('a') as HTMLAnchorElement;
      expect(link.href).toContain('wa.me/5511999999999');
      expect(link.target).toBe('_blank');
      expect(link.rel).toBe('noopener noreferrer');
    });
  });

  describe('openGoogleDriveDirect', () => {
    it('should open provided folder URL', () => {
      openGoogleDriveDirect('https://drive.google.com/drive/folders/abc123');

      const link = document.body.querySelector('a') as HTMLAnchorElement;
      expect(link.href).toBe('https://drive.google.com/drive/folders/abc123');
    });

    it('should default to my-drive when no URL', () => {
      openGoogleDriveDirect('');

      const link = document.body.querySelector('a') as HTMLAnchorElement;
      expect(link.href).toBe('https://drive.google.com/drive/my-drive');
    });

    it('should add https:// if missing', () => {
      openGoogleDriveDirect('drive.google.com/drive/folders/abc');

      const link = document.body.querySelector('a') as HTMLAnchorElement;
      expect(link.href).toBe('https://drive.google.com/drive/folders/abc');
    });
  });
});