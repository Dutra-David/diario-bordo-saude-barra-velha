import React, { useState, useMemo, useEffect } from 'react';
import {
  Clock,
  Plus,
  Minus,
  Car,
  Calendar,
  FileText,
  AlertCircle,
  CheckCircle2,
  Trash2,
  Edit2,
  Eye,
  Loader2,
  ChevronRight,
  TrendingUp,
  Moon,
  Coins,
  ShieldCheck,
  MapPin,
  Gauge,
  X,
  RotateCcw,
} from 'lucide-react';
import type { Vehicle, City, OvertimeRecord, OvertimeRecordType, AppSettings } from '../types';
import { APP_VERSION, APP_VERSION_DATE } from '../types';
import {
  getOvertimeRecords,
  saveOvertimeRecord,
  deleteOvertimeRecord,
} from '../services/db';
import { generateOvertimePdfBlob } from '../services/exportService';
import { openPdfBlobInNewTabOrApp } from '../utils/fileHandler';
import { PdfViewerModal } from './PdfViewerModal';

interface OvertimeControlProps {
  vehicles: Vehicle[];
  cities?: City[];
  settings: AppSettings;
  onRefreshData?: () => Promise<void>;
}

/**
 * Calcula a duração entre hora de entrada e saída (HH:mm)
 */
function calculateDurationStr(start: string, end: string): string {
  if (!start || !end) return '';
  const [sH, sM] = start.split(':').map(Number);
  const [eH, eM] = end.split(':').map(Number);
  if (isNaN(sH) || isNaN(sM) || isNaN(eH) || isNaN(eM)) return '';

  let diffMinutes = eH * 60 + eM - (sH * 60 + sM);
  if (diffMinutes < 0) {
    // Virou a meia-noite (plantão noturno)
    diffMinutes += 24 * 60;
  }

  const h = Math.floor(diffMinutes / 60);
  const m = diffMinutes % 60;
  return `${h}h${m > 0 ? ` ${m}m` : ''}`;
}

/**
 * Formata data ISO (YYYY-MM-DD) para formato legível brasileiro
 */
function formatDateBr(dateStr: string): string {
  if (!dateStr) return '';
  const clean = dateStr.trim();
  if (clean.includes('/')) return clean;
  const parts = clean.split('-');
  if (parts.length === 3) {
    const [y, m, d] = parts;
    return `${d}/${m}/${y}`;
  }
  return dateStr;
}

/**
 * Retorna o dia da semana a partir de YYYY-MM-DD
 */
function getWeekdayName(dateStr: string): string {
  if (!dateStr) return '';
  try {
    const [y, m, d] = dateStr.includes('/') ? dateStr.split('/').reverse() : dateStr.split('-');
    const date = new Date(Number(y), Number(m) - 1, Number(d));
    const weekdays = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
    return weekdays[date.getDay()] || '';
  } catch {
    return '';
  }
}

/**
 * Obtém data atual no formato YYYY-MM-DD
 */
