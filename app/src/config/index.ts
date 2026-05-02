type PublicEnvName =
  | "EXPO_PUBLIC_API_BASE_URL"
  | "EXPO_PUBLIC_SOCKET_URL"
  | "EXPO_PUBLIC_SHARE_BASE_URL";

type OptionalPublicBooleanName =
  | "EXPO_PUBLIC_ENABLE_IMAGE_UPLOAD"
  | "EXPO_PUBLIC_ENABLE_VIDEO_UPLOAD";

const PUBLIC_ENV_FALLBACKS: Record<PublicEnvName, string> = {
  EXPO_PUBLIC_API_BASE_URL: "http://127.0.0.1:65535",
  EXPO_PUBLIC_SOCKET_URL: "http://127.0.0.1:65535",
  EXPO_PUBLIC_SHARE_BASE_URL: "https://example.invalid",
};

const missingPublicEnvNames = new Set<PublicEnvName>();

const PUBLIC_ENV_VALUES: Record<PublicEnvName, string | undefined> = {
  EXPO_PUBLIC_API_BASE_URL: process.env.EXPO_PUBLIC_API_BASE_URL,
  EXPO_PUBLIC_SOCKET_URL: process.env.EXPO_PUBLIC_SOCKET_URL,
  EXPO_PUBLIC_SHARE_BASE_URL: process.env.EXPO_PUBLIC_SHARE_BASE_URL,
};

function requirePublicEnv(name: PublicEnvName) {
  const value = PUBLIC_ENV_VALUES[name]?.trim();

  if (!value) {
    missingPublicEnvNames.add(name);
    console.warn(
      `[config] ${name} is missing. Using a safe fallback so the app can render; network features may be unavailable.`,
    );
    return PUBLIC_ENV_FALLBACKS[name];
  }

  return value.replace(/\/$/, "");
}

function readOptionalPublicBoolean(name: OptionalPublicBooleanName, defaultValue: boolean) {
  const value = process.env[name]?.trim().toLowerCase();
  if (!value) return defaultValue;

  if (["true", "1", "yes", "on"].includes(value)) return true;
  if (["false", "0", "no", "off"].includes(value)) return false;

  console.warn(`[config] ${name} must be true or false. Using ${String(defaultValue)}.`);
  return defaultValue;
}

const apiBaseUrl = requirePublicEnv("EXPO_PUBLIC_API_BASE_URL");
const socketUrl = requirePublicEnv("EXPO_PUBLIC_SOCKET_URL");
const shareBaseUrl = requirePublicEnv("EXPO_PUBLIC_SHARE_BASE_URL");
const enableImageUpload = readOptionalPublicBoolean("EXPO_PUBLIC_ENABLE_IMAGE_UPLOAD", false);
const enableVideoUpload = readOptionalPublicBoolean("EXPO_PUBLIC_ENABLE_VIDEO_UPLOAD", false);

export const missingConfigKeys = Array.from(missingPublicEnvNames);
export const isConfigValid = missingConfigKeys.length === 0;

export const config = {
  apiBaseUrl,
  socketUrl,
  shareBaseUrl,
  enableImageUpload,
  enableVideoUpload,
  isConfigValid,
  missingConfigKeys,
} as const;

export type AppConfig = typeof config;
