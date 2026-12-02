import { Inject, Injectable } from '@nestjs/common';
import { ITaskRepository } from '@/modules/task/domain/repository/task.repository.interface';
import { Task } from '@/modules/task/domain/entity/task.entity';
import { Id } from '@/shared/domain/value-object/id.vo';
import { DB } from '@/prisma/db.module';
import { db as dbClient } from '@/prisma/db';
import { TaskMapper } from '@/modules/task/infrastructure/mapper/task.mapper';

@Injectable()
export class PrismaTaskRepository implements ITaskRepository {
    constructor(@Inject(DB) private readonly db: typeof dbClient) {}

    async findAll(): Promise<Task[]> {
        const rows = await this.db.orm.public.Task.all();

        return rows.map((row) => TaskMapper.toDomain(row));
    }

    async findById(id: Id): Promise<Task | null> {
        const row = await this.db.orm.public.Task.where({ id: id.toValue() }).first();

        return row ? TaskMapper.toDomain(row) : null;
    }

    async create(task: Task): Promise<Task> {
        const row = await this.db.orm.public.Task.create(TaskMapper.toPersistence(task));

        return TaskMapper.toDomain(row);
    }

    async update(task: Task): Promise<Task> {
        const row = await this.db.orm.public.Task.where({ id: task.id.toValue() }).update(
            TaskMapper.toPersistence(task)
        );

        if (!row) {
            throw new Error(`Task ${task.id.toValue()} not found during update`);
        }

        return TaskMapper.toDomain(row);
    }

    async delete(id: Id): Promise<void> {
        await this.db.orm.public.Task.where({ id: id.toValue() }).delete();
    }
}
