import { MissingArgumentException } from '@/shared/domain/exception/missing-argument.exception';
import { InvalidException } from '@/shared/domain/exception/invalid.exception';
import { Id } from '@/shared/domain/value-object/id.vo';

export interface CreateProjectProps {
    name: string;
    description: string;
    maxTasks?: number;
}

export type UpdateProjectProps = Partial<Omit<CreateProjectProps, 'maxTasks'>>;

export interface ProjectProps {
    name: string;
    description: string;
    maxTasks: number;
}

export class Project {
    public readonly id: Id;
    public name: string;
    public description: string;
    public readonly maxTasks: number;

    private constructor(id: Id, props: ProjectProps) {
        this.id = id;
        this.name = props.name;
        this.description = props.description;
        this.maxTasks = props.maxTasks;

        this.validate();
    }

    static create(id: Id, props: CreateProjectProps) {
        return new Project(id, {
            name: props.name,
            description: props.description,
            maxTasks: props.maxTasks ?? 20,
        });
    }

    update(props: UpdateProjectProps) {
        if (props.name !== undefined) {
            this.name = props.name;
        }

        if (props.description !== undefined) {
            this.description = props.description;
        }

        this.validate();
    }

    private validate(): void {
        if (!this.name?.trim()) {
            throw new MissingArgumentException('name');
        }

        if (!this.description?.trim()) {
            throw new MissingArgumentException('description');
        }

        if (!Number.isInteger(this.maxTasks) || this.maxTasks <= 0) {
            throw new InvalidException('maxTasks must be a positive integer');
        }
    }

    static restore(id: Id, project: ProjectProps) {
        return new Project(id, project);
    }

    toJson() {
        return {
            id: this.id.toValue(),
            name: this.name,
            description: this.description,
            maxTasks: this.maxTasks,
        };
    }
}
