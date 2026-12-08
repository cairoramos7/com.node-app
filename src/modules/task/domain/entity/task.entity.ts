import { MissingArgumentException } from '@/shared/domain/exception/missing-argument.exception';
import { InvalidException } from '@/shared/domain/exception/invalid.exception';
import { Id } from '@/shared/domain/value-object/id.vo';

export interface TaskProps {
    title: string;
    done: boolean;
    projectId: Id | null;
    tagIds?: Id[];
}

export interface CreateTaskProps {
    title: string;
    projectId?: Id | null;
}

export type UpdateTaskProps = Partial<Omit<TaskProps, 'tagIds'>>;

export interface TaskJson {
    id: string;
    title: string;
    done: boolean;
    projectId: string | null;
    tagIds: string[];
}

export class Task {
    public readonly id: Id;
    private _title: string;
    private _done: boolean;
    private _projectId: Id | null;
    private readonly originalTagIds: Id[];

    get title(): string {
        return this._title;
    }
    get done(): boolean {
        return this._done;
    }
    get projectId(): Id | null {
        return this._projectId;
    }
    private readonly tagIds: Id[];

    private constructor(id: Id, props: TaskProps) {
        this.id = id;
        this._title = props.title;
        this._done = props.done;
        this._projectId = props.projectId;
        this.tagIds = [...(props.tagIds ?? [])];
        this.originalTagIds = [...this.tagIds];

        this.validate();
    }

    static create(id: Id, props: CreateTaskProps): Task {
        return new Task(id, {
            title: props.title,
            done: false,
            projectId: props.projectId ?? null,
        });
    }

    static restore(id: Id, props: TaskProps): Task {
        return new Task(id, props);
    }

    update(props: UpdateTaskProps): void {
        const previous = { title: this._title, done: this._done, projectId: this._projectId };
        this._title = props.title !== undefined ? props.title : this._title;
        this._done = props.done !== undefined ? props.done : this._done;
        this._projectId = props.projectId !== undefined ? props.projectId : this._projectId;
        try {
            this.validate();
        } catch (error) {
            this._title = previous.title;
            this._done = previous.done;
            this._projectId = previous.projectId;
            throw error;
        }
    }

    addTagId(id: Id): void {
        if (
            !this.tagIds.some((tagId) => {
                return tagId.equals(id);
            })
        ) {
            this.tagIds.push(id);
        }
        this.validate();
    }

    removeTagId(id: Id): void {
        const index = this.tagIds.findIndex((tagId) => {
            return tagId.equals(id);
        });
        if (index !== -1) {
            this.tagIds.splice(index, 1);
        }
        this.validate();
    }

    getOriginalTagIds(): Id[] {
        return [...this.originalTagIds];
    }

    getTagIds(): Id[] {
        return [...this.tagIds];
    }

    toJson(): TaskJson {
        return {
            id: this.id.toValue(),
            title: this.title,
            done: this.done,
            projectId: this.projectId ? this.projectId.toValue() : null,
            tagIds: this.tagIds.map((id) => {
                return id.toValue();
            }),
        };
    }

    private validate(): void {
        if (typeof this.done !== 'boolean') {
            throw new InvalidException('done must be a boolean');
        }
        if (!this.title?.trim()) {
            throw new MissingArgumentException('title');
        }
    }
}
