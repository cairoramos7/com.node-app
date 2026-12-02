import { Id } from '../../../../shared/domain/value-object/id.vo.js';
import { Task } from '../entity/task.entity.js';

export abstract class ITaskRepository {
    abstract findAll(): Promise<Task[]>;
    abstract findById(id: Id): Promise<Task | null>;
    abstract create(task: Task): Promise<Task>;
    abstract update(task: Task): Promise<Task>;
    abstract delete(id: Id): Promise<void>;
}
