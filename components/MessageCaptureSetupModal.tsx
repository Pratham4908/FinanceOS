import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  AppState,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme, ThemeColors } from "@/constants/theme";
import { showAlert } from "@/lib/dialog";
import {
  getMessageCaptureAccess,
  getMissingPermissionKeys,
  MessageCaptureAccess,
  openNotificationAccessSettings,
  PermissionKey,
  requestMissingRuntimePermissions,
} from "@/lib/messageCapturePermissions";

type MessageCaptureSetupModalProps = {
  visible: boolean;
  onComplete: () => Promise<void>;
  continueLabel?: string;
  context?: "first-run" | "settings";
  isUpdatePrompt?: boolean;
  missingKeys?: PermissionKey[];
};

export function MessageCaptureSetupModal({
  visible,
  onComplete,
  continueLabel = "Continue to FinanceOS",
  context = "first-run",
  isUpdatePrompt = false,
  missingKeys,
}: MessageCaptureSetupModalProps) {
  const { colors, isLight } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors, isLight]);
  const { width, height } = useWindowDimensions();
  const [access, setAccess] = useState<MessageCaptureAccess>({
    available: false,
    sms: false,
    notifications: false,
    microphone: false,
    postNotifications: true,
  });
  const [checking, setChecking] = useState(true);
  const [working, setWorking] = useState(false);
  const [runtimePrompted, setRuntimePrompted] = useState(false);

  const refresh = useCallback(async () => {
    setChecking(true);
    try {
      setAccess(await getMessageCaptureAccess());
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    if (visible) {
      setRuntimePrompted(false);
      void refresh();
    }
  }, [visible, refresh]);

  useEffect(() => {
    if (!visible) return;
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") void refresh();
    });
    return () => sub.remove();
  }, [visible, refresh]);

  const finish = async () => {
    if (working) return;
    setWorking(true);
    try {
      await onComplete();
    } catch {
      showAlert("Setup not saved", "FinanceOS could not save this choice. Please try again.");
    } finally {
      setWorking(false);
    }
  };

  const missingRuntime = !access.sms || !access.microphone || !access.postNotifications;
  const allMissing = getMissingPermissionKeys(access);
  const visibleKeySet = useMemo(() => {
    if (context === "settings" || !isUpdatePrompt || !missingKeys?.length) {
      return new Set<PermissionKey>(["sms", "microphone", "postNotifications", "notifications"]);
    }
    return new Set<PermissionKey>(missingKeys);
  }, [context, isUpdatePrompt, missingKeys]);

  const handlePrimary = async () => {
    if (working) return;
    if (!missingRuntime || (runtimePrompted && context !== "settings")) {
      await finish();
      return;
    }

    setWorking(true);
    try {
      const updated = await requestMissingRuntimePermissions();
      setAccess(updated);
      setRuntimePrompted(true);
    } catch {
      await refresh();
      setRuntimePrompted(true);
    } finally {
      setWorking(false);
    }
  };

  const handleOpenNotificationSettings = async () => {
    try {
      const opened = await openNotificationAccessSettings();
      if (!opened) {
        showAlert("Settings unavailable", "Open Notification Access in Android Settings anytime if you want UPI app capture.");
      }
    } catch {
      // Non-fatal
    }
  };

  const allReady = access.available && allMissing.length === 0;
  const isSettings = context === "settings";
  const primaryLabel =
    allReady || !missingRuntime || (runtimePrompted && !isSettings)
      ? continueLabel
      : isUpdatePrompt
        ? "Allow Missing"
        : "Allow Permissions";

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={() => void finish()}>
      <View style={styles.overlay}>
        <View style={[styles.card, { width: Math.min(width - 28, 460), height: Math.max(360, Math.min(height - 36, 690)) }]} accessibilityViewIsModal>
          <View style={styles.topRow}>
            <View style={styles.brandIcon}>
              <Ionicons name="shield-checkmark-outline" size={24} color={colors.green} />
            </View>
            <View style={styles.headerText}>
              <Text style={styles.eyebrow}>
                {isSettings ? "PERMISSIONS" : isUpdatePrompt ? "UPDATE PERMISSIONS" : "APP PERMISSIONS"}
              </Text>
              <Text style={styles.title}>
                {isSettings
                  ? "Manage permissions"
                  : isUpdatePrompt
                    ? "Permissions not yet granted"
                    : "Choose your permissions"}
              </Text>
            </View>
          </View>

          <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            <Text style={styles.intro}>
              {isSettings
                ? "Allow or review Android permissions used for SMS tracking, Voice entry, and notifications. Nothing is required — you can skip any permission."
                : isUpdatePrompt
                  ? "Only permissions not yet enabled are listed below. Allow what you want, or tap Not now to continue immediately."
                  : "Allow the features you want to use, or tap Not now to enter FinanceOS without granting them. You can change any permission later."}
            </Text>

            <View style={styles.permissionCard}>
              {visibleKeySet.has("sms") && (
                <PermissionRow
                  styles={styles}
                  icon="chatbubble-ellipses-outline"
                  title="New SMS alerts"
                  description="Checks incoming bank/UPI SMS alerts locally without reading your old inbox."
                  status={checking ? "Checking" : access.sms ? "Allowed" : "Optional"}
                  granted={access.sms}
                />
              )}
              {visibleKeySet.has("microphone") && (
                <>
                  {visibleKeySet.has("sms") && <View style={styles.divider} />}
                  <PermissionRow
                    styles={styles}
                    icon="mic-outline"
                    title="Microphone (Voice Tracker)"
                    description="Lets you speak expenses in English, Hindi, Hinglish, or Marathi. No raw audio is saved."
                    status={checking ? "Checking" : access.microphone ? "Allowed" : "Optional"}
                    granted={access.microphone}
                  />
                </>
              )}
              {visibleKeySet.has("postNotifications") && (
                <>
                  {(visibleKeySet.has("sms") || visibleKeySet.has("microphone")) && <View style={styles.divider} />}
                  <PermissionRow
                    styles={styles}
                    icon="alert-circle-outline"
                    title="Service & Bill Notifications"
                    description="Shows active background voice status and upcoming payment alerts."
                    status={checking ? "Checking" : access.postNotifications ? "Allowed" : "Optional"}
                    granted={access.postNotifications}
                  />
                </>
              )}
              {visibleKeySet.has("notifications") && (
                <>
                  {(visibleKeySet.has("sms") || visibleKeySet.has("microphone") || visibleKeySet.has("postNotifications")) && <View style={styles.divider} />}
                  <PermissionRow
                    styles={styles}
                    icon="notifications-outline"
                    title="UPI & Bank Notification Access"
                    description="Reads payment notifications from Google Pay/PhonePe/banks even when SMS doesn't arrive."
                    status={checking ? "Checking" : access.notifications ? "Allowed" : "Optional"}
                    granted={access.notifications}
                    actionLabel={!access.notifications && access.available ? "Open Settings" : undefined}
                    onAction={() => void handleOpenNotificationSettings()}
                  />
                </>
              )}
            </View>

            <View style={styles.noteBox}>
              <Ionicons name="information-circle-outline" size={17} color={colors.primary} />
              <Text style={styles.noteText}>
                You are never forced to grant permissions. Tapping Allow shows standard Android Allow/Deny dialogs; Notification Access is optional in Android Settings.
              </Text>
            </View>
            {!access.available ? (
              <Text style={styles.platformNote}>Android permissions are configured only in the Android app.</Text>
            ) : null}
          </ScrollView>

          <View style={styles.footer}>
            {!isSettings || !allReady ? (
              <Pressable
                style={({ pressed }) => [styles.laterButton, pressed && styles.pressed]}
                onPress={() => void finish()}
                disabled={working}
                accessibilityRole="button"
                accessibilityLabel={isSettings ? "Close permissions" : "Skip permissions for now"}
              >
                <Text style={styles.laterText}>{isSettings ? "Close" : "Not now"}</Text>
              </Pressable>
            ) : null}
            <Pressable
              style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed, (working || checking) && styles.disabled]}
              onPress={() => void handlePrimary()}
              disabled={working || checking}
              accessibilityRole="button"
              accessibilityLabel={primaryLabel}
              accessibilityState={{ busy: working, disabled: working || checking }}
            >
              {working ? <ActivityIndicator size="small" color={colors.onPrimary} /> : <Text style={styles.primaryText}>{primaryLabel}</Text>}
              {!working ? <Ionicons name={allReady || !missingRuntime || runtimePrompted ? "checkmark" : "arrow-forward"} size={17} color={colors.onPrimary} /> : null}
            </Pressable>
          </View>
          <Text style={styles.footerHint}>
            {isSettings
              ? "You can allow or deny any Android permission at any time."
              : "Missing permissions are only checked again once after an app update."}
          </Text>
        </View>
      </View>
    </Modal>
  );
}

