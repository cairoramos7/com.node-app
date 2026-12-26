import { Task } from '@/modules/task/domain/task';
import { TaskRepository } from '@/modules/task/domain/task.repository';
import { NotFoundException } from '@/shared/domain/not-found.exception';
import { Trashed } from '@/shared/domain/pagination';

export class GetTaskUseCase {
    constructor(private readonly tasks: TaskRepository) {}

    async execute(ownerId: string, id: string, trashed: Trashed): Promise<Task> {
        const task = await this.tasks.findById(ownerId, id, trashed);
        if (!task) {
            throw new NotFoundException('task_not_found', 'Task not found');
        }
        return task;
    }
}
