import { model, Schema } from 'mongoose';
import { Task, TaskProps } from '@/modules/task/domain/task';
import { TaskRepository } from '@/modules/task/domain/task.repository';
import { Page, PageRequest, Trashed } from '@/shared/domain/pagination';

interface TaskDocument extends TaskProps {
    _id: string;
}

const schema = new Schema<TaskDocument>(
    {
        _id: { type: String, required: true },
        ownerId: { type: String, required: true },
        title: { type: String, required: true },
        description: { type: String, default: '' },
        isCompleted: { type: Boolean, required: true },
        tags: { type: [String], default: [] },
        createdAt: { type: Date, required: true },
        updatedAt: { type: Date, required: true },
        deletedAt: { type: Date, default: null },
    },
    { versionKey: false }
);
schema.index({ ownerId: 1, createdAt: -1 });

export const TaskModel = model<TaskDocument>('Task', schema);

const scope = (ownerId: string, trashed: Trashed) => {
    if (trashed === 'with') {
        return { ownerId };
    }
    return { ownerId, deletedAt: trashed === 'only' ? { $ne: null } : null };
};

const toEntity = (document: TaskDocument): Task => {
    return Task.restore(document._id, {
        ownerId: document.ownerId,
        title: document.title,
        description: document.description,
        isCompleted: document.isCompleted,
        tags: document.tags,
        createdAt: document.createdAt,
        updatedAt: document.updatedAt,
        deletedAt: document.deletedAt,
    });
};

export class MongooseTaskRepository extends TaskRepository {
    async create(task: Task): Promise<Task> {
        const { id, ...props } = task.toState();
        await TaskModel.create({ _id: id, ...props });
        return task;
    }

    async update(task: Task): Promise<Task> {
        const { id, ownerId, ...props } = task.toState();
        await TaskModel.updateOne({ _id: id, ownerId }, props);
        return task;
    }

    async findById(ownerId: string, id: string, trashed: Trashed): Promise<Task | null> {
        const document = await TaskModel.findOne({ _id: id, ...scope(ownerId, trashed) }).lean();
        return document ? toEntity(document) : null;
    }

    async list(ownerId: string, page: PageRequest, trashed: Trashed): Promise<Page<Task>> {
        const filter = scope(ownerId, trashed);
        const [documents, total] = await Promise.all([
            TaskModel.find(filter)
                .sort({ createdAt: -1, _id: -1 })
                .skip((page.page - 1) * page.perPage)
                .limit(page.perPage)
                .lean(),
            TaskModel.countDocuments(filter),
        ]);
        return {
            items: documents.map((document) => {
                return toEntity(document);
            }),
            total,
        };
    }

    async delete(ownerId: string, id: string, now: Date): Promise<boolean> {
        const result = await TaskModel.updateOne(
            { _id: id, ownerId, deletedAt: null },
            { deletedAt: now }
        );
        return result.modifiedCount === 1;
    }
}