function PermissionRow({
  styles,
  icon,
  title,
  description,
  status,
  granted,
  actionLabel,
  onAction,
}: {
  styles: ReturnType<typeof createStyles>;
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  status: string;
  granted: boolean;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.permissionRow}>
      <View style={styles.permissionIcon}><Ionicons name={icon} size={18} color={granted ? "#10B981" : "#8B9AB0"} /></View>
      <View style={styles.permissionBody}>
        <View style={styles.permissionTitleRow}>
          <Text style={styles.permissionTitle}>{title}</Text>
          <Text style={[styles.permissionStatus, granted && styles.permissionStatusGranted]}>{status}</Text>
        </View>
        <Text style={styles.permissionDescription}>{description}</Text>
        {actionLabel && onAction ? (
          <Pressable style={styles.rowActionLink} onPress={onAction} accessibilityRole="button">
            <Text style={styles.rowActionLinkText}>{actionLabel}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(3, 7, 18, 0.80)", alignItems: "center", justifyContent: "center", padding: 14 },
  card: { backgroundColor: colors.card, borderRadius: 24, borderWidth: 1, borderColor: colors.borderLight, padding: 18, shadowColor: colors.shadow, shadowOffset: { width: 0, height: 16 }, shadowOpacity: 0.34, shadowRadius: 24, elevation: 18, overflow: "hidden" },
  topRow: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 12 },
  brandIcon: { width: 48, height: 48, borderRadius: 16, backgroundColor: `${colors.green}1B`, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: `${colors.green}44` },
  headerText: { flex: 1, gap: 3 },
  eyebrow: { color: colors.secondary, fontSize: 9, fontWeight: "900", letterSpacing: 1.2 },
  title: { color: colors.text, fontSize: 21, lineHeight: 27, fontWeight: "900", letterSpacing: -0.45 },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 4 },
  intro: { color: colors.secondary, fontSize: 13, lineHeight: 19, marginBottom: 14 },
  permissionCard: { borderRadius: 16, paddingHorizontal: 12, backgroundColor: colors.backgroundElevated, borderWidth: 1, borderColor: colors.border },
  permissionRow: { flexDirection: "row", alignItems: "flex-start", gap: 10, paddingVertical: 13 },
  permissionIcon: { width: 32, height: 32, borderRadius: 10, backgroundColor: colors.card, alignItems: "center", justifyContent: "center" },
  permissionBody: { flex: 1, minWidth: 0 },
  permissionTitleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  permissionTitle: { flex: 1, color: colors.text, fontSize: 12, lineHeight: 16, fontWeight: "800" },
  permissionStatus: { color: colors.muted, fontSize: 9, fontWeight: "800" },
  permissionStatusGranted: { color: colors.green },
  permissionDescription: { color: colors.secondary, fontSize: 11, lineHeight: 16, marginTop: 4 },
  rowActionLink: { alignSelf: "flex-start", marginTop: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, backgroundColor: `${colors.primary}15` },
  rowActionLinkText: { color: colors.primary, fontSize: 11, fontWeight: "700" },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  noteBox: { flexDirection: "row", alignItems: "flex-start", gap: 8, marginTop: 12, padding: 11, borderRadius: 13, backgroundColor: `${colors.primary}12`, borderWidth: 1, borderColor: `${colors.primary}24` },
  noteText: { flex: 1, color: colors.secondary, fontSize: 10, lineHeight: 15 },
  platformNote: { color: colors.secondary, fontSize: 11, lineHeight: 16, marginTop: 10 },
  footer: { flexDirection: "row", alignItems: "center", gap: 9, marginTop: 14 },
  laterButton: { minHeight: 48, paddingHorizontal: 13, alignItems: "center", justifyContent: "center", borderRadius: 14, backgroundColor: colors.backgroundElevated, borderWidth: 1, borderColor: colors.border },
  laterText: { color: colors.text, fontSize: 11, fontWeight: "800" },
  primaryButton: { flex: 1, minHeight: 48, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, paddingHorizontal: 12, borderRadius: 14, backgroundColor: colors.primary },
  primaryText: { color: colors.onPrimary, fontSize: 11, fontWeight: "900", textAlign: "center" },
  pressed: { opacity: 0.82, transform: [{ scale: 0.985 }] },
  disabled: { opacity: 0.65 },
  footerHint: { color: colors.muted, fontSize: 9, lineHeight: 13, fontWeight: "600", textAlign: "center", marginTop: 9 },
});
