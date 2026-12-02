import { DomainException } from './domain.exception.js';

export class InvalidException extends DomainException {
    constructor(message: string) {
        super(`Invalid argument: ${message}`);
        this.name = 'InvalidException';
    }
}
