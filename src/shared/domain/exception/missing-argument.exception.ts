import { DomainException } from './domain.exception';

export class MissingArgumentException extends DomainException {
    constructor(argumentName: string) {
        super(`Missing argument: ${argumentName}`);
        this.name = 'MissingArgumentException';
    }
}
