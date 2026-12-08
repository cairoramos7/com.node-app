import { v7 as uuidv7, validate as uuidValidate, version as uuidVersion } from 'uuid';
import { InvalidException } from '@/shared/domain/exception/invalid.exception';

export class Id {
    private constructor(private readonly value: string) {}

    static generate(): Id {
        const id = uuidv7();
        return new Id(id);
    }

    static from(value: string): Id {
        if (!uuidValidate(value) || uuidVersion(value) !== 7) {
            throw new InvalidException('Invalid UUIDv7');
        }

        return new Id(value);
    }

    equals(other: Id): boolean {
        return this.value === other.value;
    }

    toValue(): string {
        return this.value;
    }
}
