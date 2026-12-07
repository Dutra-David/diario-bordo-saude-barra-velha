import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Bug, ExternalLink, X } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  correlationId: string;
}

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo, correlationId: string) => void;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    error: null,
    errorInfo: null,
    correlationId: '',
  };

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    const correlationId = this.generateCorrelationId();
    
    this.setState({
      error,
      errorInfo,
      correlationId,
    });

    // Log structured error
    this.logError(error, errorInfo, correlationId);

    // Call optional callback
    if (this.props.onError) {
      this.props.onError(error, errorInfo, correlationId);
    }
  }

  private generateCorrelationId(): string {
    return `err_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  }

  private logError(error: Error, errorInfo: ErrorInfo | null, correlationId: string): void {
    const logEntry = {
      timestamp: new Date().toISOString(),
      level: 'error',
      correlationId,
      component: 'ErrorBoundary',
      message: error.message,
      stack: error.stack,
      componentStack: errorInfo?.componentStack,
      userAgent: navigator.userAgent,
      url: window.location.href,
    };

    // Console output with formatting
    console.group(`🔴 [ERROR] ${correlationId}`);
    console.error('Message:', error.message);
    console.error('Stack:', error.stack);
    console.error('Component Stack:', errorInfo?.componentStack);
    console.error('Context:', {
      url: window.location.href,
      userAgent: navigator.userAgent,
      timestamp: logEntry.timestamp,
    });
    console.groupEnd();

    // Store in sessionStorage for potential reporting
    try {
      const errorLogs = JSON.parse(sessionStorage.getItem('error_logs') || '[]');
      errorLogs.push(logEntry);
      // Keep only last 50 errors
      if (errorLogs.length > 50) errorLogs.shift();
      sessionStorage.setItem('error_logs', JSON.stringify(errorLogs));
    } catch {
      // Ignore storage errors
    }
  }

  private handleReload = (): void => {
    window.location.reload();
  };

  private handleReportError = (): void => {
    const { error, correlationId } = this.state;
    const subject = encodeURIComponent(`Erro no Diário de Bordo - ${correlationId}`);
    const body = encodeURIComponent(
      `Correlation ID: ${correlationId}\n` +
      `Timestamp: ${new Date().toISOString()}\n` +
      `URL: ${window.location.href}\n` +
      `User Agent: ${navigator.userAgent}\n\n` +
      `Error: ${error?.message}\n` +
      `Stack: ${error?.stack}\n` +
      `Component Stack: ${this.state.errorInfo?.componentStack}`
    );
    window.location.href = `mailto:suporte@barravelha.sc.gov.br?subject=${subject}&body=${body}`;
  };

  private handleDismiss = (): void => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      correlationId: '',
    });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      // Custom fallback provided
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // Default fallback UI
      return (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center gap-3 p-3 bg-red-50 border border-red-200 rounded-xl">
              <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <h2 className="font-black text-red-900 text-base">Algo deu errado</h2>
                <p className="text-xs text-red-700 mt-0.5">Ocorreu um erro inesperado no aplicativo</p>
              </div>
            </div>

            <div className="bg-slate-50 rounded-xl p-3 text-xs font-mono text-slate-700 space-y-1 max-h-32 overflow-auto">
              <p className="font-bold">Correlation ID:</p>
              <p className="break-all">{this.state.correlationId}</p>
              <p className="font-bold mt-2">Erro:</p>
              <p className="break-all">{this.state.error?.message || 'Desconhecido'}</p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <button
                onClick={this.handleReload}
                className="flex-1 h-11 bg-blue-900 hover:bg-blue-800 text-white font-black rounded-xl flex items-center justify-center gap-2 transition"
              >
                <RefreshCw className="w-5 h-5" />
                <span>Recarregar App</span>
              </button>

              <button
                onClick={this.handleReportError}
                className="flex-1 h-11 bg-amber-500 hover:bg-amber-600 text-white font-black rounded-xl flex items-center justify-center gap-2 transition"
              >
                <Bug className="w-5 h-5" />
                <span>Reportar Erro</span>
              </button>

              <button
                onClick={this.handleDismiss}
                className="h-11 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl flex items-center justify-center gap-2 transition"
              >
                <X className="w-5 h-5" />
                <span>Dispensar</span>
              </button>
            </div>

            <p className="text-[10px] text-slate-500 text-center">
              Este erro foi registrado automaticamente. O Correlation ID ajuda a equipe técnica a investigar.
            </p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;