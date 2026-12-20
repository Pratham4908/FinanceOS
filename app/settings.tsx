import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AppState,
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, ThemeMode, useTheme, ThemeColors } from "@/constants/theme";
import { getSecurityPrefs, setSecurityPrefs } from "@/lib/session";
import { signOut } from "@/lib/auth";
import { useFinanceStore } from "@/lib/store";
import { isSupabaseConfigured } from "@/lib/supabase";
import {
  getSmsAutoImportPreferences,
  subscribeToSmsAutoImportPreferences,
  SmsAutoImportPreferences,
  updateSmsAutoImportPreferences,
} from "@/lib/smsAutoSync";
import { getMessageCaptureAccess } from "@/lib/messageCapturePermissions";
import { markMessageCaptureSetupSeen } from "@/lib/firstRunSetup";
import { BrandLogo } from "@/components/BrandLogo";
import { MessageCaptureSetupModal } from "@/components/MessageCaptureSetupModal";
import { AppIconSelectorModal } from "@/components/AppIconSelectorModal";
import { AmbientTimeThemeModal } from "@/components/AmbientTimeThemeModal";
import { useAppIcon } from "@/constants/appIcons";
import { useAmbientMood } from "@/constants/ambientTheme";
import { CURRENT_APP_VERSION } from "@/lib/appUpdater";
import * as LocalAuthentication from "expo-local-authentication";
import { getAppLockEnabled, setAppLockEnabled } from "@/lib/appLock";
import {
  clearAppPin,
  deleteAccountAndWipeLocalData,
  FINANCEOS_PRIVACY_POLICY_SUMMARY,
  hasAppPin,
  setAppPin,
} from "@/lib/pinLock";
import { safeGoBack } from "@/lib/navigationBack";
import { getHiddenPagePaths, PAGE_VISIBILITY_ITEMS, setPageVisible } from "@/lib/pageVisibility";
import { showAlert, confirmAction } from "@/lib/dialog";
import {
  clearPersonalGeminiApiKey,
  DEFAULT_GEMINI_MODEL,
  GEMINI_MODEL_OPTIONS,
  GeminiModelId,
  getGeminiConfig,
  setPersonalGeminiApiKey,
  setPreferredGeminiModel,
} from "@/lib/geminiConfig";
import { getActiveGeminiStatus, verifyGeminiConnection } from "@/lib/geminiService";

