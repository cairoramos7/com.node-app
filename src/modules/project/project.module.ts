import { Module } from '@nestjs/common';
import { ProjectController } from './infrastructure/controller/project.controller';
import { GetProjectByIdUseCase } from './application/use-case/get-project-by-id.use-case';
import { CreateProjectUseCase } from './application/use-case/create-project.use-case';
import { DeleteProjectUseCase } from './application/use-case/delete-project.use-case';
import { UpdateProjectUseCase } from './application/use-case/update-project.use-case';
import { GetAllProjectsUseCase } from './application/use-case/get-all-projects.use-case';
import { IProjectRepository } from './domain/repository/project.repository.interface';
import { PrismaProjectRepository } from './infrastructure/repository/prisma-project.repository';

@Module({
    controllers: [ProjectController],
    providers: [
        CreateProjectUseCase,
        DeleteProjectUseCase,
        UpdateProjectUseCase,
        GetAllProjectsUseCase,
        GetProjectByIdUseCase,
        {
            provide: IProjectRepository,
            useClass: PrismaProjectRepository,
        },
    ],
})
export class ProjectModule {}
