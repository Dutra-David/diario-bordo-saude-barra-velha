import * as XLSX from 'xlsx';
import type { Trip, OvertimeRecord } from '../types';
import { APP_VERSION, APP_VERSION_DATE } from '../types';

function formatKm(km: number | null | undefined | string): string {
  if (km === null || km === undefined || km === '' || isNaN(Number(km))) return '--';
  return Number(km).toLocaleString('pt-BR') + ' km';
}

/**
 * Converte data em string ('DD/MM/YYYY' ou 'YYYY-MM-DD') para timestamp milissegundos
 * Garantindo ordenação cronológica rigorosa do dia 01 até o último dia do mês.
 */
export function parseDateString(dateStr: string): number {
  if (!dateStr) return 0;
  let parts = dateStr.split('/');
  if (parts.length === 3) {
    const d = Number(parts[0]) || 1;
    const m = Number(parts[1]) || 1;
    const y = Number(parts[2]) || 2026;
    return new Date(y, m - 1, d).getTime();
  }
  parts = dateStr.split('-');
  if (parts.length === 3) {
    const y = Number(parts[0]) || 2026;
    const m = Number(parts[1]) || 1;
    const d = Number(parts[2]) || 1;
    return new Date(y, m - 1, d).getTime();
  }
  return 0;
}

