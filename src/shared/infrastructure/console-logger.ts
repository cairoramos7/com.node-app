import { Logger } from '@/shared/domain/logger';

export const consoleLogger: Logger = (level, message, context) => {
    const line = JSON.stringify({ time: new Date().toISOString(), level, message, ...context });
    process.stdout.write(`${line}\n`);
};
