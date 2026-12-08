import { Injectable } from '@nestjs/common';
import { ITaskRepository } from '@/modules/task/domain/repository/task.repository.interface';

@Injectable()
export class GetAllTasksUseCase {
    constructor(private readonly taskRepository: ITaskRepository) {}

    async execute() {
        const result = this.taskRepository.findAll();

        return result;
    }
}
