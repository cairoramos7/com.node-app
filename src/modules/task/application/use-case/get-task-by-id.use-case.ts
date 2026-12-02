import { Injectable, NotFoundException } from '@nestjs/common';
import { Id } from '../../../../shared/domain/value-object/id.vo.js';
import { ITaskRepository } from '../../domain/repository/task.repository.interface.js';

@Injectable()
export class GetTaskByIdUseCase {
    constructor(private readonly taskRepository: ITaskRepository) {}

    async execute(id: string) {
        const task = await this.taskRepository.findById(Id.from(id));

        if (!task) {
            throw new NotFoundException('Task not found');
        }

        return task;
    }
}
