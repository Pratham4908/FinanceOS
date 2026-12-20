import {
  DeviceEventEmitter,
  NativeModules,
  PermissionsAndroid,
  Platform,
} from "react-native";
import { VoiceLanguage } from "./voiceTypes";

export type VoiceRecognitionState = "idle" | "listening" | "processing" | "paused" | "error";

export type VoiceAvailability = {
  available: boolean;
  hasMicPermission: boolean;
  onDeviceSupported: boolean;
  platform: "android" | "web" | "unsupported";
};

type NativeVoiceBridge = {
  isAvailable: () => Promise<{ speechRecognizer: boolean; hasMicPermission: boolean; onDeviceSupported: boolean }>;
  startListening: (locale: string, continuous: boolean, preferOffline: boolean) => Promise<boolean>;
  pauseListening: () => Promise<boolean>;
  resumeListening: () => Promise<boolean>;
  stopListening: () => Promise<boolean>;
};

const nativeVoice = Platform.OS === "android"
  ? (NativeModules.FinanceVoice as NativeVoiceBridge | undefined)
  : undefined;

let webRecognition: any = null;
let webContinuous = false;
let webPaused = false;

export function localeForVoiceLanguage(lang: VoiceLanguage | "auto"): string {
  switch (lang) {
    case "hi":
      return "hi-IN";
    case "mr":
      return "mr-IN";
    case "hinglish":
      // Indian English model captures code-mixed Hindi+English cleanly alongside hi-IN
      return "en-IN";
    case "en":
    case "auto":
    default:
      return "en-IN";
  }
}

export async function ensureMicrophonePermission(): Promise<boolean> {
  if (Platform.OS === "web") {
    return typeof window !== "undefined" && Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
  }
  if (Platform.OS !== "android") return false;

  const already = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
  if (already) return true;

  const status = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO, {
    title: "Allow Microphone for Voice Expenses",
    message:
      "FinanceOS converts your spoken expenses into text entries on-device. No raw audio recordings are saved.",
    buttonPositive: "Allow",
    buttonNegative: "Cancel",
  });
  return status === PermissionsAndroid.RESULTS.GRANTED;
}

export async function getVoiceCaptureAvailability(): Promise<VoiceAvailability> {
  if (Platform.OS === "android" && nativeVoice) {
    try {
      const info = await nativeVoice.isAvailable();
      return {
        available: info.speechRecognizer,
        hasMicPermission: info.hasMicPermission,
        onDeviceSupported: info.onDeviceSupported,
        platform: "android",
      };
    } catch {
      return {
        available: false,
        hasMicPermission: false,
        onDeviceSupported: false,
        platform: "android",
      };
    }
  }

  if (Platform.OS === "web" && typeof window !== "undefined") {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    return {
      available: Boolean(SpeechRec),
      hasMicPermission: Boolean(SpeechRec),
      onDeviceSupported: false,
      platform: SpeechRec ? "web" : "unsupported",
    };
  }

  return {
    available: false,
    hasMicPermission: false,
    onDeviceSupported: false,
    platform: "unsupported",
  };
}

export interface VoiceListenerCallbacks {
  onState?: (state: VoiceRecognitionState) => void;
  onPartial?: (text: string) => void;
  onResult?: (text: string, confidence: number) => void;
  onRms?: (rmsDb: number) => void;
  onError?: (code: string, message: string) => void;
}

export function subscribeToVoiceEvents(callbacks: VoiceListenerCallbacks): () => void {
  const subs = [
    DeviceEventEmitter.addListener("FinanceVoice:onState", (payload) => {
      callbacks.onState?.(payload?.state ?? "idle");
    }),
    DeviceEventEmitter.addListener("FinanceVoice:onPartial", (payload) => {
      if (payload?.text) callbacks.onPartial?.(String(payload.text));
    }),
    DeviceEventEmitter.addListener("FinanceVoice:onResult", (payload) => {
      if (payload?.text) callbacks.onResult?.(String(payload.text), Number(payload?.confidence ?? 0.85));
    }),
    DeviceEventEmitter.addListener("FinanceVoice:onRms", (payload) => {
      if (typeof payload?.rmsDb === "number") callbacks.onRms?.(payload.rmsDb);
    }),
    DeviceEventEmitter.addListener("FinanceVoice:onError", (payload) => {
      callbacks.onError?.(String(payload?.code ?? "ERROR"), String(payload?.message ?? "Voice capture failed."));
    }),
  ];

  return () => {
    subs.forEach((s) => s.remove());
  };
}

