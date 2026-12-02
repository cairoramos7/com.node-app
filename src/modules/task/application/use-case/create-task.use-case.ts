import { Injectable } from '@nestjs/common';
import { Id } from '../../../../shared/domain/value-object/id.vo.js';
import { ITaskRepository } from '../../domain/repository/task.repository.interface.js';
import { Task } from '../../domain/entity/task.entity.js';
import { CreateTaskDto } from '../dto/create-task.dto.js';

@Injectable()
export class CreateTaskUseCase {
    constructor(private readonly taskRepository: ITaskRepository) {}

    async execute(createTaskDto: CreateTaskDto) {
        const task = Task.create(Id.generate(), {
            title: createTaskDto.title,
        });

        return this.taskRepository.create(task);
    }
}
