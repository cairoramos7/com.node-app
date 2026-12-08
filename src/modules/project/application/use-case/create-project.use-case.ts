import { Injectable } from '@nestjs/common';
import { Id } from '@/shared/domain/value-object/id.vo';
import { IProjectRepository } from '@/modules/project/domain/repository/project.repository.interface';
import { Project } from '@/modules/project/domain/entity/project.entity';
import { CreateProjectDto } from '@/modules/project/application/dto/create-project.dto';

@Injectable()
export class CreateProjectUseCase {
    constructor(private readonly projectRepository: IProjectRepository) {}

    async execute(dto: CreateProjectDto): Promise<Project> {
        const project = Project.create(Id.generate(), dto);

        return this.projectRepository.create(project);
    }
}
