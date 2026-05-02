import jwt, { type Secret, type SignOptions } from "jsonwebtoken";
import { env } from "../env";

type JwtPayload = {
  sub: string;
};

export function signJwt(userId: string) {
  return jwt.sign({ sub: userId }, env.jwtSecret as Secret, {
    expiresIn: env.jwtExpiresIn,
  } as SignOptions);
}

export function verifyJwt(token: string) {
  const payload = jwt.verify(token, env.jwtSecret as Secret) as JwtPayload;
  if (!payload.sub) {
    throw new Error("Missing subject");
  }
  return { userId: payload.sub };
}
