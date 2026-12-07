import React, { useState, useMemo } from 'react';
import {
  FileSpreadsheet,
  FileText,
  Download,
  Share2,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Info,
  Car,
  ChevronDown,
  Loader2,
  PackageCheck,
  UserX,
  FileImage,
  ExternalLink,
  MessageCircle,
  HardDrive,
  Mail,
  Settings,
  Eye,
} from 'lucide-react';
import type { Trip, AppSettings } from '../types';
import { APP_VERSION, APP_VERSION_DATE } from '../types';
import { generatePdfBlob } from '../services/exportService';
import { generateTextBlob } from '../services/exportService';
import {
  downloadBlob,
  openWhatsAppDirect,
  openGoogleDriveDirect,
  openPdfBlobInNewTabOrApp,
} from '../utils/fileHandler';
import { ExportChoiceModal } from './ExportChoiceModal';
import { PdfViewerModal } from './PdfViewerModal';
import { PhotoGalleryWithViewer } from './PhotoViewerModal';

interface MonthlyReportProps {
  trips: Trip[];
  settings: AppSettings;
  onUpdateSettings: (newSettings: AppSettings) => Promise<void>;
}

/**
 * Extrai MM/AAAA de formatos de datas variados (DD/MM/YYYY, DD/MM/YY, YYYY-MM-DD, etc.)
 */
function extractMonthYear(dateStr: string): string | null {
  if (!dateStr) return null;
  const clean = dateStr.trim();
  if (clean.includes('/')) {
    const parts = clean.split('/');
    if (parts.length >= 2) {
      const month = parts[1].padStart(2, '0');
      let year = parts[2] ? parts[2].trim() : String(new Date().getFullYear());
      if (year.length === 2) year = `20${year}`;
      return `${month}/${year}`;
    }
  }
  if (clean.includes('-')) {
    const parts = clean.split('-');
    if (parts.length === 3) {
      if (parts[0].length === 4) {
        return `${parts[1].padStart(2, '0')}/${parts[0]}`;
      } else {
        let year = parts[2].trim();
        if (year.length === 2) year = `20${year}`;
        return `${parts[1].padStart(2, '0')}/${year}`;
      }
    }
  }
  return null;
}