export async function startVoiceRecognition(options: {
  language: VoiceLanguage | "auto";
  continuous: boolean;
  preferOffline?: boolean;
}): Promise<boolean> {
  const locale = localeForVoiceLanguage(options.language);

  if (Platform.OS === "android" && nativeVoice) {
    const granted = await ensureMicrophonePermission();
    if (!granted) {
      throw new Error("Microphone permission was denied. Enable Microphone in Android Settings to use voice input.");
    }
    return nativeVoice.startListening(locale, options.continuous, options.preferOffline ?? true);
  }

  if (Platform.OS === "web" && typeof window !== "undefined") {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      throw new Error("Browser speech recognition is unavailable. Type or paste your transaction text below.");
    }
    stopVoiceRecognitionSyncWeb();
    const rec = new SpeechRec();
    webRecognition = rec;
    webContinuous = options.continuous;
    webPaused = false;
    rec.lang = locale;
    rec.continuous = options.continuous;
    rec.interimResults = true;
    rec.onstart = () => DeviceEventEmitter.emit("FinanceVoice:onState", { state: "listening" });
    rec.onresult = (event: any) => {
      const latest = event.results[event.results.length - 1];
      if (!latest) return;
      const transcript = latest[0]?.transcript?.trim() || "";
      if (!transcript) return;
      if (latest.isFinal) {
        DeviceEventEmitter.emit("FinanceVoice:onResult", {
          text: transcript,
          confidence: latest[0]?.confidence ?? 0.85,
          isFinal: true,
        });
      } else {
        DeviceEventEmitter.emit("FinanceVoice:onPartial", { text: transcript });
      }
    };
    rec.onerror = (event: any) => {
      DeviceEventEmitter.emit("FinanceVoice:onError", {
        code: event.error || "WEB_SPEECH_ERROR",
        message: "Speech capture interrupted.",
      });
      DeviceEventEmitter.emit("FinanceVoice:onState", { state: "idle" });
    };
    rec.onend = () => {
      if (webContinuous && !webPaused) {
        try {
          rec.start();
        } catch {
          DeviceEventEmitter.emit("FinanceVoice:onState", { state: "idle" });
        }
      } else {
        DeviceEventEmitter.emit("FinanceVoice:onState", { state: "idle" });
      }
    };
    rec.start();
    return true;
  }

  throw new Error("Voice recognition is not supported on this platform; use text entry below.");
}

function stopVoiceRecognitionSyncWeb() {
  webContinuous = false;
  webPaused = false;
  if (webRecognition) {
    try {
      webRecognition.stop();
    } catch {
      // ignore
    }
    webRecognition = null;
  }
}

export async function pauseVoiceRecognition(): Promise<void> {
  if (Platform.OS === "android" && nativeVoice) {
    await nativeVoice.pauseListening();
    return;
  }
  webPaused = true;
  if (webRecognition) {
    try {
      webRecognition.stop();
    } catch {
      // ignore
    }
    DeviceEventEmitter.emit("FinanceVoice:onState", { state: "paused" });
  }
}

export async function resumeVoiceRecognition(): Promise<void> {
  if (Platform.OS === "android" && nativeVoice) {
    await nativeVoice.resumeListening();
    return;
  }
  if (webContinuous && webRecognition) {
    webPaused = false;
    try {
      webRecognition.start();
    } catch {
      // ignore
    }
  }
}

export async function stopVoiceRecognition(): Promise<void> {
  if (Platform.OS === "android" && nativeVoice) {
    await nativeVoice.stopListening();
    return;
  }
  stopVoiceRecognitionSyncWeb();
  DeviceEventEmitter.emit("FinanceVoice:onState", { state: "idle" });
}
