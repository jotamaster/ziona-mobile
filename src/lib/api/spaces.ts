import { z } from "zod";

import { fetchBackendOrThrow } from "@/lib/api/client";
import { spaceDtoSchema, type SpaceDto } from "@/lib/api/dto";

export async function getSpaces(apiAccessToken: string): Promise<SpaceDto[]> {
  const response = await fetchBackendOrThrow("/spaces", {
    method: "GET",
    apiAccessToken,
  });

  if (response.status === 403) {
    throw new Error(`Backend /spaces forbidden (${response.status}).`);
  }

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`Backend /spaces failed with ${response.status}. ${body || "No body."}`);
  }

  const raw: unknown = await response.json();
  return z.array(spaceDtoSchema).parse(raw);
}

export async function getSpace(apiAccessToken: string, spaceId: string): Promise<SpaceDto> {
  const response = await fetchBackendOrThrow(`/spaces/${encodeURIComponent(spaceId)}`, {
    method: "GET",
    apiAccessToken,
  });

  if (response.status === 403 || response.status === 404) {
    throw new Error(response.status === 404 ? "Espacio no encontrado." : "Sin acceso al espacio.");
  }

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`Backend GET /spaces/:id failed with ${response.status}. ${body || "No body."}`);
  }

  const raw: unknown = await response.json();
  return spaceDtoSchema.parse(raw);
}

export async function createSpace(apiAccessToken: string, name: string): Promise<SpaceDto> {
  const response = await fetchBackendOrThrow("/spaces", {
    method: "POST",
    apiAccessToken,
    body: JSON.stringify({ name }),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`Backend POST /spaces failed with ${response.status}. ${body || "No body."}`);
  }

  const raw: unknown = await response.json();
  return spaceDtoSchema.parse(raw);
}

export async function deleteSpace(apiAccessToken: string, spaceId: string): Promise<void> {
  const response = await fetchBackendOrThrow(`/spaces/${encodeURIComponent(spaceId)}`, {
    method: "DELETE",
    apiAccessToken,
  });

  if (response.status === 403) {
    throw new Error("Solo el creador del espacio puede eliminarlo.");
  }

  if (response.status === 404) {
    throw new Error("Este espacio ya no existe.");
  }

  if (response.status !== 204 && !response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`Eliminar espacio falló (${response.status}). ${body || ""}`);
  }
}