export default function Settings() {
  const { colors, isLight } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors, isLight]);
  const insets = useSafeAreaInsets();
  const {
    themeMode,
    setThemeMode,
    accounts,
    lastAutoSyncTime,
    isAutoSyncing,
    triggerFullFinancialSync,
    resetOnboarding,
    hideBalances,
    setHideBalances,
  } = useFinanceStore();

  const [showIconModal, setShowIconModal] = useState(false);
  const [showAmbientModal, setShowAmbientModal] = useState(false);
  const [showMessageSetup, setShowMessageSetup] = useState(false);
  const { activeIconConfig } = useAppIcon();
  const { activeConfig: activeAmbientConfig, moodSetting } = useAmbientMood();
  const [smsAutoPrefs, setSmsAutoPrefs] = useState<SmsAutoImportPreferences | null>(null);
  const [smsPreferenceUpdating, setSmsPreferenceUpdating] = useState(false);
  const [smsReceiveAccess, setSmsReceiveAccess] = useState(false);
  const [notificationAccess, setNotificationAccess] = useState(false);
  const [appLockEnabled, setAppLockEnabledState] = useState(false);
  const [deviceAuthAvailable, setDeviceAuthAvailable] = useState(false);
  const [pinConfigured, setPinConfigured] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [pinDraft, setPinDraft] = useState("");
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [hiddenPagePaths, setHiddenPagePaths] = useState<string[]>([]);
  const [manageVisiblePages, setManageVisiblePages] = useState(false);
  const [showGeminiModal, setShowGeminiModal] = useState(false);
  const [geminiHasPersonalKey, setGeminiHasPersonalKey] = useState(false);
  const [geminiSourceMode, setGeminiSourceMode] = useState<"personal_key" | "supabase_edge" | "on_device">("on_device");
  const [geminiModelDraft, setGeminiModelDraft] = useState<GeminiModelId>(DEFAULT_GEMINI_MODEL);
  const [geminiKeyDraft, setGeminiKeyDraft] = useState("");
  const [geminiKeyVisible, setGeminiKeyVisible] = useState(false);
  const [geminiSaving, setGeminiSaving] = useState(false);
  const [geminiTesting, setGeminiTesting] = useState(false);
  const [geminiTestFeedback, setGeminiTestFeedback] = useState<string | null>(null);

  const refreshGeminiStatus = useCallback(async () => {
    try {
      const [status, cfg] = await Promise.all([getActiveGeminiStatus(), getGeminiConfig()]);
      setGeminiHasPersonalKey(status.hasPersonalKey);
      setGeminiSourceMode(status.source);
      setGeminiModelDraft(cfg.preferredModel);
    } catch {
      setGeminiSourceMode("on_device");
    }
  }, []);

  const refreshImportPermissions = useCallback(async () => {
    if (Platform.OS !== "android") return;
    try {
      const access = await getMessageCaptureAccess();
      setSmsReceiveAccess(access.sms);
      setNotificationAccess(access.notifications);
    } catch {
      setSmsReceiveAccess(false);
      setNotificationAccess(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void getSmsAutoImportPreferences().then((preferences) => {
      if (active) setSmsAutoPrefs(preferences);
    });
    const unsubscribeSmsPreferences = subscribeToSmsAutoImportPreferences((preferences) => {
      if (active) setSmsAutoPrefs(preferences);
    });
    void refreshImportPermissions();
    void refreshGeminiStatus();
    void Promise.all([
      getAppLockEnabled(),
      hasAppPin(),
      getHiddenPagePaths(),
      Platform.OS === "web"
        ? Promise.resolve(LocalAuthentication.SecurityLevel.NONE)
        : LocalAuthentication.getEnrolledLevelAsync().catch(() => LocalAuthentication.SecurityLevel.NONE),
    ]).then(([enabled, pinExists, hidden, securityLevel]) => {
      if (!active) return;
      setAppLockEnabledState(enabled);
      setPinConfigured(pinExists);
      setHiddenPagePaths(hidden);
      setDeviceAuthAvailable(securityLevel >= LocalAuthentication.SecurityLevel.SECRET);
    });
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void refreshImportPermissions();
    });
    return () => {
      active = false;
      unsubscribeSmsPreferences();
      subscription.remove();
    };
  }, [refreshImportPermissions]);

  const setAutomaticImport = async (enabled: boolean) => {
    if (smsPreferenceUpdating) return;
    setSmsPreferenceUpdating(true);
    try {
      setSmsAutoPrefs(await updateSmsAutoImportPreferences({ enabled }));
    } catch {
      showAlert("Preference not saved", "Automatic message import could not be updated. Please try again.");
    } finally {
      setSmsPreferenceUpdating(false);
    }
  };

  const setDefaultImportAccount = async (defaultAccountId: string | null) => {
    if (smsPreferenceUpdating) return;
    setSmsPreferenceUpdating(true);
    try {
      setSmsAutoPrefs(await updateSmsAutoImportPreferences({ defaultAccountId }));
    } catch {
      showAlert("Preference not saved", "The default import account could not be updated. Please try again.");
    } finally {
      setSmsPreferenceUpdating(false);
    }
  };

  useEffect(() => {
    void getSecurityPrefs().then((saved) => {
      if (saved.privacyMode && !useFinanceStore.getState().hideBalances) setHideBalances(true);
    });
  }, [setHideBalances]);

  const patch = async (updates: any) => {
    try {
      await setSecurityPrefs(updates);
      if (typeof updates.privacyMode === "boolean") setHideBalances(updates.privacyMode);
    } catch {
      showAlert("Privacy setting not saved", "Please try changing this setting again.");
    }
  };

  const handleAppLockToggle = async (enabled: boolean) => {
    if (!deviceAuthAvailable || Platform.OS === "web") {
      showAlert("Phone screen lock required", "Set up a fingerprint, face unlock, or phone PIN first, then turn on FinanceOS app lock.");
      return;
    }
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: enabled ? "Turn on FinanceOS app lock" : "Turn off FinanceOS app lock",
        disableDeviceFallback: false,
        requireConfirmation: false,
      });
      if (!result.success) return;
      await setAppLockEnabled(enabled);
      setAppLockEnabledState(enabled);
    } catch {
      showAlert("App lock not changed", "The phone could not verify your screen lock. Please try again.");
    }
  };

  const handlePageVisibilityToggle = async (path: string, visible: boolean) => {
    try {
      setHiddenPagePaths(await setPageVisible(path, visible));
    } catch {
      showAlert("Preference not saved", "The page visibility setting could not be saved.");
    }
  };

  const handleSignOut = async () => {
    const confirmed = await confirmAction({
      title: "Sign Out",
      message: "Are you sure you want to sign out of Finance OS?",
      confirmLabel: "Sign Out",
      destructive: true,
    });
    if (!confirmed) return;
    await signOut();
    router.replace("/auth");
  };

  const handleManualSync = async () => {
    try {
      const result = await triggerFullFinancialSync();
      showAlert(
        result.success ? "Cloud Sync Complete" : "Sync Not Complete",
        result.message
      );
    } catch (err: any) {
      showAlert("Sync Error", err?.message || "Failed to complete financial auto-sync.");
    }
  };

  const handleReplayAppTour = async () => {
    try {
      await resetOnboarding();
      router.replace("/(tabs)/home");
    } catch {
      showAlert("Could not open the tour", "Please try again in a moment.");
    }
  };

  const formatLastSync = (iso: string | null) => {
    if (!iso) return "Never synced";
    try {
      const d = new Date(iso);
      return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    } catch {
      return "Recently";
    }
  };

  return (
    <ScrollView
      style={s.screen}
      contentContainerStyle={[
        s.content,
        {
          paddingTop: Math.max(insets.top, Platform.OS === "web" ? 24 : 16) + 12,
          paddingBottom: Math.max(insets.bottom, 20) + 60,
        },
      ]}
    >
      {/* Header */}
      <View style={s.head}>
        <Pressable
          style={s.backBtn}
          hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
          onPress={() => safeGoBack("/finance-more")}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </Pressable>

        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={s.title}>Settings</Text>
          <Text style={s.sub}>Appearance, message import, privacy & cloud status</Text>
        </View>
      </View>

      <Text style={s.sectionHeader}>GETTING STARTED</Text>
      <Pressable
        style={({ pressed }) => [s.tourButton, pressed && s.rowPressed]}
        onPress={() => void handleReplayAppTour()}
        accessibilityRole="button"
        accessibilityLabel="Replay the FinanceOS app tour"
        accessibilityHint="Returns to Home and opens the button-by-button tour."
      >
        <View style={s.tourIcon}>
          <Ionicons name="compass-outline" size={20} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.cardTitle}>Replay the app tour</Text>
          <Text style={s.cardSub}>Walk through the main buttons, account choices, privacy controls, and finance pages</Text>
        </View>
        <Ionicons name="arrow-forward-circle" size={22} color={colors.primary} />
      </Pressable>

      {/* Theme & Appearance Section */}
      <Text style={s.sectionHeader}>APPEARANCE & THEME</Text>
      <View style={s.themeSelectorContainer}>
        {(
          [
            { mode: "dark", label: "Dark Obsidian", icon: "moon" },
            { mode: "light", label: "Light Titanium", icon: "sunny" },
            { mode: "system", label: "System Default", icon: "contrast" },
          ] as { mode: ThemeMode; label: string; icon: keyof typeof Ionicons.glyphMap }[]
        ).map((item) => {
          const isActive = themeMode === item.mode;
          return (
            <Pressable
              key={item.mode}
              style={({ pressed }) => [s.themeButton, isActive && s.themeButtonActive, pressed && s.rowPressed]}
              onPress={() => void setThemeMode(item.mode)}
              accessibilityRole="button"
              accessibilityLabel={`Select ${item.label} theme`}
            >
              <View
                style={[
                  s.themeIconCircle,
                  isActive && { backgroundColor: "rgba(56, 189, 248, 0.2)" },
                ]}
              >
                <Ionicons
                  name={item.icon}
                  size={18}
                  color={isActive ? colors.primary : colors.secondary}
                />
              </View>
              <Text style={[s.themeButtonText, isActive && s.themeButtonTextActive]}>
                {item.label}
              </Text>
              {isActive && (
                <View style={s.activeBadge}>
                  <Ionicons name="checkmark-circle" size={14} color={colors.primary} />
                </View>
              )}
            </Pressable>
          );
        })}
      </View>

      {/* Ambient Lighting Studio Tile (Feature 13) */}
      <View style={{ gap: 8, marginBottom: 14 }}>
        <Pressable
          style={({ pressed }) => [s.themeButton, pressed && s.rowPressed]}
          onPress={() => setShowAmbientModal(true)}
          accessibilityRole="button"
          accessibilityLabel="Open Ambient Lighting Studio"
        >
          <View style={[s.themeIconCircle, { backgroundColor: activeAmbientConfig.glowColor }]}>
            <Ionicons name={activeAmbientConfig.icon} size={18} color={activeAmbientConfig.primaryAccent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.themeButtonTextActive}>Ambient Lighting Studio</Text>
            <Text style={{ fontSize: 11, color: colors.secondary, marginTop: 1 }}>
              {moodSetting === "auto" ? `Auto: ${activeAmbientConfig.name}` : activeAmbientConfig.name}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.secondary} />
        </Pressable>

        {/* Bespoke App Icon Switcher Tile (Feature 14) */}
        <Pressable
          style={({ pressed }) => [s.themeButton, pressed && s.rowPressed]}
          onPress={() => setShowIconModal(true)}
          accessibilityRole="button"
          accessibilityLabel="Open Custom App Icon Switcher"
        >
          <View style={[s.themeIconCircle, { backgroundColor: activeIconConfig.primaryColor, borderColor: activeIconConfig.borderColor, borderWidth: 1 }]}>
            <Text style={{ color: activeIconConfig.letterColor, fontWeight: "900", fontSize: 15 }}>F</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.themeButtonTextActive}>Bespoke App Icon</Text>
            <Text style={{ fontSize: 11, color: colors.secondary, marginTop: 1 }}>
              {activeIconConfig.name} • {activeIconConfig.tag}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.secondary} />
        </Pressable>
      </View>

      <Text style={s.sectionHeader}>AUTOMATIC MESSAGE IMPORT</Text>
      <View style={s.card}>
        <View style={{ flex: 1, marginRight: 12 }}>
          <Text style={s.cardTitle}>Import clear transactions automatically</Text>
          <Text style={s.cardSub}>
            This starts off. When enabled, only clearly completed payments with a safe account match are added. Other messages stay in review.
          </Text>
        </View>
        <Switch
          value={smsAutoPrefs?.enabled ?? false}
          disabled={!smsAutoPrefs || smsPreferenceUpdating || Platform.OS !== "android"}
          onValueChange={(enabled) => void setAutomaticImport(enabled)}
          accessibilityLabel="Automatically import clear finance messages"
          accessibilityState={{ checked: smsAutoPrefs?.enabled ?? false, disabled: !smsAutoPrefs || smsPreferenceUpdating || Platform.OS !== "android" }}
          trackColor={{ false: colors.border, true: colors.primary }}
        />
      </View>

      <Text style={[s.cardSub, { marginHorizontal: 4, marginBottom: 10 }]}>
        A matching bank or account ending is used first. Choose a fallback only if you want messages without a clear account match sent to that account.
      </Text>
      {accounts.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 8 }}>
          <Pressable
            onPress={() => void setDefaultImportAccount(null)}
            disabled={smsPreferenceUpdating}
            accessibilityRole="button"
            accessibilityLabel="Keep messages with no account match in review"
            accessibilityState={{ selected: !smsAutoPrefs?.defaultAccountId, disabled: smsPreferenceUpdating }}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 9,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: !smsAutoPrefs?.defaultAccountId ? colors.primary : colors.border,
              backgroundColor: !smsAutoPrefs?.defaultAccountId ? colors.lightBlue : colors.card,
            }}
          >
            <Text style={{ color: !smsAutoPrefs?.defaultAccountId ? colors.primary : colors.text, fontSize: 12, fontWeight: "700" }}>
              No fallback · Review unmatched
            </Text>
          </Pressable>
          {accounts.map((account) => {
            const selected = smsAutoPrefs?.defaultAccountId === account.id;
            return (
              <Pressable
                key={account.id}
                onPress={() => void setDefaultImportAccount(account.id)}
                disabled={smsPreferenceUpdating}
                accessibilityRole="button"
                accessibilityLabel={`Set ${account.name} at ${account.institution || "Personal"} as the fallback import account`}
                accessibilityState={{ selected }}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 9,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: selected ? colors.primary : colors.border,
                  backgroundColor: selected ? colors.lightBlue : colors.card,
                }}
              >
                <Text style={{ color: selected ? colors.primary : colors.text, fontSize: 12, fontWeight: "700" }}>
                  {account.name} · {account.institution || "Personal"}{selected ? " · Default" : ""}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : (
        <Text style={[s.cardSub, { marginHorizontal: 4, marginBottom: 10 }]}>Add an account before automatic imports can update a balance.</Text>
      )}

      {Platform.OS === "android" ? (
        <View style={{ marginBottom: 18 }}>
          <Pressable
            style={({ pressed }) => [s.rowBtn, pressed && s.rowPressed]}
            onPress={() => setShowMessageSetup(true)}
            accessibilityRole="button"
            accessibilityLabel="Manage automatic message capture permissions"
          >
            <View style={s.rowIconBox}><Ionicons name={smsReceiveAccess && notificationAccess ? "checkmark-circle-outline" : "chatbubbles-outline"} size={18} color={smsReceiveAccess && notificationAccess ? colors.green : colors.primary} /></View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={s.cardTitle}>Manage automatic message capture</Text>
              <Text style={s.cardSub}>
                SMS: {smsReceiveAccess ? "allowed" : "off"} · Banking notifications: {notificationAccess ? "allowed" : "off"}. Tap to enable both; Android may open its Settings screen.
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.secondary} />
          </Pressable>
        </View>
      ) : (
        <Text style={[s.cardSub, { marginBottom: 18 }]}>Automatic message capture is available in the Android app.</Text>
      )}

      {/* Cloud Sync Section */}
      <Text style={[s.sectionHeader, { marginTop: 20 }]}>CLOUD BACKUP</Text>
      <View style={s.syncCard}>
        <View style={s.syncHeaderRow}>
          <View style={s.syncIconBox}>
            <Ionicons name="sync" size={20} color={colors.primary} />
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={s.cardTitle}>Cloud Record Sync</Text>
            <Text style={s.cardSub}>
              Last successful sync: <Text style={{ color: colors.text }}>{formatLastSync(lastAutoSyncTime)}</Text>
            </Text>
          </View>
          <View style={[s.statusPill, !isSupabaseConfigured() && s.statusPillUnavailable]}>
            <View style={[s.statusDot, !isSupabaseConfigured() && s.statusDotUnavailable]} />
            <Text style={[s.statusPillText, !isSupabaseConfigured() && s.statusPillTextUnavailable]}>
              {isSupabaseConfigured() ? "CONFIGURED" : "NOT CONFIGURED"}
            </Text>
          </View>
        </View>

        {isSupabaseConfigured() ? (
          <Pressable
            style={({ pressed }) => [s.syncBtn, isAutoSyncing && s.syncBtnDisabled, pressed && !isAutoSyncing && s.buttonPressed]}
            onPress={handleManualSync}
            disabled={isAutoSyncing}
            accessibilityRole="button"
            accessibilityLabel="Sync cloud records"
          >
            {isAutoSyncing ? (
              <ActivityIndicator size="small" color={colors.onPrimary} />
            ) : (
              <Ionicons name="refresh" size={16} color={colors.onPrimary} />
            )}
            <Text style={s.syncBtnText}>{isAutoSyncing ? "Syncing records…" : "Sync cloud records"}</Text>
          </Pressable>
        ) : (
          <Text style={s.cardSub}>Cloud sync is not configured in this build. Your records remain stored on this device.</Text>
        )}
      </View>

      {/* Security & Privacy Section */}
      <Text style={[s.sectionHeader, { marginTop: 20 }]}>SECURITY & PRIVACY</Text>

      <View style={[s.card, { marginBottom: 10 }]}>
        <View style={{ flex: 1 }}>
          <Text style={s.cardTitle}>App lock</Text>
          <Text style={s.cardSub}>
            {deviceAuthAvailable
              ? "Opens fingerprint, face, or phone lock first — and falls back to your App PIN if canceled."
              : "Set up a fingerprint, face unlock, or phone PIN to use app lock."}
          </Text>
          <Text style={[s.cardSub, { marginTop: 7 }]}>This is optional and does not change your FinanceOS account password.</Text>
        </View>
        <Switch
          value={appLockEnabled}
          onValueChange={(value) => void handleAppLockToggle(value)}
          disabled={!deviceAuthAvailable || Platform.OS === "web"}
          accessibilityLabel="Require phone unlock to open FinanceOS"
          accessibilityState={{ checked: appLockEnabled, disabled: !deviceAuthAvailable || Platform.OS === "web" }}
          trackColor={{ false: colors.border, true: colors.primary }}
        />
      </View>

      <View style={s.card}>
        <View style={{ flex: 1 }}>
          <Text style={s.cardTitle}>Privacy Mode</Text>
          <Text style={s.cardSub}>Mask all balances. You can also hide each account balance on its own.</Text>
          <Text style={[s.cardSub, { marginTop: 8 }]}>
            Never enter bank passwords, UPI PINs, CVVs, or OTPs here. Use your phone’s screen lock to protect access to FinanceOS.
          </Text>
        </View>
        <Switch
          value={hideBalances}
          onValueChange={(v) => patch({ privacyMode: v })}
          trackColor={{ false: colors.border, true: colors.primary }}
          accessibilityLabel="Hide sensitive financial balances and account numbers"
        />
      </View>

      <Pressable
        style={({ pressed }) => [s.rowBtn, pressed && s.buttonPressed]}
        onPress={() => setShowPinModal(true)}
        accessibilityRole="button"
        accessibilityLabel="Manage App PIN lock"
      >
        <View style={s.rowIconBox}>
          <Ionicons name="keypad-outline" size={18} color={colors.primary} />
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={s.cardTitle}>App PIN Lock (Salted Hash)</Text>
          <Text style={s.cardSub}>
            {pinConfigured ? "Fallback 4–8 digit PIN is active" : "Set an optional fallback numeric PIN"}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.secondary} />
      </Pressable>

      <Pressable
        style={({ pressed }) => [s.rowBtn, pressed && s.buttonPressed]}
        onPress={() => setShowPrivacyModal(true)}
        accessibilityRole="button"
        accessibilityLabel="Read FinanceOS Privacy Policy"
      >
        <View style={s.rowIconBox}>
          <Ionicons name="shield-checkmark-outline" size={18} color={colors.green} />
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={s.cardTitle}>Privacy Policy & AI Data Handling</Text>
          <Text style={s.cardSub}>Local encryption, zero raw audio, minimized Gemini proxy</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.secondary} />
      </Pressable>

      <Pressable
        style={({ pressed }) => [s.rowBtn, pressed && s.buttonPressed]}
        onPress={() => {
          setGeminiTestFeedback(null);
          setGeminiKeyDraft("");
          setShowGeminiModal(true);
        }}
        accessibilityRole="button"
        accessibilityLabel="Configure Google Gemini AI integration"
      >
        <View style={[s.rowIconBox, { backgroundColor: "rgba(56, 189, 248, 0.14)" }]}>
          <Ionicons name="sparkles-outline" size={18} color={colors.primary} />
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={s.cardTitle}>Google Gemini AI Integration</Text>
          <Text style={s.cardSub}>
            {geminiSourceMode === "personal_key"
              ? `Connected (Personal Key · ${geminiModelDraft})`
              : geminiSourceMode === "supabase_edge"
              ? `Supabase Edge Proxy (${geminiModelDraft})`
              : "On-device mode — add Gemini key for live AI coaching & receipt OCR"}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.secondary} />
      </Pressable>

      <Pressable
        style={({ pressed }) => [s.rowBtn, pressed && s.buttonPressed]}
        onPress={() => router.push("/data" as any)}
        accessibilityRole="button"
        accessibilityLabel="Export or restore data backups"
      >
        <View style={s.rowIconBox}>
          <Ionicons name="download-outline" size={18} color={colors.primary} />
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={s.cardTitle}>Data Export & Encrypted Backup</Text>
          <Text style={s.cardSub}>Export CSV / JSON or import backup</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.secondary} />
      </Pressable>

      <Pressable
        style={({ pressed }) => [s.rowBtn, { borderColor: "rgba(244, 63, 94, 0.35)" }, pressed && s.buttonPressed]}
        onPress={() => {
          setDeleteConfirmText("");
          setShowDeleteModal(true);
        }}
        accessibilityRole="button"
        accessibilityLabel="Delete account and erase data"
      >
        <View style={[s.rowIconBox, { backgroundColor: "rgba(244, 63, 94, 0.12)" }]}>
          <Ionicons name="trash-outline" size={18} color={colors.rose} />
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={[s.cardTitle, { color: colors.rose }]}>Delete Account Permanently</Text>
          <Text style={s.cardSub}>Delete cloud account via Edge Function & wipe device keys</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.rose} />
      </Pressable>

      <Text style={[s.sectionHeader, { marginTop: 20 }]}>HIDE PAGES YOU DON'T USE</Text>
      <Pressable
        style={({ pressed }) => [s.visibilityManagerButton, pressed && s.buttonPressed]}
        onPress={() => setManageVisiblePages((shown) => !shown)}
        accessibilityRole="button"
        accessibilityLabel={manageVisiblePages ? "Close page visibility options" : "Choose which pages appear in More"}
        accessibilityState={{ expanded: manageVisiblePages }}
      >
        <View style={s.themeIconCircle}>
          <Ionicons name="eye-off-outline" size={18} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.cardTitle}>Choose visible pages</Text>
          <Text style={s.cardSub}>Hidden pages leave More and cannot be opened until you show them again.</Text>
        </View>
        <Ionicons name={manageVisiblePages ? "chevron-up" : "chevron-down"} size={18} color={colors.secondary} />
      </Pressable>
      {manageVisiblePages && (
        <View style={s.visibilityList}>
          {PAGE_VISIBILITY_ITEMS.map((item, index) => {
            const visible = !hiddenPagePaths.includes(item.path);
            return (
              <View key={item.path} style={[s.visibilityRow, index < PAGE_VISIBILITY_ITEMS.length - 1 && s.visibilityRowBorder]}>
                <View style={{ flex: 1, marginRight: 12 }}>
                  <Text style={s.visibilityTitle}>{item.title}</Text>
                  <Text style={s.visibilitySub}>{item.description}</Text>
                </View>
                <Switch
                  value={visible}
                  onValueChange={(value) => void handlePageVisibilityToggle(item.path, value)}
                  accessibilityLabel={`${visible ? "Hide" : "Show"} ${item.title} page`}
                  accessibilityState={{ checked: visible }}
                  trackColor={{ false: colors.border, true: colors.primary }}
                />
              </View>
            );
          })}
        </View>
      )}

      {/* Sign Out Button */}
      <Pressable
        style={({ pressed }) => [s.logoutBtn, pressed && s.buttonPressed]}
        onPress={handleSignOut}
        accessibilityRole="button"
        accessibilityLabel="Sign Out of Finance OS"
      >
        <Ionicons name="log-out-outline" size={18} color={colors.rose} />
        <Text style={s.logoutText}>Sign Out of Finance OS</Text>
      </Pressable>

      {/* App Branding & Version Footer */}
      <View style={{ alignItems: "center", marginTop: 28, marginBottom: 36 }}>
        <BrandLogo size="md" showText={true} />
        <Text style={{ fontSize: 11, color: colors.secondary, marginTop: 10, fontWeight: "600", letterSpacing: 0.5 }}>
          FinanceOS · v{CURRENT_APP_VERSION}
        </Text>
      </View>

      <AmbientTimeThemeModal visible={showAmbientModal} onClose={() => setShowAmbientModal(false)} />
      <AppIconSelectorModal visible={showIconModal} onClose={() => setShowIconModal(false)} />
      <MessageCaptureSetupModal
        visible={showMessageSetup}
        continueLabel="Done"
        context="settings"
        onComplete={async () => {
          await markMessageCaptureSetupSeen();
          setShowMessageSetup(false);
        }}
      />

      {/* Salted App PIN Modal */}
      <Modal visible={showPinModal} transparent animationType="fade" onRequestClose={() => setShowPinModal(false)}>
        <View style={s.modalBackdrop}>
          <View style={s.modalCard}>
            <Text style={s.cardTitle}>App PIN Lock</Text>
            <Text style={s.cardSub}>Stored solely as a salted PBKDF2-HMAC-SHA256 hash inside device secure storage.</Text>
            <TextInput
              style={s.modalInput}
              value={pinDraft}
              onChangeText={setPinDraft}
              placeholder="Enter 4–8 digit PIN"
              placeholderTextColor={colors.muted}
              secureTextEntry
              keyboardType="numeric"
              maxLength={8}
            />
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Pressable
                style={[s.syncBtn, { flex: 1 }]}
                onPress={() => {
                  void setAppPin(pinDraft)
                    .then(async () => {
                      await setAppLockEnabled(true);
                      setPinConfigured(true);
                      setAppLockEnabledState(true);
                      setPinDraft("");
                      setShowPinModal(false);
                    })
                    .catch((e: any) => showAlert("Invalid PIN", e?.message || "Use 4–8 digits."));
                }}
              >
                <Text style={s.syncBtnText}>Save PIN</Text>
              </Pressable>
              {pinConfigured && (
                <Pressable
                  style={[s.syncBtn, { flex: 1, backgroundColor: colors.rose }]}
                  onPress={() => {
                    void clearAppPin().then(async () => {
                      setPinConfigured(false);
                      if (!deviceAuthAvailable || Platform.OS === "web") {
                        await setAppLockEnabled(false);
                        setAppLockEnabledState(false);
                      }
                      setShowPinModal(false);
                    });
                  }}
                >
                  <Text style={s.syncBtnText}>Remove</Text>
                </Pressable>
              )}
              <Pressable
                style={[s.syncBtn, { paddingHorizontal: 14, backgroundColor: colors.surface }]}
                onPress={() => setShowPinModal(false)}
              >
                <Text style={[s.syncBtnText, { color: colors.text }]}>Cancel</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Privacy Policy Modal */}
      <Modal visible={showPrivacyModal} transparent animationType="slide" onRequestClose={() => setShowPrivacyModal(false)}>
        <View style={s.modalBackdrop}>
          <View style={[s.modalCard, { maxHeight: "80%" }]}>
            <Text style={[s.cardTitle, { fontSize: 17, marginBottom: 8 }]}>FinanceOS 2.0 Privacy Policy</Text>
            <ScrollView style={{ marginBottom: 12 }}>
              <Text style={[s.cardSub, { fontSize: 12.5, lineHeight: 19 }]}>{FINANCEOS_PRIVACY_POLICY_SUMMARY}</Text>
            </ScrollView>
            <Pressable style={s.syncBtn} onPress={() => setShowPrivacyModal(false)}>
              <Text style={s.syncBtnText}>Close</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Google Gemini AI Configuration Modal */}
      <Modal visible={showGeminiModal} transparent animationType="slide" onRequestClose={() => setShowGeminiModal(false)}>
        <View style={s.modalBackdrop}>
          <View style={[s.modalCard, { maxHeight: "88%" }]}>
            <Text style={[s.cardTitle, { fontSize: 17 }]}>Google Gemini AI Setup</Text>
            <Text style={[s.cardSub, { marginTop: 4, lineHeight: 17 }]}>
              FinanceOS routes AI requests through the signed-in Supabase Edge proxy or your optional personal Google AI Studio key (encrypted locally on this device).
            </Text>

            <ScrollView style={{ marginTop: 12, maxHeight: 360 }} showsVerticalScrollIndicator={false}>
              <Text style={[s.cardSub, { fontWeight: "800", marginBottom: 8, textTransform: "uppercase", letterSpacing: 0.6 }]}>
                Active Model (Interactions API)
              </Text>
              <View style={{ gap: 8, marginBottom: 14 }}>
                {GEMINI_MODEL_OPTIONS.map((opt) => {
                  const selected = geminiModelDraft === opt.id;
                  return (
                    <Pressable
                      key={opt.id}
                      style={[
                        s.rowBtn,
                        {
                          marginBottom: 0,
                          paddingVertical: 10,
                          borderColor: selected ? colors.primary : colors.border,
                          backgroundColor: selected ? colors.lightBlue : colors.surface,
                        },
                      ]}
                      onPress={() => {
                        setGeminiModelDraft(opt.id);
                        void setPreferredGeminiModel(opt.id).then(() => refreshGeminiStatus());
                      }}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[s.cardTitle, { fontSize: 13 }]}>{opt.label}</Text>
                        <Text style={[s.cardSub, { fontSize: 10.5 }]}>{opt.subtitle}</Text>
                      </View>
                      <Ionicons
                        name={selected ? "checkmark-circle" : "ellipse-outline"}
                        size={18}
                        color={selected ? colors.primary : colors.muted}
                      />
                    </Pressable>
                  );
                })}
              </View>

              <Text style={[s.cardSub, { fontWeight: "800", marginBottom: 4, textTransform: "uppercase", letterSpacing: 0.6 }]}>
                {geminiHasPersonalKey ? "Replace Personal Gemini API Key" : "Personal Gemini API Key (Optional)"}
              </Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <TextInput
                  style={[s.modalInput, { flex: 1, marginVertical: 6 }]}
                  value={geminiKeyDraft}
                  onChangeText={setGeminiKeyDraft}
                  placeholder={geminiHasPersonalKey ? "•••••••••••••••• (saved encrypted)" : "Paste AIza... API key"}
                  placeholderTextColor={colors.muted}
                  secureTextEntry={!geminiKeyVisible}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <Pressable
                  style={[s.rowIconBox, { height: 46, width: 46, borderWidth: 1, borderColor: colors.border }]}
                  onPress={() => setGeminiKeyVisible((v) => !v)}
                  accessibilityLabel={geminiKeyVisible ? "Hide API key" : "Show API key"}
                >
                  <Ionicons name={geminiKeyVisible ? "eye-off-outline" : "eye-outline"} size={18} color={colors.secondary} />
                </Pressable>
              </View>

              {geminiTestFeedback ? (
                <Text
                  style={[
                    s.cardSub,
                    {
                      marginTop: 6,
                      padding: 10,
                      borderRadius: 10,
                      backgroundColor: colors.surface,
                      color: colors.text,
                      lineHeight: 16,
                    },
                  ]}
                >
                  {geminiTestFeedback}
                </Text>
              ) : null}
            </ScrollView>

            <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
              <Pressable
                style={[s.syncBtn, { flex: 1, backgroundColor: colors.surface }]}
                disabled={geminiTesting}
                onPress={() => {
                  setGeminiTesting(true);
                  setGeminiTestFeedback("Testing connection via Interactions API...");
                  void verifyGeminiConnection(geminiKeyDraft.trim() || undefined, geminiModelDraft)
                    .then((res) => setGeminiTestFeedback(res.message))
                    .finally(() => setGeminiTesting(false));
                }}
              >
                <Text style={[s.syncBtnText, { color: colors.text }]}>
                  {geminiTesting ? "Testing…" : "Test Key / Proxy"}
                </Text>
              </Pressable>

              <Pressable
                style={[s.syncBtn, { flex: 1, opacity: geminiSaving ? 0.6 : 1 }]}
                disabled={geminiSaving}
                onPress={() => {
                  const candidate = geminiKeyDraft.trim();
                  setGeminiSaving(true);
                  const actionPromise = candidate
                    ? setPersonalGeminiApiKey(candidate, geminiModelDraft)
                    : setPreferredGeminiModel(geminiModelDraft);
                  void actionPromise
                    .then(async () => {
                      await refreshGeminiStatus();
                      setGeminiKeyDraft("");
                      setShowGeminiModal(false);
                      showAlert(
                        "Gemini AI Updated",
                        candidate
                          ? `Encrypted personal Gemini key saved with ${geminiModelDraft}.`
                          : `Preferred model set to ${geminiModelDraft}.`
                      );
                    })
                    .catch((e: any) => showAlert("Invalid Gemini Key", e?.message || "Could not save Gemini configuration."))
                    .finally(() => setGeminiSaving(false));
                }}
              >
                <Text style={s.syncBtnText}>{geminiSaving ? "Saving…" : "Save"}</Text>
              </Pressable>
            </View>

            <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
              {geminiHasPersonalKey && (
                <Pressable
                  style={[s.syncBtn, { flex: 1, backgroundColor: colors.rose }]}
                  onPress={() => {
                    void clearPersonalGeminiApiKey().then(async () => {
                      await refreshGeminiStatus();
                      setGeminiTestFeedback("Removed personal Gemini API key from this device.");
                    });
                  }}
                >
                  <Text style={s.syncBtnText}>Remove Key</Text>
                </Pressable>
              )}
              <Pressable
                style={[s.syncBtn, { flex: 1, backgroundColor: colors.surface }]}
                onPress={() => setShowGeminiModal(false)}
              >
                <Text style={[s.syncBtnText, { color: colors.text }]}>Close</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Permanent Account Deletion Modal */}
      <Modal visible={showDeleteModal} transparent animationType="fade" onRequestClose={() => setShowDeleteModal(false)}>
        <View style={s.modalBackdrop}>
          <View style={s.modalCard}>
            <Text style={[s.cardTitle, { color: colors.rose, fontSize: 17 }]}>Delete Account Permanently</Text>
            <Text style={[s.cardSub, { marginTop: 6, lineHeight: 18 }]}>
              This permanently removes your cloud user account (if signed in) and wipes all encrypted local financial records from this device. Type DELETE to confirm.
            </Text>
            <TextInput
              style={s.modalInput}
              value={deleteConfirmText}
              onChangeText={setDeleteConfirmText}
              placeholder="Type DELETE"
              placeholderTextColor={colors.muted}
              autoCapitalize="characters"
            />
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Pressable
                style={[s.syncBtn, { flex: 1, backgroundColor: colors.rose, opacity: deleteConfirmText.trim() === "DELETE" && !deletingAccount ? 1 : 0.45 }]}
                disabled={deleteConfirmText.trim() !== "DELETE" || deletingAccount}
                onPress={() => {
                  setDeletingAccount(true);
                  void deleteAccountAndWipeLocalData()
                    .then((res) => {
                      setShowDeleteModal(false);
                      showAlert("Account Deleted", res.message);
                      router.replace("/auth");
                    })
                    .catch((e: any) => showAlert("Deletion Blocked", e?.message || "Could not delete cloud account."))
                    .finally(() => setDeletingAccount(false));
                }}
              >
                <Text style={s.syncBtnText}>{deletingAccount ? "Deleting…" : "Confirm Delete"}</Text>
              </Pressable>
              <Pressable
                style={[s.syncBtn, { paddingHorizontal: 14, backgroundColor: colors.surface }]}
                onPress={() => setShowDeleteModal(false)}
              >
                <Text style={[s.syncBtnText, { color: colors.text }]}>Cancel</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 20,
    maxWidth: 800,
    width: "100%",
    alignSelf: "center",
  },
  head: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  backBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 28,
    fontWeight: "900",
    color: colors.text,
  },
  sub: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.secondary,
    marginTop: 2,
  },
  sectionHeader: {
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.8,
    color: colors.secondary,
    marginBottom: 10,
  },
  themeSelectorContainer: {
    gap: 8,
    marginBottom: 10,
  },
  tourButton: {
    minHeight: 76,
    backgroundColor: colors.cardElevated,
    borderRadius: 18,
    paddingHorizontal: 15,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: colors.borderHighlight,
    marginBottom: 20,
  },
  tourIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.lightBlue,
  },
  themeButton: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  themeButtonActive: {
    borderColor: colors.primary,
    backgroundColor: colors.cardElevated,
  },
  themeIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  themeButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.secondary,
    flex: 1,
  },
  themeButtonTextActive: {
    color: colors.text,
    fontWeight: "900",
  },
  activeBadge: {
    marginLeft: 8,
  },
  syncCard: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  syncHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },
  syncIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "rgba(56, 189, 248, 0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(16, 185, 129, 0.12)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.25)",
  },
  statusPillUnavailable: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.green,
  },
  statusDotUnavailable: {
    backgroundColor: colors.muted,
  },
  statusPillText: {
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.5,
    color: colors.green,
  },
  statusPillTextUnavailable: {
    color: colors.secondary,
  },
  syncBtn: {
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  syncBtnDisabled: {
    opacity: 0.7,
  },
  syncBtnText: {
    fontSize: 13,
    fontWeight: "900",
    color: colors.onPrimary,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rowBtn: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  visibilityManagerButton: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  visibilityList: {
    backgroundColor: colors.card,
    borderRadius: 18,
    paddingHorizontal: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  visibilityRow: {
    minHeight: 62,
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 9,
  },
  visibilityRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  visibilityTitle: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "800",
  },
  visibilitySub: {
    color: colors.secondary,
    fontSize: 10,
    lineHeight: 14,
    marginTop: 2,
  },
  rowPressed: {
    backgroundColor: colors.cardElevated,
    transform: [{ scale: 0.99 }],
  },
  buttonPressed: {
    opacity: 0.86,
    transform: [{ scale: 0.985 }],
  },
  rowIconBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.text,
  },
  cardSub: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.secondary,
    marginTop: 2,
  },
  logoutBtn: {
    height: 52,
    borderRadius: 16,
    backgroundColor: "rgba(244, 63, 94, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(244, 63, 94, 0.25)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 16,
  },
  logoutText: {
    fontSize: 14,
    fontWeight: "900",
    color: colors.rose,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.68)",
    justifyContent: "center",
    padding: 20,
  },
  modalCard: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalInput: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    paddingHorizontal: 12,
    color: colors.text,
    fontSize: 15,
    fontWeight: "700",
    marginVertical: 12,
  },
});
