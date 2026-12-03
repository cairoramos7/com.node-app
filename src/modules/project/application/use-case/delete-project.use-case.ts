import { Injectable, NotFoundException } from '@nestjs/common';
import { Id } from '@/shared/domain/value-object/id.vo';
import { IProjectRepository } from '@/modules/project/domain/repository/project.repository.interface';

@Injectable()
export class DeleteProjectUseCase {
    constructor(private readonly projectRepository: IProjectRepository) {}

    async execute(id: string): Promise<void> {
        const projectId = Id.from(id);
        const project = await this.projectRepository.findById(projectId);

        if (!project) {
            throw new NotFoundException('Project not found');
        }

        await this.projectRepository.delete(projectId);
    }
}
