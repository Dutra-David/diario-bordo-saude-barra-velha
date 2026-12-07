import React, { useState } from 'react';
import {
  Shield,
  HardDriveDownload,
  HardDriveUpload,
  Save,
  CheckCircle2,
  AlertTriangle,
  FileCheck,
  Share2,
  Download,
  Info,
  Database,
  MapPin,
  RefreshCw,
  MessageCircle,
  ExternalLink,
  Mail,
  HardDrive,
} from 'lucide-react';
import type { AppSettings, Trip } from '../types';
import { APP_VERSION, APP_VERSION_DATE } from '../types';
import { exportDatabaseToJSON, importDatabaseFromJSON } from '../services/db';
import {
  downloadBlob,
  isShareSupported,
  shareBlob,
  openWhatsApp,
  openGoogleDrive,
  openEmailClient,
} from '../utils/fileHandler';
import { ExportChoiceModal } from './ExportChoiceModal';
import { DiagnosticsPanel } from './DiagnosticsPanel';

interface SettingsAndBackupProps {
  settings: AppSettings;
  trips: Trip[];
  onUpdateSettings: (newSettings: AppSettings) => Promise<void>;
  onRefreshData: () => Promise<void>;
}

export const SettingsAndBackup: React.FC<SettingsAndBackupProps> = ({
  settings,
  trips,
  onUpdateSettings,
  onRefreshData,
}) => {
  const [originCity, setOriginCity] = useState(settings.originCity || 'Barra Velha');
  const [enablePatientAndPurpose, setEnablePatientAndPurpose] = useState(settings.enablePatientAndPurpose);
  const [includePatientInReport, setIncludePatientInReport] = useState(settings.includePatientInReport);
  const [googleDriveFolderUrl, setGoogleDriveFolderUrl] = useState(settings.googleDriveFolderUrl || '');
  const [destinationEmail, setDestinationEmail] = useState(settings.destinationEmail || '');
  const [whatsappNumber, setWhatsappNumber] = useState(settings.whatsappNumber || '');

  const [isExportChoiceOpen, setIsExportChoiceOpen] = useState(false);
  const [isExportingBackup, setIsExportingBackup] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const dateStr = new Date().toISOString().split('T')[0];
  const backupFilename = `backup_diario_bordo_saude_bv_${dateStr}.json`;

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    await onUpdateSettings({
      originCity: originCity.trim() || 'Barra Velha',
      enablePatientAndPurpose,
      includePatientInReport,
      googleDriveFolderUrl: googleDriveFolderUrl.trim(),
      destinationEmail: destinationEmail.trim(),
      whatsappNumber: whatsappNumber.trim(),
    });
    setFeedback({ type: 'success', message: 'Configurações e destinos salvos com sucesso!' });
    setTimeout(() => setFeedback(null), 3000);
  };

  const [backupPayload, setBackupPayload] = useState<{
    blob: Blob;
    filename: string;
    summaryText: string;
  } | null>(null);

  // EXPORTAR BACKUP COM DESTINO ESCOLHIDO
  const handleStartExportBackup = async () => {
    setIsExportingBackup(true);
    setFeedback(null);
    try {
      const jsonString = await exportDatabaseToJSON();
      const blob = new Blob([jsonString], { type: 'application/json' });

      // Sempre garante o download para ficar salvo no aparelho
      downloadBlob(blob, backupFilename);

      const textMsg = `Olá! Segue o arquivo de Backup Completo do Diário de Bordo da Saúde de Barra Velha (${dateStr}).\n• Versão: ${APP_VERSION} (${APP_VERSION_DATE})\n• Total de viagens: ${trips.length}\n• Fotos salvas incluídas no arquivo.\nO arquivo (${backupFilename}) foi gerado e baixado no aparelho.`;

      setBackupPayload({
        blob,
        filename: backupFilename,
        summaryText: textMsg,
      });

      setFeedback({
        type: 'success',
        message: 'Backup gerado e baixado no aparelho! Escolha abaixo como deseja enviar (WhatsApp ou Drive).',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: 'Erro ao gerar backup: ' + (err instanceof Error ? err.message : 'Erro desconhecido'),
      });
    } finally {
      setIsExportingBackup(false);
    }
  };

  // IMPORTAR / RESTAURAR BACKUP (COM SUPORTE A VERSÕES ANTERIORES)
  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!confirm('Deseja restaurar este backup? Os dados existentes serão atualizados com as viagens e cadastros do arquivo (suporta backups da versão anterior e da versão atual).')) {
      e.target.value = '';
      return;
    }

    setIsImporting(true);
    setFeedback(null);
    try {
      const text = await file.text();
      const result = await importDatabaseFromJSON(text);
      if (result.success) {
        await onRefreshData();
        setFeedback({ type: 'success', message: result.message });
      } else {
        setFeedback({ type: 'error', message: result.message });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        message: 'Falha ao ler arquivo de backup: ' + (err instanceof Error ? err.message : 'Arquivo corrompido'),
      });
    } finally {
      setIsImporting(false);
      e.target.value = '';
      setTimeout(() => setFeedback(null), 6000);
    }
  };

  // Contagem de fotos no aparelho
  const totalPhotosCount = trips.reduce(
    (acc, t) =>
      acc + (t.damageCheck?.photos?.length || 0) + (t.patientAttendance?.photos?.length || 0),
    0
  );

  return (
    <div className="min-h-screen bg-slate-100 pb-28 pt-2">
      <div className="max-w-md mx-auto px-3 space-y-4">
        {/* Notificação de Feedback */}
        {feedback && (
          <div
            className={`p-3.5 rounded-xl text-xs font-bold flex items-center gap-2 shadow-md animate-in fade-in ${
              feedback.type === 'success'
                ? 'bg-emerald-600 text-white'
                : 'bg-red-600 text-white'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        {/* Bloco 1: CONFIGURAÇÕES GERAIS, LGPD E DESTINOS (WHATSAPP E GOOGLE DRIVE) */}
        <form
          onSubmit={handleSaveConfig}
          className="bg-white p-4 rounded-2xl shadow-xs border border-slate-200 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs uppercase font-extrabold text-blue-900 tracking-wider">
                Ajustes e Destinos do Diário
              </span>
              <div className="flex items-center gap-1">
                <span className="bg-amber-400 text-blue-950 font-black text-[10px] px-1.5 py-0.2 rounded-md shadow-xs">
                  Versão 6
                </span>
                <span className="text-[10px] text-slate-500 font-medium">
                  {APP_VERSION_DATE}
                </span>
              </div>
            </div>
            <span className="text-[10px] font-bold bg-blue-100 text-blue-900 px-2 py-0.5 rounded-full">
              Padrões
            </span>
          </div>

          {/* Origem Padrão */}
          <div>
            <label className="flex items-center gap-1 text-xs font-bold text-slate-700 uppercase mb-1">
              <MapPin className="w-3.5 h-3.5 text-blue-700" />
              <span>Origem Padrão das Viagens</span>
            </label>
            <input
              type="text"
              required
              value={originCity}
              onChange={(e) => setOriginCity(e.target.value)}
              className="w-full h-12 px-3 text-sm font-semibold border-2 border-slate-300 rounded-xl focus:border-blue-700 focus:outline-hidden"
              placeholder="Ex: Barra Velha"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Cidade padrão de partida e retorno do veículo.
            </p>
          </div>

          {/* DESTINOS CONFIGURÁVEIS: GOOGLE DRIVE, E-MAIL E WHATSAPP */}
          <div className="p-3.5 bg-blue-50/80 rounded-2xl border-2 border-blue-200 space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-blue-950 uppercase flex items-center gap-1.5">
                <Share2 className="w-4 h-4 text-blue-700" />
                <span>Destinos para Salvar e Enviar Relatórios</span>
              </span>
              <span className="text-[10px] bg-blue-200 text-blue-900 px-2 py-0.5 rounded-full font-bold">
                Nuvem & E-mail
              </span>
            </div>
            <p className="text-[11px] text-blue-900 leading-tight">
              Configure abaixo para onde seus relatórios em PDF devem ser enviados. Assim os documentos vão direto para a sua nuvem ou e-mail sem precisar ficar guardados ocupando a memória do celular.
            </p>

            {/* 1. Pasta do Google Drive */}
            <div className="bg-white p-3 rounded-xl border border-blue-200 space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-800 flex items-center gap-1">
                  <HardDrive className="w-3.5 h-3.5 text-blue-700" />
                  <span>1. Link da Pasta do Google Drive</span>
                </label>
                {googleDriveFolderUrl && (
                  <button
                    type="button"
                    onClick={() => openGoogleDrive(googleDriveFolderUrl)}
                    className="text-[10px] text-blue-800 font-bold flex items-center gap-0.5 hover:underline"
                  >
                    <ExternalLink className="w-3 h-3" /> Testar abrir pasta
                  </button>
                )}
              </div>
              <input
                type="url"
                value={googleDriveFolderUrl}
                onChange={(e) => setGoogleDriveFolderUrl(e.target.value)}
                placeholder="Ex: https://drive.google.com/drive/folders/..."
                className="w-full h-11 px-3 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:border-blue-700 focus:outline-hidden"
              />
              <p className="text-[10px] text-slate-500">
                Cole o link da pasta do Google Drive onde os relatórios mensais e fotos devem ser arquivados.
              </p>
            </div>

            {/* 2. E-mail de Destino */}
            <div className="bg-white p-3 rounded-xl border border-indigo-200 space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-800 flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-indigo-700" />
                  <span>2. E-mail de Destino (Coordenação / Secretaria)</span>
                </label>
                {destinationEmail && (
                  <button
                    type="button"
                    onClick={() => openEmailClient(destinationEmail, 'Teste de envio - Diário de Bordo Barra Velha')}
                    className="text-[10px] text-indigo-800 font-bold flex items-center gap-0.5 hover:underline"
                  >
                    <ExternalLink className="w-3 h-3" /> Testar e-mail
                  </button>
                )}
              </div>
              <input
                type="email"
                value={destinationEmail}
                onChange={(e) => setDestinationEmail(e.target.value)}
                placeholder="Ex: transporte.saude@barravelha.sc.gov.br ou saulolc@gmail.com"
                className="w-full h-11 px-3 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:border-blue-700 focus:outline-hidden"
              />
              <p className="text-[10px] text-slate-500">
                E-mail para onde o relatório mensal oficial em PDF será disparado.
              </p>
            </div>

            {/* 3. WhatsApp da Chefia */}
            <div className="bg-white p-3 rounded-xl border border-emerald-200 space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-800 flex items-center gap-1">
                  <MessageCircle className="w-3.5 h-3.5 text-emerald-700" />
                  <span>3. WhatsApp da Chefia / Coordenação (Opcional)</span>
                </label>
                {whatsappNumber && (
                  <button
                    type="button"
                    onClick={() => openWhatsApp(whatsappNumber, 'Teste de envio pelo Diário de Bordo da Saúde Barra Velha')}
                    className="text-[10px] text-emerald-800 font-bold flex items-center gap-0.5 hover:underline"
                  >
                    <MessageCircle className="w-3 h-3" /> Testar WhatsApp
                  </button>
                )}
              </div>
              <input
                type="tel"
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                placeholder="Ex: (47) 99999-8888 ou 47999998888"
                className="w-full h-11 px-3 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:border-blue-700 focus:outline-hidden font-mono"
              />
              <p className="text-[10px] text-slate-500">
                Número para envio rápido do arquivo PDF pelo WhatsApp.
              </p>
            </div>
          </div>

          {/* Proteção de Dados - LGPD */}
          <div className="p-3 bg-amber-50/60 rounded-xl border border-amber-200 space-y-3">
            <div className="flex items-center gap-1.5 text-amber-900 font-bold text-xs uppercase">
              <Shield className="w-4 h-4 text-amber-700" />
              <span>Privacidade & LGPD</span>
            </div>

            {/* Toggle 1: Ativar Paciente/Finalidade na Viagem */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex-1">
                <span className="text-xs font-bold text-slate-800 block">
                  Exibir campos de Identificação de Paciente
                </span>
                <span className="text-[11px] text-slate-500 block leading-tight">
                  Desligado por padrão para cumprir a Lei Geral de Proteção de Dados.
                </span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={enablePatientAndPurpose}
                  onChange={(e) => setEnablePatientAndPurpose(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-900"></div>
              </label>
            </div>

            {/* Toggle 2: Incluir Paciente no Relatório */}
            <div className="flex items-center justify-between gap-3 border-t border-amber-200/60 pt-2.5">
              <div className="flex-1">
                <span className="text-xs font-bold text-slate-800 block">
                  Incluir Paciente no Relatório Mensal
                </span>
                <span className="text-[11px] text-slate-500 block leading-tight">
                  Mesmo se ativado na viagem, não sai no PDF/Excel a menos que marcado.
                </span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={includePatientInReport}
                  onChange={(e) => setIncludePatientInReport(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-900"></div>
              </label>
            </div>
          </div>

          <button
            type="submit"
            className="w-full h-12 bg-blue-900 text-white rounded-xl font-bold text-sm flex items-center justify-center gap-1.5 shadow-sm active:bg-blue-800 transition"
          >
            <Save className="w-4 h-4" />
            <span>Salvar Ajustes e Destinos</span>
          </button>
        </form>

        {/* Bloco 2: BACKUP COMPLETO (DADOS + FOTOS) */}
        <div className="bg-white p-4 rounded-2xl shadow-xs border border-slate-200 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="text-xs uppercase font-extrabold text-blue-900 tracking-wider">
              Backup Completo do Diário
            </span>
            <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
              Google Drive / WhatsApp
            </span>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            Gera um arquivo com <strong>todas as viagens, vistorias, comprovantes e fotos</strong>. Ao tocar em fazer backup, você escolhe se deseja enviar pelo <strong>WhatsApp</strong>, salvar no <strong>Google Drive</strong> ou baixar no aparelho.
          </p>

          <div className="p-3 bg-blue-50/60 rounded-xl border border-blue-200 text-xs text-blue-950 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-blue-700" />
              <span>Memória Local do Celular:</span>
            </div>
            <span className="font-bold">
              {trips.length} viagens • {totalPhotosCount} fotos salvas
            </span>
          </div>

          {/* Botão de Fazer Backup (Abre escolha de onde salvar) */}
          <button
            type="button"
            disabled={isExportingBackup}
            onClick={handleStartExportBackup}
            className="w-full h-13 bg-blue-900 hover:bg-blue-800 text-white rounded-xl font-extrabold text-sm flex items-center justify-center gap-2 shadow-md active:scale-98 transition disabled:opacity-50"
          >
            <HardDriveDownload className="w-5 h-5 text-amber-300" />
            <span>{isExportingBackup ? 'Gerando backup...' : 'Fazer Backup (WhatsApp / Drive / Celular)'}</span>
          </button>

          {/* Bloco de Restauração de Backup */}
          <div className="border-t border-slate-200 pt-3 space-y-2">
            <div className="flex items-center gap-1.5 text-slate-800 font-bold text-xs uppercase">
              <RefreshCw className="w-3.5 h-3.5 text-blue-700" />
              <span>Restaurar / Importar Backup</span>
            </div>

            <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-[11px] text-slate-600 leading-tight">
              ✅ <strong>Compatibilidade Total:</strong> Consegue restaurar backups feitos em versões anteriores (v1, v2) e na versão atual ({APP_VERSION}). Qualquer informação nova é inicializada com os padrões para você poder editar quando quiser.
            </div>

            <label className="w-full h-12 bg-slate-100 border-2 border-dashed border-slate-300 hover:bg-slate-200 active:bg-slate-300 text-slate-800 rounded-xl font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition">
              <HardDriveUpload className="w-4 h-4 text-blue-800" />
              <span>{isImporting ? 'Restaurando backup...' : 'Selecionar Arquivo de Backup (.json)'}</span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleImportBackup}
                disabled={isImporting}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* Diagnóstico de Saúde do App */}
        <DiagnosticsPanel />

        {/* Informações Técnicas */}
        <div className="bg-slate-200/60 p-3 rounded-xl border border-slate-300 text-center space-y-1">
          <p className="text-[11px] font-bold text-slate-700">
            Transporte Sanitário Municipal • Barra Velha (SC) • {APP_VERSION} ({APP_VERSION_DATE})
          </p>
          <p className="text-[10px] text-slate-500">
            100% Offline • Banco de Dados IndexedDB • Prancheta Digital de Bordo
          </p>
        </div>
      </div>

      {/* Modal de Escolha de Destino */}
      {backupPayload && (
        <ExportChoiceModal
          isOpen={true}
          blob={backupPayload.blob}
          type="excel"
          title="Backup Completo Gerado com Sucesso"
          subtitle="Escolha onde deseja salvar ou enviar o backup"
          filename={backupPayload.filename}
          settings={settings}
          summaryText={backupPayload.summaryText}
          onUpdateSettings={onUpdateSettings}
          onClose={() => setBackupPayload(null)}
        />
      )}
    </div>
  );
};
