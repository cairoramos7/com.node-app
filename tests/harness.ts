import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '@/app';
import { loadEnv } from '@/config/env';
import { Mail, MailSender } from '@/shared/domain/mail-sender';

export class FakeMail extends MailSender {
    readonly sent: Mail[] = [];

    async send(mail: Mail): Promise<void> {
        this.sent.push(mail);
    }
}

export const env = loadEnv({
    MONGO_URI: 'mongodb://unused',
    PORT: '3000',
    APP_URL: 'http://localhost:3000',
    APP_ORIGINS: 'http://localhost:3000',
    CSRF_SECRET: 'test-only-csrf-secret-0123456789012345',
    SESSION_TTL_HOURS: '1',
    NODE_ENV: 'test',
    SMTP_URL: 'smtp://localhost:1025',
    MAIL_FROM: 'test@example.test',
});

export const startHarness = async (limits = { global: 1000, sensitive: 1000 }) => {
    const mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri());
    await mongoose.syncIndexes();
    const mail = new FakeMail();
    const app = createApp({ env, mail, log: () => {}, limits });
    await Promise.all(
        Object.values(mongoose.models).map((model) => {
            return model.init();
        })
    );

    const visitor = async () => {
        const agent = request.agent(app);
        const response = await agent.get('/api/auth/csrf');
        agent.set('x-csrf-token', response.body.data.token);
        return agent;
    };

    const signedIn = async (email: string, password = 'Passw0rdOk') => {
        const agent = await visitor();
        await agent.post('/api/auth/register').send({ name: 'Ana', email, password });
        await agent.post('/api/auth/login').send({ email, password });
        return agent;
    };

    const stop = async (): Promise<void> => {
        await mongoose.disconnect();
        await mongo.stop();
    };

    return { app, mail, visitor, signedIn, stop };
};
