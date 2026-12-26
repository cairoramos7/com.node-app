import Joi from 'joi';
import { Detail, ValidationException } from '@/shared/infrastructure/http/http.exception';

const toDetail = (item: Joi.ValidationErrorItem): Detail => {
    const param = item.path.length > 0 ? String(item.path[0]) : 'body';
    const rule = item.type.split('.').pop();
    return { param, code: `${param}_${rule}`, message: item.message.replace(/"/g, '') };
};

export const validate = <T>(schema: Joi.ObjectSchema<T>, input: unknown): T => {
    const result = schema.required().validate(input, { abortEarly: false });
    if (result.error) {
        const [first, ...rest] = result.error.details.map((item) => {
            return toDetail(item);
        });
        if (first) {
            throw new ValidationException([first, ...rest]);
        }
    }
    return result.value;
};
