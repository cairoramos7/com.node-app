export interface Env {
    mongoUri: string;
    port: number;
    appUrl: string;
    appOrigins: string[];
    csrfSecret: string;
    sessionTtlHours: number;
    production: boolean;
    smtpUrl: string;
    mailFrom: string;
}

const required = (source: NodeJS.ProcessEnv, name: string): string => {
    const value = source[name];
    if (!value) {
        throw new Error(`Missing required environment variable ${name}`);
    }
    return value;
};

const positiveInteger = (source: NodeJS.ProcessEnv, name: string): number => {
    const value = Number(required(source, name));
    if (!Number.isInteger(value) || value <= 0) {
        throw new Error(`Environment variable ${name} must be a positive integer`);
    }
    return value;
};

export const loadEnv = (source: NodeJS.ProcessEnv): Env => {
    const csrfSecret = required(source, 'CSRF_SECRET');
    if (csrfSecret.length < 32) {
        throw new Error('Environment variable CSRF_SECRET must have at least 32 characters');
    }

    return {
        mongoUri: required(source, 'MONGO_URI'),
        port: positiveInteger(source, 'PORT'),
        appUrl: required(source, 'APP_URL'),
        appOrigins: required(source, 'APP_ORIGINS').split(','),
        csrfSecret,
        sessionTtlHours: positiveInteger(source, 'SESSION_TTL_HOURS'),
        production: required(source, 'NODE_ENV') === 'production',
        smtpUrl: required(source, 'SMTP_URL'),
        mailFrom: required(source, 'MAIL_FROM'),
    };
};
