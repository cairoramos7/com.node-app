import { Id } from '@/shared/domain/value-object/id.vo';
import { Project } from '../entity/project.entity';

export abstract class IProjectRepository {
    abstract findAll(): Promise<Project[]>;
    abstract findById(id: Id): Promise<Project | null>;
    abstract create(project: Project): Promise<Project>;
    abstract update(project: Project): Promise<Project>;
    abstract delete(id: Id): Promise<void>;
}
