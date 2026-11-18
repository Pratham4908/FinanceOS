import { Alert, AlertButton, Platform } from "react-native";

export interface WebAlertPayload {
  title: string;
  message?: string;
  buttons?: AlertButton[];
}

type Listener = (payload: WebAlertPayload) => void;

let activeListener: Listener | null = null;
let installed = false;

export function registerWebAlertListener(listener: Listener | null) {
  activeListener = listener;
}

export function dispatchWebAlert(
  title: string,
  message?: string,
  buttons?: AlertButton[]
) {
  if (activeListener) {
    activeListener({ title, message, buttons });
    return;
  }

  // Fallback when WebAlertHost is not mounted (e.g. early bootstrap or SSR)
  if (typeof window === "undefined") return;

  const fullText = message ? `${title}\n\n${message}` : title;
  if (buttons && buttons.length > 1) {
    const cancelBtn = buttons.find((b) => b.style === "cancel");
    const confirmBtn =
      buttons.find((b) => b.style === "destructive") ||
      buttons.find((b) => b.style !== "cancel") ||
      buttons[buttons.length - 1];
    const ok = window.confirm(fullText);
    if (ok) {
      confirmBtn?.onPress?.();
    } else {
      cancelBtn?.onPress?.();
    }
    return;
  }

  window.alert(fullText);
  buttons?.[0]?.onPress?.();
}

export function installWebAlertPolyfill() {
  if (installed || Platform.OS !== "web") return;
  installed = true;

  (Alert as any).alert = (
    title: string,
    message?: string,
    buttons?: AlertButton[]
  ) => {
    dispatchWebAlert(title, message, buttons);
  };
}

