import { NativeModules, Platform } from "react-native";

export type CapturedFinanceNotification = {
  id: string;
  packageName: string;
  title: string;
  text: string;
  postedAt: number;
};

type NativeFinanceNotificationCapture = {
  hasAccess: () => Promise<boolean>;
  openAccessSettings: () => Promise<boolean>;
  getCapturedNotifications: () => Promise<CapturedFinanceNotification[]>;
  removeCapturedNotifications: (ids: string[]) => Promise<boolean>;
};

const nativeCapture = Platform.OS === "android"
  ? NativeModules.FinanceNotificationCapture as NativeFinanceNotificationCapture | undefined
  : undefined;

export const isNotificationCaptureAvailable = (): boolean => Boolean(nativeCapture);

export async function hasNotificationCaptureAccess(): Promise<boolean> {
  if (!nativeCapture) return false;
  return nativeCapture.hasAccess();
}

export async function openNotificationCaptureSettings(): Promise<boolean> {
  if (!nativeCapture) return false;
  return nativeCapture.openAccessSettings();
}

export async function getCapturedFinanceNotifications(): Promise<CapturedFinanceNotification[]> {
  if (!nativeCapture) return [];
  return nativeCapture.getCapturedNotifications();
}

export async function removeCapturedFinanceNotifications(ids: string[]): Promise<boolean> {
  if (!nativeCapture || ids.length === 0) return false;
  return nativeCapture.removeCapturedNotifications(ids);
}
