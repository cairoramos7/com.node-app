import { Task } from '@/modules/task/domain/entity/task.entity';
import { Id } from '@/shared/domain/value-object/id.vo';

interface TaskRow {
    id: string;
    title: string;
    done: boolean;
    projectId: string | null;
}

export class TaskMapper {
    static toPersistence(task: Task) {
        return {
            id: task.id.toValue(),
            title: task.title,
            done: task.done,
            projectId: task.projectId ? task.projectId.toValue() : null,
        };
    }

    static toDomain(row: TaskRow, tagIds: string[] = []): Task {
        return Task.restore(Id.from(row.id), {
            title: row.title,
            tagIds: tagIds.map((tagId) => {
                return Id.from(tagId);
            }),
            done: row.done,
            projectId: row.projectId ? Id.from(row.projectId) : null,
        });
    }
}
