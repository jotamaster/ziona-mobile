import { z } from "zod";

import { getApiBaseUrl } from "@/lib/config";

const exchangePayloadSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1).max(120),
  imageUrl: z.string().url().max(2048).optional(),
  googleSub: z.string().min(1).max(255),
});

const exchangeResponseSchema = z.object({
  accessToken: z.string().min(1),
  user: z.object({
    id: z.string().min(1),
    email: z.string().email(),
    name: z.string().min(1),
    imageUrl: z.string().nullable(),
    publicCode: z.string().min(1),
    googleSub: z.string().nullable(),
  }),
});

export type ExchangeAuthResponse = z.infer<typeof exchangeResponseSchema>;
export type BackendUser = ExchangeAuthResponse["user"];

function mapExchangeFetchError(e: unknown, baseUrl: string): Error {
  if (e instanceof Error && e.name === "AbortError") {
    return new Error(
      `Tiempo de espera al contactar ${baseUrl}/auth/exchange. ¿zionaback está en marcha y la URL es alcanzable desde el emulador o el teléfono?`,
    );
  }
  const networkFailed =
    e instanceof TypeError ||
    (e instanceof Error &&
      (e.message === "Network request failed" || e.message.includes("Failed to fetch")));
  if (networkFailed) {
    return new Error(
      `Red: no se pudo conectar a ${baseUrl}. Prueba esa URL en Safari del dispositivo; revisa HTTPS/certificado, firewall y red (WiFi/datos). ` +
        `Tras cambiar .env, vuelve a compilar (Release) o reconstruye: las EXPO_PUBLIC_* se fijan en el build. ` +
        `En emulador Android, localhost no es tu PC: usa la IP LAN o http://10.0.2.2:PUERTO.`,
    );
  }
  return e instanceof Error ? e : new Error(String(e));
}

export async function exchangeBackendToken(input: {
  email: string;
  name: string;
  imageUrl?: string;
  googleSub: string;
}): Promise<ExchangeAuthResponse> {
  const payload = exchangePayloadSchema.parse({
    email: input.email,
    name: input.name,
    imageUrl: input.imageUrl,
    googleSub: input.googleSub,
  });

  const baseUrl = getApiBaseUrl();
  const timeoutMs = 7000;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  let response: Response;
  try {
    response = await fetch(`${baseUrl}/auth/exchange`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
  } catch (e) {
    throw mapExchangeFetchError(e, baseUrl);
  } finally {
    clearTimeout(timeoutId);
  }

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`Backend /auth/exchange failed with ${response.status}. ${body || "No body."}`);
  }

  const raw: unknown = await response.json();
  return exchangeResponseSchema.parse(raw);
}
