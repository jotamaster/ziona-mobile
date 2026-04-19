import { Platform } from "react-native";

export function getApiBaseUrl(): string {
  const baseUrl = process.env.EXPO_PUBLIC_API_BASE_URL;
  if (!baseUrl?.trim()) {
    throw new Error(
      "Missing EXPO_PUBLIC_API_BASE_URL. Copy .env.example to .env and set your zionaback URL.",
    );
  }
  return baseUrl.replace(/\/+$/, "");
}

export function getGoogleWebClientId(): string | undefined {
  const id = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim();
  return id || undefined;
}

export function getGoogleIosClientId(): string | undefined {
  const id = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim();
  return id || undefined;
}

/** True cuando las variables de OAuth necesarias para la plataforma actual están definidas. */
export function isGoogleOAuthEnvReadyForPlatform(): boolean {
  if (!getGoogleWebClientId()) {
    return false;
  }
  if (Platform.OS === "ios") {
    return Boolean(getGoogleIosClientId());
  }
  return true;
}

/** Mensaje para la UI si falta algo en `.env`; null si el OAuth está listo para esta plataforma. */
export function getGoogleOAuthSetupIssue(): string | null {
  if (!getGoogleWebClientId()) {
    return "Configura EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID y EXPO_PUBLIC_API_BASE_URL en `.env` (ver README).";
  }
  if (Platform.OS === "ios" && !getGoogleIosClientId()) {
    return "En iOS configura también EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID y EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME (plugin Google en app.config). Ver README.";
  }
  return null;
}