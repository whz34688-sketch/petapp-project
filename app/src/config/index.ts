type PublicEnvName =
  | "EXPO_PUBLIC_API_BASE_URL"
  | "EXPO_PUBLIC_SOCKET_URL"
  | "EXPO_PUBLIC_SHARE_BASE_URL";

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

const apiBaseUrl = requirePublicEnv("EXPO_PUBLIC_API_BASE_URL");
const socketUrl = requirePublicEnv("EXPO_PUBLIC_SOCKET_URL");
const shareBaseUrl = requirePublicEnv("EXPO_PUBLIC_SHARE_BASE_URL");

export const missingConfigKeys = Array.from(missingPublicEnvNames);
export const isConfigValid = missingConfigKeys.length === 0;

export const config = {
  apiBaseUrl,
  socketUrl,
  shareBaseUrl,
  isConfigValid,
  missingConfigKeys,
} as const;

export type AppConfig = typeof config;
