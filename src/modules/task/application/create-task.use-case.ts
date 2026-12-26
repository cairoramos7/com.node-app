import { Task, TaskContent } from '@/modules/task/domain/task';
import { TaskRepository } from '@/modules/task/domain/task.repository';
import { newId } from '@/shared/domain/id';

export class CreateTaskUseCase {
    constructor(private readonly tasks: TaskRepository) {}

    async execute(ownerId: string, input: Partial<TaskContent> & { title: string }): Promise<Task> {
        return this.tasks.create(Task.create(newId(), { ...input, ownerId }, new Date()));
    }
}
