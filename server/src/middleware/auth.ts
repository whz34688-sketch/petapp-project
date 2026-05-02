import type { NextFunction, Request, Response } from "express";
import { HttpError } from "../utils/http";
import { verifyJwt } from "../utils/jwt";

export function authRequired(req: Request, _res: Response, next: NextFunction) {
  const header = req.header("authorization") ?? "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    next(new HttpError(401, "Missing bearer token", "UNAUTHORIZED"));
    return;
  }

  try {
    const payload = verifyJwt(token);
    req.user = { id: payload.userId };
    next();
  } catch {
    next(new HttpError(401, "Invalid token", "UNAUTHORIZED"));
  }
}

export function authOptional(req: Request, _res: Response, next: NextFunction) {
  const header = req.header("authorization") ?? "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    next();
    return;
  }

  try {
    const payload = verifyJwt(token);
    req.user = { id: payload.userId };
  } catch {
    // Optional auth silently treats bad credentials as anonymous for public reads.
  }

  next();
}
