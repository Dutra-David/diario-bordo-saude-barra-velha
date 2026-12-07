/**
 * Gerador de Relatório em Texto Formatado (Substitui PDF por completo)
 * Gera um relatório visualmente limpo, elegante e 100% compatível com mobile/Electron/Web.
 */

import { APP_VERSION, APP_VERSION_DATE } from '../types';

interface Trip {
  departureDate: string;
  departureTime?: string;
  driverName: string;
  vehicleModel: string;
  vehiclePlate: string;
  initialKm: number | null;
  finalKm: number | null;
  kmDriven?: number | null;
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

function formatKm(km: number | null | undefined | string): string {
  if (km === null || km === undefined || km === '' || isNaN(Number(km))) return '--';
  return Number(km).toLocaleString('pt-BR') + ' km';
}

export function generateTextBlob(
  trips: Trip[],
  monthLabel: string,
  includePatient: boolean
): Blob {
  const sortedTrips = [...trips].sort((a, b) => {
    if (a.departureDate !== b.departureDate) {
      return a.departureDate.localeCompare(b.departureDate);
    }
    return (a.departureTime || '').localeCompare(b.departureTime || '');
  });

  const totalKm = sortedTrips.reduce((acc, t) => {
    const km = t.kmDriven ?? (t.finalKm !== null && t.initialKm !== null ? Math.max(0, t.finalKm - t.initialKm) : 0);
    return acc + (Number(km) || 0);
  }, 0);

  let c = '';
  c += '========================================================\n';
  c += '          DIÁRIO DE BORDO - TRANSPORTE SANITÁRIO        \n';
  c += '          Prefeitura Municipal de Barra Velha - SC      \n';
  c += '========================================================\n\n';
  c += `📅 Referência / Período: ${monthLabel.toUpperCase()}\n`;
  c += `📋 Tipo de Relatório:   ${includePatient ? 'Completo (Com Dados de Pacientes)' : 'Resumido (Sem Dados de Pacientes)'}\n`;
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
      c += `   • Paciente:   ${tNorm.patient || 'Não informado'}\n`;
      c += `   • Finalidade: ${tNorm.purpose || 'Não informada'}\n`;
    }

    if (tNorm.notes) {
      c += `\n📝 Observações: ${tNorm.notes}\n`;
    }

    c += `\n--------------------------------------------------------\n\n`;
  });

  c += `========================================================\n`;
  c += `Relatório gerado digitalmente em ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR')}\n`;
  c += `Diário de Bordo - Transporte Sanitário • Barra Velha (SC)\n`;
  c += `========================================================\n`;

  return new Blob([c], { type: 'text/plain;charset=utf-8' });
}
