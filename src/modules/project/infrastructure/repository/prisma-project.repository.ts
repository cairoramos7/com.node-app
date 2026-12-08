import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaClient } from '@/generated/prisma/client';
import { PrismaService } from '@/shared/infrastructure/database/prisma.service';
import { IProjectRepository } from '@/modules/project/domain/repository/project.repository.interface';
import { Project } from '@/modules/project/domain/entity/project.entity';
import { ProjectMapper } from '@/modules/project/infrastructure/mapper/project.mapper';
import { Id } from '@/shared/domain/value-object/id.vo';

@Injectable()
export class PrismaProjectRepository implements IProjectRepository {
    constructor(@Inject(PrismaService) private readonly db: PrismaClient) {}

    async findAll(): Promise<Project[]> {
        const rows = await this.db.project.findMany();
        return rows.map((row) => {
            return ProjectMapper.toDomain(row);
        });
    }

    async findById(id: Id): Promise<Project | null> {
        const row = await this.db.project.findUnique({ where: { id: id.toValue() } });
        return row ? ProjectMapper.toDomain(row) : null;
    }

    async create(project: Project): Promise<Project> {
        const row = await this.db.project.create({ data: ProjectMapper.toPersistence(project) });
        return ProjectMapper.toDomain(row);
    }

    async update(project: Project): Promise<Project> {
        const result = await this.db.project.updateMany({
            where: { id: project.id.toValue() },
            data: ProjectMapper.toPersistence(project),
        });
        if (!result.count) {
            throw new NotFoundException('Project not found');
        }
        return project;
    }

    async delete(id: Id): Promise<void> {
        await this.db.project.deleteMany({ where: { id: id.toValue() } });
    }
}
