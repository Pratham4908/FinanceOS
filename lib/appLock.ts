import AsyncStorage from "@react-native-async-storage/async-storage";

const APP_LOCK_KEY = "financeos_app_lock_enabled";
const listeners = new Set<(enabled: boolean) => void>();

export async function getAppLockEnabled(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(APP_LOCK_KEY)) === "true";
  } catch {
    return false;
  }
}

export async function setAppLockEnabled(enabled: boolean): Promise<void> {
  await AsyncStorage.setItem(APP_LOCK_KEY, enabled ? "true" : "false");
  listeners.forEach((listener) => listener(enabled));
}

export function subscribeToAppLock(listener: (enabled: boolean) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
