import { NativeModules, PermissionsAndroid, Platform } from "react-native";
import { getPrivateStorageKey, getPrivateStorageUserId } from "./privateStorage";
import { readSecureLedger, writeSecureLedger } from "./secureLedgerStorage";
import { ensureMicrophonePermission, localeForVoiceLanguage } from "./voiceCapture";
import { VoiceLanguage } from "./voiceTypes";

const SCHEDULES_STORAGE_KEY = "financeos_voice_schedules_v1";

export type VoiceListeningSchedule = {
  id: string;
  label: string;
  startHour: number;
  startMinute: number;
  endHour: number;
  endMinute: number;
  daysOfWeek: number[]; // 0 (Sun) - 6 (Sat)
  enabled: boolean;
  language: VoiceLanguage | "auto";
};

export type BackgroundVoiceStatus = {
  isRunning: boolean;
  isPaused: boolean;
  startedAt: number;
  speechEventsDetected?: number;
  modeLabel?: string;
  lastError: string | null;
  pendingCount: number;
};

export type PendingVoiceUtterance = {
  id: string;
  text: string;
  locale: string;
  capturedAt: number;
};

export type VoiceScheduleLogEntry = {
  id: string;
  scheduleId: string;
  label: string;
  event: string;
  note: string;
  timestamp: number;
};

type NativeBackgroundVoiceBridge = {
  startBackgroundService: (locale: string) => Promise<boolean>;
  pauseBackgroundService: () => Promise<boolean>;
  resumeBackgroundService: () => Promise<boolean>;
  stopBackgroundService: () => Promise<boolean>;
  getBackgroundServiceStatus: () => Promise<BackgroundVoiceStatus>;
  setVoiceSchedules: (schedulesJson: string) => Promise<boolean>;
  getPendingVoiceUtterances: () => Promise<PendingVoiceUtterance[]>;
  removePendingVoiceUtterance?: (id: string) => Promise<boolean>;
  clearPendingVoiceUtterances: () => Promise<boolean>;
  getVoiceScheduleLogs: () => Promise<VoiceScheduleLogEntry[]>;
  triggerOfflineVoicePackDownload?: (locale: string) => Promise<boolean>;
};

const nativeVoice = Platform.OS === "android"
  ? (NativeModules.FinanceVoice as NativeBackgroundVoiceBridge | undefined)
  : undefined;

export function formatScheduleTime(hour: number, minute: number): string {
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  const ampm = hour >= 12 ? "PM" : "AM";
  return `${h12}:${String(minute).padStart(2, "0")} ${ampm}`;
}

export function validateListeningSchedule(schedule: Omit<VoiceListeningSchedule, "id">): string | null {
  if (!schedule.label.trim()) return "Schedule label is required.";
  if (
    schedule.startHour < 0 ||
    schedule.startHour > 23 ||
    schedule.endHour < 0 ||
    schedule.endHour > 23 ||
    schedule.startMinute < 0 ||
    schedule.startMinute > 59 ||
    schedule.endMinute < 0 ||
    schedule.endMinute > 59
  ) {
    return "Enter valid start and end times (00:00 – 23:59).";
  }
  const startTotal = schedule.startHour * 60 + schedule.startMinute;
  const endTotal = schedule.endHour * 60 + schedule.endMinute;
  if (startTotal === endTotal) {
    return "Start and end times cannot be identical.";
  }
  if (!Array.isArray(schedule.daysOfWeek) || schedule.daysOfWeek.length === 0) {
    return "Select at least one day of the week.";
  }
  return null;
}

export function isScheduleActiveAt(schedule: VoiceListeningSchedule, at = new Date()): boolean {
  if (!schedule.enabled) return false;
  const day = at.getDay();
  const prevDay = (day + 6) % 7;
  const nowMinutes = at.getHours() * 60 + at.getMinutes();
  const startMinutes = schedule.startHour * 60 + schedule.startMinute;
  const endMinutes = schedule.endHour * 60 + schedule.endMinute;

  if (startMinutes < endMinutes) {
    return schedule.daysOfWeek.includes(day) && nowMinutes >= startMinutes && nowMinutes < endMinutes;
  }
  // Overnight window (e.g. Mon 22:00 -> Tue 02:00):
  // evening leg belongs to schedule day; post-midnight leg belongs to previous weekday.
  if (nowMinutes >= startMinutes) {
    return schedule.daysOfWeek.includes(day);
  }
  if (nowMinutes < endMinutes) {
    return schedule.daysOfWeek.includes(prevDay);
  }
  return false;
}

export async function ensurePostNotificationPermission(): Promise<boolean> {
  if (Platform.OS !== "android") return true;
  if (Number(Platform.Version) < 33) return true;
  const perm = PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS;
  if (!perm) return true;
  if (await PermissionsAndroid.check(perm)) return true;
  const result = await PermissionsAndroid.request(perm, {
    title: "Allow Listening Status Notification",
    message:
      "Android requires a visible persistent notification whenever microphone listening runs in the background so you can Pause or Stop anytime.",
    buttonPositive: "Allow",
    buttonNegative: "Not now",
  });
  return result === PermissionsAndroid.RESULTS.GRANTED;
}

