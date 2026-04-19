import type { TaskDto, TaskEventDto } from "@/lib/api/dto";

export function priorityLabel(p: TaskDto["priority"]): string {
  switch (p) {
    case "low":
      return "Baja";
    case "medium":
      return "Media";
    case "high":
      return "Alta";
    default:
      return p;
  }
}

export function computedStatusLabel(s: TaskDto["computedStatus"]): string {
  switch (s) {
    case "completed":
      return "Completada";
    case "expired":
      return "Vencida";
    case "pending":
      return "Pendiente";
    default:
      return s;
  }
}

export function taskEventTypeLabel(type: TaskEventDto["type"]): string {
  switch (type) {
    case "task_created":
      return "Tarea creada";
    case "task_updated":
      return "Tarea actualizada";
    case "task_assigned":
      return "Personas asignadas";
    case "task_unassigned":
      return "Asignación quitada";
    case "task_completed":
      return "Tarea completada";
    case "task_reopened":
      return "Tarea reabierta";
    case "task_deleted":
      return "Tarea eliminada";
    default:
      return type;
  }
}

export function formatDueDateShort(iso: string | null): string | null {
  if (!iso) return null;
  try {
    return new Date(iso).toLocaleDateString("es", { day: "numeric", month: "short" });
  } catch {
    return null;
  }
}

export function formatDueDateLong(iso: string | null): string | null {
  if (!iso) return null;
  try {
    return new Date(iso).toLocaleString("es", { dateStyle: "medium", timeStyle: "short" });
  } catch {
    return null;
  }
}

export function formatWhen(iso: string): string {
  try {
    return new Date(iso).toLocaleString("es", { dateStyle: "medium", timeStyle: "short" });
  } catch {
    return iso;
  }
}
