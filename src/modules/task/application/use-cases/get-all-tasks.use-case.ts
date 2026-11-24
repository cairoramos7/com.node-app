import { Task } from '../../domain/task';
import { TaskRepository } from '../ports/outbound/task-repository';

export default class GetAllTasksUseCase {
    constructor(private readonly repository: TaskRepository) {}

    async execute(): Promise<Task[]> {
        return this.repository.findAll();
    }
}
