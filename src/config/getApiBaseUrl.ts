import Constants from "expo-constants";

/**
 * Production API URL.
 * Dev: same host as Metro (your PC's LAN IP when using Expo Go on a device).
 * `localhost` only works on simulator / web — not on a physical phone.
 */
export function getApiBaseUrl(): string {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL.replace(/\/$/, "");
  }

  if (!__DEV__) {
    return "https://api.studioflow.app/v1";
  }

  const uri =
    Constants.expoConfig?.hostUri ??
    (Constants as { expoGoConfig?: { debuggerHost?: string } }).expoGoConfig?.debuggerHost ??
    (Constants as { manifest?: { debuggerHost?: string } }).manifest?.debuggerHost;

  if (uri) {
    const host = uri.split(":")[0];
    return `http://${host}:3000/api/v1`;
  }

  return "http://localhost:3000/api/v1";
}