export const MonthlyReport: React.FC<MonthlyReportProps> = ({
  trips,
  settings,
  onUpdateSettings,
}) => {
  const now = new Date();
  const currentMonthYearStr = `${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;

  // Lista de meses disponíveis extraídos de todas as viagens cadastradas
  const availableMonths = useMemo(() => {
    const monthSet = new Set<string>();
    monthSet.add(currentMonthYearStr);

    trips.forEach((t) => {
      const my = extractMonthYear(t.departureDate);
      if (my) {
        monthSet.add(my);
      }
    });

    const sorted = Array.from(monthSet).sort((a, b) => {
      const [mA, yA] = a.split('/').map(Number);
      const [mB, yB] = b.split('/').map(Number);
      if (yA !== yB) return yB - yA;
      return mB - mA;
    });

    return ['TODAS', ...sorted];
  }, [trips, currentMonthYearStr]);

  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    if (trips.length > 0 && trips[0].departureDate) {
      const my = extractMonthYear(trips[0].departureDate);
      if (my) return my;
    }
    return currentMonthYearStr;
  });

  const [includePatient, setIncludePatient] = useState<boolean>(settings.includePatientInReport);
  const [isExporting, setIsExporting] = useState<'excel' | 'pdf' | 'text' | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  // Estado do Visualizador Direto de PDF na Tela
  const [pdfViewerPayload, setPdfViewerPayload] = useState<{
    blob: Blob;
    filename: string;
    subtitle: string;
  } | null>(null);

  // Estado do Payload do Modal de Exportação (para outros formatos se necessário)
  const [exportPayload, setExportPayload] = useState<{
    blob: Blob;
    type: 'excel' | 'pdf' | 'text';
    filename: string;
    summaryText: string;
  } | null>(null);

  // Filtra as viagens pelo mês selecionado ou todas
  const monthlyTrips = useMemo(() => {
    if (selectedMonth === 'TODAS') {
      return trips;
    }
    return trips.filter((t) => {
      const my = extractMonthYear(t.departureDate);
      return my === selectedMonth;
    });
  }, [trips, selectedMonth]);

  // Totais do período
  const totalKm = useMemo(() => {
    return monthlyTrips.reduce((acc, t) => {
      const km =
        t.kmDriven ??
        (t.finalKm !== null && t.initialKm !== null ? Math.max(0, t.finalKm - t.initialKm) : 0);
      return acc + (Number(km) || 0);
    }, 0);
  }, [monthlyTrips]);

  const totalDamages = useMemo(() => {
    return monthlyTrips.filter((t) => t.damageCheck?.hasDamage).length;
  }, [monthlyTrips]);

  const totalMissedPatients = useMemo(() => {
    return monthlyTrips.filter((t) => t.patientAttendance && !t.patientAttendance.attended).length;
  }, [monthlyTrips]);

  const handleToggleIncludePatient = async (checked: boolean) => {
    setIncludePatient(checked);
    await onUpdateSettings({
      ...settings,
      includePatientInReport: checked,
    });
  };

  const formatMonthName = (myStr: string) => {
    if (myStr === 'TODAS') return 'Todas as Viagens Cadastradas';
    const [m, y] = myStr.split('/');
    const monthNames = [
      'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
      'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
    ];
    const monthIdx = Number(m) - 1;
    if (monthIdx >= 0 && monthIdx < 12) {
      return `${monthNames[monthIdx]} de ${y}`;
    }
    return myStr;
  };

  const monthLabel = formatMonthName(selectedMonth);
  const excelFilename = `Diario_Bordo_Barra_Velha_${selectedMonth.replace('/', '_')}.xlsx`;
  const pdfFilename = `Diario_Bordo_Barra_Velha_${selectedMonth.replace('/', '_')}.pdf`;
  const textFilename = `Diario_Bordo_Barra_Velha_${selectedMonth.replace('/', '_')}.txt`;

  // GERAÇÃO DO RELATÓRIO OFICIAL EM PDF (COM FOTOS E VISTORIAS)
  const handleStartExportPdf = async () => {
    let tripsToUse = monthlyTrips;
    let labelToUse = monthLabel;
    let filenameToUse = pdfFilename;

    if (monthlyTrips.length === 0 && trips.length > 0 && selectedMonth !== 'TODAS') {
      const confirmAll = confirm(
        `O mês de ${monthLabel} está sem viagens cadastradas.\n\nDeseja gerar o relatório com TODAS as ${trips.length} viagens cadastradas no seu aparelho?`
      );
      if (confirmAll) {
        setSelectedMonth('TODAS');
        tripsToUse = trips;
        labelToUse = 'Todas as Viagens Cadastradas';
        filenameToUse = 'Diario_Bordo_Barra_Velha_TODAS_VIAGENS.pdf';
      }
    }

    setIsExporting('pdf');
    setExportNotice(null);

    try {
      const blob = await generatePdfBlob(tripsToUse, labelToUse, includePatient);

      // Abre visualizador e opções de compartilhamento (Drive, WhatsApp, Download)
      setPdfViewerPayload({
        blob,
        filename: filenameToUse,
        subtitle: `Referência: ${labelToUse}`,
      });

      setExportNotice(
        `PDF gerado com sucesso! Escolha abaixo como deseja salvar ou compartilhar.`
      );
    } catch (err) {
      console.error('Erro na exportação do PDF:', err);
      alert(
        `Erro ao gerar relatório em PDF: ` +
          (err instanceof Error ? err.message : 'Erro inesperado')
      );
    } finally {
      setIsExporting(null);
    }
  };

  const handleStartExportText = async () => {
    let tripsToUse = monthlyTrips;
    let labelToUse = monthLabel;
    let filenameToUse = textFilename;

    if (monthlyTrips.length === 0 && trips.length > 0 && selectedMonth !== 'TODAS') {
      const confirmAll = confirm(
        `O mês de ${monthLabel} está sem viagens cadastradas.\n\nDeseja gerar o relatório com TODAS as ${trips.length} viagens cadastradas no seu aparelho?`
      );
      if (confirmAll) {
        setSelectedMonth('TODAS');
        tripsToUse = trips;
        labelToUse = 'Todas as Viagens Cadastradas';
        filenameToUse = 'Diario_Bordo_Barra_Velha_TODAS_VIAGENS.txt';
      } else {
        // Usuário cancelou — aborta exportação
        return;
      }
    }

    // Validação: sem viagens, não gera relatório vazio
    if (tripsToUse.length === 0) {
      alert('Nenhuma viagem no período selecionado para gerar relatório.');
      return;
    }

    setIsExporting('text');
    setExportNotice(null);

    try {
      const blob = await generateTextBlob(tripsToUse, labelToUse, includePatient);

      // LOG CRÍTICO: valida se blob tem conteúdo real
      console.log('[TEXT_EXPORT] blob.size:', blob.size, 'type:', blob.type, 'trips:', tripsToUse.length, 'label:', labelToUse);

      if (blob.size === 0) {
        alert('Falha ao gerar relatório: blob vazio. Verifique console (F12) para detalhes.');
        return;
      }

      // Abre visualizador e opções de compartilhamento
      setExportPayload({
        blob,
        type: 'text',
        filename: filenameToUse,
        summaryText: `Relatório textual gerado para ${labelToUse} - formato texto simples (mais compatível com mobile)`,
      });

      setExportNotice(
        `Texto gerado com sucesso! Escolha abaixo como deseja salvar ou compartilhar.`
      );
    } catch (err) {
      console.error('Erro na exportação do texto:', err);
      alert(
        `Erro ao gerar relatório em texto: ` +
          (err instanceof Error ? err.message : 'Erro inesperado')
      );
    } finally {
      setIsExporting(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 pb-28 pt-2">
      <div className="max-w-md mx-auto px-3 space-y-4">
        {/* Cabeçalho do Relatório com Versão 3 e Data */}
        <div className="bg-white p-4 rounded-2xl shadow-xs border border-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs uppercase font-extrabold text-blue-900 tracking-wider">
                Fechamento Mensal
              </span>
              <div className="flex items-center gap-1">
                <span className="bg-amber-400 text-blue-950 font-black text-[10px] px-2 py-0.5 rounded-md shadow-xs">
                  Versão 6
                </span>
                <span className="text-[10px] text-slate-500 font-medium">
                  {APP_VERSION_DATE}
                </span>
              </div>
            </div>
            <span className="text-xs bg-blue-50 text-blue-800 font-bold px-2 py-0.5 rounded-full border border-blue-200">
              Prancheta Oficial
            </span>
          </div>

          {/* Seletor de Mês */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
              Período de Referência
            </label>
            <div className="relative">
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-full h-12 px-3 text-base font-bold bg-slate-50 border-2 border-slate-300 rounded-xl text-slate-900 focus:border-blue-800 focus:outline-hidden appearance-none pr-10"
              >
                {availableMonths.map((m) => (
                  <option key={m} value={m}>
                    {m === 'TODAS' ? '📋 Todas as Viagens Cadastradas' : `${formatMonthName(m)} (${m})`}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-5 h-5 text-slate-500 absolute right-3 top-3.5 pointer-events-none" />
            </div>
          </div>

          {/* Cards de Métricas */}
          <div className="grid grid-cols-4 gap-1.5 pt-1">
            <div className="bg-blue-50/70 p-2 rounded-xl border border-blue-200 text-center">
              <span className="block text-[9px] font-bold text-blue-800 uppercase">Viagens</span>
              <span className="text-lg font-black text-blue-950">{monthlyTrips.length}</span>
            </div>

            <div className="bg-emerald-50/70 p-2 rounded-xl border border-emerald-200 text-center">
              <span className="block text-[9px] font-bold text-emerald-800 uppercase">KM Total</span>
              <span className="text-lg font-black text-emerald-950">{totalKm}</span>
            </div>

            <div className="bg-amber-50/70 p-2 rounded-xl border border-amber-200 text-center">
              <span className="block text-[9px] font-bold text-amber-800 uppercase">Avarias</span>
              <span className="text-lg font-black text-amber-950">{totalDamages}</span>
            </div>

            <div className="bg-red-50/70 p-2 rounded-xl border border-red-200 text-center">
              <span className="block text-[9px] font-bold text-red-800 uppercase">Ausentes</span>
              <span className="text-lg font-black text-red-950">{totalMissedPatients}</span>
            </div>
          </div>

          {/* Opção LGPD */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
            <div className="flex-1">
              <span className="text-xs font-bold text-slate-800 block">
                Incluir paciente no relatório
              </span>
              <span className="text-[11px] text-slate-500 block leading-tight">
                Por padrão fica desligado para cumprimento da LGPD.
              </span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={includePatient}
                onChange={(e) => handleToggleIncludePatient(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-900"></div>
            </label>
          </div>
        </div>

        {/* Notificação de Status */}
        {exportNotice && (
          <div className="p-3.5 bg-emerald-600 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>{exportNotice}</span>
          </div>
        )}

        {/* CARD INFORMATIVO DE DESTINOS: WHATSAPP E GOOGLE DRIVE */}
        {/* CARD INFORMATIVO DE DESTINOS: GOOGLE DRIVE, E-MAIL E WHATSAPP */}
        <div className="p-3.5 bg-gradient-to-r from-blue-900 to-indigo-900 text-white rounded-2xl shadow-xs border border-blue-800 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wide flex items-center gap-1.5 text-amber-300">
              <Share2 className="w-4 h-4 text-amber-400" />
              <span>Destinos Configurados para o Relatório</span>
            </span>
            <span className="text-[10px] bg-blue-950 px-2 py-0.5 rounded-full font-bold text-amber-300">
              Versão 6
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1.5 text-[11px]">
            <div className="bg-blue-950/70 p-2 rounded-xl border border-blue-800/80">
              <span className="text-[10px] text-amber-300 font-bold block flex items-center gap-1">
                <HardDrive className="w-3 h-3 text-amber-400" /> Google Drive:
              </span>
              <span className="font-semibold block truncate mt-0.5">
                {settings.googleDriveFolderUrl ? 'Pasta configurada' : 'Definir nos Ajustes'}
              </span>
            </div>

            <div className="bg-blue-950/70 p-2 rounded-xl border border-blue-800/80">
              <span className="text-[10px] text-indigo-300 font-bold block flex items-center gap-1">
                <Mail className="w-3 h-3 text-indigo-400" /> E-mail:
              </span>
              <span className="font-semibold block truncate mt-0.5">
                {settings.destinationEmail ? settings.destinationEmail : 'Definir nos Ajustes'}
              </span>
            </div>

            <div className="bg-blue-950/70 p-2 rounded-xl border border-blue-800/80">
              <span className="text-[10px] text-emerald-300 font-bold block flex items-center gap-1">
                <MessageCircle className="w-3 h-3 text-emerald-400" /> WhatsApp:
              </span>
              <span className="font-semibold block truncate mt-0.5">
                {settings.whatsappNumber ? settings.whatsappNumber : 'Definir nos Ajustes'}
              </span>
            </div>
          </div>
        </div>

        {/* BOTÃO PRINCIPAL DE EXPORTAÇÃO EXCLUSIVO EM PDF */}
        <div className="bg-white p-4 rounded-2xl shadow-xs border border-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-extrabold text-slate-700 tracking-wider">
              Gerar Relatório Oficial Mensal
            </span>
            <span className="text-[10px] text-emerald-800 font-bold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              Abre Imediatamente na Tela
            </span>
          </div>

          <div className="p-3.5 rounded-xl border-2 border-emerald-300 bg-emerald-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-bold shadow-sm shrink-0">
                <FileText className="w-6 h-6 text-amber-300" />
              </div>
              <div>
                <span className="font-extrabold text-emerald-950 text-base block leading-tight">
                  Relatório Oficial em Texto (Compatível com Mobile)
                </span>
                <span className="text-xs text-emerald-800 mt-0.5 block leading-tight">
                  Gera o documento em formato texto simples para visualização e compartilhamento em qualquer dispositivo.
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={isExporting !== null}
              onClick={handleStartExportText}
              className="h-12 px-5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white rounded-xl font-black text-sm flex items-center justify-center gap-2 shadow-md disabled:opacity-50 transition shrink-0"
            >
              {isExporting === 'text' ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Eye className="w-5 h-5 text-amber-300" />
              )}
              <span>{isExporting === 'text' ? 'Gerando e Abrindo...' : 'Gerar e Abrir Texto na Tela'}</span>
            </button>
          </div>
        </div>

        {/* PRÉVIA VISUAL DO DIÁRIO DE BORDO */}
        <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <div>
              <h3 className="font-black text-blue-950 text-sm uppercase">
                Prévia da Prancheta Mensal
              </h3>
              <p className="text-[11px] text-slate-500">
                {monthlyTrips.length} viagens encontradas no período ({monthLabel})
              </p>
            </div>
          </div>

          {monthlyTrips.length === 0 ? (
            <div className="p-6 text-center text-slate-500 space-y-2">
              <Calendar className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-xs font-semibold">Nenhuma viagem registrada em {monthLabel}.</p>
              {trips.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedMonth('TODAS')}
                  className="px-3 py-1.5 bg-blue-100 text-blue-900 font-bold rounded-lg text-xs hover:bg-blue-200 transition"
                >
                  Ver Todas as {trips.length} Viagens Cadastradas
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {monthlyTrips.map((trip, idx) => {
                const kmRodados =
                  trip.kmDriven ??
                  (trip.finalKm !== null && trip.initialKm !== null
                    ? Math.max(0, trip.finalKm - trip.initialKm)
                    : '-');

                const isMissedPatient = trip.patientAttendance && !trip.patientAttendance.attended;
                const hasExtras = trip.extraServices?.hasExtraService;

                return (
                  <div
                    key={trip.id}
                    className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between border-b border-slate-200 pb-1.5 font-bold">
                      <span className="text-blue-900">
                        #{idx + 1} — {trip.departureDate}
                      </span>
                      <span className="text-slate-700 font-mono">
                        {trip.departureTime || '--:--'} às {trip.returnTime || '--:--'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-slate-700">
                      <div>
                        <span className="text-[10px] text-slate-500 font-semibold block uppercase">Motorista</span>
                        <span className="font-semibold">{trip.driverName}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 font-semibold block uppercase">Veículo</span>
                        <span className="font-mono font-bold">{trip.vehiclePlate}</span>
                      </div>
                    </div>

                    {/* Paradas */}
                    <div className="bg-white p-2 rounded-lg border border-slate-200">
                      <span className="text-[10px] text-slate-500 font-bold block uppercase mb-0.5">
                        Paradas / Destinos:
                      </span>
                      {trip.stops?.length ? (
                        <div className="space-y-0.5 pl-1">
                          {trip.stops.map((s, sIdx) => (
                            <div key={sIdx} className="text-slate-800">
                              <span className="font-bold">{s.cityName}:</span> {s.institutionName}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">Sem paradas registradas</span>
                      )}
                    </div>

                    {/* Comparecimento e Serviços Extras */}
                    {(isMissedPatient || hasExtras) && (
                      <div className="space-y-1.5">
                        {isMissedPatient && (
                          <div className="p-2 bg-red-50 rounded-lg border border-red-300 space-y-1">
                            <div className="flex items-center gap-1.5 text-red-900 font-bold text-[11px]">
                              <UserX className="w-3.5 h-3.5 text-red-700" />
                              <span>Paciente não compareceu no ponto:</span>
                            </div>
                            <p className="text-slate-700 pl-4 text-[11px]">
                              {trip.patientAttendance?.description || 'Ausente no ponto determinado'}
                            </p>
                            {trip.patientAttendance?.photos && trip.patientAttendance.photos.length > 0 && (
                              <PhotoGalleryWithViewer
                                photos={trip.patientAttendance.photos}
                                title="Comprovantes do Ponto"
                                canRemove={false}
                              />
                            )}
                          </div>
                        )}

                        {hasExtras && (
                          <div className="p-2 bg-blue-50 rounded-lg border border-blue-200">
                            <div className="flex items-center gap-1.5 text-blue-900 font-bold text-[11px]">
                              <PackageCheck className="w-3.5 h-3.5 text-blue-700" />
                              <span>Serviço Extra Realizado:</span>
                            </div>
                            <p className="text-slate-700 pl-4 text-[11px]">
                              {trip.extraServices?.description}
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    {/* KMs e Tanque */}
                    <div className="grid grid-cols-3 gap-1 bg-white p-1.5 rounded-lg border border-slate-200 text-center font-mono">
                      <div>
                        <span className="text-[9px] text-slate-500 font-semibold block">KM INIC</span>
                        <span>{trip.initialKm ?? '-'}</span>
                      </div>
                      <div>
                        <span className="text-[9px] text-slate-500 font-semibold block">KM FIN</span>
                        <span>{trip.finalKm ?? '-'}</span>
                      </div>
                      <div>
                        <span className="text-[9px] text-slate-500 font-semibold block">RODADOS</span>
                        <span className="font-extrabold text-blue-900">{kmRodados} km</span>
                      </div>
                    </div>

                    {/* Vistoria de avarias e fotos */}
                    {trip.damageCheck?.hasDamage && (
                      <div className="p-2 bg-amber-50 rounded-lg border border-amber-300 space-y-1.5">
                        <div className="flex items-center gap-1.5 text-amber-900 font-bold text-[11px]">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-700" />
                          <span>Avaria registrada:</span>
                          <span className="font-normal">{trip.damageCheck.description || 'Sim'}</span>
                        </div>

                        {trip.damageCheck.photos && trip.damageCheck.photos.length > 0 && (
                          <PhotoGalleryWithViewer
                            photos={trip.damageCheck.photos}
                            title="Fotos de Vistoria"
                            canRemove={false}
                          />
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Visualizador Direto de PDF na Tela do Celular */}
      {pdfViewerPayload && (
        <PdfViewerModal
          isOpen={true}
          blob={pdfViewerPayload.blob}
          filename={pdfViewerPayload.filename}
          title="Relatório Oficial do Diário de Bordo"
          subtitle={pdfViewerPayload.subtitle}
          googleDriveFolderUrl={settings.googleDriveFolderUrl}
          destinationEmail={settings.destinationEmail}
          whatsappNumber={settings.whatsappNumber}
          onClose={() => setPdfViewerPayload(null)}
        />
      )}

      {/* Modal Interativo de Envio para WhatsApp / Google Drive / Download */}
      {exportPayload && (
        <ExportChoiceModal
          isOpen={true}
          blob={exportPayload.blob}
          type={exportPayload.type}
          title={
            exportPayload.type === 'excel'
              ? 'Planilha Excel Gerada com Sucesso'
              : exportPayload.type === 'text'
              ? 'Documento de Texto Gerado com Sucesso'
              : 'Documento PDF Oficial Gerado com Sucesso'
          }
          subtitle={`Referência: ${monthLabel}`}
          filename={exportPayload.filename}
          settings={settings}
          summaryText={exportPayload.summaryText}
          onUpdateSettings={onUpdateSettings}
          onClose={() => setExportPayload(null)}
        />
      )}
    </div>
  );
};
