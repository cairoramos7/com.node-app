import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { IProjectRepository } from '../../domain/repository/project.repository.interface';
import { DB } from '@/shared/infrastructure/prisma/db.module';
import { db as dbClient } from '@/prisma/db';
import { Id } from '@/shared/domain/value-object/id.vo';
import { Project } from '../../domain/entity/project.entity';
import { ProjectMapper } from '../mapper/project.mapper';

@Injectable()
export class PrismaProjectRepository implements IProjectRepository {
    constructor(@Inject(DB) private readonly db: typeof dbClient) {}

    async findAll(): Promise<Project[]> {
        const result = await this.db.orm.Project.all();
        return result.map((item) => {
            return ProjectMapper.toDomain(item);
        });
    }

    async findById(id: Id): Promise<Project | null> {
        const result = await this.db.orm.Project.where({
            id: id.toValue(),
        }).first();

        if (!result) return null;

        return ProjectMapper.toDomain(result);
    }

    async create(project: Project): Promise<Project> {
        const result = await this.db.orm.Project.create(ProjectMapper.toPersistence(project));

        return ProjectMapper.toDomain(result);
    }

    async update(project: Project): Promise<Project> {
        const result = await this.db.orm.Project.where({
            id: project.id.toValue(),
        }).update(ProjectMapper.toPersistence(project));

        if (!result) throw new NotFoundException('Task not found');

        return ProjectMapper.toDomain(result);
    }

    async delete(id: Id): Promise<void> {
        await this.db.orm.Project.where({
            id: id.toValue(),
        }).delete();
    }
}
