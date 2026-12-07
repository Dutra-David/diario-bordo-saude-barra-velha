/**
 * Structured Logger para Diário de Bordo Saúde Barra Velha
 * Níveis: debug, info, warn, error
 * Inclui correlationId automático, timestamp ISO, contexto
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogEntry {
  timestamp: string;
  level: LogLevel;
  correlationId: string;
  component: string;
  message: string;
  data?: Record<string, unknown>;
  stack?: string;
}

class Logger {
  private static instance: Logger;
  private logs: LogEntry[] = [];
  private maxLogs = 200;
  private componentContext = 'App';

  private constructor() {}

  static getInstance(): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger();
    }
    return Logger.instance;
  }

  setComponent(component: string): void {
    this.componentContext = component;
  }

  private generateCorrelationId(): string {
    return `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  }

  private createEntry(level: LogLevel, message: string, data?: Record<string, unknown>, error?: Error): LogEntry {
    return {
      timestamp: new Date().toISOString(),
      level,
      correlationId: this.generateCorrelationId(),
      component: this.componentContext,
      message,
      data,
      stack: error?.stack,
    };
  }

  private output(entry: LogEntry): void {
    // Armazenar em memória (últimos N)
    this.logs.push(entry);
    if (this.logs.length > this.maxLogs) {
      this.logs.shift();
    }

    // Console output formatado
    const prefix = `[${entry.level.toUpperCase()}] ${entry.correlationId} [${entry.component}]`;
    
    switch (entry.level) {
      case 'debug':
        console.debug(prefix, entry.message, entry.data || '');
        break;
      case 'info':
        console.info(prefix, entry.message, entry.data || '');
        break;
      case 'warn':
        console.warn(prefix, entry.message, entry.data || '');
        break;
      case 'error':
        console.group(`🔴 ${prefix}`);
        console.error('Message:', entry.message);
        if (entry.data) console.error('Data:', entry.data);
        if (entry.stack) console.error('Stack:', entry.stack);
        console.groupEnd();
        break;
    }

    // Persistir erros em sessionStorage para relatório
    if (entry.level === 'error') {
      try {
        const errorLogs = JSON.parse(sessionStorage.getItem('error_logs') || '[]');
        errorLogs.push(entry);
        if (errorLogs.length > 50) errorLogs.shift();
        sessionStorage.setItem('error_logs', JSON.stringify(errorLogs));
      } catch {
        // Ignorar erros de storage
      }
    }
  }

  debug(message: string, data?: Record<string, unknown>): void {
    this.output(this.createEntry('debug', message, data));
  }

  info(message: string, data?: Record<string, unknown>): void {
    this.output(this.createEntry('info', message, data));
  }

  warn(message: string, data?: Record<string, unknown>): void {
    this.output(this.createEntry('warn', message, data));
  }

  error(message: string, data?: Record<string, unknown>, error?: Error): void {
    this.output(this.createEntry('error', message, data, error));
  }

  // Método conveniente para logging de operações assíncronas
  async trackAsync<T>(
    operation: string,
    fn: () => Promise<T>,
    context?: Record<string, unknown>
  ): Promise<T> {
    const startTime = performance.now();
    this.info(`Iniciando: ${operation}`, context);
    
    try {
      const result = await fn();
      const duration = Math.round(performance.now() - startTime);
      this.info(`Concluído: ${operation}`, { ...context, durationMs: duration });
      return result;
    } catch (err) {
      const duration = Math.round(performance.now() - startTime);
      this.error(`Falhou: ${operation}`, { ...context, durationMs: duration }, err instanceof Error ? err : new Error(String(err)));
      throw err;
    }
  }

  // Obter logs recentes (para debug/report)
  getRecentLogs(count = 50): LogEntry[] {
    return this.logs.slice(-count);
  }

  // Obter apenas erros
  getErrors(): LogEntry[] {
    return this.logs.filter(l => l.level === 'error');
  }

  // Limpar logs
  clear(): void {
    this.logs = [];
  }

  // Exportar logs para download/relatório
  exportLogs(): string {
    return JSON.stringify(this.logs, null, 2);
  }
}

// Instância singleton
export const logger = Logger.getInstance();

// Helper para criar logger com contexto de componente
export function createComponentLogger(component: string) {
  const log = Logger.getInstance();
  return {
    setComponent: () => log.setComponent(component),
    debug: (msg: string, data?: Record<string, unknown>) => {
      log.setComponent(component);
      log.debug(msg, data);
    },
    info: (msg: string, data?: Record<string, unknown>) => {
      log.setComponent(component);
      log.info(msg, data);
    },
    warn: (msg: string, data?: Record<string, unknown>) => {
      log.setComponent(component);
      log.warn(msg, data);
    },
    error: (msg: string, data?: Record<string, unknown>, err?: Error) => {
      log.setComponent(component);
      log.error(msg, data, err);
    },
    trackAsync: log.trackAsync.bind(log),
  };
}

// Hook React opcional (se usar)
export function useLogger(component: string) {
  const log = createComponentLogger(component);
  return log;
}

export default logger;