import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  AppState,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme, ThemeColors } from "@/constants/theme";
import { getMessageCaptureAccess, MessageCaptureAccess, requestMessageCaptureAccess } from "@/lib/messageCapturePermissions";

type MessageCaptureSetupModalProps = {
  visible: boolean;
  onComplete: () => Promise<void>;
  continueLabel?: string;
  context?: "first-run" | "settings";
};

export function MessageCaptureSetupModal({
  visible,
  onComplete,
  continueLabel = "Continue to FinanceOS",
  context = "first-run",
}: MessageCaptureSetupModalProps) {
  const { colors, isLight } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors, isLight]);
  const { width, height } = useWindowDimensions();
  const [access, setAccess] = useState<MessageCaptureAccess>({ available: false, sms: false, notifications: false });
  const [checking, setChecking] = useState(true);
  const [working, setWorking] = useState(false);

  const refresh = useCallback(async () => {
    setChecking(true);
    setAccess(await getMessageCaptureAccess());
    setChecking(false);
  }, []);

  useEffect(() => {
    if (visible) void refresh();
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
      Alert.alert("Setup not saved", "FinanceOS could not save this choice. Please try again.");
    } finally {
      setWorking(false);
    }
  };

  const handlePrimary = async () => {
    if (working) return;
    if (access.sms && access.notifications) {
      await finish();
      return;
    }

    setWorking(true);
    try {
      await requestMessageCaptureAccess();
      await refresh();
    } catch {
      Alert.alert("Permission setup paused", "You can still use FinanceOS. Enable message access later in Settings.");
      await refresh();
    } finally {
      setWorking(false);
    }
  };

  const allReady = access.available && access.sms && access.notifications;
  const isSettings = context === "settings";
  const primaryLabel = allReady
    ? continueLabel
    : access.sms
      ? "Open notification settings"
      : "Enable message access";

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={() => void finish()}>
      <View style={styles.overlay}>
        <View style={[styles.card, { width: Math.min(width - 28, 460), height: Math.max(360, Math.min(height - 36, 690)) }]} accessibilityViewIsModal>
          <View style={styles.topRow}>
            <View style={styles.brandIcon}>
              <Ionicons name="shield-checkmark-outline" size={24} color={colors.green} />
            </View>
            <View style={styles.headerText}>
              <Text style={styles.eyebrow}>{isSettings ? "MESSAGE CAPTURE" : "FIRST-TIME SETUP"}</Text>
              <Text style={styles.title}>{isSettings ? "Manage message capture" : "Set up message capture"}</Text>
            </View>
          </View>

          <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            <Text style={styles.intro}>
              {isSettings
                ? "Review the Android access FinanceOS uses for new financial alerts. When automatic import is on, clear matches with a safe account are added to Activity; uncertain messages stay for review. FinanceOS does not read your old SMS history."
                : "Turn on Android access to capture new transaction alerts. When automatic import is on, clear matches with a safe account are added to Activity; uncertain matches stay for review. You can use FinanceOS without message capture and change access later in Settings."}
            </Text>

            <View style={styles.permissionCard}>
              <PermissionRow
                styles={styles}
                icon="chatbubble-ellipses-outline"
                title="New SMS messages"
                description="Checks new messages for transaction alerts. It does not read your old inbox."
                status={checking ? "Checking" : access.sms ? "Allowed" : "Not allowed"}
                granted={access.sms}
              />
              <View style={styles.divider} />
              <PermissionRow
                styles={styles}
                icon="notifications-outline"
                title="Banking app notifications"
                description="Android grants notification access in Settings. FinanceOS filters for finance alerts and keeps matches encrypted on this device."
                status={checking ? "Checking" : access.notifications ? "Allowed" : "Not allowed"}
                granted={access.notifications}
              />
            </View>

            <View style={styles.noteBox}>
              <Ionicons name="information-circle-outline" size={17} color={colors.primary} />
              <Text style={styles.noteText}>
                Android shows its own approval screens. Notification access must be switched on by you in Android Settings; FinanceOS cannot grant it silently. Unclear alerts stay for review instead of being assigned to a random account.
              </Text>
            </View>
            {!access.available ? (
              <Text style={styles.platformNote}>Automatic message capture is available in the Android app. You can continue without it.</Text>
            ) : null}
          </ScrollView>

          <View style={styles.footer}>
            {!isSettings || !allReady ? (
              <Pressable
                style={({ pressed }) => [styles.laterButton, pressed && styles.pressed]}
                onPress={() => void finish()}
                disabled={working}
                accessibilityRole="button"
                accessibilityLabel={isSettings ? "Close message capture settings" : "Set up message capture later"}
              >
                <Text style={styles.laterText}>{isSettings ? "Close" : "Set up later"}</Text>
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
              {working ? <ActivityIndicator size="small" color="#FFFFFF" /> : <Text style={styles.primaryText}>{primaryLabel}</Text>}
              {!working ? <Ionicons name={allReady ? "checkmark" : "arrow-forward"} size={17} color="#FFFFFF" /> : null}
            </Pressable>
          </View>
          <Text style={styles.footerHint}>
            {isSettings
              ? "You can change Android permissions in Settings and choose an import account here."
              : "You can change access or choose an import account in Settings."}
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
}: {
  styles: ReturnType<typeof createStyles>;
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  status: string;
  granted: boolean;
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
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  noteBox: { flexDirection: "row", alignItems: "flex-start", gap: 8, marginTop: 12, padding: 11, borderRadius: 13, backgroundColor: `${colors.primary}12`, borderWidth: 1, borderColor: `${colors.primary}24` },
  noteText: { flex: 1, color: colors.secondary, fontSize: 10, lineHeight: 15 },
  platformNote: { color: colors.secondary, fontSize: 11, lineHeight: 16, marginTop: 10 },
  footer: { flexDirection: "row", alignItems: "center", gap: 9, marginTop: 14 },
  laterButton: { minHeight: 48, paddingHorizontal: 13, alignItems: "center", justifyContent: "center", borderRadius: 14, backgroundColor: colors.backgroundElevated, borderWidth: 1, borderColor: colors.border },
  laterText: { color: colors.text, fontSize: 11, fontWeight: "800" },
  primaryButton: { flex: 1, minHeight: 48, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, paddingHorizontal: 12, borderRadius: 14, backgroundColor: colors.primary },
  primaryText: { color: "#FFFFFF", fontSize: 11, fontWeight: "900", textAlign: "center" },
  pressed: { opacity: 0.82, transform: [{ scale: 0.985 }] },
  disabled: { opacity: 0.65 },
  footerHint: { color: colors.muted, fontSize: 9, lineHeight: 13, fontWeight: "600", textAlign: "center", marginTop: 9 },
});
