import AsyncStorage from "@react-native-async-storage/async-storage";

import type { SpaceDto } from "@/lib/api/dto";

/** Misma clave que zionaweb (`resolve-selected-space.ts`) para coherencia multiplataforma. */
export const SELECTED_SPACE_STORAGE_KEY = "ziona:activeSpaceId";

export function resolveSelectedSpaceId(spaces: SpaceDto[], storedId: string | null): string | null {
  if (spaces.length === 0) return null;
  if (spaces.length === 1) return spaces[0].id;
  if (storedId && spaces.some((s) => s.id === storedId)) return storedId;
  return spaces[0].id;
}

export async function readSelectedSpaceIdFromStorage(): Promise<string | null> {
  try {
    const v = await AsyncStorage.getItem(SELECTED_SPACE_STORAGE_KEY);
    const t = v?.trim();
    return t || null;
  } catch {
    return null;
  }
}

export async function writeSelectedSpaceIdToStorage(id: string | null): Promise<void> {
  try {
    if (id == null) {
      await AsyncStorage.removeItem(SELECTED_SPACE_STORAGE_KEY);
    } else {
      await AsyncStorage.setItem(SELECTED_SPACE_STORAGE_KEY, id);
    }
  } catch {
    /* ignore */
  }
}
