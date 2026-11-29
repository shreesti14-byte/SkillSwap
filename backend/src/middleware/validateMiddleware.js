import { ApiError } from '../utils/ApiError.js';

const stripNoSqlOperators = (value) => {
  if (Array.isArray(value)) {
    return value.map(stripNoSqlOperators);
  }
  if (value && typeof value === 'object') {
    const clean = {};
    for (const [k, v] of Object.entries(value)) {
      if (k.startsWith('$') || k.includes('.')) continue;
      clean[k] = stripNoSqlOperators(v);
    }
    return clean;
  }
  if (typeof value === 'string') {
    return value.trim();
  }
  return value;
};

export const sanitizeRequest = (req, _res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = stripNoSqlOperators(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = stripNoSqlOperators(req.query);
  }
  next();
};

export const validate = (schema, source = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    return next(new ApiError(400, details[0]?.message || 'Validation failed', details));
  }
  req[source] = result.data;
  next();
};
