import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDatabase } from './test-database';
import { NotFoundException } from '@nestjs/common';
import { DeleteTagUseCase } from '@/modules/tag/application/use-case/delete-tag.use-case';
import { TagInUseException } from '@/modules/tag/domain/exception/tag-in-use.exception';
import { Tag } from '@/modules/tag/domain/entity/tag.entity';
import { PrismaTagRepository } from '@/modules/tag/infrastructure/repository/prisma-tag.repository';
import { PrismaTaskRepository } from '@/modules/task/infrastructure/repository/prisma-task.repository';
import { AddTagToTaskUseCase } from '@/modules/task/application/use-case/add-tag-to-task.use-case';
import { GetTaskTagsUseCase } from '@/modules/task/application/use-case/get-task-tags.use-case';
import { RenameTagUseCase } from '@/modules/tag/application/use-case/rename-tag.use-case';
import { Task } from '@/modules/task/domain/entity/task.entity';
import { Id } from '@/shared/domain/value-object/id.vo';

describe('tag association', () => {
    let database: ReturnType<typeof createTestDatabase>;

    beforeAll(() => {
        database = createTestDatabase();
    }, 30000);
    afterAll(async () => {
        await database?.close();
    });
    it('resolves renamed tags and avoids duplicate associations', async () => {
        const tasks = new PrismaTaskRepository(database.client);
        const tags = new PrismaTagRepository(database.client);
        const tag = await tags.create(Tag.create(Id.generate(), { name: 'Urgente', color: 'red' }));
        const task = await tasks.create(Task.create(Id.generate(), { title: 'Tarefa' }));
        const addTag = new AddTagToTaskUseCase(tasks, tags);
        await addTag.execute(task.id.toValue(), tag.id.toValue());
        await addTag.execute(task.id.toValue(), tag.id.toValue());
        await new RenameTagUseCase(tags).execute(tag.id.toValue(), 'Crítico');
        const result = await new GetTaskTagsUseCase(tasks, tags).execute(task.id.toValue());
        expect(result.task.toJson().tagIds).toEqual([tag.id.toValue()]);
        expect(
            result.tags.map((item) => {
                return item.toJson().name;
            })
        ).toEqual(['Crítico']);
    });

    it('rejects missing tasks and tags', async () => {
        const tasks = new PrismaTaskRepository(database.client);
        const tags = new PrismaTagRepository(database.client);
        const task = await tasks.create(Task.create(Id.generate(), { title: 'Tarefa' }));
        const addTag = new AddTagToTaskUseCase(tasks, tags);
        await expect(
            addTag.execute(Id.generate().toValue(), Id.generate().toValue())
        ).rejects.toBeInstanceOf(NotFoundException);
        await expect(
            addTag.execute(task.id.toValue(), Id.generate().toValue())
        ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('keeps the original name when renaming fails', async () => {
        const tags = new PrismaTagRepository(database.client);
        const tag = await tags.create(Tag.create(Id.generate(), { name: 'Urgente', color: 'red' }));
        await expect(new RenameTagUseCase(tags).execute(tag.id.toValue(), ' ')).rejects.toThrow();
        expect((await tags.findById(tag.id))?.name).toBe('Urgente');
    });
    it('rejects deletion while a tag is associated and allows it after removal', async () => {
        const tasks = new PrismaTaskRepository(database.client);
        const tags = new PrismaTagRepository(database.client);
        const tag = await tags.create(Tag.create(Id.generate(), { name: 'Urgente', color: 'red' }));
        const task = await tasks.create(Task.create(Id.generate(), { title: 'Tarefa' }));
        await new AddTagToTaskUseCase(tasks, tags).execute(task.id.toValue(), tag.id.toValue());
        const remove = new DeleteTagUseCase(tags);
        await expect(remove.execute(tag.id.toValue())).rejects.toBeInstanceOf(TagInUseException);
        const updated = (await tasks.findById(task.id))!;
        updated.removeTagId(tag.id);
        await tasks.update(updated);
        await remove.execute(tag.id.toValue());
        expect(await tags.findById(tag.id)).toBeNull();
    });
});
