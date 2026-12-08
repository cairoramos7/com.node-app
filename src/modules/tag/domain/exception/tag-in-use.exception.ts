import { DomainException } from '@/shared/domain/exception/domain.exception';

export class TagInUseException extends DomainException {
    constructor() {
        super('Tag is in use and cannot be deleted');
        this.name = 'TagInUseException';
    }
}
