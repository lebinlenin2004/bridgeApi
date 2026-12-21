import { ApiError } from "../utils/ApiError.js";

/** validate({ body, query, params }) with Zod schemas. Replaces each part with the parsed (coerced, trimmed) value. */
export const validate = (schemas) => (req, _res, next) => {
  const errors = [];
  for (const part of ["params", "query", "body"]) {
    if (!schemas[part]) continue;
    const result = schemas[part].safeParse(req[part] ?? {});
    if (result.success) req[part] = result.data;
    else errors.push(...result.error.issues.map((i) => ({ field: i.path.join(".") || part, message: i.message })));
  }
  next(errors.length ? new ApiError(422, "Validation failed", errors) : undefined);
};
