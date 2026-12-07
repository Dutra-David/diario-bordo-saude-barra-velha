import React, { useState } from 'react';
import {
  X,
  HardDrive,
  Mail,
  MessageCircle,
  Download,
  Share2,
  CheckCircle2,
  Settings,
  FileText,
  AlertCircle,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import type { AppSettings } from '../types';
import {
  downloadBlob,
  openEmailClient,
  openWhatsAppChatDirect,
  openGoogleDriveDirect,
  shareFileOnly,
} from '../utils/fileHandler';

interface ExportChoiceModalProps {
  isOpen: boolean;
  blob: Blob | null;
  type?: 'pdf' | 'excel' | 'text';
  title: string;
  subtitle?: string;
  filename: string;
  settings: AppSettings;
  summaryText?: string;
  onUpdateSettings: (newSettings: AppSettings) => Promise<void>;
  onClose: () => void;
}

export const ExportChoiceModal: React.FC<ExportChoiceModalProps> = ({
  isOpen,
  blob,
  type = 'pdf',
  title,
  subtitle,
  filename,
  settings,
  onUpdateSettings,
  onClose,
}) => {
  if (!isOpen || !blob) return null;

  const [isSharing, setIsSharing] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [isEditingSettings, setIsEditingSettings] = useState(false);
  const [driveUrl, setDriveUrl] = useState(settings.googleDriveFolderUrl || '');
  const [destEmail, setDestEmail] = useState(settings.destinationEmail || '');
  const [whatsappNum, setWhatsappNum] = useState(settings.whatsappNumber || '');
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  const hasDrive = !!(settings.googleDriveFolderUrl && settings.googleDriveFolderUrl.trim());
  const hasEmail = !!(settings.destinationEmail && settings.destinationEmail.trim());
  const hasWhatsapp = !!(settings.whatsappNumber && settings.whatsappNumber.trim());

  // Labels dinâmicos baseados no tipo de arquivo
  const fileTypeLabel = type === 'excel' ? 'Planilha' : type === 'text' ? 'Texto' : 'PDF';
  const fileTypeLabelLower = type === 'excel' ? 'planilha' : type === 'text' ? 'texto' : 'PDF';

  // Compartilha o arquivo diretamente (menu nativo do sistema: Drive, Gmail, WhatsApp, etc.)
  const handleShareFile = async () => {
    setIsSharing(true);
    setStatusNotice(null);
    try {
      const res = await shareFileOnly(blob, filename);
      if (res.success && !res.cancelled) {
        setStatusNotice(`Relatório ${fileTypeLabelLower} compartilhado com sucesso!`);
      } else {
        downloadBlob(blob, filename);
        setStatusNotice('Relatório baixado com sucesso na pasta Downloads do aparelho!');
      }
    } catch (err) {
      downloadBlob(blob, filename);
      setStatusNotice('Relatório baixado com sucesso na pasta Downloads do aparelho!');
    } finally {
      setIsSharing(false);
    }
  };

  // Abrir pasta configurada no Google Drive
  const handleOpenGoogleDrive = () => {
    openGoogleDriveDirect(settings.googleDriveFolderUrl);
    setStatusNotice('Pasta do Google Drive aberta na tela!');
  };

  // Disparar cliente de e-mail com destinatário e assunto
  const handleSendEmailClient = () => {
    openEmailClient(
      settings.destinationEmail,
      `Relatório Diário de Bordo Saúde Barra Velha - ${filename}`,
      `Olá!\n\nSegue o relatório oficial em PDF do Diário de Bordo do Transporte Sanitário de Barra Velha (${filename}).\n\nTodas as vistorias com fotos e registros de viagens estão contidas no documento.`
    );
    setStatusNotice(
      hasEmail
        ? `Cliente de e-mail aberto para ${settings.destinationEmail}!`
        : 'Cliente de e-mail aberto!'
    );
  };

  // Salvar destinos inline
  const handleSaveInlineSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingSettings(true);
    try {
      await onUpdateSettings({
        ...settings,
        googleDriveFolderUrl: driveUrl.trim(),
        destinationEmail: destEmail.trim(),
        whatsappNumber: whatsappNum.trim(),
      });
      setIsEditingSettings(false);
      setStatusNotice('Destinos atualizados com sucesso!');
    } catch {
      setStatusNotice('Erro ao salvar destinos. Tente novamente.');
    } finally {
      setIsSavingSettings(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-end sm:items-center justify-center p-3 sm:p-4 animate-in fade-in">
      <div className="bg-white rounded-3xl w-full max-w-md max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
        {/* Cabeçalho */}
        <div className="bg-blue-900 text-white p-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-blue-800 border border-blue-700 flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5 text-red-300" />
            </div>
            <div>
              <h3 className="font-black text-base tracking-tight leading-tight">{title}</h3>
              <p className="text-xs text-blue-200 leading-none mt-1">
                {subtitle || 'Salvar no Google Drive ou Enviar por E-mail'}
              </p>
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

        {/* Notificação de Sucesso */}
        <div className="p-3 bg-emerald-50 border-b border-emerald-200 text-xs flex items-center gap-2.5 text-emerald-950 font-semibold shrink-0">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <div className="flex-1 min-w-0">
            <span className="block text-[11px] text-emerald-800 uppercase font-black">
              {fileTypeLabel} Oficial Gerado:
            </span>
            <span className="font-mono font-bold text-emerald-900 truncate block text-xs">
              {filename}
            </span>
          </div>
        </div>

        {statusNotice && (
          <div className="px-3 py-2 bg-blue-50 border-b border-blue-200 text-blue-950 text-xs font-semibold flex items-center gap-2 shrink-0 animate-in fade-in">
            <AlertCircle className="w-4 h-4 text-blue-600 shrink-0" />
            <span className="flex-1 text-[11px] leading-tight">{statusNotice}</span>
          </div>
        )}

        {/* Corpo de Ações */}
        <div className="p-3.5 space-y-3 overflow-y-auto flex-1">
          {/* DESTINO 1: GOOGLE DRIVE */}
          <div className="p-3.5 rounded-2xl bg-blue-50/80 border-2 border-blue-300 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-800 text-white flex items-center justify-center font-bold shadow-xs">
                  <HardDrive className="w-4.5 h-4.5 text-amber-300" />
                </div>
                <div>
                  <span className="text-xs font-black text-blue-950 uppercase block leading-none">
                    1. Salvar no Google Drive
                  </span>
                  <span className="text-[10px] text-blue-800 block mt-0.5 font-medium truncate max-w-[210px]">
                    {hasDrive ? 'Pasta configurada nos Ajustes' : 'Salvar na sua nuvem sem ocupar o celular'}
                  </span>
                </div>
              </div>
              <span className="text-[10px] bg-blue-200 text-blue-900 font-bold px-2 py-0.5 rounded-full">
                Nuvem
              </span>
            </div>

            {/* Ação 1: Salvar no Google Drive */}
            <button
              type="button"
              disabled={isSharing}
              onClick={() => handleShareFile()}
              className="w-full h-12 bg-blue-900 hover:bg-blue-800 active:bg-blue-950 text-white font-extrabold text-sm rounded-xl flex items-center justify-center gap-2 shadow-md transition disabled:opacity-50"
            >
              {isSharing ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <HardDrive className="w-5 h-5 text-amber-300" />
              )}
              <span>Salvar {fileTypeLabel} no Google Drive</span>
            </button>

            {/* Ação 2: Abrir a pasta do Drive diretamente */}
            <button
              type="button"
              onClick={handleOpenGoogleDrive}
              className="w-full h-9 bg-white border border-blue-300 hover:bg-blue-50 text-blue-900 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition"
            >
              <ExternalLink className="w-3.5 h-3.5 text-blue-700" />
              <span>
                {hasDrive ? 'Abrir Minha Pasta do Google Drive' : 'Abrir Google Drive no Navegador'}
              </span>
            </button>
          </div>

          {/* DESTINO 2: E-MAIL */}
          <div className="p-3.5 rounded-2xl bg-indigo-50/80 border-2 border-indigo-300 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-indigo-800 text-white flex items-center justify-center font-bold shadow-xs">
                  <Mail className="w-4.5 h-4.5 text-amber-300" />
                </div>
                <div>
                  <span className="text-xs font-black text-indigo-950 uppercase block leading-none">
                    2. Enviar por E-mail
                  </span>
                  <span className="text-[10px] text-indigo-800 block mt-0.5 font-medium truncate max-w-[210px]">
                    {hasEmail ? `Para: ${settings.destinationEmail}` : 'Disparar para a coordenação por e-mail'}
                  </span>
                </div>
              </div>
              <span className="text-[10px] bg-indigo-200 text-indigo-900 font-bold px-2 py-0.5 rounded-full">
                E-mail
              </span>
            </div>

            {/* Ação: Compartilhar arquivo direto no aplicativo de E-mail / Gmail */}
            <button
              type="button"
              disabled={isSharing}
              onClick={() => handleShareFile()}
              className="w-full h-12 bg-indigo-700 hover:bg-indigo-800 active:bg-indigo-900 text-white font-extrabold text-sm rounded-xl flex items-center justify-center gap-2 shadow-md transition disabled:opacity-50"
            >
              {isSharing ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Mail className="w-5 h-5 text-amber-300" />
              )}
              <span>Enviar {fileTypeLabel} por E-mail / Gmail</span>
            </button>

            {/* Ação secundária: abrir cliente de email */}
            <button
              type="button"
              onClick={handleSendEmailClient}
              className="w-full h-8 text-[11px] font-bold text-indigo-800 hover:text-indigo-950 flex items-center justify-center gap-1 underline underline-offset-2"
            >
              <span>Abrir mensagem no aplicativo de e-mail</span>
            </button>
          </div>

          {/* DESTINO 3: WHATSAPP */}
          <div className="p-3 rounded-2xl bg-emerald-50/80 border border-emerald-300 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <MessageCircle className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-bold text-emerald-950 block truncate">
                  WhatsApp
                </span>
                <span className="text-[10px] text-emerald-800 block truncate">
                  {hasWhatsapp ? `Chefia: ${settings.whatsappNumber}` : `Enviar ${fileTypeLabelLower} direto`}
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={isSharing}
              onClick={() => handleShareFile()}
              className="h-9 px-3 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shrink-0 transition"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Enviar no WhatsApp</span>
            </button>
          </div>

          {/* DESTINO 4: BAIXAR NO APARELHO (SOMENTE SE O USUÁRIO QUISER) */}
          <div className="p-2.5 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold text-slate-700 block">
                Salvar Cópia Local no Aparelho
              </span>
              <span className="text-[10px] text-slate-500 block">
                Baixa na pasta Downloads do celular
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                downloadBlob(blob, filename);
                setStatusNotice(`Arquivo ${fileTypeLabelLower} baixado na pasta Downloads do celular!`);
              }}
              className="h-8 px-2.5 rounded-lg bg-white border border-slate-300 text-slate-800 font-bold text-[11px] flex items-center gap-1 active:bg-slate-50 transition"
            >
              <Download className="w-3.5 h-3.5 text-slate-600" />
              <span>Baixar Cópia</span>
            </button>
          </div>

          {/* BLOCO 5: CONFIGURAÇÃO RÁPIDA DE DESTINOS */}
          <div className="border border-slate-200 rounded-2xl overflow-hidden bg-slate-50">
            <button
              type="button"
              onClick={() => setIsEditingSettings(!isEditingSettings)}
              className="w-full p-2.5 flex items-center justify-between text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
            >
              <span className="flex items-center gap-1.5">
                <Settings className="w-3.5 h-3.5 text-blue-700" />
                <span>Configurar Pasta do Google Drive e E-mail</span>
              </span>
              <span className="text-[10px] text-blue-800 font-extrabold bg-blue-100 px-2 py-0.5 rounded-full">
                {isEditingSettings ? 'Recolher' : 'Ajustar'}
              </span>
            </button>

            {isEditingSettings && (
              <form onSubmit={handleSaveInlineSettings} className="p-3 border-t border-slate-200 space-y-2.5 bg-white">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Link da Pasta do Google Drive
                  </label>
                  <input
                    type="url"
                    placeholder="https://drive.google.com/drive/folders/..."
                    value={driveUrl}
                    onChange={(e) => setDriveUrl(e.target.value)}
                    className="w-full h-9 px-2.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-hidden focus:border-blue-700"
                  />
                  <span className="text-[10px] text-slate-500 block mt-0.5">
                    Cole o link da pasta de relatórios do Google Drive da Saúde.
                  </span>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    E-mail de Destino (Coordenação / Secretaria)
                  </label>
                  <input
                    type="email"
                    placeholder="Ex: transporte.saude@barravelha.sc.gov.br"
                    value={destEmail}
                    onChange={(e) => setDestEmail(e.target.value)}
                    className="w-full h-9 px-2.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-hidden focus:border-blue-700"
                  />
                  <span className="text-[10px] text-slate-500 block mt-0.5">
                    E-mail padrão para envio do relatório.
                  </span>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    WhatsApp da Coordenação (Opcional)
                  </label>
                  <input
                    type="tel"
                    placeholder="Ex: 47999998888"
                    value={whatsappNum}
                    onChange={(e) => setWhatsappNum(e.target.value)}
                    className="w-full h-9 px-2.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-hidden focus:border-blue-700"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSavingSettings}
                  className="w-full h-9 bg-blue-900 text-white font-bold text-xs rounded-lg active:bg-blue-950 transition"
                >
                  {isSavingSettings ? 'Salvando...' : 'Salvar Destinos'}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Rodapé */}
        <div className="p-3 bg-slate-100 border-t border-slate-200 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs transition"
          >
            Concluir / Fechar
          </button>
        </div>
      </div>
    </div>
  );
};



