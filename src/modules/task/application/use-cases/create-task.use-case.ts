import { Task, CreateTaskInput } from '../../domain/task';
import { TaskRepository } from '../ports/outbound/task-repository';

export default class CreateTaskUseCase {
    constructor(private readonly repository: TaskRepository) {}

    async execute(input: CreateTaskInput): Promise<Task> {
        const entity = Task.create(input);
        return this.repository.save(entity);
    }
}
