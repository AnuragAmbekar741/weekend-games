import type { ErrorRequestHandler } from "express";

import { env } from "../env.js";
import { HttpError } from "../lib/httpError.js";

function getMessage(err: unknown): string {
  if (err instanceof HttpError) {
    return err.message;
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return "Internal Server Error";
}

function getStatusCode(err: unknown): number {
  if (err instanceof HttpError) {
    return err.statusCode;
  }
  if (typeof err === "object" && err !== null) {
    if (
      "statusCode" in err &&
      typeof (err as { statusCode: unknown }).statusCode === "number"
    ) {
      const code = (err as { statusCode: number }).statusCode;
      if (code >= 400 && code < 600) {
        return code;
      }
    }
    if ("status" in err && typeof (err as { status: unknown }).status === "number") {
      const code = (err as { status: number }).status;
      if (code >= 400 && code < 600) {
        return code;
      }
    }
  }
  return 500;
}

export const errorHandler: ErrorRequestHandler = (
  err: unknown,
  _req,
  res,
  _next,
) => {
  const statusCode = getStatusCode(err);
  const message = getMessage(err);

  console.error(err);

  const body: { error: string; stack?: string } = {
    error: statusCode === 500 ? "Internal Server Error" : message,
  };

  if (env.nodeEnv !== "production" && err instanceof Error) {
    body.error = message || body.error;
    body.stack = err.stack;
  }

  res.status(statusCode).json(body);
};
