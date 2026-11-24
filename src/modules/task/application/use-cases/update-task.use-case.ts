import { Task, UpdateTaskInput } from '../../domain/task';
import { TaskRepository } from '../ports/outbound/task-repository';

export default class UpdateTaskUseCase {
    constructor(private readonly repository: TaskRepository) {}

    async execute(id: string, input: UpdateTaskInput): Promise<Task> {
        const entity = await this.repository.findById(id);

        if (!entity) {
            throw new Error('Task not found');
        }

        entity.update(input);
        return this.repository.save(entity);
    }
}
