import Joi from 'joi';
import { newPassword } from '@/modules/user/infrastructure/password.schema';

export const updateNameSchema = Joi.object<{ name: string }>({
    name: Joi.string().trim().min(2).max(100).required(),
});

export const emailChangeSchema = Joi.object<{ email: string; password: string }>({
    email: Joi.string().email({ tlds: false }).required(),
    password: Joi.string().max(72).required(),
});

export const confirmEmailSchema = Joi.object<{ token: string }>({
    token: Joi.string().hex().length(64).required(),
});

export const changePasswordSchema = Joi.object<{ currentPassword: string; password: string }>({
    currentPassword: Joi.string().max(72).required(),
    password: newPassword,
});
