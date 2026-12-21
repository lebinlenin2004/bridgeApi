import mongoose from "mongoose";
import { ApiError } from "../utils/ApiError.js";
import { env } from "../config/environment.js";

export const notFound = (req, _res, next) => next(ApiError.notFound(`Route not found: ${req.method} ${req.path}`));

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, _req, res, _next) => {
  let status = err.statusCode || 500;
  let message = err.message;
  let errors = err.errors || [];

  if (err.type === "entity.parse.failed") {
    status = 400;
    message = "Request body is not valid JSON";
  } else if (err.type === "entity.too.large") {
    status = 413;
    message = "Request body is too large";
  } else if (err instanceof mongoose.Error.ValidationError) {
    status = 422;
    message = "Validation failed";
    errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err instanceof mongoose.Error.CastError) {
    status = 400;
    message = `Invalid ${err.path}`;
  } else if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyPattern || {})[0] || "field";
    message = "Duplicate value";
    errors = [{ field, message: `That ${field} is already in use` }];
  } else if (!err.isOperational) {
    status = 500;
  }

  if (status >= 500) {
    console.error(err); // never log request bodies or headers
    if (env.isProduction) message = "Internal server error";
  }

  res.status(status).json({ success: false, message, errors });
};
