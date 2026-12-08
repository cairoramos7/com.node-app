import { DomainException } from './domain.exception';

export class InvalidException extends DomainException {
    constructor(message: string) {
        super(`Invalid argument: ${message}`);
        this.name = 'InvalidException';
    }
}