export async function getVoiceListeningSchedules(): Promise<VoiceListeningSchedule[]> {
  try {
    let { data } = await readSecureLedger<VoiceListeningSchedule[]>(
      getPrivateStorageKey(SCHEDULES_STORAGE_KEY)
    );
    if (!Array.isArray(data) && getPrivateStorageUserId() === null) {
      data = (await readSecureLedger<VoiceListeningSchedule[]>(SCHEDULES_STORAGE_KEY)).data;
    }
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export async function saveVoiceListeningSchedules(
  schedules: VoiceListeningSchedule[]
): Promise<VoiceListeningSchedule[]> {
  await writeSecureLedger(getPrivateStorageKey(SCHEDULES_STORAGE_KEY), schedules);
  if (Platform.OS === "android" && nativeVoice?.setVoiceSchedules) {
    try {
      await nativeVoice.setVoiceSchedules(JSON.stringify(schedules));
    } catch {
      // Non-fatal in unsupported tests/environments
    }
  }
  return schedules;
}

export async function upsertVoiceListeningSchedule(
  input: Omit<VoiceListeningSchedule, "id"> & { id?: string }
): Promise<VoiceListeningSchedule[]> {
  const error = validateListeningSchedule(input);
  if (error) throw new Error(error);

  const current = await getVoiceListeningSchedules();
  const id = input.id || `vsched-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const entry: VoiceListeningSchedule = { ...input, id, label: input.label.trim() };
  const exists = current.some((s) => s.id === id);
  const next = exists ? current.map((s) => (s.id === id ? entry : s)) : [...current, entry];
  return saveVoiceListeningSchedules(next);
}

export async function toggleVoiceListeningSchedule(id: string, enabled: boolean): Promise<VoiceListeningSchedule[]> {
  const current = await getVoiceListeningSchedules();
  const next = current.map((s) => (s.id === id ? { ...s, enabled } : s));
  return saveVoiceListeningSchedules(next);
}

export async function deleteVoiceListeningSchedule(id: string): Promise<VoiceListeningSchedule[]> {
  const current = await getVoiceListeningSchedules();
  const next = current.filter((s) => s.id !== id);
  return saveVoiceListeningSchedules(next);
}

export async function startBackgroundVoiceListening(language: VoiceLanguage | "auto" = "auto"): Promise<boolean> {
  if (Platform.OS !== "android" || !nativeVoice) {
    throw new Error("Android Foreground Voice Service is only available on Android devices.");
  }
  const hasMic = await ensureMicrophonePermission();
  if (!hasMic) {
    throw new Error("Microphone permission is required before starting background listening.");
  }
  await ensurePostNotificationPermission();
  return nativeVoice.startBackgroundService(localeForVoiceLanguage(language));
}

export async function pauseBackgroundVoiceListening(): Promise<boolean> {
  if (Platform.OS !== "android" || !nativeVoice) return false;
  return nativeVoice.pauseBackgroundService();
}

export async function resumeBackgroundVoiceListening(): Promise<boolean> {
  if (Platform.OS !== "android" || !nativeVoice) return false;
  return nativeVoice.resumeBackgroundService();
}

export async function stopBackgroundVoiceListening(): Promise<boolean> {
  if (Platform.OS !== "android" || !nativeVoice) return false;
  return nativeVoice.stopBackgroundService();
}

export async function getBackgroundVoiceStatus(): Promise<BackgroundVoiceStatus> {
  if (Platform.OS !== "android" || !nativeVoice) {
    return {
      isRunning: false,
      isPaused: false,
      startedAt: 0,
      speechEventsDetected: 0,
      modeLabel: "Continuous Mic (Silent VAD Stream)",
      lastError: null,
      pendingCount: 0,
    };
  }
  try {
    return await nativeVoice.getBackgroundServiceStatus();
  } catch {
    return {
      isRunning: false,
      isPaused: false,
      startedAt: 0,
      speechEventsDetected: 0,
      modeLabel: "Continuous Mic (Silent VAD Stream)",
      lastError: null,
      pendingCount: 0,
    };
  }
}

export async function getPendingBackgroundVoiceUtterances(): Promise<PendingVoiceUtterance[]> {
  if (Platform.OS !== "android" || !nativeVoice) return [];
  try {
    return await nativeVoice.getPendingVoiceUtterances();
  } catch {
    return [];
  }
}

export async function removePendingBackgroundVoiceUtterance(id: string): Promise<boolean> {
  if (Platform.OS !== "android" || !nativeVoice || !nativeVoice.removePendingVoiceUtterance) return false;
  return nativeVoice.removePendingVoiceUtterance(id);
}

export async function clearPendingBackgroundVoiceUtterances(): Promise<boolean> {
  if (Platform.OS !== "android" || !nativeVoice) return false;
  return nativeVoice.clearPendingVoiceUtterances();
}

export async function getVoiceScheduleLogs(): Promise<VoiceScheduleLogEntry[]> {
  if (Platform.OS !== "android" || !nativeVoice) return [];
  try {
    return await nativeVoice.getVoiceScheduleLogs();
  } catch {
    return [];
  }
}

export async function triggerOfflineVoicePackSetup(
  language: VoiceLanguage | "auto" = "auto"
): Promise<boolean> {
  if (Platform.OS !== "android" || !nativeVoice?.triggerOfflineVoicePackDownload) {
    return false;
  }
  try {
    return await nativeVoice.triggerOfflineVoicePackDownload(localeForVoiceLanguage(language));
  } catch {
    return false;
  }
}

export function getAndroidBackgroundMicPolicySummary(): string {
  return (
    "Android 14–16 prohibits apps from silently starting microphone capture in the background without user awareness. " +
    "When you start Background Voice Mode manually, FinanceOS displays a persistent notification with Pause, Resume, and Stop controls. " +
    "Scheduled windows trigger a timely reminder notification on Android 14+ so you can begin with a single tap, and automatically stop the microphone at window end."
  );
}
