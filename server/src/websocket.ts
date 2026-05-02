import type { Express } from "express";
import type { Server as HttpServer } from "node:http";
import { Server } from "socket.io";
import { env } from "./env";
import { verifyJwt } from "./utils/jwt";

export function initWebsocket(server: HttpServer, app: Express) {
  const io = new Server(server, {
    cors: {
      origin(origin, callback) {
        if (!origin || env.corsOrigins.includes(origin)) {
          callback(null, true);
          return;
        }

        callback(new Error("Socket origin is not allowed"), false);
      },
    },
  });

  io.use((socket, next) => {
    const authToken =
      typeof socket.handshake.auth.token === "string"
        ? socket.handshake.auth.token
        : undefined;
    const header = socket.handshake.headers.authorization;
    const bearerToken =
      typeof header === "string" && header.startsWith("Bearer ")
        ? header.slice("Bearer ".length)
        : undefined;
    const token = authToken ?? bearerToken;

    if (!token) {
      next(new Error("Missing token"));
      return;
    }

    try {
      const payload = verifyJwt(token);
      socket.data.userId = payload.userId;
      next();
    } catch {
      next(new Error("Invalid token"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.data.userId as string;
    socket.join(`user:${userId}`);
  });

  app.set("io", io);
  return io;
}
