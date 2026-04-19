import { z } from "zod";

import { fetchBackendOrThrow } from "@/lib/api/client";
import { spaceMemberDtoSchema, type SpaceMemberDto } from "@/lib/api/dto";

export async function getSpaceMembers(
  apiAccessToken: string,
  spaceId: string,
): Promise<SpaceMemberDto[]> {
  const response = await fetchBackendOrThrow(`/spaces/${encodeURIComponent(spaceId)}/members`, {
    method: "GET",
    apiAccessToken,
  });

  if (response.status === 403 || response.status === 404) {
    throw new Error(response.status === 404 ? "Espacio no encontrado." : "Sin acceso.");
  }

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`Miembros falló (${response.status}). ${body || ""}`);
  }

  const raw: unknown = await response.json();
  return z.array(spaceMemberDtoSchema).parse(raw);
}
