import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';

/** Error thrown by controllers/services that maps directly to an HTTP status. */
export class ApiError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  static badRequest(message: string, details?: unknown) {
    return new ApiError(400, message, details);
  }
  static unauthorized(message = 'Authentication required') {
    return new ApiError(401, message);
  }
  static forbidden(message = 'You do not have permission to perform this action') {
    return new ApiError(403, message);
  }
  static notFound(message = 'Resource not found') {
    return new ApiError(404, message);
  }
  static conflict(message: string, details?: unknown) {
    return new ApiError(409, message, details);
  }
}

/** Raised by the data layer when a unique column is violated. */
export class UniqueConstraintError extends Error {
  constructor(public readonly field: string) {
    super(`${field} already exists`);
    this.name = 'UniqueConstraintError';
  }
}

/** Raised by the data layer when a row cannot be found for an update. */
export class RecordNotFoundError extends Error {
  constructor(resource: string) {
    super(`${resource} not found`);
    this.name = 'RecordNotFoundError';
  }
}

type PgLikeError = { code?: string; meta?: { target?: string[] | string } };

export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({ error: { message: `Route ${req.method} ${req.originalUrl} not found` } });
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: {
        message: 'Validation failed',
        details: err.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      },
    });
    return;
  }

  if (err instanceof ApiError) {
    res.status(err.statusCode).json({
      error: { message: err.message, ...(err.details ? { details: err.details } : {}) },
    });
    return;
  }

  if (err instanceof UniqueConstraintError) {
    res.status(409).json({ error: { message: err.message } });
    return;
  }

  if (err instanceof RecordNotFoundError) {
    res.status(404).json({ error: { message: err.message } });
    return;
  }

  const pgError = err as PgLikeError;
  if (pgError?.code === 'P2002') {
    const target = Array.isArray(pgError.meta?.target) ? pgError.meta?.target.join(', ') : 'value';
    res.status(409).json({ error: { message: `A record with this ${target} already exists` } });
    return;
  }
  if (pgError?.code === 'P2025') {
    res.status(404).json({ error: { message: 'Resource not found' } });
    return;
  }

  // eslint-disable-next-line no-console
  console.error('[unhandled error]', err);
  res.status(500).json({ error: { message: 'Internal server error' } });
}
