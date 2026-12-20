import { Alert, Platform } from "react-native";

/**
 * Cross-platform alert notification dialog.
 * On Web, native Alert.alert is a no-op, so we fall back cleanly to window.alert.
 */
export function showAlert(title: string, message?: string): void {
  if (Platform.OS === "web" && typeof window !== "undefined" && typeof window.alert === "function") {
    window.alert(message ? `${title}\n\n${message}` : title);
    return;
  }
  Alert.alert(title, message);
}

export type ConfirmDialogOptions = {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
};

/**
 * Cross-platform confirmation dialog returning true when confirmed.
 * Uses window.confirm on Web and native two-button Alert.alert on mobile.
 */
export function confirmAction({
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive = false,
}: ConfirmDialogOptions): Promise<boolean> {
  if (Platform.OS === "web" && typeof window !== "undefined" && typeof window.confirm === "function") {
    return Promise.resolve(window.confirm(`${title}\n\n${message}`));
  }
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value: boolean) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };
    Alert.alert(
      title,
      message,
      [
        { text: cancelLabel, style: "cancel", onPress: () => finish(false) },
        {
          text: confirmLabel,
          style: destructive ? "destructive" : "default",
          onPress: () => finish(true),
        },
      ],
      { cancelable: true, onDismiss: () => finish(false) }
    );
  });
}
