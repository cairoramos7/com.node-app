import { Injectable } from '@nestjs/common';
import { IProjectRepository } from '@/modules/project/domain/repository/project.repository.interface';
import { Project } from '@/modules/project/domain/entity/project.entity';

@Injectable()
export class GetAllProjectsUseCase {
    constructor(private readonly projectRepository: IProjectRepository) {}

    async execute(): Promise<Project[]> {
        return this.projectRepository.findAll();
    }
}
