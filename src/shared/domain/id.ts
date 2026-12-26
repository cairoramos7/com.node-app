import { randomBytes } from 'crypto';
import { DomainException } from '@/shared/domain/domain.exception';

const PATTERN = /^[a-f0-9]{24}$/;

export const newId = (): string => {
    return randomBytes(12).toString('hex');
};

export const parseId = (value: unknown): string => {
    if (typeof value !== 'string' || !PATTERN.test(value)) {
        throw new DomainException('invalid_id', 'Invalid id');
    }
    return value;
};
