import { Global, Module, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, it } from 'vitest';
import { PrismaClient } from '@/generated/prisma/client';
import { PrismaService } from '@/shared/infrastructure/database/prisma.service';
import { AllExceptionsFilter } from '@/shared/infrastructure/filter/all-exceptions.filter';
import { TaskModule } from '@/modules/task/task.module';
import { ProjectModule } from '@/modules/project/project.module';
import { Id } from '@/shared/domain/value-object/id.vo';
import { createTestDatabase } from './test-database';

describe('task and tag API', () => {
    let database: ReturnType<typeof createTestDatabase>;
    let db: PrismaClient;
    beforeAll(() => {
        database = createTestDatabase();
        db = database.client;
    }, 30000);
    afterAll(async () => {
        await database?.close();
    });
    it('exposes deletion and the domain rule through HTTP', async () => {
        @Global()
        @Module({ providers: [{ provide: PrismaService, useValue: db }], exports: [PrismaService] })
        class TestDbModule {}

        const module = await Test.createTestingModule({
            imports: [TestDbModule, TaskModule, ProjectModule],
        }).compile();
        const app = module.createNestApplication();
        app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
        app.useGlobalFilters(new AllExceptionsFilter());
        await app.init();
        try {
            const tag = await request(app.getHttpServer())
                .post('/tag')
                .send({ name: 'HTTP', color: 'blue' })
                .expect(201);
            const task = await request(app.getHttpServer())
                .post('/task')
                .send({ title: 'HTTP' })
                .expect(201);
            await request(app.getHttpServer())
                .post(`/task/${task.body.id}/tags/${tag.body.id}`)
                .expect(201);
            await request(app.getHttpServer()).delete(`/tag/${tag.body.id}`).expect(400);
            const project = await request(app.getHttpServer())
                .post('/project')
                .send({ name: 'Limited HTTP', description: 'Example', maxTasks: 1 })
                .expect(201);
            await request(app.getHttpServer())
                .patch(`/project/${project.body.id}`)
                .send({ maxTasks: 5 })
                .expect(400);
            await request(app.getHttpServer())
                .post('/task')
                .send({ title: 'Limited 1', projectId: project.body.id })
                .expect(201);
            await request(app.getHttpServer())
                .post('/task')
                .send({ title: 'Limited 2', projectId: project.body.id })
                .expect(400);
            await request(app.getHttpServer())
                .patch(`/task/${task.body.id}`)
                .send({ done: null })
                .expect(400);
            await request(app.getHttpServer()).get(`/tag/${Id.generate().toValue()}`).expect(404);
            await request(app.getHttpServer()).get(`/tag/${tag.body.id}`).expect(200);
            await request(app.getHttpServer())
                .patch(`/tag/${tag.body.id}`)
                .send({ color: 'green' })
                .expect(200);
            await request(app.getHttpServer())
                .delete(`/task/${task.body.id}/tags/${tag.body.id}`)
                .expect(204);
            await request(app.getHttpServer()).delete(`/task/${task.body.id}`).expect(204);
            await request(app.getHttpServer()).delete(`/tag/${tag.body.id}`).expect(204);
            await request(app.getHttpServer()).delete(`/tag/${tag.body.id}`).expect(404);
        } finally {
            await app.close();
        }
    });
});
