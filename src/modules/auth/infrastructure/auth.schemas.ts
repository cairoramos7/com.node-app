import Joi from 'joi';
import { newPassword } from '@/modules/user/infrastructure/password.schema';

export const registerSchema = Joi.object<{ name: string; email: string; password: string }>({
    name: Joi.string().trim().min(2).max(100).required(),
    email: Joi.string().email({ tlds: false }).required(),
    password: newPassword,
});

export const loginSchema = Joi.object<{ email: string; password: string }>({
    email: Joi.string().email({ tlds: false }).required(),
    password: Joi.string().max(72).required(),
});
