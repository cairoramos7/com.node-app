import { TaskRepository } from '@/modules/task/domain/task.repository';
import { NotFoundException } from '@/shared/domain/not-found.exception';

export class DeleteTaskUseCase {
    constructor(private readonly tasks: TaskRepository) {}

    async execute(ownerId: string, id: string): Promise<void> {
        if (!(await this.tasks.delete(ownerId, id, new Date()))) {
            throw new NotFoundException('task_not_found', 'Task not found');
        }
    }
}
