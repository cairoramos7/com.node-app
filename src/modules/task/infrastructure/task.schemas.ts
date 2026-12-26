import Joi from 'joi';
import { TaskContent } from '@/modules/task/domain/task';

const fields = {
    title: Joi.string().trim().min(3).max(200),
    description: Joi.string().allow('').max(2000),
    isCompleted: Joi.boolean().strict(),
    tags: Joi.array().items(Joi.string().allow('').max(50)).max(20),
};

export const createTaskSchema = Joi.object<Partial<TaskContent> & { title: string }>({
    ...fields,
    title: fields.title.required(),
});

export const updateTaskSchema = Joi.object<Partial<TaskContent>>(fields).min(1);
