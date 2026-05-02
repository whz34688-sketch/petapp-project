import dotenv from "dotenv";
import { randomBytes } from "node:crypto";

dotenv.config();

const DEFAULT_JWT_EXPIRES_IN = "30d";
const DEFAULT_COS_REGION = "ap-guangzhou";
const DEFAULT_PORT = 3000;
const DEFAULT_HOST = "0.0.0.0";
const DEFAULT_DB_POOL_SIZE = 10;
const DEFAULT_IMAGE_UPLOAD_LIMIT = 10 * 1024 * 1024;
const DEFAULT_VIDEO_UPLOAD_LIMIT = 100 * 1024 * 1024;

type NodeEnv = "development" | "test" | "production";
type SmsProvider = "mock" | "tencent";

function readString(name: string, defaultValue = "") {
  return (process.env[name] ?? defaultValue).trim();
}

function readNumber(name: string, defaultValue: number, min: number) {
  const raw = process.env[name];
  const value = raw === undefined || raw.trim() === "" ? defaultValue : Number(raw);

  if (!Number.isFinite(value) || value < min) {
    throw new Error(`${name} must be a number greater than or equal to ${min}.`);
  }

  return value;
}

function readSizeBytes(name: string, defaultValue: number) {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === "") return defaultValue;

  const match = raw.trim().toLowerCase().match(/^(\d+)(b|kb|mb|gb)?$/);
  if (!match) {
    throw new Error(`${name} must be a byte value such as 10485760, 10mb, or 1gb.`);
  }

  const value = Number(match[1]);
  const unit = match[2] ?? "b";
  const multiplier = unit === "gb" ? 1024 ** 3 : unit === "mb" ? 1024 ** 2 : unit === "kb" ? 1024 : 1;
  return value * multiplier;
}

function readBoolean(name: string, defaultValue: boolean) {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === "") return defaultValue;

  const normalized = raw.trim().toLowerCase();
  if (["true", "1", "yes", "on"].includes(normalized)) return true;
  if (["false", "0", "no", "off"].includes(normalized)) return false;

  throw new Error(`${name} must be a boolean value such as true or false.`);
}

function readCorsOrigins() {
  return readString("CORS_ORIGINS")
    .split(",")
    .map((origin) => origin.trim().replace(/\/$/, ""))
    .filter(Boolean);
}

function withConnectionLimit(databaseUrl: string, poolSize: number) {
  if (!databaseUrl) return databaseUrl;

  try {
    const url = new URL(databaseUrl);
    if (!url.searchParams.has("connection_limit")) {
      url.searchParams.set("connection_limit", String(poolSize));
    }
    return url.toString();
  } catch {
    return databaseUrl;
  }
}

const nodeEnv = (readString("NODE_ENV", "development") as NodeEnv) || "development";
const databaseUrl = readString("DATABASE_URL");
const dbPoolSize = readNumber("DB_POOL_SIZE", DEFAULT_DB_POOL_SIZE, 1);
const generatedDevJwtSecret = randomBytes(32).toString("hex");
const jwtSecret = readString("JWT_SECRET", nodeEnv === "production" ? "" : generatedDevJwtSecret);
const corsOrigins = readCorsOrigins();
const smsProvider = readString("SMS_PROVIDER", "mock").toLowerCase() as SmsProvider;

const startupErrors: string[] = [];

if (corsOrigins.includes("*")) {
  startupErrors.push("CORS_ORIGINS must contain explicit origins, not '*'.");
}

if (!["mock", "tencent"].includes(smsProvider)) {
  startupErrors.push("SMS_PROVIDER must be one of: mock, tencent.");
}

if (nodeEnv === "production") {
  if (!databaseUrl) {
    startupErrors.push("DATABASE_URL is required when NODE_ENV=production.");
  }

  if (!jwtSecret || /^(change|replace|dev)/i.test(jwtSecret)) {
    startupErrors.push("JWT_SECRET must be set to a non-default value when NODE_ENV=production.");
  }
}

if (startupErrors.length > 0) {
  throw new Error(`Invalid server environment:\n${startupErrors.map((error) => `- ${error}`).join("\n")}`);
}

const pooledDatabaseUrl = withConnectionLimit(databaseUrl, dbPoolSize);
if (pooledDatabaseUrl) {
  process.env.DATABASE_URL = pooledDatabaseUrl;
}

export const env = {
  nodeEnv,
  isProduction: nodeEnv === "production",
  databaseUrl: pooledDatabaseUrl,
  dbPoolSize,
  port: readNumber("PORT", DEFAULT_PORT, 1),
  host: readString("HOST", DEFAULT_HOST),
  jwtSecret,
  jwtExpiresIn: readString("JWT_EXPIRES_IN", DEFAULT_JWT_EXPIRES_IN),
  corsOrigins,
  smsProvider,
  enableImageUpload: readBoolean("ENABLE_IMAGE_UPLOAD", false),
  enableVideoUpload: readBoolean("ENABLE_VIDEO_UPLOAD", false),
  enableAdminMediaUpload: readBoolean("ENABLE_ADMIN_MEDIA_UPLOAD", true),
  uploadSizeLimitImage: readSizeBytes("UPLOAD_SIZE_LIMIT_IMAGE", DEFAULT_IMAGE_UPLOAD_LIMIT),
  uploadSizeLimitVideo: readSizeBytes("UPLOAD_SIZE_LIMIT_VIDEO", DEFAULT_VIDEO_UPLOAD_LIMIT),
  cosBucket: readString("COS_BUCKET"),
  cosRegion: readString("COS_REGION", DEFAULT_COS_REGION),
  cosSecretId: readString("COS_SECRET_ID"),
  cosSecretKey: readString("COS_SECRET_KEY"),
  publicFileBaseUrl: readString("PUBLIC_FILE_BASE_URL"),
};
