import { describe, expect, it } from 'vitest';
import { Task } from '@/modules/task/domain/entity/task.entity';
import { Id } from '@/shared/domain/value-object/id.vo';

describe('Task', () => {
    it('preserves valid state when updating fails', () => {
        const task = Task.create(Id.generate(), { title: 'Task' });
        expect(() => {
            task.update({ title: ' ', done: true });
        }).toThrow();
        expect(task.toJson()).toMatchObject({ title: 'Task', done: false });
    });
});
