import { Injectable, NotFoundException } from '@nestjs/common';
import { ITaskRepository } from '@/modules/task/domain/repository/task.repository.interface';
import { UpdateTaskDto } from '@/modules/task/application/dto/update-task.dto';
import { Id } from '@/shared/domain/value-object/id.vo';

@Injectable()
export class UpdateTaskUseCase {
    constructor(private readonly taskRepository: ITaskRepository) {}

    async execute(id: string, props: UpdateTaskDto) {
        const task = await this.taskRepository.findById(Id.from(id));

        if (!task) {
            throw new NotFoundException('Task not found');
        }

        task.update({
            title: props.title,
            done: props.done,
            projectId:
                props.projectId === null
                    ? null
                    : props.projectId !== undefined
                      ? Id.from(props.projectId)
                      : undefined,
        });

        return this.taskRepository.update(task);
    }
}
