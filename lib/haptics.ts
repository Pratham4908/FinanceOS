import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

export type HapticKind =
  | "selection"
  | "light"
  | "medium"
  | "heavy"
  | "success"
  | "warning"
  | "error";

/**
 * Safely fires tactile feedback on iOS/Android while no-oping on Web and
 * catching unsupported-hardware errors without surfacing unhandled rejections.
 */
export function triggerHaptic(kind: HapticKind = "selection"): void {
  if (Platform.OS === "web") return;
  try {
    let p: Promise<void> | undefined;
    switch (kind) {
      case "light":
        p = Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        break;
      case "medium":
        p = Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        break;
      case "heavy":
        p = Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        break;
      case "success":
        p = Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        break;
      case "warning":
        p = Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        break;
      case "error":
        p = Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        break;
      case "selection":
      default:
        p = Haptics.selectionAsync();
        break;
    }
    if (p && typeof p.catch === "function") {
      void p.catch(() => {});
    }
  } catch {
    // Ignore on platforms/simulators without haptic actuator support
  }
}
