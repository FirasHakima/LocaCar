import AppError from '../utils/AppError.js';

const normalizeZodError = (error) => {
  const details = {};

  for (const issue of error.issues) {
    const path = issue.path.length ? issue.path.join('.') : 'root';
    details[path] = issue.message;
  }

  return details;
};

const validate = (schema) => (req, res, next) => {
  try {
    const sources = ['body', 'params', 'query'];

    req.validated = {};

    for (const source of sources) {
      const sourceSchema = schema[source];
      if (!sourceSchema) continue;

      const result = sourceSchema.safeParse(req[source]);
      if (!result.success) {
        return next(
          new AppError(400, 'VALIDATION_ERROR', 'Validation failed.', normalizeZodError(result.error))
        );
      }

      req.validated[source] = result.data;
    }

    next();
  } catch (error) {
    next(error);
  }
};

export default validate;
