import type { InvitationListItem } from "@/lib/api/dto";

export function invitationStatusLabel(status: InvitationListItem["status"]): string {
  const map: Record<InvitationListItem["status"], string> = {
    pending: "Pendiente",
    accepted: "Aceptada",
    rejected: "Rechazada",
    cancelled: "Cancelada",
    expired: "Expirada",
  };
  return map[status] ?? status;
}

export function homeRoleLabel(role: "owner" | "member"): string {
  return role === "owner" ? "Dueño" : "Miembro";
}
