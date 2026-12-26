import { Router } from 'express';
import { CreateTaskUseCase } from '@/modules/task/application/create-task.use-case';
import { DeleteTaskUseCase } from '@/modules/task/application/delete-task.use-case';
import { GetTaskUseCase } from '@/modules/task/application/get-task.use-case';
import { ListTasksUseCase } from '@/modules/task/application/list-tasks.use-case';
import { UpdateTaskUseCase } from '@/modules/task/application/update-task.use-case';
import { createTaskSchema, updateTaskSchema } from '@/modules/task/infrastructure/task.schemas';
import { parseId } from '@/shared/domain/id';
import { toPageRequest, toTrashed } from '@/shared/domain/pagination';
import { requireAuth } from '@/shared/infrastructure/http/request-context';
import { validate } from '@/shared/infrastructure/http/validate';

export interface TaskUseCases {
    create: CreateTaskUseCase;
    list: ListTasksUseCase;
    get: GetTaskUseCase;
    update: UpdateTaskUseCase;
    delete: DeleteTaskUseCase;
}

export const taskRoutes = (useCases: TaskUseCases): Router => {
    const router = Router();

    router.post('/', async (request, response) => {
        const { userId } = requireAuth(request);
        const task = await useCases.create.execute(
            userId,
            validate(createTaskSchema, request.body)
        );
        response.status(201).json({ data: task.toJson() });
    });

    router.get('/', async (request, response) => {
        const { userId } = requireAuth(request);
        const page = toPageRequest(request.query);
        const { items, total } = await useCases.list.execute(
            userId,
            page,
            toTrashed(request.query.trashed)
        );
        response.json({
            data: items.map((task) => {
                return task.toJson();
            }),
            meta: {
                total,
                currentPage: page.page,
                perPage: page.perPage,
                lastPage: Math.max(1, Math.ceil(total / page.perPage)),
            },
        });
    });

    router.get('/:id', async (request, response) => {
        const { userId } = requireAuth(request);
        const task = await useCases.get.execute(
            userId,
            parseId(request.params.id),
            toTrashed(request.query.trashed)
        );
        response.json({ data: task.toJson() });
    });

    router.patch('/:id', async (request, response) => {
        const { userId } = requireAuth(request);
        const task = await useCases.update.execute(
            userId,
            parseId(request.params.id),
            validate(updateTaskSchema, request.body)
        );
        response.json({ data: task.toJson() });
    });

    router.delete('/:id', async (request, response) => {
        const { userId } = requireAuth(request);
        await useCases.delete.execute(userId, parseId(request.params.id));
        response.status(204).send();
    });

    return router;
};
