import { Injectable, NotFoundException } from '@nestjs/common';
import { ITaskRepository } from '../../domain/repository/task.repository.interface.js';
import { UpdateTaskDto } from '../dto/update-task.dto.js';
import { Id } from '../../../../shared/domain/value-object/id.vo.js';

@Injectable()
export class UpdateTaskUseCase {
    constructor(private readonly taskRepository: ITaskRepository) {}

    async execute(id: string, props: UpdateTaskDto) {
        const task = await this.taskRepository.findById(Id.from(id));

        if (!task) {
            throw new NotFoundException('Task not found');
        }

        task.update(props);

        return this.taskRepository.update(task);
    }
}
