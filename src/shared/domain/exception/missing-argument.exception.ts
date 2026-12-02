import { DomainException } from './domain.exception.js';

export class MissingArgumentException extends DomainException {
    constructor(argumentName: string) {
        super(`Missing argument: ${argumentName}`);
        this.name = 'MissingArgumentException';
    }
}
