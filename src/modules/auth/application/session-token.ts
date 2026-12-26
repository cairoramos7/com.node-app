import { createHash, randomBytes } from 'crypto';

export const newSessionToken = (): string => {
    return randomBytes(32).toString('hex');
};

export const sessionIdOf = (token: string): string => {
    return createHash('sha256').update(token).digest('hex');
};
