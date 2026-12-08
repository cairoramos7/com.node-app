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
    private _name: string;
    private _description: string;

    get name(): string {
        return this._name;
    }
    get description(): string {
        return this._description;
    }
    public readonly maxTasks: number;

    private constructor(id: Id, props: ProjectProps) {
        this.id = id;
        this._name = props.name;
        this._description = props.description;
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

    update(props: UpdateProjectProps): void {
        const previous = { name: this._name, description: this._description };
        this._name = props.name !== undefined ? props.name : this._name;
        this._description = props.description !== undefined ? props.description : this._description;
        try {
            this.validate();
        } catch (error) {
            this._name = previous.name;
            this._description = previous.description;
            throw error;
        }
    }

    ensureCanAddTask(taskCount: number): void {
        if (taskCount >= this.maxTasks) {
            throw new InvalidException('Project task limit reached');
        }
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
