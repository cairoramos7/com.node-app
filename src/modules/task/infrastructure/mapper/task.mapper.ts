import { Task } from '@/modules/task/domain/entity/task.entity';
import { Id } from '@/shared/domain/value-object/id.vo';

interface TaskRow {
    id: string;
    title: string;
    done: boolean;
}

export class TaskMapper {
    static toPersistence(task: Task) {
        return {
            id: task.id.toValue(),
            title: task.title,
            done: task.done,
        };
    }

    static toDomain(row: TaskRow): Task {
        return Task.restore(Id.from(row.id), {
            title: row.title,
            done: row.done,
        });
    }
}
