import { createTestDatabase } from './test-database';
import { Project } from '@/modules/project/domain/entity/project.entity';
import { PrismaProjectRepository } from '@/modules/project/infrastructure/repository/prisma-project.repository';
import { PrismaClient } from '@/generated/prisma/client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Tag } from '@/modules/tag/domain/entity/tag.entity';
import { TagInUseException } from '@/modules/tag/domain/exception/tag-in-use.exception';
import { DeleteTagUseCase } from '@/modules/tag/application/use-case/delete-tag.use-case';
import { PrismaTagRepository } from '@/modules/tag/infrastructure/repository/prisma-tag.repository';
import { Task } from '@/modules/task/domain/entity/task.entity';
import { PrismaTaskRepository } from '@/modules/task/infrastructure/repository/prisma-task.repository';
import { Id } from '@/shared/domain/value-object/id.vo';

describe('tag deletion with SQLite', () => {
    let database: ReturnType<typeof createTestDatabase>;
    let db: PrismaClient;
    beforeAll(() => {
        database = createTestDatabase();
        db = database.client;
    }, 30000);
    afterAll(async () => {
        await database?.close();
    });

    it('retains associations and rejects deletion while a task uses the tag', async () => {
        const tags = new PrismaTagRepository(db);
        const tasks = new PrismaTaskRepository(db);
        const tag = await tags.create(Tag.create(Id.generate(), { name: 'Urgente', color: 'red' }));
        const task = Task.create(Id.generate(), { title: 'Tarefa' });
        task.addTagId(tag.id);
        await tasks.create(task);
        expect((await tasks.findById(task.id))?.toJson().tagIds).toEqual([tag.id.toValue()]);
        await expect(new DeleteTagUseCase(tags).execute(tag.id.toValue())).rejects.toBeInstanceOf(
            TagInUseException
        );
        expect(await tags.findById(tag.id)).not.toBeNull();
        await expect(tags.delete(tag.id)).rejects.toThrow();
        await tasks.delete(task.id);
        await new DeleteTagUseCase(tags).execute(tag.id.toValue());
        expect(await tags.findById(tag.id)).toBeNull();
    });

    it('reports a missing tag', async () => {
        const tags = new PrismaTagRepository(db);
        await expect(
            new DeleteTagUseCase(tags).execute(Id.generate().toValue())
        ).rejects.toMatchObject({ status: 404 });
    });
    it('enforces project capacity for creation and reassignment', async () => {
        const projects = new PrismaProjectRepository(db);
        const tasks = new PrismaTaskRepository(db);
        const project = await projects.create(
            Project.create(Id.generate(), { name: 'Limited', description: 'Test', maxTasks: 1 })
        );
        const first = await tasks.create(
            Task.create(Id.generate(), { title: 'First', projectId: project.id })
        );
        await expect(
            tasks.create(Task.create(Id.generate(), { title: 'Second', projectId: project.id }))
        ).rejects.toThrow('Project task limit reached');
        const other = await tasks.create(Task.create(Id.generate(), { title: 'Other' }));
        other.update({ projectId: project.id });
        await expect(tasks.update(other)).rejects.toThrow('Project task limit reached');
        await tasks.delete(first.id);
        expect((await tasks.update(other)).projectId?.toValue()).toBe(project.id.toValue());
    });

    it('preserves concurrent changes to different tag associations', async () => {
        const tags = new PrismaTagRepository(db);
        const tasks = new PrismaTaskRepository(db);
        const a = await tags.create(Tag.create(Id.generate(), { name: 'A', color: 'red' }));
        const b = await tags.create(Tag.create(Id.generate(), { name: 'B', color: 'blue' }));
        const task = await tasks.create(Task.create(Id.generate(), { title: 'Concurrent' }));
        const first = (await tasks.findById(task.id))!;
        const second = (await tasks.findById(task.id))!;
        first.addTagId(a.id);
        second.addTagId(b.id);
        await tasks.update(first);
        await tasks.update(second);
        expect((await tasks.findById(task.id))?.toJson().tagIds.sort()).toEqual(
            [a.id.toValue(), b.id.toValue()].sort()
        );
    });
    it('does not exceed capacity when two creations run concurrently', async () => {
        const projects = new PrismaProjectRepository(db);
        const tasks = new PrismaTaskRepository(db);
        const project = await projects.create(
            Project.create(Id.generate(), { name: 'Concurrent', description: 'Test', maxTasks: 1 })
        );
        const results = await Promise.allSettled([
            tasks.create(Task.create(Id.generate(), { title: 'A', projectId: project.id })),
            tasks.create(Task.create(Id.generate(), { title: 'B', projectId: project.id })),
        ]);
        expect(
            results.filter((result) => {
                return result.status === 'fulfilled';
            })
        ).toHaveLength(1);
        expect(
            (await tasks.findAll()).filter((task) => {
                return task.projectId?.equals(project.id);
            })
        ).toHaveLength(1);
    });
});
