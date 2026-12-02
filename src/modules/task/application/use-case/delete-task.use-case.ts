import { Injectable, NotFoundException } from '@nestjs/common';
import { Id } from '../../../../shared/domain/value-object/id.vo.js';
import { ITaskRepository } from '../../domain/repository/task.repository.interface.js';

@Injectable()
export class DeleteTaskUseCase {
    constructor(private readonly taskRepository: ITaskRepository) {}

    async execute(id: string): Promise<void> {
        const task = await this.taskRepository.findById(Id.from(id));

        if (!task) {
            throw new NotFoundException('Task not found');
        }

        await this.taskRepository.delete(task.id);
    }
}
