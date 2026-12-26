import { GetTaskUseCase } from '@/modules/task/application/get-task.use-case';
import { Task, TaskContent } from '@/modules/task/domain/task';
import { TaskRepository } from '@/modules/task/domain/task.repository';

export class UpdateTaskUseCase {
    constructor(
        private readonly tasks: TaskRepository,
        private readonly getTask: GetTaskUseCase
    ) {}

    async execute(ownerId: string, id: string, changes: Partial<TaskContent>): Promise<Task> {
        const task = await this.getTask.execute(ownerId, id, 'without');
        task.update(changes, new Date());
        return this.tasks.update(task);
    }
}
