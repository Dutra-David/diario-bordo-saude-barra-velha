import { describe, it, expect } from 'vitest';
import { maskDate, maskTime, getTodayFormatted, getNowTimeFormatted } from '../utils/formatters';

describe('formatters.ts', () => {
  describe('maskDate', () => {
    it('should format digits as DD/MM/YYYY', () => {
      expect(maskDate('16102026')).toBe('16/10/2026');
      expect(maskDate('01012024')).toBe('01/01/2024');
    });

    it('should handle partial input', () => {
      expect(maskDate('16')).toBe('16');
      expect(maskDate('1610')).toBe('16/10');
      expect(maskDate('161020')).toBe('16/10/20');
    });

    it('should strip non-digits', () => {
      expect(maskDate('16/10/2026')).toBe('16/10/2026');
      expect(maskDate('16.10.2026')).toBe('16/10/2026');
    });

    it('should limit to 8 digits', () => {
      expect(maskDate('16102026123')).toBe('16/10/2026');
    });

    it('should return empty string for empty or whitespace input', () => {
      expect(maskDate('')).toBe('');
      expect(maskDate('   ')).toBe('');
    });
  });

  describe('maskTime', () => {
    it('should format digits as HH:MM', () => {
      expect(maskTime('0830')).toBe('08:30');
      expect(maskTime('1405')).toBe('14:05');
    });

    it('should handle partial input', () => {
      expect(maskTime('08')).toBe('08');
      expect(maskTime('083')).toBe('08:3');
    });

    it('should strip non-digits', () => {
      expect(maskTime('08:30')).toBe('08:30');
      expect(maskTime('08.30')).toBe('08:30');
    });

    it('should limit to 4 digits', () => {
      expect(maskTime('083012')).toBe('08:30');
    });

    it('should return empty string for empty input', () => {
      expect(maskTime('')).toBe('');
    });
  });

  describe('getTodayFormatted', () => {
    it('should return today in DD/MM/YYYY format', () => {
      const result = getTodayFormatted();
      expect(result).toMatch(/^\d{2}\/\d{2}\/\d{4}$/);
    });
  });

  describe('getNowTimeFormatted', () => {
    it('should return current time in HH:MM format', () => {
      const result = getNowTimeFormatted();
      expect(result).toMatch(/^\d{2}:\d{2}$/);
    });
  });
});