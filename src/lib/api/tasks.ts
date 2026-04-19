import { z } from "zod";

import {
  attachHttpStatus,
  fetchBackendOrThrow,
  messageFromNestErrorBody,
} from "@/lib/api/client";
import type { CreateTaskBody, PatchTaskBody } from "@/lib/api/dto";
import { taskDtoSchema, taskEventDtoSchema, type TaskDto, type TaskEventDto } from "@/lib/api/dto";

function taskPath(spaceId: string, taskId?: string, suffix?: string): string {
  const base = `/spaces/${encodeURIComponent(spaceId)}/tasks`;
  if (!taskId) return base;
  const t = `${base}/${encodeURIComponent(taskId)}`;
  return suffix ? `${t}/${suffix}` : t;
}

export type GetTasksOptions = {
  /** When true, request completed tasks from the API. Omit or false = default (exclude completed). */
  includeCompleted?: boolean;
};

export async function getTasks(
  apiAccessToken: string,
  spaceId: string,
  options?: GetTasksOptions,
): Promise<TaskDto[]> {
  const qs = options?.includeCompleted === true ? "?includeCompleted=true" : "";
  const response = await fetchBackendOrThrow(`${taskPath(spaceId)}${qs}`, {
    method: "GET",
    apiAccessToken,
  });

  if (response.status === 403 || response.status === 404) {
    throw new Error(response.status === 404 ? "Espacio no encontrado." : "Sin acceso.");
  }

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`Backend GET tasks failed with ${response.status}. ${body || "No body."}`);
  }

  const raw: unknown = await response.json();
  return z.array(taskDtoSchema).parse(raw);
}

export async function getTask(
  apiAccessToken: string,
  spaceId: string,
  taskId: string,
): Promise<TaskDto> {
  const response = await fetchBackendOrThrow(taskPath(spaceId, taskId), {
    method: "GET",
    apiAccessToken,
  });

  if (response.status === 403 || response.status === 404) {
    throw attachHttpStatus(
      new Error(response.status === 404 ? "Tarea no encontrada." : "Sin acceso."),
      response.status,
    );
  }

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`GET task failed (${response.status}). ${body || ""}`);
  }

  const raw: unknown = await response.json();
  return taskDtoSchema.parse(raw);
}

export async function createTask(
  apiAccessToken: string,
  spaceId: string,
  body: CreateTaskBody,
): Promise<TaskDto> {
  const response = await fetchBackendOrThrow(taskPath(spaceId), {
    method: "POST",
    apiAccessToken,
    body: JSON.stringify(body),
  });

  if (response.status === 404) {
    throw attachHttpStatus(new Error("Espacio no encontrado."), 404);
  }

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    const msg = messageFromNestErrorBody(text, `Error al crear tarea (${response.status}).`);
    throw attachHttpStatus(new Error(msg), response.status);
  }

  const raw: unknown = await response.json();
  return taskDtoSchema.parse(raw);
}

export async function patchTask(
  apiAccessToken: string,
  spaceId: string,
  taskId: string,
  body: PatchTaskBody,
): Promise<TaskDto> {
  const response = await fetchBackendOrThrow(taskPath(spaceId, taskId), {
    method: "PATCH",
    apiAccessToken,
    body: JSON.stringify(body),
  });

  if (response.status === 404) {
    throw attachHttpStatus(new Error("Tarea no encontrada."), 404);
  }

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    const msg = messageFromNestErrorBody(text, `Error al actualizar (${response.status}).`);
    throw attachHttpStatus(new Error(msg), response.status);
  }

  const raw: unknown = await response.json();
  return taskDtoSchema.parse(raw);
}

export async function deleteTask(
  apiAccessToken: string,
  spaceId: string,
  taskId: string,
): Promise<void> {
  const response = await fetchBackendOrThrow(taskPath(spaceId, taskId), {
    method: "DELETE",
    apiAccessToken,
  });

  if (response.status === 404) {
    throw attachHttpStatus(new Error("Tarea no encontrada."), 404);
  }

  if (response.status !== 204 && !response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`DELETE task (${response.status}). ${body || ""}`);
  }
}

export async function completeTask(
  apiAccessToken: string,
  spaceId: string,
  taskId: string,
): Promise<TaskDto> {
  const response = await fetchBackendOrThrow(taskPath(spaceId, taskId, "complete"), {
    method: "PATCH",
    apiAccessToken,
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`Complete task failed with ${response.status}. ${body || "No body."}`);
  }

  const raw: unknown = await response.json();
  return taskDtoSchema.parse(raw);
}

export async function reopenTask(
  apiAccessToken: string,
  spaceId: string,
  taskId: string,
): Promise<TaskDto> {
  const response = await fetchBackendOrThrow(taskPath(spaceId, taskId, "reopen"), {
    method: "PATCH",
    apiAccessToken,
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`Reopen task failed with ${response.status}. ${body || "No body."}`);
  }

  const raw: unknown = await response.json();
  return taskDtoSchema.parse(raw);
}

export async function postTaskAssignees(
  apiAccessToken: string,
  spaceId: string,
  taskId: string,
  userIds: string[],
): Promise<TaskDto> {
  const response = await fetchBackendOrThrow(taskPath(spaceId, taskId, "assignees"), {
    method: "POST",
    apiAccessToken,
    body: JSON.stringify({ userIds }),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    const msg = messageFromNestErrorBody(text, `Error al asignar (${response.status}).`);
    throw attachHttpStatus(new Error(msg), response.status);
  }

  const raw: unknown = await response.json();
  return taskDtoSchema.parse(raw);
}

export async function deleteTaskAssignee(
  apiAccessToken: string,
  spaceId: string,
  taskId: string,
  userId: string,
): Promise<TaskDto> {
  const response = await fetchBackendOrThrow(
    `${taskPath(spaceId, taskId, "assignees")}/${encodeURIComponent(userId)}`,
    {
      method: "DELETE",
      apiAccessToken,
    },
  );

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    const msg = messageFromNestErrorBody(text, `Error al desasignar (${response.status}).`);
    throw attachHttpStatus(new Error(msg), response.status);
  }

  const raw: unknown = await response.json();
  return taskDtoSchema.parse(raw);
}

export async function getTaskEvents(
  apiAccessToken: string,
  spaceId: string,
  taskId: string,
): Promise<TaskEventDto[]> {
  const response = await fetchBackendOrThrow(`${taskPath(spaceId, taskId)}/events`, {
    method: "GET",
    apiAccessToken,
  });

  if (response.status === 404) {
    throw attachHttpStatus(new Error("Tarea no encontrada."), 404);
  }

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`Eventos (${response.status}). ${body || ""}`);
  }

  const raw: unknown = await response.json();
  return z.array(taskEventDtoSchema).parse(raw);
}
