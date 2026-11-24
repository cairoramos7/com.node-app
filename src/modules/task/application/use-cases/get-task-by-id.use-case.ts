import { Task } from '../../domain/task';
import { TaskRepository } from '../ports/outbound/task-repository';

export default class GetTaskByIdUseCase {
    constructor(private readonly repository: TaskRepository) {}

    async execute(id: string): Promise<Task | null> {
        return this.repository.findById(id);
    }
}
