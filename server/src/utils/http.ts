import type { NextFunction, Request, Response } from "express";

export class HttpError extends Error {
  status: number;
  code: string;

  constructor(status: number, message: string, code = "HTTP_ERROR") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function asyncHandler(
  handler: (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

export function getPagination(query: Request["query"]) {
  const page = Math.max(Number(query.page ?? 1), 1);
  const limit = Math.min(Math.max(Number(query.limit ?? 20), 1), 50);
  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
}

export function getCursorLimit(query: Request["query"], defaultLimit = 20) {
  const limit = Math.min(Math.max(Number(query.limit ?? defaultLimit), 1), 50);
  const cursor = typeof query.cursor === "string" && query.cursor ? query.cursor : null;
  return { cursor, limit };
}

export function requireAuthUser(req: Request) {
  if (!req.user?.id) {
    throw new HttpError(401, "Unauthorized", "UNAUTHORIZED");
  }
  return req.user;
}
