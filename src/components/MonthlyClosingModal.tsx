import React, { useState } from 'react';
import { X, Calendar, Share2, CheckCircle2, Download, Trash2, AlertTriangle, MessageCircle, Mail } from 'lucide-react';
import type { Trip, AppSettings } from '../types';
import { generateTextBlob } from '../services/exportService';
import { shareFileOnly, downloadBlob, openWhatsAppChatDirect, openEmailClient } from '../utils/fileHandler';
import { markMonthAsClosed } from '../services/monthlyClosingService';

interface MonthlyClosingModalProps {
  isOpen: boolean;
  pendingMonth: { monthKey: string; monthLabel: string; trips: Trip[] } | null;
  settings: AppSettings;
  onClose: () => void;
  onRefreshData: () => Promise<void>;
  onClearMonthTrips?: (monthKey: string) => Promise<void>;
}

export const MonthlyClosingModal: React.FC<MonthlyClosingModalProps> = ({
  isOpen,
  pendingMonth,
  settings,
  onClose,
  onRefreshData,
  onClearMonthTrips,
}) => {
  if (!isOpen || !pendingMonth) return null;

  const [isExporting, setIsExporting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [successClosed, setSuccessClosed] = useState(false);

  const filename = `Diario_Bordo_Fechamento_${pendingMonth.monthKey.replace('-', '_')}.txt`;

  const handleExportAndBackup = async () => {
    setIsExporting(true);
    setNotice(null);
    try {
      const blob = generateTextBlob(pendingMonth.trips, pendingMonth.monthLabel, settings.includePatientInReport);
      const res = await shareFileOnly(blob, filename);
      if (res.success && !res.cancelled) {
        setNotice('Relatório mensal exportado com sucesso!');
      } else {
        downloadBlob(blob, filename);
        setNotice('Relatório baixado na pasta Downloads do aparelho.');
      }
    } catch (err) {
      setNotice('Erro ao exportar: ' + (err instanceof Error ? err.message : 'Erro'));
    } finally {
      setIsExporting(false);
    }
  };

  const handleSendWhatsApp = () => {
    const msg = `*Fechamento Mensal - Diário de Bordo*\nMês: ${pendingMonth.monthLabel}\nTotal de Viagens: ${pendingMonth.trips.length}\nStatus: Backup realizado com sucesso.`;
    openWhatsAppChatDirect(settings.whatsappNumber, msg);
    setNotice('WhatsApp aberto para envio do resumo!');
  };

  const handleSendEmail = () => {
    openEmailClient(
      settings.destinationEmail,
      `Fechamento Mensal - ${pendingMonth.monthLabel}`,
      `Olá,\n\nSegue o fechamento mensal referente a ${pendingMonth.monthLabel}.\nTotal de viagens: ${pendingMonth.trips.length}.\n\nAtenciosamente,`
    );
    setNotice('Cliente de e-mail aberto!');
  };

  const handleMarkAsClosed = async (clearTrips: boolean) => {
    if (clearTrips) {
      const confirmClear = confirm(
        `Tem certeza que deseja marcar ${pendingMonth.monthLabel} como fechado e apagar as ${pendingMonth.trips.length} viagens deste mês do aparelho para liberar espaço? (O backup já deve ter sido salvo externamente).`
      );
      if (!confirmClear) return;
      if (onClearMonthTrips) {
        await onClearMonthTrips(pendingMonth.monthKey);
      }
    }

    await markMonthAsClosed(pendingMonth.monthKey, pendingMonth.monthLabel, pendingMonth.trips.length);
    setSuccessClosed(true);
    setTimeout(async () => {
      await onRefreshData();
      onClose();
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in">
      <div className="bg-white rounded-3xl w-full max-w-md max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
        {/* Cabeçalho */}
        <div className="bg-blue-900 text-white p-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-blue-950 flex items-center justify-center shrink-0 font-bold">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-base tracking-tight leading-tight">Fechamento Mensal</h3>
              <p className="text-xs text-blue-200 leading-none mt-1">{pendingMonth.monthLabel}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-blue-200 hover:text-white hover:bg-blue-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {successClosed ? (
          <div className="p-8 text-center space-y-3 my-auto">
            <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto animate-bounce" />
            <h4 className="font-black text-lg text-slate-800">Mês Fechado com Sucesso!</h4>
            <p className="text-xs text-slate-600">O registro de fechamento foi gravado no sistema.</p>
          </div>
        ) : (
          <div className="p-4 space-y-4 overflow-y-auto flex-1">
            <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-2xl text-xs text-blue-950 space-y-1">
              <span className="font-black block uppercase text-blue-900">Resumo do Período:</span>
              <p>• Total de viagens registradas: <strong>{pendingMonth.trips.length}</strong></p>
              <p>• Recomendamos realizar o backup do relatório em texto ou planilha antes de concluir.</p>
            </div>

            {notice && (
              <div className="px-3 py-2 bg-emerald-50 border border-emerald-200 text-emerald-950 text-xs font-semibold rounded-xl">
                {notice}
              </div>
            )}

            <div className="space-y-2">
              <span className="text-[11px] font-bold text-slate-700 uppercase block">
                1. Passos de Backup e Envio
              </span>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={handleExportAndBackup}
                  className="py-2.5 px-2 bg-indigo-600 text-white rounded-xl text-xs font-bold flex flex-col items-center justify-center gap-1 hover:bg-indigo-700 transition shadow-xs"
                >
                  <Download className="w-4 h-4" />
                  <span>Baixar .txt</span>
                </button>

                <button
                  type="button"
                  onClick={handleSendWhatsApp}
                  className="py-2.5 px-2 bg-emerald-600 text-white rounded-xl text-xs font-bold flex flex-col items-center justify-center gap-1 hover:bg-emerald-700 transition shadow-xs"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp</span>
                </button>

                <button
                  type="button"
                  onClick={handleSendEmail}
                  className="py-2.5 px-2 bg-amber-600 text-white rounded-xl text-xs font-bold flex flex-col items-center justify-center gap-1 hover:bg-amber-700 transition shadow-xs"
                >
                  <Mail className="w-4 h-4" />
                  <span>E-mail</span>
                </button>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-3 space-y-2">
              <span className="text-[11px] font-bold text-slate-700 uppercase block">
                2. Concluir Fechamento
              </span>

              <button
                type="button"
                onClick={() => handleMarkAsClosed(false)}
                className="w-full py-3 bg-blue-900 hover:bg-blue-800 text-white rounded-xl font-extrabold text-xs flex items-center justify-center gap-2 shadow-sm transition"
              >
                <CheckCircle2 className="w-4 h-4 text-amber-300" />
                <span>Marcar Mês como Fechado (Manter Viagens no Aparelho)</span>
              </button>

              <button
                type="button"
                onClick={() => handleMarkAsClosed(true)}
                className="w-full py-2.5 bg-red-50 hover:bg-red-100 text-red-700 rounded-xl font-bold text-xs flex items-center justify-center gap-2 border border-red-200 transition"
              >
                <Trash2 className="w-4 h-4 text-red-500" />
                <span>Fechar Mês e Apagar Viagens Antigas do Aparelho</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
