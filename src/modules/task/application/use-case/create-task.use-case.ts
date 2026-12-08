import { Injectable } from '@nestjs/common';
import { Id } from '@/shared/domain/value-object/id.vo';
import { ITaskRepository } from '@/modules/task/domain/repository/task.repository.interface';
import { Task } from '@/modules/task/domain/entity/task.entity';
import { CreateTaskDto } from '@/modules/task/application/dto/create-task.dto';

@Injectable()
export class CreateTaskUseCase {
    constructor(private readonly taskRepository: ITaskRepository) {}

    async execute(createTaskDto: CreateTaskDto) {
        const task = Task.create(Id.generate(), {
            title: createTaskDto.title,
            projectId: createTaskDto.projectId ? Id.from(createTaskDto.projectId) : null,
        });

        return this.taskRepository.create(task);
    }
}
