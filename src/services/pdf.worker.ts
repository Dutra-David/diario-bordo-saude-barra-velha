/**
 * Worker para gerar arquivo PDF usando jsPDF e autoTable.
 * Nota: Esta funcionalidade tem known issues de compatibilidade em ambientes mobile/Electron.
 * Recomenda-se usar o formato de Texto (text.worker.ts) como alternativa principal.
 */

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// Tipagens simplificadas para o Worker
interface Trip {
  departureDate: string;
  departureTime?: string;
  driverName: string;
  vehicleModel: string;
  vehiclePlate: string;
  initialKm: number | null;
  finalKm: number | null;
  kmDriven?: number;
  initialFuel?: string;
  finalFuel?: string;
  stops: any[];
  patientAttendance?: { attended: boolean; description?: string; photos?: string[] };
  extraServices?: { hasExtraService: boolean; description?: string };
  returnTime?: string;
  notes?: string;
  patient?: string;
  purpose?: string;
  damageCheck?: { hasDamage: boolean; description?: string; photos?: string[] };
}

// Normalize trip to ensure all fields have defaults before processing
function normalizeTrip(t: Trip) {
  return {
    departureDate: t.departureDate || '01/01/1900',
    departureTime: t.departureTime || '--:--',
    driverName: t.driverName || 'Motorista Desconhecido',
    vehicleModel: t.vehicleModel || '---',
    vehiclePlate: t.vehiclePlate || '---',
    initialKm: t.initialKm ?? null,
    finalKm: t.finalKm ?? null,
    kmDriven: t.kmDriven ?? undefined,
    initialFuel: t.initialFuel || 'Desconhecido',
    finalFuel: t.finalFuel || 'Desconhecido',
    stops: t.stops || [],
    patientAttendance: t.patientAttendance || { attended: true, description: '', photos: [] },
    extraServices: t.extraServices || { hasExtraService: false, description: '' },
    returnTime: t.returnTime || '--:--',
    notes: t.notes || '',
    patient: t.patient || '',
    purpose: t.purpose || '',
    damageCheck: t.damageCheck || { hasDamage: false, description: '', photos: [] },
  };
}

// Gera blob de PDF usando jsPDF e autoTable
export function generatePdfBlob(
  trips: Trip[],
  monthLabel: string,
  includePatient: boolean
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
      const sortedTrips = [...trips].sort((a, b) =>
        a.departureDate.localeCompare(b.departureDate)
      );

      // Dados totais
      const totalKm = sortedTrips.reduce((acc, t) => {
        const km = t.kmDriven ?? (t.finalKm !== null && t.initialKm !== null ? Math.max(0, t.finalKm - t.initialKm) : 0);
        return acc + (Number(km) || 0);
      }, 0);

      // Colunas da tabela
      const columns = [
        'Data',
        'Motorista',
        'Veículo / Placa',
        'Saída (Hora)',
        'KM Inicial',
        'Tanque Inicial',
        'Paradas (Cidade / Instituição)',
        'Comparecimento Paciente (Ponto)',
        'Serviços Extras',
        'Retorno (Hora)',
        'KM Final',
        'KM Rodados',
        'Tanque Final',
        'Vistoria de Avarias',
        'Observações',
      ];

      if (includePatient) {
        columns.push('Paciente (Identificação)', 'Finalidade');
      }

      // Adiciona dados da tabela
      (doc as any).autoTable({
        head: [columns],
        body: sortedTrips.map((t) => {
          const tNorm = normalizeTrip(t);
          const kmRodados =
            tNorm.kmDriven !== undefined && tNorm.kmDriven !== null
              ? tNorm.kmDriven
              : tNorm.finalKm !== null && tNorm.initialKm !== null
              ? Math.max(0, tNorm.finalKm - tNorm.initialKm)
              : '';

          const paradasStr =
            tNorm.stops && tNorm.stops.length > 0
              ? tNorm.stops.map((s, idx) => `${idx + 1}. ${s.cityName} (${s.institutionName})`).join('; ')
              : 'Sem paradas';

          const avariasStr = tNorm.damageCheck?.hasDamage
            ? `COM AVARIA: ${tNorm.damageCheck.description || 'Sem descrição'}`
            : 'Sem avarias (OK)';

          const comparecimentoStr =
            tNorm.patientAttendance && !tNorm.patientAttendance.attended
              ? `NÃO COMPARECEU: ${tNorm.patientAttendance.description || 'Ausente no ponto determinado'}`
              : 'Compareceu (Sim)';

          const servicosExtrasStr =
            tNorm.extraServices?.hasExtraService
              ? tNorm.extraServices.description || 'Serviço extra realizado'
              : 'Sem serviço extra';

          return [
            tNorm.departureDate,
            tNorm.driverName,
            `${tNorm.vehicleModel || ''} (${tNorm.vehiclePlate || ''})`.trim(),
            tNorm.departureTime || '',
            tNorm.initialKm !== null ? tNorm.initialKm : '',
            tNorm.initialFuel || '',
            paradasStr,
            comparecimentoStr,
            servicosExtrasStr,
            tNorm.returnTime || '',
            tNorm.finalKm !== null ? tNorm.finalKm : '',
            kmRodados,
            tNorm.finalFuel || '',
            avariasStr,
            tNorm.notes || '',
          ];
        }),
        theme: 'grid',
        headStyles: { fillColor: [2, 51, 102] },
        alternateRowStyles: { fillColor: [240, 245, 250] },
      });

      // Rodapé
      (doc as any).setTextFont('helvetica');
      (doc as any).setFontSize(10);
      (doc as any).text(`Fim do Relatório - Versão 10.0.1 (2026-10-27)`, 10, (doc as any).lastAutoTable.finalY + 10);

      const blob = doc.output('blob');
      resolve(blob);
    } catch (err) {
      reject(err);
    }
  });
}