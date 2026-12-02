import { MissingArgumentException } from '@/shared/domain/exception/missing-argument.exception';
import { Id } from '@/shared/domain/value-object/id.vo';

export interface TaskProps {
    title: string;
    done: boolean;
}

export interface CreateTaskProps {
    title: string;
}

export type UpdateTaskProps = Partial<TaskProps>;

export interface TaskJson {
    id: string;
    title: string;
    done: boolean;
}

export class Task {
    public readonly id: Id;
    public title: string;
    public done: boolean;

    private constructor(id: Id, props: TaskProps) {
        this.id = id;
        this.title = props.title;
        this.done = props.done;

        this.validate();
    }

    static create(id: Id, props: CreateTaskProps): Task {
        return new Task(id, {
            title: props.title,
            done: false,
        });
    }

    static restore(id: Id, props: TaskProps): Task {
        return new Task(id, props);
    }

    update(props: UpdateTaskProps): void {
        if (props.title !== undefined) {
            this.title = props.title;
        }

        if (props.done !== undefined) {
            this.done = props.done;
        }

        this.validate();
    }

    toJson(): TaskJson {
        return {
            id: this.id.toValue(),
            title: this.title,
            done: this.done,
        };
    }

    private validate(): void {
        if (!this.title?.trim()) {
            throw new MissingArgumentException('title');
        }
    }
}
