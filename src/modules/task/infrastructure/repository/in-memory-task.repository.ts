import { Injectable, NotFoundException, Optional } from '@nestjs/common';
import { IProjectRepository } from '@/modules/project/domain/repository/project.repository.interface';
import { ITaskRepository } from '@/modules/task/domain/repository/task.repository.interface';
import { Task } from '@/modules/task/domain/entity/task.entity';
import { Id } from '@/shared/domain/value-object/id.vo';

@Injectable()
export class InMemoryTaskRepository implements ITaskRepository {
    private readonly tasks = new Map<string, Task>();
    private pending: Promise<void> = Promise.resolve();

    constructor(@Optional() private readonly projects?: IProjectRepository) {}

    private copy(task: Task): Task {
        return Task.restore(task.id, {
            title: task.title,
            done: task.done,
            projectId: task.projectId,
            tagIds: task.getTagIds(),
        });
    }

    private async withLock<T>(action: () => Promise<T>): Promise<T> {
        const previous = this.pending;
        let release!: () => void;
        this.pending = new Promise<void>((resolve) => {
            release = resolve;
        });
        await previous;
        try {
            return await action();
        } finally {
            release();
        }
    }

    private async validateProject(task: Task, previous: Task | undefined): Promise<void> {
        if (!task.projectId || previous?.projectId?.equals(task.projectId)) {
            return;
        }
        const project = await this.projects?.findById(task.projectId);
        if (!project) {
            throw new NotFoundException('Project not found');
        }
        const count = Array.from(this.tasks.values()).filter((item) => {
            return item.projectId?.equals(task.projectId!);
        }).length;
        project.ensureCanAddTask(count);
    }

    async findAll(): Promise<Task[]> {
        return Array.from(this.tasks.values()).map((task) => {
            return this.copy(task);
        });
    }

    async isTagInUse(tagId: Id): Promise<boolean> {
        return Array.from(this.tasks.values()).some((task) => {
            return task.getTagIds().some((id) => {
                return id.equals(tagId);
            });
        });
    }

    async findById(id: Id): Promise<Task | null> {
        const task = this.tasks.get(id.toValue());
        return task ? this.copy(task) : null;
    }

    async create(task: Task): Promise<Task> {
        return this.withLock(async () => {
            await this.validateProject(task, undefined);
            const copy = this.copy(task);
            this.tasks.set(task.id.toValue(), copy);
            return this.copy(copy);
        });
    }

    async update(task: Task): Promise<Task> {
        return this.withLock(async () => {
            const existing = this.tasks.get(task.id.toValue());
            if (!existing) {
                throw new NotFoundException('Task not found');
            }
            await this.validateProject(task, existing);
            const originalIds = task.getOriginalTagIds();
            const desiredIds = task.getTagIds();
            const merged = this.copy(existing);
            merged.update({ title: task.title, done: task.done, projectId: task.projectId });
            for (const id of originalIds) {
                if (
                    !desiredIds.some((desired) => {
                        return desired.equals(id);
                    })
                ) {
                    merged.removeTagId(id);
                }
            }
            for (const id of desiredIds) {
                if (
                    !originalIds.some((original) => {
                        return original.equals(id);
                    })
                ) {
                    merged.addTagId(id);
                }
            }
            const copy = this.copy(merged);
            this.tasks.set(task.id.toValue(), copy);
            return this.copy(copy);
        });
    }

    async delete(id: Id): Promise<void> {
        await this.withLock(async () => {
            this.tasks.delete(id.toValue());
        });
    }
}
