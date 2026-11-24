// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface CreateTaskInput {
    // TODO: Define the fields required by the task domain.
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface UpdateTaskInput {
    // TODO: Define the fields that the task domain allows to change.
}

export interface PersistedTask {
    id: string;
}

/**
 * Domain entity template. Add domain fields and enforce its invariants here.
 * Never add HTTP, ORM, database, or provider-specific details.
 */
export class Task {
    private constructor(public readonly id: string | null) {}

    static create(_input: CreateTaskInput): Task {
        // TODO: Validate creation invariants before constructing the entity.
        return new Task(null);
    }

    static restore(input: PersistedTask): Task {
        return new Task(input.id);
    }

    update(_input: UpdateTaskInput): void {
        // TODO: Validate update invariants and mutate permitted domain fields.
    }
}
