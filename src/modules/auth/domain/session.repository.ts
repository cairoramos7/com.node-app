export interface Session {
    id: string;
    userId: string;
    expiresAt: Date;
}

export abstract class SessionRepository {
    abstract create(session: Session): Promise<void>;
    abstract findActive(id: string, now: Date): Promise<Session | null>;
    abstract delete(id: string): Promise<void>;
    abstract deleteByUser(userId: string, exceptId: string): Promise<void>;
}
