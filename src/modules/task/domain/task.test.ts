import { Task } from '@/modules/task/domain/task';

it('keeps the previous state when an update is invalid', () => {
    const task = Task.create('a'.repeat(24), { title: 'Valid', ownerId: 'o' }, new Date());

    expect(() => {
        task.update({ title: 'x' }, new Date());
    }).toThrow('Title must have');
    expect(task.toJson().title).toBe('Valid');
});
