export class ApiError extends Error {
  constructor(statusCode, message, errors = []) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = true;
  }
  static badRequest = (m = "Bad request", e) => new ApiError(400, m, e);
  static unauthorized = (m = "Authentication required", e) => new ApiError(401, m, e);
  static forbidden = (m = "You don't have permission to do that", e) => new ApiError(403, m, e);
  static notFound = (m = "Resource not found", e) => new ApiError(404, m, e);
  static conflict = (m = "Conflict", e) => new ApiError(409, m, e);
  static tooMany = (m = "Too many requests", e) => new ApiError(429, m, e);
}
