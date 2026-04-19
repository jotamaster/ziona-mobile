import type { TaskDto } from "@/lib/api/dto";
import type { NeuPalette } from "@/theme/neumorphism";

/**
 * Fondo y texto para pills de prioridad (paridad con zionaweb `priorityBadgeClass`).
 */
export function priorityTagColors(
  palette: NeuPalette,
  priority: TaskDto["priority"],
): { backgroundColor: string; color: string } {
  switch (priority) {
    case "high":
      return palette.variant === "dark"
        ? { backgroundColor: "rgba(251, 191, 36, 0.2)", color: "#fbbf24" }
        : { backgroundColor: "rgba(245, 158, 11, 0.22)", color: "#b45309" };
    case "low":
      return palette.variant === "dark"
        ? { backgroundColor: "rgba(148, 163, 184, 0.14)", color: palette.textMuted }
        : { backgroundColor: "rgba(30, 41, 59, 0.08)", color: palette.textMuted };
    case "medium":
      return palette.variant === "dark"
        ? { backgroundColor: "rgba(203, 213, 225, 0.14)", color: palette.accent }
        : { backgroundColor: "rgba(51, 65, 85, 0.14)", color: palette.accent };
  }
}