function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const OvertimeControl: React.FC<OvertimeControlProps> = ({
  vehicles,
  cities = [],
  settings,
}) => {
  const [records, setRecords] = useState<OvertimeRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState<string>('TODOS');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Modais de Cadastro
  const [isWorkModalOpen, setIsWorkModalOpen] = useState(false);
  const [isTimeOffModalOpen, setIsTimeOffModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<OvertimeRecord | null>(null);

  // Visualizador de PDF
  const [pdfPayload, setPdfPayload] = useState<{
    blob: Blob;
    filename: string;
    subtitle: string;
  } | null>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  // Estados do Formulário de Trabalho / Horas Extras
  const [formDate, setFormDate] = useState(getTodayIso());
  const [formDestination, setFormDestination] = useState('');
  const [formVehicleId, setFormVehicleId] = useState('');
  const [formInitialKm, setFormInitialKm] = useState('');
  const [formFinalKm, setFormFinalKm] = useState('');
  const [formStartTime, setFormStartTime] = useState('07:00');
  const [formEndTime, setFormEndTime] = useState('19:00');
  const [formNightHours, setFormNightHours] = useState('0');
  const [formOvertimeHours, setFormOvertimeHours] = useState('0');
  const [formBankHours, setFormBankHours] = useState('0');
  const [formNotes, setFormNotes] = useState('');

  // Estados do Formulário de Folga (Retirada do Banco)
  const [timeOffDate, setTimeOffDate] = useState(getTodayIso());
  const [timeOffHours, setTimeOffHours] = useState('8');
  const [timeOffReason, setTimeOffReason] = useState('Folga compensatória do banco de horas');
  const [timeOffNotes, setTimeOffNotes] = useState('');

  // Carrega os registros
  const loadRecords = async () => {
    try {
      setIsLoading(true);
      const data = await getOvertimeRecords();
      setRecords(data);
    } catch (err) {
      console.error('Erro ao carregar registros de horas extras:', err);
      setNotice({ type: 'error', message: 'Erro ao carregar registros de horas.' });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadRecords();
  }, []);

  // Meses disponíveis para filtro
  const availableMonths = useMemo(() => {
    const monthsSet = new Set<string>();
    records.forEach((r) => {
      if (r.date) {
        const clean = r.date.trim();
        if (clean.includes('-')) {
          const [y, m] = clean.split('-');
          monthsSet.add(`${m}/${y}`);
        } else if (clean.includes('/')) {
          const parts = clean.split('/');
          if (parts.length === 3) {
            monthsSet.add(`${parts[1]}/${parts[2]}`);
          }
        }
      }
    });

    // Garante o mês atual
    const now = new Date();
    const currentMonth = `${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
    monthsSet.add(currentMonth);

    return Array.from(monthsSet).sort((a, b) => {
      const [mA, yA] = a.split('/').map(Number);
      const [mB, yB] = b.split('/').map(Number);
      return yB !== yA ? yB - yA : mB - mA;
    });
  }, [records]);

  // Registros filtrados pelo período selecionado
  const filteredRecords = useMemo(() => {
    if (selectedMonth === 'TODOS') return records;
    return records.filter((r) => {
      if (!r.date) return false;
      const clean = r.date.trim();
      if (clean.includes('-')) {
        const [y, m] = clean.split('-');
        return `${m}/${y}` === selectedMonth;
      } else if (clean.includes('/')) {
        const parts = clean.split('/');
        return `${parts[1]}/${parts[2]}` === selectedMonth;
      }
      return false;
    });
  }, [records, selectedMonth]);

  // Totais Gerais (do histórico todo para cálculo do saldo real acumulado do Banco de Horas)
  const totalAllBankCredits = useMemo(() => {
    return records
      .filter((r) => r.type === 'work')
      .reduce((acc, r) => acc + (Number(r.bankHours) || 0), 0);
  }, [records]);

  const totalAllBankDebits = useMemo(() => {
    return records
      .filter((r) => r.type === 'time_off')
      .reduce((acc, r) => acc + (Number(r.hoursDebited) || 0), 0);
  }, [records]);

  const currentBankBalance = totalAllBankCredits - totalAllBankDebits;

  // Totais do Período Selecionado
  const periodOvertimeHours = useMemo(() => {
    return filteredRecords
      .filter((r) => r.type === 'work')
      .reduce((acc, r) => acc + (Number(r.overtimeHours) || 0), 0);
  }, [filteredRecords]);

  const periodNightHours = useMemo(() => {
    return filteredRecords
      .filter((r) => r.type === 'work')
      .reduce((acc, r) => acc + (Number(r.nightHours) || 0), 0);
  }, [filteredRecords]);

  const periodBankCredits = useMemo(() => {
    return filteredRecords
      .filter((r) => r.type === 'work')
      .reduce((acc, r) => acc + (Number(r.bankHours) || 0), 0);
  }, [filteredRecords]);

  const periodBankDebits = useMemo(() => {
    return filteredRecords
      .filter((r) => r.type === 'time_off')
      .reduce((acc, r) => acc + (Number(r.hoursDebited) || 0), 0);
  }, [filteredRecords]);

  const periodKmDriven = useMemo(() => {
    return filteredRecords
      .filter((r) => r.type === 'work')
      .reduce((acc, r) => acc + (Number(r.kmDriven) || 0), 0);
  }, [filteredRecords]);

  // KM rodado calculado no formulário
  const calculatedFormKm = useMemo(() => {
    const init = Number(formInitialKm);
    const fin = Number(formFinalKm);
    if (!isNaN(init) && !isNaN(fin) && fin >= init) {
      return fin - init;
    }
    return null;
  }, [formInitialKm, formFinalKm]);

  // Duração da jornada calculada no formulário
  const calculatedFormDuration = useMemo(() => {
    return calculateDurationStr(formStartTime, formEndTime);
  }, [formStartTime, formEndTime]);

  // Abertura do modal de trabalho para novo registro
  const handleOpenNewWork = () => {
    setEditingRecord(null);
    setFormDate(getTodayIso());
    setFormDestination('');
    setFormVehicleId(vehicles.length > 0 ? vehicles[0].id : '');
    setFormInitialKm('');
    setFormFinalKm('');
    setFormStartTime('07:00');
    setFormEndTime('19:00');
    setFormNightHours('0');
    setFormOvertimeHours('0');
    setFormBankHours('0');
    setFormNotes('');
    setIsWorkModalOpen(true);
  };

  // Abertura do modal de folga para novo registro
  const handleOpenNewTimeOff = () => {
    setEditingRecord(null);
    setTimeOffDate(getTodayIso());
    setTimeOffHours('8');
    setTimeOffReason('Folga compensatória do banco de horas');
    setTimeOffNotes('');
    setIsTimeOffModalOpen(true);
  };

  // Edição de um registro existente
  const handleEdit = (record: OvertimeRecord) => {
    setEditingRecord(record);
    if (record.type === 'work') {
      setFormDate(record.date || getTodayIso());
      setFormDestination(record.destination || '');
      setFormVehicleId(record.vehicleId || '');
      setFormInitialKm(record.initialKm !== null && record.initialKm !== undefined ? String(record.initialKm) : '');
      setFormFinalKm(record.finalKm !== null && record.finalKm !== undefined ? String(record.finalKm) : '');
      setFormStartTime(record.startTime || '07:00');
      setFormEndTime(record.endTime || '19:00');
      setFormNightHours(String(record.nightHours || 0));
      setFormOvertimeHours(String(record.overtimeHours || 0));
      setFormBankHours(String(record.bankHours || 0));
      setFormNotes(record.notes || '');
      setIsWorkModalOpen(true);
    } else {
      setTimeOffDate(record.date || getTodayIso());
      setTimeOffHours(String(record.hoursDebited || 8));
      setTimeOffReason(record.reason || 'Folga compensatória');
      setTimeOffNotes(record.notes || '');
      setIsTimeOffModalOpen(true);
    }
  };

  // Exclusão de um registro
  const handleDelete = async (id: string) => {
    if (!confirm('Deseja realmente excluir este lançamento de horas?')) return;
    try {
      await deleteOvertimeRecord(id);
      await loadRecords();
      setNotice({ type: 'success', message: 'Lançamento excluído com sucesso.' });
      setTimeout(() => setNotice(null), 3000);
    } catch {
      setNotice({ type: 'error', message: 'Erro ao excluir lançamento.' });
    }
  };

  // Salvar registro de trabalho / horas extras
  const handleSaveWork = async (e: React.FormEvent) => {
    e.preventDefault();

    const selectedVeh = vehicles.find((v) => v.id === formVehicleId);
    const initialKmNum = formInitialKm ? Number(formInitialKm) : null;
    const finalKmNum = formFinalKm ? Number(formFinalKm) : null;
    const kmDrivenNum =
      initialKmNum !== null && finalKmNum !== null && finalKmNum >= initialKmNum
        ? finalKmNum - initialKmNum
        : null;

    const newRecord: OvertimeRecord = {
      id: editingRecord?.id || `ot_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      type: 'work',
      date: formDate,
      destination: formDestination.trim() || 'Serviço Municipal',
      vehicleId: selectedVeh?.id || formVehicleId,
      vehiclePlate: selectedVeh?.plate || '',
      vehicleModel: selectedVeh?.model || '',
      initialKm: initialKmNum,
      finalKm: finalKmNum,
      kmDriven: kmDrivenNum,
      startTime: formStartTime,
      endTime: formEndTime,
      totalHoursWorked: calculatedFormDuration,
      nightHours: Math.max(0, Number(formNightHours) || 0),
      overtimeHours: Math.max(0, Number(formOvertimeHours) || 0),
      bankHours: Math.max(0, Number(formBankHours) || 0),
      notes: formNotes.trim(),
      createdAt: editingRecord?.createdAt || Date.now(),
      updatedAt: Date.now(),
    };

    try {
      await saveOvertimeRecord(newRecord);
      await loadRecords();
      setIsWorkModalOpen(false);
      setEditingRecord(null);
      setNotice({ type: 'success', message: 'Registro de horas extras e viagem salvo!' });
      setTimeout(() => setNotice(null), 3500);
    } catch (err) {
      console.error(err);
      setNotice({ type: 'error', message: 'Erro ao salvar registro de horas.' });
    }
  };

  // Salvar registro de folga / retirada do banco
  const handleSaveTimeOff = async (e: React.FormEvent) => {
    e.preventDefault();

    const debitedNum = Math.max(0.5, Number(timeOffHours) || 0);

    const newRecord: OvertimeRecord = {
      id: editingRecord?.id || `ot_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      type: 'time_off',
      date: timeOffDate,
      hoursDebited: debitedNum,
      reason: timeOffReason.trim() || 'Folga compensatória',
      notes: timeOffNotes.trim(),
      createdAt: editingRecord?.createdAt || Date.now(),
      updatedAt: Date.now(),
    };

    try {
      await saveOvertimeRecord(newRecord);
      await loadRecords();
      setIsTimeOffModalOpen(false);
      setEditingRecord(null);
      setNotice({ type: 'success', message: `Folga de ${debitedNum}h abatida com sucesso do Banco de Horas!` });
      setTimeout(() => setNotice(null), 3500);
    } catch (err) {
      console.error(err);
      setNotice({ type: 'error', message: 'Erro ao registrar folga do banco.' });
    }
  };

  // Gerar e Visualizar Relatório Oficial em PDF
  const handleGeneratePdf = async () => {
    setIsGeneratingPdf(true);
    setNotice(null);

    const periodLabel = selectedMonth === 'TODOS' ? 'Histórico Completo' : selectedMonth;
    const filename = `Horas_Extras_Banco_Barra_Velha_${selectedMonth.replace('/', '_')}.pdf`;

    try {
      const blob = await generateOvertimePdfBlob(filteredRecords, periodLabel);

      // Abre o visualizador direto na tela com opções de Google Drive, Baixar e Compartilhar
      setPdfPayload({
        blob,
        filename,
        subtitle: `Período: ${periodLabel}`,
      });

      setNotice({
        type: 'success',
        message: 'Relatório em PDF gerado e aberto na tela do seu celular!',
      });
    } catch (err) {
      console.error('Erro ao gerar PDF de horas extras:', err);
      alert('Erro ao gerar relatório em PDF de horas extras.');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 pb-28 pt-2">
      <div className="max-w-md mx-auto px-3 space-y-3.5">
        {/* Cabeçalho da Aba com Versão 6 e Data */}
        <div className="bg-white p-4 rounded-2xl shadow-xs border border-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs uppercase font-extrabold text-blue-900 tracking-wider">
                Controle de Horas
              </span>
              <div className="flex items-center gap-1">
                <span className="bg-amber-400 text-blue-950 font-black text-[10px] px-2 py-0.5 rounded-md shadow-xs leading-none">
                  {APP_VERSION}
                </span>
                <span className="text-[10px] text-slate-500 font-medium leading-none">
                  {APP_VERSION_DATE}
                </span>
              </div>
            </div>
            <span className="text-xs bg-indigo-50 text-indigo-900 font-bold px-2 py-0.5 rounded-full border border-indigo-200">
              Banco & Extras
            </span>
          </div>

          <div>
            <h2 className="text-lg font-black text-blue-950 leading-tight">
              Horas Extras e Banco de Horas
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Controle de jornadas, adicional noturno, horas extras e compensação de folgas.
            </p>
          </div>

          {/* Seletor de Período / Mês */}
          <div className="pt-2 border-t border-slate-100">
            <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1 flex items-center justify-between">
              <span>Período de Referência</span>
              <span className="text-[10px] text-blue-800 font-normal">
                {filteredRecords.length} lançamentos
              </span>
            </label>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-blue-950 focus:ring-2 focus:ring-blue-900 outline-hidden"
            >
              <option value="TODOS">Todos os Períodos (Histórico Completo)</option>
              {availableMonths.map((m) => (
                <option key={m} value={m}>
                  Mês {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Notificação de Sucesso ou Erro */}
        {notice && (
          <div
            className={`p-3 rounded-xl shadow-xs text-xs font-bold flex items-center gap-2 animate-in fade-in ${
              notice.type === 'success'
                ? 'bg-emerald-600 text-white'
                : 'bg-red-600 text-white'
            }`}
          >
            {notice.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span className="flex-1">{notice.message}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="p-1 hover:bg-black/20 rounded-md"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* DASHBOARD PRINCIPAL: SALDO DO BANCO DE HORAS E HORAS EXTRAS */}
        <div className="grid grid-cols-2 gap-2.5">
          {/* Card 1: Saldo Real do Banco de Horas (Em Destaque) */}
          <div className="col-span-2 p-4 rounded-2xl bg-gradient-to-br from-blue-900 to-indigo-950 text-white shadow-md border border-blue-800 relative overflow-hidden">
            <div className="flex items-center justify-between relative z-10">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-800/80 border border-blue-700 flex items-center justify-center">
                  <Coins className="w-4.5 h-4.5 text-amber-300" />
                </div>
                <div>
                  <span className="text-[10px] text-blue-200 uppercase font-black tracking-wide block">
                    Saldo Atual do Banco de Horas
                  </span>
                  <span className="text-[11px] text-slate-300 font-medium">
                    Créditos acumulados menos folgas retiradas
                  </span>
                </div>
              </div>
              <span
                className={`text-xs font-black px-2.5 py-1 rounded-full ${
                  currentBankBalance >= 0
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                    : 'bg-red-500/20 text-red-300 border border-red-400/30'
                }`}
              >
                {currentBankBalance >= 0 ? 'Crédito Positivo' : 'Débito'}
              </span>
            </div>

            <div className="mt-3 flex items-baseline justify-between relative z-10">
              <div>
                <span className="text-3xl font-black tracking-tight text-white">
                  {currentBankBalance >= 0 ? `+${currentBankBalance.toFixed(1)}` : currentBankBalance.toFixed(1)}
                  <span className="text-base text-amber-300 ml-1">horas</span>
                </span>
                <p className="text-[11px] text-blue-200 mt-0.5">
                  Disponível para retirar e compensar em folgas
                </p>
              </div>

              <div className="text-right text-[11px] space-y-0.5 bg-blue-950/60 p-2 rounded-xl border border-blue-800/80">
                <div className="text-emerald-300 font-bold">
                  +{totalAllBankCredits.toFixed(1)}h acumuladas
                </div>
                <div className="text-amber-300 font-bold">
                  -{totalAllBankDebits.toFixed(1)}h em folgas
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: Horas Extras do Período (A Receber em Folha) */}
          <div className="p-3 bg-white rounded-2xl shadow-xs border border-slate-200">
            <div className="flex items-center gap-1.5 text-slate-500 mb-1">
              <TrendingUp className="w-3.5 h-3.5 text-blue-700" />
              <span className="text-[10px] font-black uppercase text-slate-700">Horas Extras</span>
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-black text-blue-950">
                {periodOvertimeHours.toFixed(1)}
              </span>
              <span className="text-xs text-slate-500 font-bold">horas</span>
            </div>
            <span className="text-[10px] text-blue-800 block mt-0.5 font-medium leading-tight">
              A receber na folha ({selectedMonth === 'TODOS' ? 'total' : selectedMonth})
            </span>
          </div>

          {/* Card 3: Horas Noturnas do Período */}
          <div className="p-3 bg-white rounded-2xl shadow-xs border border-slate-200">
            <div className="flex items-center gap-1.5 text-slate-500 mb-1">
              <Moon className="w-3.5 h-3.5 text-purple-600" />
              <span className="text-[10px] font-black uppercase text-slate-700">Horas Noturnas</span>
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-black text-purple-950">
                {periodNightHours.toFixed(1)}
              </span>
              <span className="text-xs text-slate-500 font-bold">horas</span>
            </div>
            <span className="text-[10px] text-purple-800 block mt-0.5 font-medium leading-tight">
              Adicional noturno ({selectedMonth === 'TODOS' ? 'total' : selectedMonth})
            </span>
          </div>
        </div>

        {/* BOTÕES DE AÇÃO RÁPIDA: LANÇAR TRABALHO / TIRAR FOLGA */}
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            {/* Botão 1: Registrar Horas Extras / Viagem */}
            <button
              type="button"
              onClick={handleOpenNewWork}
              className="h-12 bg-blue-900 hover:bg-blue-800 active:bg-blue-950 text-white rounded-xl font-extrabold text-xs flex items-center justify-center gap-2 shadow-sm transition"
            >
              <Plus className="w-4 h-4 text-amber-300" />
              <span>+ Horas Extras / Viagem</span>
            </button>

            {/* Botão 2: Tirar Folga (Descontar do Banco) */}
            <button
              type="button"
              onClick={handleOpenNewTimeOff}
              className="h-12 bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-blue-950 rounded-xl font-extrabold text-xs flex items-center justify-center gap-2 shadow-sm transition"
            >
              <Minus className="w-4 h-4 text-blue-950" />
              <span>− Tirar Folga (Banco)</span>
            </button>
          </div>

          {/* Botão 3: Gerar Relatório em PDF na Tela */}
          <button
            type="button"
            disabled={isGeneratingPdf || filteredRecords.length === 0}
            onClick={handleGeneratePdf}
            className="w-full h-11 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white rounded-xl font-extrabold text-xs flex items-center justify-center gap-2 shadow-sm transition disabled:opacity-50"
          >
            {isGeneratingPdf ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Eye className="w-4 h-4 text-amber-300" />
            )}
            <span>Gerar e Abrir Relatório de Horas em PDF na Tela</span>
          </button>
        </div>

        {/* EXTRATO DE LANÇAMENTOS */}
        <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <div>
              <h3 className="font-black text-blue-950 text-sm uppercase">
                Extrato de Lançamentos
              </h3>
              <p className="text-[11px] text-slate-500">
                {filteredRecords.length} lançamentos em {selectedMonth === 'TODOS' ? 'todas as datas' : selectedMonth}
              </p>
            </div>

            <span className="text-[10px] bg-slate-100 text-slate-700 font-bold px-2 py-0.5 rounded-full">
              {periodKmDriven > 0 ? `${periodKmDriven} km rodados` : 'Sem KM'}
            </span>
          </div>

          {isLoading ? (
            <div className="py-8 flex flex-col items-center justify-center gap-2 text-slate-500">
              <Loader2 className="w-6 h-6 animate-spin text-blue-900" />
              <span className="text-xs font-semibold">Carregando lançamentos de horas...</span>
            </div>
          ) : filteredRecords.length === 0 ? (
            <div className="py-8 text-center text-slate-500 space-y-2">
              <Clock className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-xs font-bold text-slate-700">Nenhum registro de horas no período.</p>
              <p className="text-[11px] text-slate-500 max-w-xs mx-auto">
                Clique nos botões acima para lançar uma jornada com horas extras ou registrar uma folga compensada do seu banco.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredRecords.map((r) => {
                const isWork = r.type === 'work';
                return (
                  <div
                    key={r.id}
                    className={`p-3.5 rounded-xl border transition ${
                      isWork
                        ? 'bg-slate-50/70 border-slate-200 hover:border-blue-300'
                        : 'bg-amber-50/60 border-amber-200 hover:border-amber-300'
                    }`}
                  >
                    {/* Topo do card: Data, Tipo e Ações */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md leading-none ${
                            isWork
                              ? 'bg-blue-900 text-white'
                              : 'bg-amber-500 text-blue-950'
                          }`}
                        >
                          {isWork ? 'Trabalho / Viagem' : 'Folga Compensada'}
                        </span>
                        <span className="text-xs font-black text-slate-900">
                          {formatDateBr(r.date)}
                        </span>
                        <span className="text-[10px] text-slate-500 hidden sm:inline">
                          ({getWeekdayName(r.date)})
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleEdit(r)}
                          className="p-1 text-slate-500 hover:text-blue-900 hover:bg-slate-200 rounded-md transition"
                          title="Editar lançamento"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(r.id)}
                          className="p-1 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-md transition"
                          title="Excluir lançamento"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Detalhes do Lançamento */}
                    {isWork ? (
                      <div className="mt-2 space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-blue-950 flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                            <span className="truncate max-w-[200px]">{r.destination}</span>
                          </span>

                          {r.vehiclePlate && (
                            <span className="text-[11px] font-mono font-bold text-slate-700 bg-slate-200/80 px-1.5 py-0.5 rounded-md flex items-center gap-1 shrink-0">
                              <Car className="w-3 h-3 text-slate-600" />
                              <span>{r.vehiclePlate}</span>
                            </span>
                          )}
                        </div>

                        {/* Linha de Horários e KM */}
                        <div className="flex items-center gap-3 text-[11px] text-slate-600 flex-wrap">
                          {r.startTime && r.endTime && (
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3 text-slate-500" />
                              <span>
                                {r.startTime} às {r.endTime} ({r.totalHoursWorked || 'jornada'})
                              </span>
                            </span>
                          )}

                          {r.kmDriven !== null && r.kmDriven !== undefined && r.kmDriven > 0 && (
                            <span className="flex items-center gap-1 font-semibold text-slate-700">
                              <Gauge className="w-3 h-3 text-slate-500" />
                              <span>{r.kmDriven} km rodados</span>
                            </span>
                          )}
                        </div>

                        {/* Badges de Horas (Extras, Banco, Noturnas) */}
                        <div className="pt-1.5 flex items-center gap-1.5 flex-wrap">
                          {Number(r.overtimeHours) > 0 && (
                            <span className="text-[10px] font-black bg-blue-100 text-blue-900 border border-blue-200 px-2 py-0.5 rounded-md">
                              +{r.overtimeHours}h extras (folha)
                            </span>
                          )}

                          {Number(r.bankHours) > 0 && (
                            <span className="text-[10px] font-black bg-emerald-100 text-emerald-950 border border-emerald-200 px-2 py-0.5 rounded-md">
                              +{r.bankHours}h no banco
                            </span>
                          )}

                          {Number(r.nightHours) > 0 && (
                            <span className="text-[10px] font-black bg-purple-100 text-purple-950 border border-purple-200 px-2 py-0.5 rounded-md flex items-center gap-1">
                              <Moon className="w-2.5 h-2.5" />
                              <span>{r.nightHours}h noturnas</span>
                            </span>
                          )}

                          {Number(r.overtimeHours) === 0 && Number(r.bankHours) === 0 && Number(r.nightHours) === 0 && (
                            <span className="text-[10px] text-slate-500 italic">
                              Jornada normal registrada
                            </span>
                          )}
                        </div>
                      </div>
                    ) : (
                      // Folga (Retirada)
                      <div className="mt-2 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-amber-950">
                            {r.reason || 'Folga compensatória'}
                          </span>
                          <span className="text-xs font-black text-red-700 bg-red-100 border border-red-200 px-2 py-0.5 rounded-md">
                            −{r.hoursDebited}h abatidas do banco
                          </span>
                        </div>
                        {r.notes && (
                          <p className="text-[11px] text-slate-600 italic">{r.notes}</p>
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

      {/* MODAL 1: REGISTRAR JORNADA / HORAS EXTRAS / VIAGEM */}
      {isWorkModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-end sm:items-center justify-center p-2 sm:p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
            {/* Cabeçalho */}
            <div className="bg-blue-900 text-white p-4 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-blue-800 flex items-center justify-center">
                  <Clock className="w-5 h-5 text-amber-300" />
                </div>
                <div>
                  <h3 className="font-black text-sm sm:text-base leading-tight">
                    {editingRecord ? 'Editar Horas Extras / Viagem' : 'Lançar Horas Extras / Viagem'}
                  </h3>
                  <p className="text-xs text-blue-200">
                    Jornada de trabalho, horas noturnas e banco
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsWorkModalOpen(false);
                  setEditingRecord(null);
                }}
                className="p-1.5 text-blue-200 hover:text-white hover:bg-blue-800 rounded-full"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Formulário */}
            <form onSubmit={handleSaveWork} className="p-4 overflow-y-auto space-y-3.5 flex-1">
              {/* BLOCO 1: DADOS INICIAIS DO LANÇAMENTO (DATA, VEÍCULO E CIDADE) */}
              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                  <span className="text-[11px] font-extrabold uppercase text-blue-950 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-blue-700" />
                    <span>Início do Lançamento</span>
                  </span>
                  <span className="text-[10px] text-blue-800 font-bold bg-blue-100/80 px-2 py-0.5 rounded-full">
                    Puxado dos Cadastros
                  </span>
                </div>

                {/* Data do Trabalho */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Data do Trabalho *
                  </label>
                  <input
                    type="date"
                    required
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:ring-2 focus:ring-blue-900 outline-hidden"
                  />
                </div>

                {/* Carro / Placa do Veículo (Puxado dos Cadastros) */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-slate-700 uppercase flex items-center gap-1">
                      <Car className="w-3.5 h-3.5 text-blue-700" />
                      <span>Carro Utilizado (Placa) *</span>
                    </label>
                    <span className="text-[10px] text-blue-800 font-semibold">
                      {vehicles.length} veículo{vehicles.length !== 1 ? 's' : ''} cadastrado{vehicles.length !== 1 ? 's' : ''}
                    </span>
                  </div>

                  <select
                    value={formVehicleId}
                    onChange={(e) => setFormVehicleId(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-900 focus:ring-2 focus:ring-blue-900 outline-hidden font-mono"
                  >
                    <option value="">Selecione o veículo pela placa...</option>
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.plate} — {v.model}
                      </option>
                    ))}
                  </select>

                  {/* Toque rápido nas placas dos carros cadastrados */}
                  {vehicles.length > 0 && (
                    <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-bold text-slate-500">Toque rápido na placa:</span>
                      {vehicles.map((v) => {
                        const isSelected = formVehicleId === v.id;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => setFormVehicleId(v.id)}
                            className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-lg border transition ${
                              isSelected
                                ? 'bg-blue-900 text-white border-blue-900 shadow-xs'
                                : 'bg-white text-slate-700 border-slate-300 hover:bg-blue-50 hover:text-blue-900'
                            }`}
                          >
                            {v.plate}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Cidade / Destino da Viagem (Puxado das Cidades Cadastradas) */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-slate-700 uppercase flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-blue-700" />
                      <span>Cidade / Destino da Viagem *</span>
                    </label>
                    <span className="text-[10px] text-blue-800 font-semibold">
                      {cities.length} cidade{cities.length !== 1 ? 's' : ''} cadastrada{cities.length !== 1 ? 's' : ''}
                    </span>
                  </div>

                  {/* Dropdown com as cidades cadastradas */}
                  <select
                    value={
                      cities.some(
                        (c) => c.name.trim().toLowerCase() === formDestination.trim().toLowerCase()
                      )
                        ? cities.find(
                            (c) => c.name.trim().toLowerCase() === formDestination.trim().toLowerCase()
                          )?.name
                        : formDestination
                        ? 'OTHER'
                        : ''
                    }
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === 'OTHER') {
                        if (
                          cities.some(
                            (c) => c.name.trim().toLowerCase() === formDestination.trim().toLowerCase()
                          )
                        ) {
                          setFormDestination('');
                        }
                      } else {
                        setFormDestination(val);
                      }
                    }}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-900 focus:ring-2 focus:ring-blue-900 outline-hidden"
                  >
                    <option value="">Selecione uma cidade cadastrada...</option>
                    {cities.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                    <option value="OTHER">Outro destino / digitar manualmente...</option>
                  </select>

                  {/* Campo de texto / autocomplete para visualização e edição direta */}
                  <div className="mt-1.5">
                    <input
                      type="text"
                      required
                      list="overtime-registered-cities-list"
                      placeholder="Cidade selecionada ou digite destino..."
                      value={formDestination}
                      onChange={(e) => setFormDestination(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-blue-900 outline-hidden"
                    />
                    <datalist id="overtime-registered-cities-list">
                      {cities.map((c) => (
                        <option key={c.id} value={c.name} />
                      ))}
                    </datalist>
                  </div>

                  {/* Toque rápido nas cidades cadastradas */}
                  {cities.length > 0 && (
                    <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-bold text-slate-500">Toque rápido na cidade:</span>
                      {cities.map((c) => {
                        const isSelected =
                          formDestination.trim().toLowerCase() === c.name.trim().toLowerCase();
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => setFormDestination(c.name)}
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-lg border transition ${
                              isSelected
                                ? 'bg-blue-900 text-white border-blue-900 shadow-xs'
                                : 'bg-white text-slate-700 border-slate-300 hover:bg-blue-50 hover:text-blue-900'
                            }`}
                          >
                            {c.name}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* KM Inicial e KM Final */}
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold uppercase text-slate-700 flex items-center gap-1">
                    <Gauge className="w-3.5 h-3.5 text-blue-700" />
                    <span>Quilometragem (Opcional)</span>
                  </span>
                  {calculatedFormKm !== null && (
                    <span className="text-[10px] font-black bg-blue-100 text-blue-900 px-2 py-0.5 rounded-full">
                      +{calculatedFormKm} KM rodados
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                      KM Inicial
                    </label>
                    <input
                      type="number"
                      placeholder="Ex: 85200"
                      value={formInitialKm}
                      onChange={(e) => setFormInitialKm(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs font-mono font-bold text-slate-900 outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                      KM Final
                    </label>
                    <input
                      type="number"
                      placeholder="Ex: 85450"
                      value={formFinalKm}
                      onChange={(e) => setFormFinalKm(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs font-mono font-bold text-slate-900 outline-hidden"
                    />
                  </div>
                </div>
              </div>

              {/* Horário de Entrada e Saída (com cálculo de jornada) */}
              <div className="p-3 bg-blue-50/70 rounded-2xl border border-blue-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold uppercase text-blue-950 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-blue-700" />
                    <span>Jornada de Trabalho</span>
                  </span>
                  {calculatedFormDuration && (
                    <span className="text-[10px] font-black bg-blue-900 text-white px-2 py-0.5 rounded-full">
                      Duração: {calculatedFormDuration}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-semibold text-blue-900 mb-0.5">
                      Hora de Entrada *
                    </label>
                    <input
                      type="time"
                      required
                      value={formStartTime}
                      onChange={(e) => setFormStartTime(e.target.value)}
                      className="w-full bg-white border border-blue-300 rounded-xl px-2.5 py-1.5 text-xs font-mono font-bold text-slate-900 outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold text-blue-900 mb-0.5">
                      Hora de Saída *
                    </label>
                    <input
                      type="time"
                      required
                      value={formEndTime}
                      onChange={(e) => setFormEndTime(e.target.value)}
                      className="w-full bg-white border border-blue-300 rounded-xl px-2.5 py-1.5 text-xs font-mono font-bold text-slate-900 outline-hidden"
                    />
                  </div>
                </div>
              </div>

              {/* Horas Noturnas, Horas Extras e Banco de Horas */}
              <div className="grid grid-cols-3 gap-2">
                {/* Horas Noturnas */}
                <div className="bg-purple-50/70 p-2.5 rounded-2xl border border-purple-200">
                  <label className="block text-[10px] font-black text-purple-950 uppercase mb-1 flex items-center gap-1">
                    <Moon className="w-3 h-3 text-purple-700" />
                    <span>H. Noturnas</span>
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={formNightHours}
                    onChange={(e) => setFormNightHours(e.target.value)}
                    className="w-full bg-white border border-purple-300 rounded-xl px-2 py-1.5 text-xs font-black text-purple-950 outline-hidden"
                  />
                  <span className="text-[9px] text-purple-700 block mt-1 leading-tight">
                    Horas noturnas trabalhadas
                  </span>
                </div>

                {/* Horas Extras a Receber */}
                <div className="bg-blue-50/70 p-2.5 rounded-2xl border border-blue-200">
                  <label className="block text-[10px] font-black text-blue-950 uppercase mb-1 flex items-center gap-1">
                    <TrendingUp className="w-3 h-3 text-blue-700" />
                    <span>H. Extras</span>
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={formOvertimeHours}
                    onChange={(e) => setFormOvertimeHours(e.target.value)}
                    className="w-full bg-white border border-blue-300 rounded-xl px-2 py-1.5 text-xs font-black text-blue-950 outline-hidden"
                  />
                  <span className="text-[9px] text-blue-700 block mt-1 leading-tight">
                    Para folha de pagamento
                  </span>
                </div>

                {/* Horas para o Banco de Horas (+) */}
                <div className="bg-emerald-50/70 p-2.5 rounded-2xl border border-emerald-200">
                  <label className="block text-[10px] font-black text-emerald-950 uppercase mb-1 flex items-center gap-1">
                    <Coins className="w-3 h-3 text-emerald-700" />
                    <span>Para o Banco</span>
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={formBankHours}
                    onChange={(e) => setFormBankHours(e.target.value)}
                    className="w-full bg-white border border-emerald-300 rounded-xl px-2 py-1.5 text-xs font-black text-emerald-950 outline-hidden"
                  />
                  <span className="text-[9px] text-emerald-700 block mt-1 leading-tight">
                    Crédito p/ folgas futuras
                  </span>
                </div>
              </div>

              {/* Observações */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Observações (Opcional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Anotações sobre a viagem, ocorrências ou plantão..."
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 outline-hidden"
                />
              </div>

              {/* Botões do Rodapé */}
              <div className="pt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsWorkModalOpen(false);
                    setEditingRecord(null);
                  }}
                  className="flex-1 h-11 border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-xs rounded-xl transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 h-11 bg-blue-900 hover:bg-blue-800 text-white font-extrabold text-xs rounded-xl shadow-md transition"
                >
                  {editingRecord ? 'Atualizar Lançamento' : 'Salvar Registro'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: REGISTRAR FOLGA (RETIRADA DO BANCO DE HORAS) */}
      {isTimeOffModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-end sm:items-center justify-center p-2 sm:p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl w-full max-w-md max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
            {/* Cabeçalho */}
            <div className="bg-amber-500 text-blue-950 p-4 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-amber-400 flex items-center justify-center shadow-xs">
                  <Minus className="w-5 h-5 text-blue-950" />
                </div>
                <div>
                  <h3 className="font-black text-sm sm:text-base leading-tight">
                    {editingRecord ? 'Editar Folga / Retirada' : 'Tirar Folga (Abater do Banco)'}
                  </h3>
                  <p className="text-xs text-blue-950/80 font-medium">
                    Desconta as horas utilizadas do seu banco
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsTimeOffModalOpen(false);
                  setEditingRecord(null);
                }}
                className="p-1.5 text-blue-950 hover:bg-amber-400 rounded-full"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Formulário */}
            <form onSubmit={handleSaveTimeOff} className="p-4 overflow-y-auto space-y-3.5 flex-1">
              {/* Card Informativo do Impacto no Saldo */}
              <div className="p-3 bg-amber-50 rounded-2xl border border-amber-200 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-amber-800 uppercase font-black block">
                    Saldo Atual do Banco
                  </span>
                  <span className="text-lg font-black text-blue-950">
                    {currentBankBalance >= 0 ? `+${currentBankBalance.toFixed(1)}h` : `${currentBankBalance.toFixed(1)}h`}
                  </span>
                </div>

                <div className="text-right">
                  <span className="text-[10px] text-red-800 uppercase font-black block">
                    Novo Saldo após a Folga
                  </span>
                  <span className="text-lg font-black text-red-700">
                    {(currentBankBalance - (Number(timeOffHours) || 0)).toFixed(1)}h
                  </span>
                </div>
              </div>

              {/* Data da Folga */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Data em que Tirou a Folga *
                </label>
                <input
                  type="date"
                  required
                  value={timeOffDate}
                  onChange={(e) => setTimeOffDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:ring-2 focus:ring-amber-500 outline-hidden"
                />
              </div>

              {/* Quantidade de Horas Retiradas */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1 flex items-center justify-between">
                  <span>Horas a Retirar / Compensar *</span>
                  <span className="text-[10px] text-red-700 font-extrabold">Será debitado do banco</span>
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    required
                    value={timeOffHours}
                    onChange={(e) => setTimeOffHours(e.target.value)}
                    className="flex-1 bg-white border border-slate-300 rounded-xl px-3 py-2 text-base font-black text-red-700 outline-hidden"
                  />
                  <div className="flex items-center gap-1">
                    {[4, 6, 8, 12].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setTimeOffHours(String(num))}
                        className={`px-2 py-1.5 text-xs font-bold rounded-lg border transition ${
                          timeOffHours === String(num)
                            ? 'bg-amber-500 text-blue-950 border-amber-600'
                            : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                        }`}
                      >
                        {num}h
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Motivo da Folga */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Motivo da Folga / Justificativa *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Folga compensatória de plantão no fim de semana..."
                  value={timeOffReason}
                  onChange={(e) => setTimeOffReason(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-amber-500 outline-hidden"
                />
              </div>

              {/* Observações */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Observações (Opcional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Alguma anotação adicional sobre a folga..."
                  value={timeOffNotes}
                  onChange={(e) => setTimeOffNotes(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 outline-hidden"
                />
              </div>

              {/* Botões do Rodapé */}
              <div className="pt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsTimeOffModalOpen(false);
                    setEditingRecord(null);
                  }}
                  className="flex-1 h-11 border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-xs rounded-xl transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 h-11 bg-amber-500 hover:bg-amber-600 text-blue-950 font-black text-xs rounded-xl shadow-md transition"
                >
                  {editingRecord ? 'Atualizar Folga' : 'Confirmar Folga no Banco'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VISUALIZADOR DE PDF NA TELA (PADRÃO V5/V6) */}
      {pdfPayload && (
        <PdfViewerModal
          isOpen={true}
          blob={pdfPayload.blob}
          filename={pdfPayload.filename}
          title="Relatório de Horas Extras e Banco de Horas"
          subtitle={pdfPayload.subtitle}
          googleDriveFolderUrl={settings.googleDriveFolderUrl}
          destinationEmail={settings.destinationEmail}
          whatsappNumber={settings.whatsappNumber}
          onClose={() => setPdfPayload(null)}
        />
      )}
    </div>
  );
};
