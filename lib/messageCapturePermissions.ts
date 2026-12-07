import { PermissionsAndroid, Platform } from "react-native";
import {
  hasNotificationCaptureAccess,
  openNotificationCaptureSettings,
} from "./financeNotificationCapture";

export type MessageCaptureAccess = {
  available: boolean;
  sms: boolean;
  notifications: boolean;
};

export async function getMessageCaptureAccess(): Promise<MessageCaptureAccess> {
  if (Platform.OS !== "android") {
    return { available: false, sms: false, notifications: false };
  }

  try {
    const [sms, notifications] = await Promise.all([
      PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.RECEIVE_SMS),
      hasNotificationCaptureAccess(),
    ]);
    return { available: true, sms, notifications };
  } catch {
    return { available: true, sms: false, notifications: false };
  }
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
    // Android requires this special permission to be enabled in system Settings.
    // The caller re-checks when the app returns to the foreground.
  }

  return access;
}
