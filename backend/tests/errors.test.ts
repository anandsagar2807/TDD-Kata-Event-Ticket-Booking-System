import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { ApiError, errorHandler, notFoundHandler, RecordNotFoundError, UniqueConstraintError } from '../src/lib/errors';

const createResponse = () => {
  const res = {
    statusCode: 0,
    payload: undefined as unknown,
    status(code: number) {
      res.statusCode = code;
      return res;
    },
    json(body: unknown) {
      res.payload = body;
      return res;
    },
  };
  return res as unknown as Response & { statusCode: number; payload: { error: { message: string } } };
};

const request = {} as Request;
const next = jest.fn() as unknown as NextFunction;

describe('errorHandler', () => {
  it('maps ApiError to its status code', () => {
    const res = createResponse();
    errorHandler(ApiError.forbidden('Admin access required'), request, res, next);

    expect(res.statusCode).toBe(403);
    expect(res.payload.error.message).toBe('Admin access required');
  });

  it('maps ApiError details', () => {
    const res = createResponse();
    errorHandler(ApiError.badRequest('Bad', { field: 'name' }), request, res, next);

    expect(res.statusCode).toBe(400);
    expect(res.payload).toEqual({ error: { message: 'Bad', details: { field: 'name' } } });
  });

  it('maps ZodError to a 400 with field details', () => {
    const res = createResponse();
    let zodError: unknown;
    try {
      z.object({ name: z.string().min(3) }).parse({ name: 'x' });
    } catch (validationError) {
      zodError = validationError;
    }

    errorHandler(zodError, request, res, next);

    expect(res.statusCode).toBe(400);
    expect(res.payload.error.message).toBe('Validation failed');
  });

  it('maps unique constraint and not-found data errors', () => {
    const uniqueRes = createResponse();
    errorHandler(new UniqueConstraintError('email'), request, uniqueRes, next);
    expect(uniqueRes.statusCode).toBe(409);

    const missingRes = createResponse();
    errorHandler(new RecordNotFoundError('Event'), request, missingRes, next);
    expect(missingRes.statusCode).toBe(404);
  });

  it('maps raw Prisma error codes', () => {
    const duplicate = createResponse();
    errorHandler({ code: 'P2002', meta: { target: ['code'] } }, request, duplicate, next);
    expect(duplicate.statusCode).toBe(409);

    const missing = createResponse();
    errorHandler({ code: 'P2025' }, request, missing, next);
    expect(missing.statusCode).toBe(404);
  });

  it('hides unexpected failures behind a 500', () => {
    const res = createResponse();
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    errorHandler(new Error('database exploded'), request, res, next);

    expect(res.statusCode).toBe(500);
    expect(res.payload.error.message).toBe('Internal server error');
    expect(consoleSpy).toHaveBeenCalled();
  });

  it('returns a 404 payload for unknown routes', () => {
    const res = createResponse();
    notFoundHandler({ method: 'GET', originalUrl: '/api/nope' } as Request, res);

    expect(res.statusCode).toBe(404);
    expect(res.payload.error.message).toContain('/api/nope');
  });
});
