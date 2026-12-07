import React, { useEffect, useState } from 'react';
import {
  X,
  Share2,
  Download,
  FileText,
  CheckCircle2,
  HardDrive,
  Mail,
  MessageCircle,
  Copy,
  Check,
} from 'lucide-react';
import {
  downloadBlob,
  shareFileOnly,
  openGoogleDriveDirect,
  openEmailClient,
  openWhatsAppChatDirect,
} from '../utils/fileHandler';

interface TextViewerModalProps {
  isOpen: boolean;
  blob: Blob | null;
  filename: string;
  title?: string;
  subtitle?: string;
  googleDriveFolderUrl?: string;
  destinationEmail?: string;
  whatsappNumber?: string;
  onClose: () => void;
}

export const TextViewerModal: React.FC<TextViewerModalProps> = ({
  isOpen,
  blob,
  filename,
  title = 'Relatório Oficial em Texto',
  subtitle,
  googleDriveFolderUrl,
  destinationEmail,
  whatsappNumber,
  onClose,
}) => {
  const [textContent, setTextContent] = useState<string>('Carregando conteúdo do relatório...');
  const [isSharing, setIsSharing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (blob) {
      blob.text().then((text) => {
        setTextContent(text);
      }).catch((err) => {
        setTextContent('Erro ao ler conteúdo do relatório: ' + err.message);
      });
    }
  }, [blob]);

  if (!isOpen || !blob) return null;

  // Copiar texto para a área de transferência
  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(textContent);
      setCopied(true);
      setNotice('Relatório copiado para a área de transferência!');
      setTimeout(() => setCopied(false), 3000);
    } catch {
      setNotice('Falha ao copiar texto.');
    }
  };

  // Salvar / Baixar arquivo .txt
  const handleDownload = async () => {
    const res = await downloadBlob(blob, filename);
    if (res.success && res.path) {
      setNotice(`Arquivo salvo com sucesso em: ${res.path}`);
    } else {
      setNotice('Arquivo baixado no aparelho.');
    }
  };

  // Compartilhar arquivo .txt ou enviar ao Drive
  const handleShare = async () => {
    setIsSharing(true);
    setNotice(null);
    try {
      const res = await shareFileOnly(blob, filename);
      if (res.success && !res.cancelled) {
        setNotice('Relatório compartilhado com sucesso!');
      } else if (!res.success) {
        downloadBlob(blob, filename);
        setNotice('Arquivo baixado! (Compartilhamento direto indisponível neste navegador).');
      }
    } catch {
      downloadBlob(blob, filename);
      setNotice('Arquivo baixado no aparelho.');
    } finally {
      setIsSharing(false);
    }
  };

  // Enviar no WhatsApp com resumo do relatório
  const handleSendWhatsApp = () => {
    const summaryMsg = `*Diário de Bordo - Barra Velha (SC)*\n📄 Relatório: ${filename}\n\nResumo gerado com sucesso. Veja o arquivo em anexo ou copiado.`;
    openWhatsAppChatDirect(whatsappNumber, summaryMsg);
    setNotice('WhatsApp aberto para envio!');
  };

  // Enviar por E-mail
  const handleSendEmail = () => {
    openEmailClient(
      destinationEmail,
      `Relatório Diário de Bordo Saúde Barra Velha - ${filename}`,
      `Olá,\n\nSegue em anexo o relatório oficial em texto do Diário de Bordo do Transporte Sanitário de Barra Velha (${filename}).\n\nAtenciosamente,`
    );
    setNotice('Cliente de e-mail aberto!');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in">
      <div className="bg-white rounded-3xl w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
        {/* Cabeçalho */}
        <div className="bg-blue-900 text-white p-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-blue-800 border border-blue-700 flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h3 className="font-black text-base tracking-tight leading-tight">{title}</h3>
              <p className="text-xs text-blue-200 leading-none mt-1">
                {subtitle || 'Visualização completa do relatório formatado'}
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
              Relatório Gerado com Sucesso:
            </span>
            <span className="font-mono font-bold text-emerald-900 truncate block text-xs">
              {filename}
            </span>
          </div>
        </div>

        {notice && (
          <div className="px-3 py-2 bg-blue-50 border-b border-blue-200 text-blue-950 text-xs font-semibold flex items-center gap-2 shrink-0 animate-in fade-in">
            <span className="flex-1 text-[11px] leading-tight">{notice}</span>
          </div>
        )}

        {/* Corpo: Visualizador de Texto Formatado */}
        <div className="p-3 bg-slate-900 text-emerald-400 font-mono text-[11px] leading-relaxed overflow-y-auto flex-1 max-h-[40vh] select-text whitespace-pre-wrap border-b border-slate-200 shadow-inner">
          {textContent}
        </div>

        {/* Ações e Compartilhamento */}
        <div className="p-4 bg-slate-50 space-y-2.5 shrink-0">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleCopyText}
              className="py-2.5 px-3 rounded-xl bg-white border border-slate-300 text-slate-800 text-xs font-bold flex items-center justify-center gap-2 hover:bg-slate-100 transition shadow-xs"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-slate-600" />}
              <span>{copied ? 'Copiado!' : 'Copiar Texto'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownload}
              className="py-2.5 px-3 rounded-xl bg-blue-900 text-white text-xs font-bold flex items-center justify-center gap-2 hover:bg-blue-800 transition shadow-xs"
            >
              <Download className="w-4 h-4 text-amber-300" />
              <span>Baixar Arquivo (.txt)</span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              disabled={isSharing}
              onClick={handleShare}
              className="py-2 px-2 rounded-xl bg-indigo-600 text-white text-[11px] font-bold flex flex-col items-center justify-center gap-1 hover:bg-indigo-700 transition shadow-xs"
            >
              <Share2 className="w-4 h-4 text-indigo-200" />
              <span>Compartilhar</span>
            </button>

            <button
              type="button"
              onClick={handleSendWhatsApp}
              className="py-2 px-2 rounded-xl bg-emerald-600 text-white text-[11px] font-bold flex flex-col items-center justify-center gap-1 hover:bg-emerald-700 transition shadow-xs"
            >
              <MessageCircle className="w-4 h-4 text-emerald-200" />
              <span>WhatsApp</span>
            </button>

            <button
              type="button"
              onClick={handleSendEmail}
              className="py-2 px-2 rounded-xl bg-amber-600 text-white text-[11px] font-bold flex flex-col items-center justify-center gap-1 hover:bg-amber-700 transition shadow-xs"
            >
              <Mail className="w-4 h-4 text-amber-200" />
              <span>E-mail</span>
            </button>
          </div>

          {googleDriveFolderUrl && (
            <button
              type="button"
              onClick={() => openGoogleDriveDirect(googleDriveFolderUrl)}
              className="w-full py-2 px-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs font-bold flex items-center justify-center gap-2 hover:bg-blue-100 transition"
            >
              <HardDrive className="w-4 h-4 text-blue-700" />
              <span>Abrir Pasta do Google Drive</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-300 transition mt-1"
          >
            Fechar Janela
          </button>
        </div>
      </div>
    </div>
  );
};
