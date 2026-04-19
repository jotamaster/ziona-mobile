import { fetchBackendOrThrow } from "@/lib/api/client";
import { authMeSchema, type AuthMe } from "@/lib/api/dto";

export async function getAuthMe(apiAccessToken: string): Promise<AuthMe> {
  const response = await fetchBackendOrThrow("/auth/me", {
    method: "GET",
    apiAccessToken,
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`Backend /auth/me failed with ${response.status}. ${body || "No body."}`);
  }

  const raw: unknown = await response.json();
  return authMeSchema.parse(raw);
}