function normalizeTrip(t: Trip) {
  return {
    departureDate: t.departureDate || '01/01/1900',
    departureTime: t.departureTime || '--:--',
    driverName: t.driverName || 'Motorista não informado',
    vehicleModel: t.vehicleModel || '---',
    vehiclePlate: t.vehiclePlate || '---',
    initialKm: t.initialKm ?? null,
    finalKm: t.finalKm ?? null,
    kmDriven: t.kmDriven ?? undefined,
    initialFuel: t.initialFuel || 'Não informado',
    finalFuel: t.finalFuel || 'Não informado',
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

export function generateExcelBlob(
  trips: Trip[],
  monthLabel: string,
  includePatient: boolean
): Blob {
  const sortedTrips = [...trips].sort((a, b) => {
    const timeA = parseDateString(a.departureDate);
    const timeB = parseDateString(b.departureDate);
    if (timeA !== timeB) {
      return timeA - timeB; // Do dia 01 ao último dia do mês
    }
    return (a.departureTime || '').localeCompare(b.departureTime || '');
  });

  const totalKm = sortedTrips.reduce((acc, t) => {
    const km = t.kmDriven ?? (t.finalKm !== null && t.initialKm !== null ? Math.max(0, t.finalKm - t.initialKm) : 0);
    return acc + (Number(km) || 0);
  }, 0);

  const headerRows = [
    ['PREFEITURA MUNICIPAL DE BARRA VELHA - SC'],
    ['SECRETARIA MUNICIPAL DE SAÚDE - TRANSPORTE SANITÁRIO'],
    [`DIÁRIO DE BORDO (${APP_VERSION}) - RELATÓRIO MENSAL: ${monthLabel.toUpperCase()}`],
    [`Total de Viagens: ${sortedTrips.length} | KM Total Rodado no Mês: ${totalKm} km | Versão: ${APP_VERSION} (${APP_VERSION_DATE})`],
    [],
  ];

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

  const dataRows = sortedTrips.map((t) => {
    const kmRodados =
      t.kmDriven !== undefined && t.kmDriven !== null
        ? t.kmDriven
        : t.finalKm !== null && t.initialKm !== null
        ? Math.max(0, t.finalKm - t.initialKm)
        : '';

    const paradasStr =
      t.stops && t.stops.length > 0
        ? t.stops.map((s, idx) => `${idx + 1}. ${s.cityName} (${s.institutionName})`).join('; ')
        : 'Sem paradas';

    const avariasStr = t.damageCheck?.hasDamage
      ? `COM AVARIA: ${t.damageCheck.description || 'Sem descrição'}`
      : 'Sem avarias (OK)';

    const comparecimentoStr =
      t.patientAttendance && !t.patientAttendance.attended
        ? `NÃO COMPARECEU: ${t.patientAttendance.description || 'Ausente'}`
        : 'Compareceu (Sim)';

    const servicosExtrasStr =
      t.extraServices?.hasExtraService
        ? t.extraServices.description || 'Serviço extra realizado'
        : 'Sem serviço extra';

    const row = [
      t.departureDate || '',
      t.driverName || '',
      `${t.vehicleModel || ''} (${t.vehiclePlate || ''})`.trim(),
      t.departureTime || '',
      t.initialKm !== null ? t.initialKm : '',
      t.initialFuel || '',
      paradasStr,
      comparecimentoStr,
      servicosExtrasStr,
      t.returnTime || '',
      t.finalKm !== null ? t.finalKm : '',
      kmRodados,
      t.finalFuel || '',
      avariasStr,
      t.notes || '',
    ];

    if (includePatient) {
      row.push(t.patient || '', t.purpose || '');
    }

    return row;
  });

  const fullData = [...headerRows, columns, ...dataRows];
  const ws = XLSX.utils.aoa_to_sheet(fullData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Diário de Bordo');

  const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  return new Blob([wbout], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

export async function generateTextBlob(
  trips: Trip[],
  monthLabel: string,
  includePatient: boolean
): Promise<Blob> {
  const sortedTrips = [...trips].sort((a, b) => {
    const timeA = parseDateString(a.departureDate);
    const timeB = parseDateString(b.departureDate);
    if (timeA !== timeB) {
      return timeA - timeB; // Do dia 01 ao último dia do mês
    }
    return (a.departureTime || '').localeCompare(b.departureTime || '');
  });

  const totalKm = sortedTrips.reduce((acc, t) => {
    const km = t.kmDriven ?? (t.finalKm !== null && t.initialKm !== null ? Math.max(0, t.finalKm - t.initialKm) : 0);
    return acc + (Number(km) || 0);
  }, 0);

  const now = new Date();
  const emissionDateStr = `${now.toLocaleDateString('pt-BR')} às ${now.toLocaleTimeString('pt-BR')}`;

  let c = '\uFEFF';
  c += '========================================================\n';
  c += '          DIÁRIO DE BORDO - TRANSPORTE SANITÁRIO        \n';
  c += '          Prefeitura Municipal de Barra Velha - SC      \n';
  c += '========================================================\n\n';
  c += `📅 Referência / Período: ${monthLabel.toUpperCase()}\n`;
  c += `📋 Tipo de Relatório:   ${includePatient ? 'Completo (Com Dados de Pacientes)' : 'Resumido (Sem Dados de Pacientes)'}\n`;
  c += `⏰ Emissão do Documento: ${emissionDateStr}\n`;
  c += `📱 Versão do App:       ${APP_VERSION} (${APP_VERSION_DATE})\n\n`;
  c += `--------------------------------------------------------\n`;
  c += `📊 RESUMO GERAL\n`;
  c += `--------------------------------------------------------\n`;
  c += ` • Total de Viagens Realizadas: ${sortedTrips.length}\n`;
  c += ` • KM Total Rodado no Período:  ${totalKm.toLocaleString('pt-BR')} km\n\n`;
  c += `========================================================\n`;
  c += `                 DETALHES DAS VIAGENS                   \n`;
  c += `========================================================\n\n`;

  if (sortedTrips.length === 0) {
    c += 'Nenhuma viagem registrada neste período.\n\n';
  }

  sortedTrips.forEach((t, idx) => {
    const tNorm = normalizeTrip(t);
    const kmRodados =
      tNorm.kmDriven !== undefined && tNorm.kmDriven !== null
        ? tNorm.kmDriven
        : tNorm.finalKm !== null && tNorm.initialKm !== null
        ? Math.max(0, tNorm.finalKm - tNorm.initialKm)
        : 0;

    c += `[ VIAGEM Nº ${idx + 1} ] • Data: ${tNorm.departureDate}\n`;
    c += `--------------------------------------------------------\n`;
    c += `👤 Motorista:      ${tNorm.driverName}\n`;
    c += `🚐 Veículo:        ${tNorm.vehicleModel} (Placa: ${tNorm.vehiclePlate})\n`;
    c += `⏰ Horários:       Saída às ${tNorm.departureTime}  ➔  Retorno às ${tNorm.returnTime}\n`;
    c += `⛽ Combustível:    Inicial [${tNorm.initialFuel}] ➔ Final [${tNorm.finalFuel}]\n`;
    c += `🛣️ Odômetro:       ${tNorm.initialKm !== null ? tNorm.initialKm + ' km' : '--'} ➔ ${tNorm.finalKm !== null ? tNorm.finalKm + ' km' : '--'}  (Rodados: ${formatKm(kmRodados)})\n`;

    c += `\n📍 Itinerário e Paradas:\n`;
    if (tNorm.stops && tNorm.stops.length > 0) {
      tNorm.stops.forEach((s: any, sIdx: number) => {
        c += `   ${sIdx + 1}. Cidade: ${s.cityName} | Local: ${s.institutionName}\n`;
      });
    } else {
      c += `   (Sem paradas intermediárias registradas)\n`;
    }

    c += `\n🩺 Atendimento e Vistoria:\n`;
    const attended = tNorm.patientAttendance?.attended !== false;
    c += `   • Comparecimento no Ponto: ${attended ? 'Compareceu (Sim)' : 'NÃO COMPARECEU — Motivo: ' + (tNorm.patientAttendance?.description || 'Ausente')}\n`;

    const hasExtra = tNorm.extraServices?.hasExtraService;
    c += `   • Serviços Extras:         ${hasExtra ? (tNorm.extraServices?.description || 'Realizado') : 'Nenhum'}\n`;

    const hasDamage = tNorm.damageCheck?.hasDamage;
    c += `   • Vistoria de Avarias:     ${hasDamage ? 'COM AVARIA — Descrição: ' + (tNorm.damageCheck?.description || 'Sem descrição') : 'Sem avarias (OK)'}\n`;

    if (includePatient && (tNorm.patient || tNorm.purpose)) {
      c += `\n🔐 Dados do Paciente (LGPD):\n`;
      c += `   • Paciente:   ${tNorm.patient || 'Not informed'}\n`;
      c += `   • Finalidade: ${tNorm.purpose || 'Não informada'}\n`;
    }

    if (tNorm.notes) {
      c += `\n📝 Observações: ${tNorm.notes}\n`;
    }

    if (t.driverSignatureDataUrl) {
      c += `\n✍️ Assinatura do Condutor: VALIDADA DIGITALMENTE (Perfil do Motorista)\n`;
    }

    c += `\n--------------------------------------------------------\n\n`;
  });

  c += `========================================================\n`;
  c += `Relatório gerado digitalmente em ${emissionDateStr}\n`;
  c += `Diário de Bordo - Transporte Sanitário • Barra Velha (SC)\n`;
  c += `========================================================\n`;

  return new Blob([c], { type: 'text/plain;charset=utf-8' });
}

export async function generatePdfBlob(
  trips: Trip[],
  monthLabel: string,
  includePatient: boolean
): Promise<Blob> {
  return generateTextBlob(trips, monthLabel, includePatient);
}

export async function generateOvertimePdfBlob(
  records: OvertimeRecord[],
  periodLabel: string
): Promise<Blob> {
  const now = new Date();
  const emissionDateStr = `${now.toLocaleDateString('pt-BR')} às ${now.toLocaleTimeString('pt-BR')}`;

  const sortedRecords = [...records].sort((a, b) => parseDateString(a.date) - parseDateString(b.date));

  let c = '\uFEFF';
  c += '========================================================\n';
  c += '          CONTROLE DE HORAS EXTRAS / BANCO DE HORAS     \n';
  c += '          Prefeitura Municipal de Barra Velha - SC      \n';
  c += '========================================================\n\n';
  c += `📅 Período:              ${periodLabel.toUpperCase()}\n`;
  c += `📋 Total de Registros:    ${sortedRecords.length}\n`;
  c += `⏰ Emissão do Documento:  ${emissionDateStr}\n\n`;
  c += `--------------------------------------------------------\n\n`;

  sortedRecords.forEach((r, idx) => {
    c += `[ REGISTRO Nº ${idx + 1} ] • Data: ${r.date} • Tipo: ${r.type === 'work' ? 'Trabalho / Viagem' : 'Folga'}\n`;
    c += `--------------------------------------------------------\n`;
    if (r.type === 'work') {
      c += `🚐 Destino/Serviço: ${r.destination || '---'}\n`;
      c += `🚐 Veículo:        ${r.vehicleModel || '---'} (${r.vehiclePlate || '---'})\n`;
      c += `⏰ Horários:       Início ${r.startTime || '--:--'} ➔ Fim ${r.endTime || '--:--'} (Total: ${r.totalHoursWorked || '---'})\n`;
      c += `➕ Horas Extras:   ${r.overtimeHours || 0}h | Banco: ${r.bankHours || 0}h | Noturnas: ${r.nightHours || 0}h\n`;
    } else {
      c += `🏖️ Folga / Retirada: ${r.hoursDebited || 0}h\n`;
      c += `💬 Motivo:         ${r.reason || '---'}\n`;
    }
    if (r.notes) {
      c += `📝 Observações:    ${r.notes}\n`;
    }
    c += `\n--------------------------------------------------------\n\n`;
  });

  return new Blob([c], { type: 'text/plain;charset=utf-8' });
}
