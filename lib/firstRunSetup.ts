import AsyncStorage from "@react-native-async-storage/async-storage";

const MESSAGE_SETUP_SEEN_KEY = "financeos_message_setup_seen_v1";
const listeners = new Set<() => void>();

export async function hasSeenMessageCaptureSetup(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(MESSAGE_SETUP_SEEN_KEY)) === "yes";
  } catch {
    return false;
  }
}

export async function markMessageCaptureSetupSeen(): Promise<void> {
  await AsyncStorage.setItem(MESSAGE_SETUP_SEEN_KEY, "yes");
  listeners.forEach((listener) => listener());
}

export function subscribeToMessageCaptureSetup(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
