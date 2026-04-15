import type { NextFunction, Request, RequestHandler, Response } from "express";

/**
 * Ensures rejected promises from async route handlers reach Express error middleware.
 */
export function asyncHandler(
  handler: (req: Request, res: Response, next: NextFunction) => Promise<void>,
): RequestHandler {
  return (req, res, next) => {
    void Promise.resolve(handler(req, res, next)).catch(next);
  };
}
