import { Module } from '@nestjs/common';
import { CreateTaskUseCase } from './application/use-case/create-task.use-case.js';
import { DeleteTaskUseCase } from './application/use-case/delete-task.use-case.js';
import { GetAllTasksUseCase } from './application/use-case/get-all-tasks.use-case.js';
import { GetTaskByIdUseCase } from './application/use-case/get-task-by-id.use-case.js';
import { UpdateTaskUseCase } from './application/use-case/update-task.use-case.js';
import { ITaskRepository } from './domain/repository/task.repository.interface.js';
import { InMemoryTaskRepository } from './infrastructure/repository/in-memory-task.repository.js';
import { TaskController } from './infrastructure/controller/task.controller.js';

@Module({
    controllers: [TaskController],
    providers: [
        CreateTaskUseCase,
        DeleteTaskUseCase,
        GetAllTasksUseCase,
        GetTaskByIdUseCase,
        UpdateTaskUseCase,
        {
            provide: ITaskRepository,
            useClass: InMemoryTaskRepository,
        },
    ],
})
export class TaskModule {}
