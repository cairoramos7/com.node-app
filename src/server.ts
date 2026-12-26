import mongoose from 'mongoose';
import { createApp } from '@/app';
import { loadEnv } from '@/config/env';
import { consoleLogger } from '@/shared/infrastructure/console-logger';
import { SmtpMailSender } from '@/shared/infrastructure/mail/smtp-mail-sender';

const start = async (): Promise<void> => {
    const env = loadEnv(process.env);
    await mongoose.connect(env.mongoUri);

    const app = createApp({
        env,
        mail: new SmtpMailSender(env.smtpUrl, env.mailFrom),
        log: consoleLogger,
        limits: { global: 300, sensitive: 10 },
    });
    const server = app.listen(env.port, () => {
        consoleLogger('info', 'Server started', { port: env.port });
    });

    const shutdown = (): void => {
        server.close(() => {
            void mongoose.disconnect();
        });
    };
    process.once('SIGTERM', shutdown);
    process.once('SIGINT', shutdown);
};

void start();
