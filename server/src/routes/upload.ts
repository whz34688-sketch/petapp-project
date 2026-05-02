import express, { Router, type Request } from "express";
import fs from "node:fs";
import path from "node:path";
import { prisma } from "../db";
import { env } from "../env";
import { authRequired } from "../middleware/auth";
import { asyncHandler, HttpError, requireAuthUser } from "../utils/http";

const router = Router();
const LOCAL_UPLOAD_ROOT = path.join(process.cwd(), "uploads");

function safeExt(filename: string) {
  const ext = path.extname(filename).toLowerCase();
  return ext && ext.length <= 12 ? ext : "";
}

function isCosConfigured() {
  return Boolean(env.cosBucket.trim() && env.cosSecretId.trim() && env.cosSecretKey.trim());
}

function requestBaseUrl(req: Request) {
  const forwardedProto = req.header("x-forwarded-proto")?.split(",")[0]?.trim();
  const forwardedHost = req.header("x-forwarded-host")?.split(",")[0]?.trim();
  const host = forwardedHost || req.header("host");

  if (!host) {
    throw new HttpError(400, "Missing Host header", "VALIDATION_ERROR");
  }

  return `${forwardedProto || req.protocol}://${host}`;
}

function localUploadUrl(req: Request, key: string) {
  return `${requestBaseUrl(req)}/api/v1/upload/local?key=${key}`;
}

function localFileUrl(req: Request, key: string) {
  const baseUrl = env.publicFileBaseUrl ? env.publicFileBaseUrl.replace(/\/$/, "") : requestBaseUrl(req);
  return `${baseUrl}/uploads/${key}`;
}

function publicBaseUrl() {
  if (env.publicFileBaseUrl) return env.publicFileBaseUrl.replace(/\/$/, "");
  throw new Error("PUBLIC_FILE_BASE_URL is required for COS public file URLs.");
}

async function getUploadUrl(key: string) {
  const COS = require("cos-nodejs-sdk-v5");
  const cos = new COS({
    SecretId: env.cosSecretId,
    SecretKey: env.cosSecretKey,
  });

  return new Promise<string>((resolve, reject) => {
    cos.getObjectUrl(
      {
        Bucket: env.cosBucket,
        Region: env.cosRegion,
        Key: key,
        Method: "PUT",
        Sign: true,
        Expires: 600,
      },
      (error: Error | null, data: { Url?: string }) => {
        if (error) {
          reject(error);
          return;
        }
        resolve(data.Url ?? `${publicBaseUrl()}/${key}`);
      },
    );
  });
}

function maxUploadBytes(contentType: string) {
  const normalizedType = contentType.toLowerCase();
  if (normalizedType.startsWith("image/")) return env.uploadSizeLimitImage;
  if (normalizedType.startsWith("video/")) return env.uploadSizeLimitVideo;
  return env.uploadSizeLimitVideo;
}

function validateLocalUploadKey(key: string) {
  if (!key || key.includes("..") || key.startsWith("/") || path.isAbsolute(key)) {
    throw new HttpError(400, "Invalid upload key", "VALIDATION_ERROR");
  }
}

function validateUploadSize(contentType: string, bytes: number) {
  const limit = maxUploadBytes(contentType);
  if (bytes > limit) {
    throw new HttpError(413, "Upload payload too large", "PAYLOAD_TOO_LARGE");
  }
}

async function canBypassMediaGate(userId: string) {
  if (!env.enableAdminMediaUpload) return false;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { authProvider: true },
  });

  return user?.authProvider === "admin";
}

router.get(
  "/presign",
  authRequired,
  asyncHandler(async (req, res) => {
    const currentUser = requireAuthUser(req);
    const filename = typeof req.query.filename === "string" ? req.query.filename : "upload";
    const contentType =
      typeof req.query.content_type === "string"
        ? req.query.content_type
        : "application/octet-stream";
    const normalizedContentType = contentType.toLowerCase();
    const imageUploadBlocked = normalizedContentType.startsWith("image/") && !env.enableImageUpload;
    const videoUploadBlocked = normalizedContentType.startsWith("video/") && !env.enableVideoUpload;
    const adminBypass =
      (imageUploadBlocked || videoUploadBlocked) && (await canBypassMediaGate(currentUser.id));

    if (!adminBypass && imageUploadBlocked) {
      throw new HttpError(403, "内测阶段暂未开放图片上传", "IMAGE_UPLOAD_DISABLED");
    }
    if (!adminBypass && videoUploadBlocked) {
      throw new HttpError(403, "内测阶段暂未开放视频上传", "VIDEO_UPLOAD_DISABLED");
    }

    const key = `petapp-dev/uploads/${currentUser.id}/${Date.now()}-${Math.random()
      .toString(36)
      .slice(2)}${safeExt(filename)}`;
    const fileUrl = isCosConfigured() ? `${publicBaseUrl()}/${key}` : localFileUrl(req, key);
    const uploadUrl = isCosConfigured() ? await getUploadUrl(key) : localUploadUrl(req, key);

    res.json({
      method: "PUT",
      key,
      contentType,
      uploadUrl,
      fileUrl,
      expiresIn: 600,
      headers: {
        "Content-Type": contentType,
      },
    });
  }),
);

router.put(
  "/local",
  authRequired,
  (req, _res, next) => {
    try {
      const contentType = req.header("content-type") ?? "application/octet-stream";
      const contentLength = req.header("content-length");
      if (contentLength) {
        const bytes = Number(contentLength);
        if (!Number.isFinite(bytes) || bytes < 0) {
          throw new HttpError(400, "Invalid Content-Length header", "VALIDATION_ERROR");
        }
        validateUploadSize(contentType, bytes);
      }
      next();
    } catch (error) {
      next(error);
    }
  },
  express.raw({ limit: env.uploadSizeLimitVideo, type: "*/*" }),
  asyncHandler(async (req, res) => {
    const key = typeof req.query.key === "string" ? req.query.key : "";
    validateLocalUploadKey(key);

    const body = req.body;
    if (!Buffer.isBuffer(body)) {
      throw new HttpError(400, "Expected raw upload body", "VALIDATION_ERROR");
    }

    const contentType = req.header("content-type") ?? "application/octet-stream";
    validateUploadSize(contentType, body.length);

    const uploadPath = path.resolve(LOCAL_UPLOAD_ROOT, key);
    const uploadRoot = path.resolve(LOCAL_UPLOAD_ROOT);
    if (!uploadPath.startsWith(`${uploadRoot}${path.sep}`)) {
      throw new HttpError(400, "Invalid upload key", "VALIDATION_ERROR");
    }

    fs.mkdirSync(path.dirname(uploadPath), { recursive: true });
    fs.writeFileSync(uploadPath, body);

    res.json({ ok: true, fileUrl: localFileUrl(req, key) });
  }),
);

export default router;
