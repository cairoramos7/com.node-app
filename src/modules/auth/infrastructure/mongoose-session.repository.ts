import { model, Schema } from 'mongoose';
import { Session, SessionRepository } from '@/modules/auth/domain/session.repository';

interface SessionDocument {
    _id: string;
    userId: string;
    expiresAt: Date;
}

const schema = new Schema<SessionDocument>(
    {
        _id: { type: String, required: true },
        userId: { type: String, required: true, index: true },
        expiresAt: { type: Date, required: true, expires: 0 },
    },
    { versionKey: false }
);

export const SessionModel = model<SessionDocument>('Session', schema);

export class MongooseSessionRepository extends SessionRepository {
    async create(session: Session): Promise<void> {
        const { id, ...rest } = session;
        await SessionModel.create({ _id: id, ...rest });
    }

    async findActive(id: string, now: Date): Promise<Session | null> {
        const found = await SessionModel.findOne({ _id: id, expiresAt: { $gt: now } }).lean();
        return found ? { id: found._id, userId: found.userId, expiresAt: found.expiresAt } : null;
    }

    async delete(id: string): Promise<void> {
        await SessionModel.deleteOne({ _id: id });
    }

    async deleteByUser(userId: string, exceptId: string): Promise<void> {
        await SessionModel.deleteMany({ userId, _id: { $ne: exceptId } });
    }
}
