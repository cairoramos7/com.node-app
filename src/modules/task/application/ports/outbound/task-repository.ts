import { Task } from '../../../domain/task';

/** Outbound port. The application depends on this interface, never on Mongoose. */
export interface TaskRepository {
    findById(id: string): Promise<Task | null>;
    findAll(): Promise<Task[]>;
    save(entity: Task): Promise<Task>;
    delete(id: string): Promise<void>;
}
