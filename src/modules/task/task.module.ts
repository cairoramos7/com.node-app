import { Module } from '@nestjs/common';
import { CreateTaskUseCase } from './application/use-case/create-task.use-case';
import { DeleteTaskUseCase } from './application/use-case/delete-task.use-case';
import { GetAllTasksUseCase } from './application/use-case/get-all-tasks.use-case';
import { GetTaskByIdUseCase } from './application/use-case/get-task-by-id.use-case';
import { UpdateTaskUseCase } from './application/use-case/update-task.use-case';
import { ITaskRepository } from './domain/repository/task.repository.interface';
import { InMemoryTaskRepository } from './infrastructure/repository/in-memory-task.repository';
import { TaskController } from './infrastructure/controller/task.controller';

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
