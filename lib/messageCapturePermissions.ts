import { PermissionsAndroid, Platform } from "react-native";
import {
  hasNotificationCaptureAccess,
  openNotificationCaptureSettings,
} from "./financeNotificationCapture";

export type PermissionKey = "sms" | "microphone" | "postNotifications" | "notifications";

export type MessageCaptureAccess = {
  available: boolean;
  sms: boolean;
  notifications: boolean;
  microphone: boolean;
  postNotifications: boolean;
};

function needsPostNotificationsRuntime(): boolean {
  return Platform.OS === "android" && Number(Platform.Version) >= 33;
}

export async function getMessageCaptureAccess(): Promise<MessageCaptureAccess> {
  if (Platform.OS !== "android") {
    return {
      available: false,
      sms: false,
      notifications: false,
      microphone: false,
      postNotifications: true,
    };
  }

  try {
    const [sms, notifications, microphone, postNotifications] = await Promise.all([
      PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.RECEIVE_SMS),
      hasNotificationCaptureAccess(),
      PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO),
      needsPostNotificationsRuntime() && PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
        ? PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS)
        : Promise.resolve(true),
    ]);
    return { available: true, sms, notifications, microphone, postNotifications };
  } catch {
    return {
      available: true,
      sms: false,
      notifications: false,
      microphone: false,
      postNotifications: !needsPostNotificationsRuntime(),
    };
  }
}

export function getMissingPermissionKeys(access: MessageCaptureAccess): PermissionKey[] {
  if (!access.available) return [];
  const missing: PermissionKey[] = [];
  if (!access.sms) missing.push("sms");
  if (!access.microphone) missing.push("microphone");
  if (!access.postNotifications) missing.push("postNotifications");
  if (!access.notifications) missing.push("notifications");
  return missing;
}

/**
 * Requests only Android runtime permissions that are not yet granted using
 * Android's native Allow / Don't allow dialogs, without forcing System Settings.
 */
export async function requestMissingRuntimePermissions(): Promise<MessageCaptureAccess> {
  const current = await getMessageCaptureAccess();
  if (Platform.OS !== "android") return current;

  const toRequest: Array<typeof PermissionsAndroid.PERMISSIONS[keyof typeof PermissionsAndroid.PERMISSIONS]> = [];
  if (!current.sms) toRequest.push(PermissionsAndroid.PERMISSIONS.RECEIVE_SMS);
  if (!current.microphone) toRequest.push(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
  if (!current.postNotifications && PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS) {
    toRequest.push(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
  }

  if (toRequest.length > 0) {
    await PermissionsAndroid.requestMultiple(toRequest);
  }
  return getMessageCaptureAccess();
}

export async function openNotificationAccessSettings(): Promise<boolean> {
  return openNotificationCaptureSettings();
}

/** Requests SMS access, then opens Android's separate notification-access screen. */
export async function requestMessageCaptureAccess(): Promise<MessageCaptureAccess> {
  if (Platform.OS !== "android") return getMessageCaptureAccess();

  let access = await getMessageCaptureAccess();
  if (!access.sms) {
    const result = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.RECEIVE_SMS,
      {
        title: "Allow new transaction message capture",
        message: "FinanceOS checks new SMS messages for transaction alerts only. It does not read your old inbox. Clear matches can be imported; uncertain matches stay for review.",
        buttonPositive: "Allow",
        buttonNegative: "Not now",
      }
    );
    access = { ...access, sms: result === PermissionsAndroid.RESULTS.GRANTED };
  }

  if (access.sms && !access.notifications) {
    const opened = await openNotificationCaptureSettings();
    if (!opened) throw new Error("Notification access settings could not be opened.");
  }

  return access;
}
