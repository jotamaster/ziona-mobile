import { z } from "zod";

import {
  attachHttpStatus,
  fetchBackendOrThrow,
  messageFromNestErrorBody,
} from "@/lib/api/client";
import {
  invitationListItemSchema,
  invitationResponseSchema,
  type InvitationListItem,
  type InvitationResponse,
} from "@/lib/api/dto";

export async function getInvitationsSent(apiAccessToken: string): Promise<InvitationListItem[]> {
  const response = await fetchBackendOrThrow("/invitations/sent", {
    method: "GET",
    apiAccessToken,
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`Invitaciones enviadas (${response.status}). ${body || ""}`);
  }

  const raw: unknown = await response.json();
  return z.array(invitationListItemSchema).parse(raw);
}

export async function getInvitationsReceived(apiAccessToken: string): Promise<InvitationListItem[]> {
  const response = await fetchBackendOrThrow("/invitations/received", {
    method: "GET",
    apiAccessToken,
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`Invitaciones recibidas (${response.status}). ${body || ""}`);
  }

  const raw: unknown = await response.json();
  return z.array(invitationListItemSchema).parse(raw);
}

export async function createInvitation(
  apiAccessToken: string,
  spaceId: string,
  publicCode: string,
): Promise<InvitationResponse> {
  const response = await fetchBackendOrThrow(`/spaces/${encodeURIComponent(spaceId)}/invitations`, {
    method: "POST",
    apiAccessToken,
    body: JSON.stringify({ publicCode: publicCode.trim() }),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    const msg = messageFromNestErrorBody(text, `Error al enviar invitación (${response.status}).`);
    throw attachHttpStatus(new Error(msg), response.status);
  }

  const raw: unknown = await response.json();
  return invitationResponseSchema.parse(raw);
}

async function patchInvitation(
  apiAccessToken: string,
  invitationId: string,
  action: "accept" | "reject" | "cancel",
): Promise<InvitationResponse> {
  const response = await fetchBackendOrThrow(
    `/invitations/${encodeURIComponent(invitationId)}/${action}`,
    {
      method: "PATCH",
      apiAccessToken,
    },
  );

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    const msg = messageFromNestErrorBody(body, `Error en invitación (${response.status}).`);
    throw attachHttpStatus(new Error(msg), response.status);
  }

  const raw: unknown = await response.json();
  return invitationResponseSchema.parse(raw);
}

export function acceptInvitation(apiAccessToken: string, invitationId: string) {
  return patchInvitation(apiAccessToken, invitationId, "accept");
}

export function rejectInvitation(apiAccessToken: string, invitationId: string) {
  return patchInvitation(apiAccessToken, invitationId, "reject");
}

export function cancelInvitation(apiAccessToken: string, invitationId: string) {
  return patchInvitation(apiAccessToken, invitationId, "cancel");
}
