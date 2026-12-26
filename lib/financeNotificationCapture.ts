import { NativeModules, Platform } from "react-native";

export type CapturedFinanceNotification = {
  id: string;
  packageName: string;
  title: string;
  text: string;
  postedAt: number;
};

export type NativeSenderRulesConfig = {
  trustedSenders: string[];
  blockedSenders: string[];
  strictVerification: boolean;
  allowEmailAlerts?: boolean;
};

export type NativeCaptureDiagnostics = {
  capturedCount: number;
  strictVerification: boolean;
  allowEmailAlerts?: boolean;
  trustedCount: number;
  blockedCount: number;
  encryptionHealthy: boolean;
};

type NativeFinanceNotificationCapture = {
  hasAccess: () => Promise<boolean>;
  openAccessSettings: () => Promise<boolean>;
  getCapturedNotifications: () => Promise<CapturedFinanceNotification[]>;
  removeCapturedNotifications: (ids: string[]) => Promise<boolean>;
  clearCapturedData?: () => Promise<boolean>;
  setSenderRules?: (trustedJson: string, blockedJson: string, strictVerification: boolean) => Promise<boolean>;
  setEmailAlertCapture?: (enabled: boolean) => Promise<boolean>;
  getSenderRules?: () => Promise<NativeSenderRulesConfig>;
  getSmsSyncDiagnostics?: () => Promise<NativeCaptureDiagnostics>;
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

export async function setNativeSenderRules(
  trustedSenders: string[],
  blockedSenders: string[],
  strictVerification: boolean,
  allowEmailAlerts: boolean = false
): Promise<boolean> {
  if (!nativeCapture?.setSenderRules) return false;
  const saved = await nativeCapture.setSenderRules(
    JSON.stringify(trustedSenders),
    JSON.stringify(blockedSenders),
    strictVerification
  );
  if (typeof nativeCapture.setEmailAlertCapture === "function") {
    await nativeCapture.setEmailAlertCapture(Boolean(allowEmailAlerts)).catch(() => false);
  }
  return saved;
}

export async function getNativeSenderRules(): Promise<NativeSenderRulesConfig | null> {
  if (!nativeCapture?.getSenderRules) return null;
  return nativeCapture.getSenderRules();
}

export async function getNativeSmsSyncDiagnostics(): Promise<NativeCaptureDiagnostics | null> {
  if (!nativeCapture?.getSmsSyncDiagnostics) return null;
  return nativeCapture.getSmsSyncDiagnostics();
}

export async function clearNativeCapturedFinanceData(): Promise<boolean> {
  if (!nativeCapture) return false;
  if (typeof nativeCapture.clearCapturedData === "function") {
    return nativeCapture.clearCapturedData();
  }
  try {
    const items = await nativeCapture.getCapturedNotifications();
    if (!items.length) return true;
    return await nativeCapture.removeCapturedNotifications(items.map((item) => item.id));
  } catch {
    return false;
  }
}
