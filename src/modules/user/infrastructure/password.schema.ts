import Joi from 'joi';

export const newPassword = Joi.string()
    .min(8)
    .max(72)
    .pattern(/[A-Z]/, 'uppercase')
    .pattern(/[a-z]/, 'lowercase')
    .pattern(/[0-9]/, 'number')
    .required();
