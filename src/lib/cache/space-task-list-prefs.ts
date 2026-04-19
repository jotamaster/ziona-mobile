import AsyncStorage from "@react-native-async-storage/async-storage";

const VERSION = "v1";

function storageKey(userId: string, spaceId: string): string {
  return `ziona:spaceTaskShowCompleted:${VERSION}:${encodeURIComponent(userId)}:${encodeURIComponent(spaceId)}`;
}

export async function loadSpaceTaskShowCompletedPref(userId: string, spaceId: string): Promise<boolean> {
  const raw = await AsyncStorage.getItem(storageKey(userId, spaceId));
  if (raw === null) return false;
  return raw === "1" || raw === "true";
}

export async function saveSpaceTaskShowCompletedPref(
  userId: string,
  spaceId: string,
  value: boolean,
): Promise<void> {
  await AsyncStorage.setItem(storageKey(userId, spaceId), value ? "1" : "0");
}
