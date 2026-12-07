import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import { CURRENT_APP_BUILD } from "./appUpdater";
import {
  getMessageCaptureAccess,
  getMissingPermissionKeys,
  MessageCaptureAccess,
  PermissionKey,
} from "./messageCapturePermissions";

const MESSAGE_SETUP_SEEN_KEY = "financeos_message_setup_seen_v1";
const PERMISSION_PROMPT_BUILD_KEY = "financeos_permission_prompt_build_v1";
const listeners = new Set<() => void>();

export type StartupPermissionPromptState = {
  shouldShow: boolean;
  isUpdatePrompt: boolean;
  missingKeys: PermissionKey[];
  access: MessageCaptureAccess;
};

export async function hasSeenMessageCaptureSetup(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(MESSAGE_SETUP_SEEN_KEY)) === "yes";
  } catch {
    return false;
  }
}

export async function markMessageCaptureSetupSeen(): Promise<void> {
  await AsyncStorage.multiSet([
    [MESSAGE_SETUP_SEEN_KEY, "yes"],
    [PERMISSION_PROMPT_BUILD_KEY, String(CURRENT_APP_BUILD)],
  ]);
  listeners.forEach((listener) => listener());
}

export async function markPermissionPromptHandled(): Promise<void> {
  await markMessageCaptureSetupSeen();
}

/**
 * First-time installs see all permissions (Allow/Deny with no forcing).
 * Updates check once for any permission still missing and silently skip if all are already granted.
 */
export async function getStartupPermissionPromptState(): Promise<StartupPermissionPromptState> {
  const access = await getMessageCaptureAccess();
  if (Platform.OS !== "android" || !access.available) {
    return { shouldShow: false, isUpdatePrompt: false, missingKeys: [], access };
  }

  try {
    const [[, seenRaw], [, buildRaw]] = await AsyncStorage.multiGet([
      MESSAGE_SETUP_SEEN_KEY,
      PERMISSION_PROMPT_BUILD_KEY,
    ]);
    const hasSeenFirstRun = seenRaw === "yes";
    const lastPromptBuild = Number(buildRaw) || 0;
    const missingKeys = getMissingPermissionKeys(access);

    // Same build already handled -> never re-nag.
    if (hasSeenFirstRun && lastPromptBuild >= CURRENT_APP_BUILD) {
      return { shouldShow: false, isUpdatePrompt: false, missingKeys, access };
    }

    // All permissions are already granted -> record current build quietly.
    if (missingKeys.length === 0) {
      await markPermissionPromptHandled();
      return { shouldShow: false, isUpdatePrompt: false, missingKeys: [], access };
    }

    const isUpdatePrompt = hasSeenFirstRun || lastPromptBuild > 0;
    return {
      shouldShow: true,
      isUpdatePrompt,
      missingKeys,
      access,
    };
  } catch {
    return { shouldShow: false, isUpdatePrompt: false, missingKeys: [], access };
  }
}

export function subscribeToMessageCaptureSetup(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
