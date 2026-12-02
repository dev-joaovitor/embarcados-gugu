import { Router, Request, Response, NextFunction, RequestHandler } from "express";

const METHODS = ["get", "post", "put", "patch", "delete"] as const;

function wrap(handler: any): any {
  if (typeof handler !== "function" || handler.length >= 4) return handler;
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve((handler as RequestHandler)(req, res, next)).catch(next);
  };
}

/**
 * Express 4 does not forward rejected promises from async handlers to the error
 * middleware, which leaves the request hanging. This router wraps every handler
 * so failures (e.g. database down) reach the global error handler as a 500.
 */
export function asyncRouter(): Router {
  const router = Router();
  for (const method of METHODS) {
    const original = (router as any)[method].bind(router);
    (router as any)[method] = (path: any, ...handlers: any[]) =>
      original(path, ...handlers.map(wrap));
  }
  return router;
}
