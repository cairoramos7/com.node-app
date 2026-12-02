import { Injectable } from '@nestjs/common';
import { ITaskRepository } from '../../domain/repository/task.repository.interface.js';

@Injectable()
export class GetAllTasksUseCase {
    constructor(private readonly taskRepository: ITaskRepository) {}

    async execute() {
        const result = this.taskRepository.findAll();

        return result;
    }
}
