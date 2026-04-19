import AsyncStorage from "@react-native-async-storage/async-storage";
import { z } from "zod";

import { spaceMemberDtoSchema, taskDtoSchema, type SpaceMemberDto, type TaskDto } from "@/lib/api/dto";

const VERSION = "v1";
const snapshotKey = (userId: string, spaceId: string) =>
  `ziona:spaceTasks:${VERSION}:${encodeURIComponent(userId)}:${encodeURIComponent(spaceId)}`;

const indexKey = (userId: string) => `ziona:spaceTasksIndex:${VERSION}:${encodeURIComponent(userId)}`;

const spaceTasksSnapshotSchema = z.object({
  savedAt: z.string(),
  tasks: z.array(taskDtoSchema),
  members: z.array(spaceMemberDtoSchema),
});

export type SpaceTasksSnapshot = z.infer<typeof spaceTasksSnapshotSchema>;

function parseIndex(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const j = JSON.parse(raw) as unknown;
    return z.array(z.string()).parse(j);
  } catch {
    return [];
  }
}

export async function saveSpaceTasksSnapshot(
  userId: string,
  spaceId: string,
  payload: { tasks: TaskDto[]; members: SpaceMemberDto[] },
): Promise<void> {
  const savedAt = new Date().toISOString();
  const body: SpaceTasksSnapshot = { savedAt, tasks: payload.tasks, members: payload.members };
  const key = snapshotKey(userId, spaceId);
  const idxK = indexKey(userId);
  const prev = await AsyncStorage.getItem(idxK);
  const ids = parseIndex(prev);
  const next = ids.includes(spaceId) ? ids : [...ids, spaceId];
  await AsyncStorage.multiSet([
    [key, JSON.stringify(body)],
    [idxK, JSON.stringify(next)],
  ]);
}

export async function loadSpaceTasksSnapshot(
  userId: string,
  spaceId: string,
): Promise<SpaceTasksSnapshot | null> {
  const raw = await AsyncStorage.getItem(snapshotKey(userId, spaceId));
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return spaceTasksSnapshotSchema.parse(parsed);
  } catch {
    return null;
  }
}

export async function clearSpaceTasksSnapshotsForUser(userId: string): Promise<void> {
  const idxK = indexKey(userId);
  const raw = await AsyncStorage.getItem(idxK);
  const ids = parseIndex(raw);
  const keys = [idxK, ...ids.map((id) => snapshotKey(userId, id))];
  if (keys.length > 0) {
    await AsyncStorage.multiRemove(keys);
  }
}
