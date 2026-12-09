import { Handler } from 'express';
import { AnyObjectSchema, ValidationError } from 'yup';

type ValidationErrorItem = {
  message: string;
  path: string;
  field: string;
};

const validate = (schema: AnyObjectSchema): Handler => {
  return async (req, res, next) => {
    try {
      const validated = await schema.validate(
        {
          body: req.body,
          query: req.query,
          params: req.params,
        },
        {
          abortEarly: false,
          stripUnknown: true,
        },
      );

      if (validated.body !== undefined) {
        req.body = validated.body;
      }
      if (validated.query !== undefined) {
        req.query = validated.query;
      }
      if (validated.params !== undefined) {
        req.params = validated.params;
      }

      return next();
    } catch (e) {
      if (e instanceof ValidationError) {
        const errorArray: ValidationErrorItem[] = (e.inner.length ? e.inner : [e]).map((item) => {
          const rawPath = item.path ?? '';
          const parts = rawPath.split('.');
          return {
            message: item.message,
            path: parts[0] ?? '',
            field: parts.slice(1).join('.'),
          };
        });

        return res.status(400).json({
          message: errorArray[0]?.message ?? 'Validation error',
          messages: errorArray,
        });
      }
      return next(e);
    }
  };
};

export default validate;
