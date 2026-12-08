import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaClient, Prisma } from '@/generated/prisma/client';
import { PrismaService } from '@/shared/infrastructure/database/prisma.service';
import { ITaskRepository } from '@/modules/task/domain/repository/task.repository.interface';
import { Task } from '@/modules/task/domain/entity/task.entity';
import { Project } from '@/modules/project/domain/entity/project.entity';
import { TaskMapper } from '@/modules/task/infrastructure/mapper/task.mapper';
import { Id } from '@/shared/domain/value-object/id.vo';

const transactionQueues = new WeakMap<PrismaClient, Promise<void>>();

@Injectable()
export class PrismaTaskRepository implements ITaskRepository {
    constructor(@Inject(PrismaService) private readonly db: PrismaClient) {}

    private async transaction<T>(action: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
        const previous = transactionQueues.get(this.db) ?? Promise.resolve();
        let release!: () => void;
        transactionQueues.set(
            this.db,
            new Promise<void>((resolve) => {
                release = resolve;
            })
        );
        await previous;
        try {
            return await this.db.$transaction(action);
        } finally {
            release();
        }
    }

    private async validateProject(
        tx: Prisma.TransactionClient,
        projectId: Id | null
    ): Promise<void> {
        if (!projectId) {
            return;
        }
        const row = await tx.project.findUnique({ where: { id: projectId.toValue() } });
        if (!row) {
            throw new NotFoundException('Project not found');
        }
        const count = await tx.task.count({ where: { projectId: row.id } });
        Project.restore(Id.from(row.id), row).ensureCanAddTask(count);
    }

    async findAll(): Promise<Task[]> {
        const rows = await this.db.task.findMany({ include: { tags: true } });
        return rows.map((row) => {
            return TaskMapper.toDomain(
                row,
                row.tags.map((tag) => {
                    return tag.tagId;
                })
            );
        });
    }

    async findById(id: Id): Promise<Task | null> {
        const row = await this.db.task.findUnique({
            where: { id: id.toValue() },
            include: { tags: true },
        });
        return row
            ? TaskMapper.toDomain(
                  row,
                  row.tags.map((tag) => {
                      return tag.tagId;
                  })
              )
            : null;
    }

    async create(task: Task): Promise<Task> {
        return this.transaction(async (tx) => {
            await this.validateProject(tx, task.projectId);
            const row = await tx.task.create({ data: TaskMapper.toPersistence(task) });
            for (const tagId of task.getTagIds()) {
                await tx.taskTag.create({
                    data: { id: Id.generate().toValue(), taskId: row.id, tagId: tagId.toValue() },
                });
            }
            return TaskMapper.toDomain(
                row,
                task.getTagIds().map((id) => {
                    return id.toValue();
                })
            );
        });
    }

    async update(task: Task): Promise<Task> {
        return this.transaction(async (tx) => {
            const previous = await tx.task.findUnique({ where: { id: task.id.toValue() } });
            if (!previous) {
                throw new NotFoundException('Task not found');
            }
            if (task.projectId && task.projectId.toValue() !== previous.projectId) {
                await this.validateProject(tx, task.projectId);
            }
            const row = await tx.task.update({
                where: { id: previous.id },
                data: TaskMapper.toPersistence(task),
            });
            const existing = await tx.taskTag.findMany({ where: { taskId: previous.id } });
            const desired = task.getTagIds().map((id) => {
                return id.toValue();
            });
            const original = task.getOriginalTagIds().map((id) => {
                return id.toValue();
            });
            for (const item of existing) {
                if (original.includes(item.tagId) && !desired.includes(item.tagId)) {
                    await tx.taskTag.delete({ where: { id: item.id } });
                }
            }
            for (const tagId of desired) {
                if (
                    !original.includes(tagId) &&
                    !existing.some((item) => {
                        return item.tagId === tagId;
                    })
                ) {
                    await tx.taskTag.create({
                        data: { id: Id.generate().toValue(), taskId: previous.id, tagId },
                    });
                }
            }
            const updated = await tx.taskTag.findMany({ where: { taskId: previous.id } });
            return TaskMapper.toDomain(
                row,
                updated.map((item) => {
                    return item.tagId;
                })
            );
        });
    }

    async delete(id: Id): Promise<void> {
        await this.transaction(async (tx) => {
            await tx.task.deleteMany({ where: { id: id.toValue() } });
        });
    }
}
