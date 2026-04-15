import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { ZodError, ZodSchema } from "zod";

import { HttpError } from "../lib/httpError.js";

function formatZodIssues(error: ZodError): string {
  return error.issues
    .map((issue) => `${issue.path.map(String).join(".") || "body"}: ${issue.message}`)
    .join("; ");
}

export function validateBody<Schema extends ZodSchema>(schema: Schema): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    const parsed = schema.safeParse(req.body ?? {});
    if (!parsed.success) {
      next(new HttpError(400, formatZodIssues(parsed.error)));
      return;
    }
    req.body = parsed.data;
    next();
  };
}

export function validateQuery<Schema extends ZodSchema>(schema: Schema): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
      next(new HttpError(400, formatZodIssues(parsed.error)));
      return;
    }
    req.query = parsed.data as Request["query"];
    next();
  };
}

export function validateParams<Schema extends ZodSchema>(schema: Schema): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    const parsed = schema.safeParse(req.params);
    if (!parsed.success) {
      next(new HttpError(400, formatZodIssues(parsed.error)));
      return;
    }
    req.params = parsed.data as Request["params"];
    next();
  };
}
