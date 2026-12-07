/**
 * Utilitários para formatação e máscaras automáticas de entrada de dados
 */

/**
 * Aplica máscara de data brasileira (DD/MM/AAAA) automaticamente enquanto o usuário digita
 * Exemplo: '16102026' -> '16/10/2026'
 */
export function maskDate(value: string): string {
  if (!value) return '';
  const digits = value.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) {
    return digits;
  }
  if (digits.length <= 4) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

/**
 * Aplica máscara de horário (HH:MM) automaticamente enquanto o usuário digita
 * Exemplo: '0830' -> '08:30'
 */
export function maskTime(value: string): string {
  if (!value) return '';
  const digits = value.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) {
    return digits;
  }
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
}

/**
 * Retorna a data de hoje no formato DD/MM/AAAA
 */
export function getTodayFormatted(): string {
  const now = new Date();
  const d = String(now.getDate()).padStart(2, '0');
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const y = now.getFullYear();
  return `${d}/${m}/${y}`;
}

/**
 * Retorna o horário atual no formato HH:MM
 */
export function getNowTimeFormatted(): string {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}
