import { RemoveTagFromTaskUseCase } from '@/modules/task/application/use-case/remove-tag-from-task.use-case';
import { Module } from '@nestjs/common';
import { TagModule } from '@/modules/tag/tag.module';
import { AddTagToTaskUseCase } from '@/modules/task/application/use-case/add-tag-to-task.use-case';
import { GetTaskTagsUseCase } from '@/modules/task/application/use-case/get-task-tags.use-case';
import { CreateTaskUseCase } from './application/use-case/create-task.use-case';
import { DeleteTaskUseCase } from './application/use-case/delete-task.use-case';
import { GetAllTasksUseCase } from './application/use-case/get-all-tasks.use-case';
import { GetTaskByIdUseCase } from './application/use-case/get-task-by-id.use-case';
import { UpdateTaskUseCase } from './application/use-case/update-task.use-case';
import { ITaskRepository } from '@/modules/task/domain/repository/task.repository.interface';
import { PrismaTaskRepository } from '@/modules/task/infrastructure/repository/prisma-task.repository';
import { TaskController } from './infrastructure/controller/task.controller';

@Module({
    imports: [TagModule],
    controllers: [TaskController],
    providers: [
        AddTagToTaskUseCase,
        RemoveTagFromTaskUseCase,
        GetTaskTagsUseCase,
        CreateTaskUseCase,
        DeleteTaskUseCase,
        GetAllTasksUseCase,
        GetTaskByIdUseCase,
        UpdateTaskUseCase,
        { provide: ITaskRepository, useClass: PrismaTaskRepository },
    ],
})
export class TaskModule {}
