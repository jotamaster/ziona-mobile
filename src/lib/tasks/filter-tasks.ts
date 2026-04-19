import type { TaskDto } from "@/lib/api/dto";

export type AssigneeFilterMode = "all" | "me" | "users";

export type FilterTasksOptions = {
  showCompleted: boolean;
  assigneeMode: AssigneeFilterMode;
  /** Used when assigneeMode is "users" (OR: task assigned to any of these). */
  selectedUserIds: ReadonlySet<string>;
  currentUserId: string | null;
};

function taskAssignedToUser(task: TaskDto, userId: string): boolean {
  return task.assignees.some((a) => a.userId === userId);
}

function taskAssignedToAny(task: TaskDto, userIds: ReadonlySet<string>): boolean {
  if (userIds.size === 0) return true;
  return task.assignees.some((a) => userIds.has(a.userId));
}

export function filterTasks(tasks: TaskDto[], opts: FilterTasksOptions): TaskDto[] {
  const { showCompleted, assigneeMode, selectedUserIds, currentUserId } = opts;

  return tasks.filter((task) => {
    // Defensivo si el snapshot offline incluye completadas aunque el listado API no.
    if (!showCompleted && task.status === "completed") return false;

    switch (assigneeMode) {
      case "all":
        return true;
      case "me":
        if (!currentUserId) return true;
        return taskAssignedToUser(task, currentUserId);
      case "users":
        return taskAssignedToAny(task, selectedUserIds);
      default:
        return true;
    }
  });
}
