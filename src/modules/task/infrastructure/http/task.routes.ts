import { Router } from 'express';
import TaskController from './task.controller';

/** Mount this adapter from src/app.ts after composing its dependencies. */
export default function createTaskRoutes(controller: TaskController): Router {
    const router = Router();

    router.get('/', controller.list);
    router.get('/:id', controller.findById);
    router.post('/', controller.create);
    router.put('/:id', controller.update);
    router.delete('/:id', controller.delete);

    return router;
}
