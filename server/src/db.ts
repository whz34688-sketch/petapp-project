import { PrismaClient } from "@prisma/client";
import { env } from "./env";

export const prisma = new PrismaClient({
  datasources: env.databaseUrl
    ? {
        db: {
          url: env.databaseUrl,
        },
      }
    : undefined,
});
