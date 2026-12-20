export interface FieldError {
  field: string;
  message: string;
}

export class ApiError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public errors?: FieldError[],
  ) {
    super(message);
  }
  static badRequest(msg = 'Bad request', errors?: FieldError[]) {
    return new ApiError(400, msg, errors);
  }
  static unauthorized(msg = 'Authentication required') {
    return new ApiError(401, msg);
  }
  static forbidden(msg = 'You do not have permission to perform this action') {
    return new ApiError(403, msg);
  }
  static notFound(msg = 'Resource not found') {
    return new ApiError(404, msg);
  }
  static conflict(msg = 'Resource already exists', errors?: FieldError[]) {
    return new ApiError(409, msg, errors);
  }
  static unprocessable(msg = 'Validation failed', errors?: FieldError[]) {
    return new ApiError(422, msg, errors);
  }
}
