export type Logger = (
    level: 'info' | 'warn' | 'error',
    message: string,
    context?: Record<string, unknown>
) => void;
