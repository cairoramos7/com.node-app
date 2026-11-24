import { TaskRepository } from '../ports/outbound/task-repository';

export default class DeleteTaskUseCase {
    constructor(private readonly repository: TaskRepository) {}

    async execute(id: string): Promise<void> {
        await this.repository.delete(id);
    }
}
