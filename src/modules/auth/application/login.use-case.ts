import { newSessionToken, sessionIdOf } from '@/modules/auth/application/session-token';
import { SessionRepository } from '@/modules/auth/domain/session.repository';
import { PasswordHasher } from '@/modules/user/domain/password-hasher';
import { User } from '@/modules/user/domain/user';
import { UserRepository } from '@/modules/user/domain/user.repository';

// Compared when the e-mail is unknown, so both failures take the same time.
const UNKNOWN_USER_HASH = '$2b$12$7fI1Y07b4DY0zJ.ky8sy0ujV5JjEn5XnFWZZz7kU3VNCTurG7zuXy';

export class LoginUseCase {
    constructor(
        private readonly users: UserRepository,
        private readonly hasher: PasswordHasher,
        private readonly sessions: SessionRepository,
        private readonly ttlMs: number
    ) {}

    async execute(input: {
        email: string;
        password: string;
    }): Promise<{ user: User; token: string } | null> {
        const user = await this.users.findByEmail(input.email.trim().toLowerCase());
        const hash = user ? user.getPasswordHash() : UNKNOWN_USER_HASH;
        const matches = await this.hasher.matches(input.password, hash);
        if (!user || !matches) {
            return null;
        }
        const token = newSessionToken();
        await this.sessions.create({
            id: sessionIdOf(token),
            userId: user.getId(),
            expiresAt: new Date(Date.now() + this.ttlMs),
        });
        return { user, token };
    }
}
