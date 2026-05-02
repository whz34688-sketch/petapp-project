import cors, { type CorsOptions } from "cors";
import express from "express";
import path from "node:path";
import { env } from "./env";
import authRoutes from "./routes/auth";
import breedsRoutes from "./routes/breeds";
import commentsRoutes from "./routes/comments";
import conversationsRoutes from "./routes/conversations";
import feedRoutes from "./routes/feed";
import interactionsRoutes from "./routes/interactions";
import messagesRoutes from "./routes/messages";
import postsRoutes from "./routes/posts";
import uploadRoutes from "./routes/upload";
import usersRoutes from "./routes/users";
import { authOptional } from "./middleware/auth";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";

const corsOptions: CorsOptions = {
  origin(origin, callback) {
    if (!origin || env.corsOrigins.includes(origin)) {
      callback(null, true);
      return;
    }

    callback(null, false);
  },
};

export function createApp() {
  const app = express();

  app.use(cors(corsOptions));
  app.use(express.json({ limit: "5mb" }));

  app.get("/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.get("/api/v1", (_req, res) => {
    res.json({ ok: true, service: "petapp-server", version: "v1" });
  });

  app.use("/api/v1/auth", authRoutes);
  app.use("/api/v1/breeds", authOptional, breedsRoutes);
  app.use("/api/v1/users", authOptional, usersRoutes);
  app.use("/api/v1/posts", postsRoutes);
  app.use("/api/v1/posts", commentsRoutes);
  app.use("/api/v1/feed", feedRoutes);
  app.use("/api/v1/upload", uploadRoutes);
  app.use("/api/v1/conversations", conversationsRoutes);
  app.use("/api/v1/conversations", messagesRoutes);
  app.use("/api/v1", interactionsRoutes);

  const requestedUploadsRoot = path.join(__dirname, "../../uploads");
  const serverUploadsRoot = path.join(process.cwd(), "uploads");
  app.use("/uploads", express.static(requestedUploadsRoot));
  if (path.resolve(serverUploadsRoot) !== path.resolve(requestedUploadsRoot)) {
    app.use("/uploads", express.static(serverUploadsRoot));
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export const app = createApp();
