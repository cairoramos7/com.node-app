import { Task } from '@/modules/task/domain/task';
import { TaskRepository } from '@/modules/task/domain/task.repository';
import { Page, PageRequest, Trashed } from '@/shared/domain/pagination';

export class ListTasksUseCase {
    constructor(private readonly tasks: TaskRepository) {}

    async execute(ownerId: string, page: PageRequest, trashed: Trashed): Promise<Page<Task>> {
        return this.tasks.list(ownerId, page, trashed);
    }
}
