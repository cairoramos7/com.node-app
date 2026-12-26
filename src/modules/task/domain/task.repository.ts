import { Task } from '@/modules/task/domain/task';
import { Page, PageRequest, Trashed } from '@/shared/domain/pagination';

export abstract class TaskRepository {
    abstract create(task: Task): Promise<Task>;
    abstract update(task: Task): Promise<Task>;
    abstract findById(ownerId: string, id: string, trashed: Trashed): Promise<Task | null>;
    abstract list(ownerId: string, page: PageRequest, trashed: Trashed): Promise<Page<Task>>;
    abstract delete(ownerId: string, id: string, now: Date): Promise<boolean>;
}
