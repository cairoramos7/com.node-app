import { model, Schema } from 'mongoose';
import { EmailChange, User, UserProps } from '@/modules/user/domain/user';
import { UserRepository } from '@/modules/user/domain/user.repository';
import { DomainException } from '@/shared/domain/domain.exception';
import { isDuplicateKey } from '@/shared/infrastructure/duplicate-key';

interface UserDocument extends UserProps {
    _id: string;
}

const emailChange = new Schema<EmailChange>(
    {
        email: { type: String, required: true },
        tokenHash: { type: String, required: true },
        expiresAt: { type: Date, required: true },
    },
    { _id: false }
);

const schema = new Schema<UserDocument>(
    {
        _id: { type: String, required: true },
        name: { type: String, required: true },
        email: { type: String, required: true, unique: true },
        passwordHash: { type: String, required: true },
        emailChange: { type: emailChange, default: null },
        createdAt: { type: Date, required: true },
        updatedAt: { type: Date, required: true },
    },
    { versionKey: false }
);

export const UserModel = model<UserDocument>('User', schema);

const toEntity = (document: UserDocument): User => {
    const change = document.emailChange;
    return User.restore(document._id, {
        name: document.name,
        email: document.email,
        passwordHash: document.passwordHash,
        emailChange: change
            ? { email: change.email, tokenHash: change.tokenHash, expiresAt: change.expiresAt }
            : null,
        createdAt: document.createdAt,
        updatedAt: document.updatedAt,
    });
};

export class MongooseUserRepository extends UserRepository {
    async findById(id: string): Promise<User | null> {
        const document = await UserModel.findById(id).lean();
        return document ? toEntity(document) : null;
    }

    async findByEmail(email: string): Promise<User | null> {
        const document = await UserModel.findOne({ email: { $eq: email } }).lean();
        return document ? toEntity(document) : null;
    }

    async create(user: User): Promise<User> {
        return this.write(user, async () => {
            const { id, ...props } = user.toState();
            await UserModel.create({ _id: id, ...props });
        });
    }

    async update(user: User): Promise<User> {
        return this.write(user, async () => {
            const { id, ...props } = user.toState();
            await UserModel.updateOne({ _id: id }, props);
        });
    }

    private async write(user: User, operation: () => Promise<void>): Promise<User> {
        try {
            await operation();
        } catch (error) {
            if (isDuplicateKey(error)) {
                throw new DomainException('email_already_registered', 'E-mail already registered');
            }
            throw error;
        }
        return user;
    }
}
