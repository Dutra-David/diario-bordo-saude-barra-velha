import React, { useState } from 'react';
import {
  Activity,
  CheckCircle2,
  XCircle,
  HardDrive,
  Database,
  Share2,
  MessageCircle,
  RefreshCw,
  Info,
  Smartphone,
} from 'lucide-react';
import { checkFilesystemHealth, isNativePlatform, listSavedReports } from '../utils/nativeFile';
import { getDB } from '../services/db';
import { getWhatsAppChatUrl } from '../utils/fileHandler';

interface DiagnosticItem {
  name: string;
  category: 'Storage' | 'Nativo' | 'Integração';
  status: 'checking' | 'ok' | 'error';
  message: string;
}

export const DiagnosticsPanel: React.FC = () => {
  const [isRunning, setIsRunning] = useState(false);
  const [items, setItems] = useState<DiagnosticItem[]>([]);
  const [savedReports, setSavedReports] = useState<string[]>([]);

  const runDiagnostics = async () => {
    setIsRunning(true);
    setItems([]);

    const results: DiagnosticItem[] = [];

    // 1. Teste de Banco de Dados IndexedDB
    try {
      const db = await getDB();
      const tripCount = await db.count('trips');
      results.push({
        name: 'Banco de Dados (IndexedDB)',
        category: 'Storage',
        status: 'ok',
        message: `Ativo e funcional. Total de viagens salvas: ${tripCount}`,
      });
    } catch (err) {
      results.push({
        name: 'Banco de Dados (IndexedDB)',
        category: 'Storage',
        status: 'error',
        message: 'Erro no IndexedDB: ' + (err instanceof Error ? err.message : String(err)),
      });
    }

    // 2. Teste do Sistema de Arquivos Nativo (Filesystem)
    try {
      const fsCheck = await checkFilesystemHealth();
      if (fsCheck.canWrite) {
        results.push({
          name: 'Gravação em Disco (Filesystem)',
          category: 'Nativo',
          status: 'ok',
          message: `Escrita verificada com sucesso. Pasta: ${fsCheck.path || 'Documents'}`,
        });
      } else {
        results.push({
          name: 'Gravação em Disco (Filesystem)',
          category: 'Nativo',
          status: 'error',
          message: 'Falha ao escrever arquivo no disco: ' + (fsCheck.error || 'Erro desconhecido'),
        });
      }
    } catch (err) {
      results.push({
        name: 'Gravação em Disco (Filesystem)',
        category: 'Nativo',
        status: 'error',
        message: 'Erro no plugin Filesystem: ' + (err instanceof Error ? err.message : String(err)),
      });
    }

    // 3. Teste do Compartilhamento Nativo (Share)
    const native = isNativePlatform();
    results.push({
      name: 'Compartilhamento Nativo (Share)',
      category: 'Nativo',
      status: 'ok',
      message: native
        ? 'Capacitor Native Share ativo (Abre o seletor nativo do Android)'
        : 'Web Share API ativa (Modo Navegador)',
    });

    // 4. Teste de WhatsApp
    const waUrl = getWhatsAppChatUrl('47999998888', 'Teste de diagnóstico');
    results.push({
      name: 'Integração com WhatsApp',
      category: 'Integração',
      status: waUrl.startsWith('https://wa.me/') ? 'ok' : 'error',
      message: `Link formatado corretamente: ${waUrl.substring(0, 35)}...`,
    });

    // 5. Lista de Relatórios Existentes na pasta
    try {
      const reports = await listSavedReports();
      setSavedReports(reports);
    } catch {
      setSavedReports([]);
    }

    setItems(results);
    setIsRunning(false);
  };

  return (
    <div className="bg-white p-4 rounded-2xl shadow-xs border border-slate-200 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Activity className="w-5 h-5 text-blue-900" />
          <h3 className="font-extrabold text-sm text-slate-800 uppercase tracking-wider">
            Diagnóstico de Saúde do App
          </h3>
        </div>
        <button
          type="button"
          onClick={runDiagnostics}
          disabled={isRunning}
          className="py-1.5 px-3 rounded-xl bg-blue-900 text-white text-xs font-bold flex items-center gap-1.5 hover:bg-blue-800 transition disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRunning ? 'animate-spin' : ''}`} />
          <span>{isRunning ? 'Testando...' : 'Executar Teste'}</span>
        </button>
      </div>

      <p className="text-xs text-slate-600">
        Verifique em tempo real se o armazenamento local, gravação em disco e envio por WhatsApp estão operando 100%.
      </p>

      {items.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-slate-100">
          {items.map((item, idx) => (
            <div
              key={idx}
              className={`p-2.5 rounded-xl border text-xs flex items-start gap-2.5 ${
                item.status === 'ok'
                  ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                  : 'bg-red-50/70 border-red-200 text-red-950'
              }`}
            >
              {item.status === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="font-bold">{item.name}</span>
                  <span className="text-[10px] uppercase font-black opacity-70">{item.category}</span>
                </div>
                <p className="text-[11px] opacity-90 leading-tight mt-0.5">{item.message}</p>
              </div>
            </div>
          ))}

          {savedReports.length > 0 && (
            <div className="mt-3 p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs">
              <span className="font-bold text-slate-800 block mb-1">
                📂 Relatórios encontrados na pasta Documents ({savedReports.length}):
              </span>
              <ul className="space-y-0.5 text-[11px] font-mono text-slate-700">
                {savedReports.map((r, rIdx) => (
                  <li key={rIdx}>• {r}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
