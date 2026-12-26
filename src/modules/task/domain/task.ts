import { DomainException } from '@/shared/domain/domain.exception';

export interface TaskContent {
    title: string;
    description: string;
    isCompleted: boolean;
    tags: string[];
}

export interface TaskProps extends TaskContent {
    ownerId: string;
    createdAt: Date;
    updatedAt: Date;
    deletedAt: Date | null;
}

const normalize = <T extends Partial<TaskContent>>(content: T): T => {
    const result = { ...content };
    if (result.title !== undefined) {
        result.title = result.title.trim();
    }
    if (result.description !== undefined) {
        result.description = result.description.trim();
    }
    if (result.tags !== undefined) {
        const tags = result.tags.map((tag) => {
            return tag.trim().toLowerCase();
        });
        result.tags = [...new Set(tags)].filter((tag) => {
            return tag !== '';
        });
    }
    return result;
};

export class Task {
    private constructor(
        private readonly id: string,
        private props: TaskProps
    ) {
        this.validate();
    }

    static create(
        id: string,
        input: Partial<TaskContent> & { title: string; ownerId: string },
        now: Date
    ): Task {
        return new Task(
            id,
            normalize({
                title: input.title,
                description: input.description ?? '',
                isCompleted: input.isCompleted ?? false,
                tags: input.tags ?? [],
                ownerId: input.ownerId,
                createdAt: now,
                updatedAt: now,
                deletedAt: null,
            })
        );
    }

    static restore(id: string, props: TaskProps): Task {
        return new Task(id, { ...props, tags: [...props.tags] });
    }

    update(changes: Partial<TaskContent>, now: Date): void {
        const previous = this.props;
        this.props = { ...previous, ...normalize(changes), updatedAt: now };
        try {
            this.validate();
        } catch (error) {
            this.props = previous;
            throw error;
        }
    }

    toState(): TaskProps & { id: string } {
        return { id: this.id, ...this.props, tags: [...this.props.tags] };
    }

    toJson(): TaskProps & { id: string } {
        return this.toState();
    }

    private validate(): void {
        if (this.props.title.length < 3 || this.props.title.length > 200) {
            throw new DomainException('task_title_invalid', 'Title must have 3 to 200 characters');
        }
        if (this.props.description.length > 2000) {
            throw new DomainException('task_description_too_long', 'Description is too long');
        }
        if (this.props.tags.length > 20) {
            throw new DomainException('task_tags_limit_reached', 'A task takes up to 20 tags');
        }
        if (!this.props.ownerId) {
            throw new DomainException('task_owner_required', 'Owner is required');
        }
    }
}
