import { Id } from '@/shared/domain/value-object/id.vo';
import { Project } from '../../domain/entity/project.entity';

interface ProjectRow {
    id: string;
    name: string;
    description: string;
    maxTasks: number;
}

export class ProjectMapper {
    static toPersistence(project: Project) {
        return {
            id: project.id.toValue(),
            name: project.name,
            description: project.description,
            maxTasks: project.maxTasks,
        };
    }

    static toDomain(row: ProjectRow): Project {
        return Project.restore(Id.from(row.id), {
            name: row.name,
            description: row.description,
            maxTasks: row.maxTasks,
        });
    }
}
