import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { ZodError, type ZodTypeAny } from 'zod';

/**
 * Parses `{ body, query, params }` with the given Zod schema and writes the
 * validated values back onto the request.
 */
export const validate =
  (schema: ZodTypeAny): RequestHandler =>
  (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse({ body: req.body, query: req.query, params: req.params });
    if (!result.success) {
      next(new ZodError(result.error.issues));
      return;
    }
    const parsed = result.data as Record<string, unknown>;

    if (parsed.body) req.body = parsed.body;
    if (parsed.params) Object.assign(req.params, parsed.params);
    if (parsed.query) {
      // `req.query` is a getter on Express' request prototype -> shadow it.
      Object.defineProperty(req, 'query', {
        value: parsed.query,
        writable: true,
        configurable: true,
        enumerable: true,
      });
    }
    next();
  };
