import { Injectable, NotFoundException } from '@nestjs/common';
import { Id } from '@/shared/domain/value-object/id.vo';
import { IProjectRepository } from '@/modules/project/domain/repository/project.repository.interface';
import { Project } from '@/modules/project/domain/entity/project.entity';

@Injectable()
export class GetProjectByIdUseCase {
    constructor(private readonly projectRepository: IProjectRepository) {}

    async execute(id: string): Promise<Project> {
        const project = await this.projectRepository.findById(Id.from(id));

        if (!project) {
            throw new NotFoundException('Project not found');
        }

        return project;
    }
}
