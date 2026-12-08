import { Injectable, NotFoundException } from '@nestjs/common';
import { Id } from '@/shared/domain/value-object/id.vo';
import { IProjectRepository } from '@/modules/project/domain/repository/project.repository.interface';
import { Project } from '@/modules/project/domain/entity/project.entity';
import { UpdateProjectDto } from '@/modules/project/application/dto/update-project.dto';

@Injectable()
export class UpdateProjectUseCase {
    constructor(private readonly projectRepository: IProjectRepository) {}

    async execute(id: string, dto: UpdateProjectDto): Promise<Project> {
        const project = await this.projectRepository.findById(Id.from(id));

        if (!project) {
            throw new NotFoundException('Project not found');
        }

        project.update(dto);

        return this.projectRepository.update(project);
    }
}
