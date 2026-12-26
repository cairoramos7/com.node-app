import { DomainException } from '@/shared/domain/domain.exception';

export interface EmailChange {
    email: string;
    tokenHash: string;
    expiresAt: Date;
}

export interface UserProps {
    name: string;
    email: string;
    passwordHash: string;
    emailChange: EmailChange | null;
    createdAt: Date;
    updatedAt: Date;
}

export class User {
    private constructor(
        private readonly id: string,
        private props: UserProps
    ) {
        this.validate();
    }

    static create(
        id: string,
        input: { name: string; email: string; passwordHash: string },
        now: Date
    ): User {
        return new User(id, {
            name: input.name.trim(),
            email: input.email.trim().toLowerCase(),
            passwordHash: input.passwordHash,
            emailChange: null,
            createdAt: now,
            updatedAt: now,
        });
    }

    static restore(id: string, props: UserProps): User {
        return new User(id, { ...props });
    }

    getId(): string {
        return this.id;
    }

    getEmail(): string {
        return this.props.email;
    }

    getPasswordHash(): string {
        return this.props.passwordHash;
    }

    rename(name: string, now: Date): void {
        this.apply({ name: name.trim() }, now);
    }

    changePassword(passwordHash: string, now: Date): void {
        this.apply({ passwordHash, emailChange: null }, now);
    }

    requestEmailChange(change: EmailChange, now: Date): void {
        const email = change.email.trim().toLowerCase();
        if (email === this.props.email) {
            throw new DomainException('email_unchanged', 'The new e-mail is the current one');
        }
        this.apply({ emailChange: { ...change, email } }, now);
    }

    confirmEmailChange(tokenHash: string, now: Date): void {
        const change = this.props.emailChange;
        if (!change || change.tokenHash !== tokenHash || change.expiresAt <= now) {
            throw new DomainException('email_token_invalid', 'Invalid or expired token');
        }
        this.apply({ email: change.email, emailChange: null }, now);
    }

    toState(): UserProps & { id: string } {
        return { id: this.id, ...this.props };
    }

    toJson(): { id: string; name: string; email: string } {
        return { id: this.id, name: this.props.name, email: this.props.email };
    }

    private apply(changes: Partial<UserProps>, now: Date): void {
        const previous = this.props;
        this.props = { ...previous, ...changes, updatedAt: now };
        try {
            this.validate();
        } catch (error) {
            this.props = previous;
            throw error;
        }
    }

    private validate(): void {
        if (this.props.name.length < 2 || this.props.name.length > 100) {
            throw new DomainException('user_name_invalid', 'Name must have 2 to 100 characters');
        }
        if (!this.props.email.includes('@')) {
            throw new DomainException('user_email_invalid', 'Invalid e-mail');
        }
        if (!this.props.passwordHash) {
            throw new DomainException('user_password_required', 'Password is required');
        }
    }
}
