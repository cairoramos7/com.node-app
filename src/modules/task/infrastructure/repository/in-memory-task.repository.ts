import { Injectable } from '@nestjs/common';
import { ITaskRepository } from '@/modules/task/domain/repository/task.repository.interface';
import { Task } from '@/modules/task/domain/entity/task.entity';
import { Id } from '@/shared/domain/value-object/id.vo';

@Injectable()
export class InMemoryTaskRepository implements ITaskRepository {
    private readonly tasks = new Map<string, Task>();

    async findAll() {
        return Array.from(this.tasks.values());
    }

    async findById(id: Id) {
        return this.tasks.get(id.toValue()) ?? null;
    }

    async create(task: Task): Promise<Task> {
        this.tasks.set(task.id.toValue(), task);

        return task;
    }

    async update(task: Task): Promise<Task> {
        this.tasks.set(task.id.toValue(), task);

        return task;
    }

    async delete(id: Id): Promise<void> {
        this.tasks.delete(id.toValue());
    }
}
