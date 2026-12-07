import { describe, it, expect, vi, beforeEach } from 'vitest';
import { compressImageFile } from '../utils/imageUtils';

describe('imageUtils.ts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('compressImageFile', () => {
    it('should be a function that returns a Promise', () => {
      expect(typeof compressImageFile).toBe('function');
      const mockFile = new File(['fake-image-data'], 'test.jpg', { type: 'image/jpeg' });
      const result = compressImageFile(mockFile);
      expect(result).toBeInstanceOf(Promise);
    });

    it('should handle non-image files gracefully', async () => {
      const mockFile = new File(['not-an-image'], 'test.txt', { type: 'text/plain' });
      await expect(compressImageFile(mockFile)).rejects.toThrow();
    });
  });
});