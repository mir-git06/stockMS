import { ApiError } from '../utils/ApiError.js';

export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);

  if (!result.success) {
    const message = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join(', ');
    return next(new ApiError(400, message));
  }

  req.body = result.data;
  next();
};

// Rejects malformed ids in the URL (e.g. /products/abc) with a clear 400
export const validateId = (...params) => (req, res, next) => {
    for (const param of params) {
      if (!/^[0-9a-fA-F]{24}$/.test(req.params[param])) {
        return next(new ApiError(400, `Invalid ${param}`));
      }
    }
    next();
  };