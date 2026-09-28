type LogLevel = 'info' | 'warn' | 'error';

type LogContext = Record<string, unknown>;

export function getRequestId(request?: Request): string {
  const headerValue = request?.headers.get('x-request-id');
  if (headerValue && headerValue.trim()) {
    return headerValue.trim();
  }

  return `req_${Date.now()}_${Math.random().toString(16).slice(2, 10)}`;
}

export function serializeError(error: unknown) {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      stack: error.stack,
    };
  }

  return { value: String(error) };
}

function write(level: LogLevel, message: string, context: LogContext = {}) {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...context,
  };

  const payload = JSON.stringify(entry);

  if (level === 'error') {
    console.error(payload);
    return;
  }

  if (level === 'warn') {
    console.warn(payload);
    return;
  }

  console.log(payload);
}

export const logger = {
  info: (message: string, context?: LogContext) => write('info', message, context),
  warn: (message: string, context?: LogContext) => write('warn', message, context),
  error: (message: string, context?: LogContext) => write('error', message, context),
};
