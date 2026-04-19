import { z } from "zod";

export const authMeSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  name: z.string(),
  imageUrl: z.string().nullable(),
  publicCode: z.string(),
  googleSub: z.string().nullable(),
});

export type AuthMe = z.infer<typeof authMeSchema>;

export const spaceDtoSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    createdByUserId: z.string().optional(),
  })
  .passthrough();

export type SpaceDto = z.infer<typeof spaceDtoSchema>;

export const minimalUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  publicCode: z.string(),
});

export type MinimalUserDto = z.infer<typeof minimalUserSchema>;

const taskAssigneeRowSchema = z.object({
  id: z.string(),
  userId: z.string(),
  assignedAt: z.string(),
  user: minimalUserSchema,
});

export const taskDtoSchema = z.object({
  id: z.string(),
  spaceId: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  priority: z.enum(["low", "medium", "high"]),
  dueDate: z.string().nullable(),
  status: z.enum(["pending", "completed"]),
  computedStatus: z.enum(["completed", "expired", "pending"]),
  createdAt: z.string(),
  updatedAt: z.string(),
  completedAt: z.string().nullable(),
  createdByUser: minimalUserSchema,
  updatedByUser: minimalUserSchema,
  completedByUser: minimalUserSchema.nullable(),
  assignees: z.array(taskAssigneeRowSchema),
});

export type TaskDto = z.infer<typeof taskDtoSchema>;

export const taskEventTypeSchema = z.enum([
  "task_created",
  "task_updated",
  "task_assigned",
  "task_unassigned",
  "task_completed",
  "task_reopened",
  "task_deleted",
]);

export const taskEventDtoSchema = z.object({
  id: z.string(),
  type: taskEventTypeSchema,
  payload: z.unknown().nullable(),
  createdAt: z.string(),
  actor: minimalUserSchema,
});

export type TaskEventDto = z.infer<typeof taskEventDtoSchema>;

export const spaceMemberDtoSchema = z.object({
  userId: z.string(),
  name: z.string(),
  publicCode: z.string(),
  imageUrl: z.string().nullable(),
  role: z.enum(["owner", "member"]),
  joinedAt: z.string(),
});

export type SpaceMemberDto = z.infer<typeof spaceMemberDtoSchema>;

export const invitationStatusSchema = z.enum([
  "pending",
  "accepted",
  "rejected",
  "cancelled",
  "expired",
]);

const simpleSpaceSchema = z.object({
  id: z.string(),
  name: z.string(),
});

const simpleUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  publicCode: z.string(),
});

export const invitationListItemSchema = z.object({
  id: z.string(),
  status: invitationStatusSchema,
  createdAt: z.string(),
  respondedAt: z.string().nullable(),
  space: simpleSpaceSchema,
  invitedBy: simpleUserSchema.optional(),
  invitedUser: simpleUserSchema.optional(),
});

export type InvitationListItem = z.infer<typeof invitationListItemSchema>;

export const invitationResponseSchema = z
  .object({
    id: z.string(),
    spaceId: z.string(),
    invitedByUserId: z.string(),
    invitedUserId: z.string(),
    status: invitationStatusSchema,
    createdAt: z.string(),
    respondedAt: z.string().nullable(),
  })
  .passthrough();

export type InvitationResponse = z.infer<typeof invitationResponseSchema>;

export type CreateTaskBody = {
  title: string;
  description?: string;
  priority?: "low" | "medium" | "high";
  dueDate?: string;
  assigneeUserIds?: string[];
};

export type PatchTaskBody = {
  title?: string;
  description?: string | null;
  priority?: "low" | "medium" | "high";
  dueDate?: string | null;
};
