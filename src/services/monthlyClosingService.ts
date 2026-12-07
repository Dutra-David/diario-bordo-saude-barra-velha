/**
 * Serviço de Fechamento de Mês e Sincronização de Histórico.
 * Detecta meses anteriores pendentes de fechamento e gerencia arquivamento/limpeza.
 */

import { getDB } from './db';
import type { Trip } from '../types';

export interface ClosedMonthRecord {
  monthKey: string; // Ex: '2026-02'
  monthLabel: string; // Ex: 'Fevereiro de 2026'
  closedAt: number;
  tripCount: number;
}

const CLOSED_MONTHS_STORE = 'closed_months';

/**
 * Verifica se um mês já foi marcado como fechado
 */
export async function isMonthClosed(monthKey: string): Promise<boolean> {
  try {
    const db = await getDB();
    if (!db.objectStoreNames.contains(CLOSED_MONTHS_STORE)) return false;
    const record = await db.get(CLOSED_MONTHS_STORE, monthKey);
    return !!record;
  } catch {
    return false;
  }
}

/**
 * Marca um mês como fechado
 */
export async function markMonthAsClosed(monthKey: string, monthLabel: string, tripCount: number): Promise<void> {
  const db = await getDB();
  if (!db.objectStoreNames.contains(CLOSED_MONTHS_STORE)) return;
  await db.put(CLOSED_MONTHS_STORE, {
    monthKey,
    monthLabel,
    closedAt: Date.now(),
    tripCount,
  } as ClosedMonthRecord, monthKey);
}

/**
 * Analisa as viagens cadastradas e retorna meses anteriores que ainda não foram fechados
 */
export async function getPendingClosingMonths(trips: Trip[]): Promise<{ monthKey: string; monthLabel: string; trips: Trip[] }[]> {
  const now = new Date();
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  // Agrupa viagens por mês (YYYY-MM)
  const groups: { [key: string]: { monthLabel: string; trips: Trip[] } } = {};

  trips.forEach((t) => {
    if (!t.departureDate) return;
    // Formato de departureDate: DD/MM/YYYY ou YYYY-MM-DD
    let parts = t.departureDate.split('/');
    let year = '';
    let month = '';

    if (parts.length === 3) {
      day = parts[0];
      month = parts[1];
      year = parts[2];
    } else {
      parts = t.departureDate.split('-');
      if (parts.length === 3) {
        year = parts[0];
        month = parts[1];
      }
    }

    if (year && month) {
      const key = `${year}-${month}`;
      if (key !== currentMonthKey) {
        if (!groups[key]) {
          // Nome do mês
          const dateObj = new Date(Number(year), Number(month) - 1, 1);
          const monthLabel = dateObj.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
          groups[key] = { monthLabel: monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1), trips: [] };
        }
        groups[key].trips.push(t);
      }
    }
  });

  const pending: { monthKey: string; monthLabel: string; trips: Trip[] }[] = [];

  for (const [monthKey, data] of Object.entries(groups)) {
    const closed = await isMonthClosed(monthKey);
    if (!closed && data.trips.length > 0) {
      pending.push({
        monthKey,
        monthLabel: data.monthLabel,
        trips: data.trips,
      });
    }
  }

  return pending;
}
