import { InvalidException } from '../exception/invalid.exception.js';

export class DateVO {
    private constructor(private readonly value: Date) {}

    static now(): DateVO {
        return new DateVO(new Date());
    }

    static from(value: Date | string): DateVO {
        const date = value instanceof Date ? value : new Date(value);

        if (Number.isNaN(date.getTime())) {
            throw new InvalidException('Invalid date');
        }

        return new DateVO(date);
    }

    isBefore(other: DateVO): boolean {
        return this.value.getTime() < other.value.getTime();
    }

    isAfter(other: DateVO): boolean {
        return this.value.getTime() > other.value.getTime();
    }

    equals(other: DateVO): boolean {
        return this.value.getTime() === other.value.getTime();
    }

    toValue(): Date {
        return this.value;
    }

    toISOString(): string {
        return this.value.toISOString();
    }
}
