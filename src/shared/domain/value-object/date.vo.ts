import { Temporal } from 'temporal-polyfill';
import { InvalidException } from '@/shared/domain/exception/invalid.exception';

export class DateVO {
    private constructor(private readonly value: Temporal.Instant) {}

    static now(): DateVO {
        return new DateVO(Temporal.Now.instant());
    }

    static from(value: Date | string): DateVO {
        try {
            const instant =
                value instanceof Date
                    ? Temporal.Instant.fromEpochMilliseconds(value.getTime())
                    : Temporal.Instant.from(value);

            return new DateVO(instant);
        } catch {
            throw new InvalidException('Invalid date');
        }
    }

    isBefore(other: DateVO): boolean {
        return Temporal.Instant.compare(this.value, other.value) < 0;
    }

    isAfter(other: DateVO): boolean {
        return Temporal.Instant.compare(this.value, other.value) > 0;
    }

    equals(other: DateVO): boolean {
        return this.value.equals(other.value);
    }

    toValue(): Temporal.Instant {
        return this.value;
    }

    toISOString(): string {
        return this.value.toString();
    }
}
