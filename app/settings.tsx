import { logger } from "@/lib/logger";
import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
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
import { BrandLogo } from "@/components/BrandLogo";
import { AppUpdateModal } from "@/components/AppUpdateModal";
import { AppIconSelectorModal } from "@/components/AppIconSelectorModal";
import { AmbientTimeThemeModal } from "@/components/AmbientTimeThemeModal";
import { useAppIcon } from "@/constants/appIcons";
import { useAmbientMood } from "@/constants/ambientTheme";
import {
  checkForAppUpdate,
  CURRENT_APP_VERSION,
  CURRENT_APP_BUILD,
  AppUpdateManifest,
} from "@/lib/appUpdater";

export default function Settings() {
  const { colors, isLight } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors, isLight]);
  const insets = useSafeAreaInsets();
  const {
    themeMode,
    setThemeMode,
    lastAutoSyncTime,
    isAutoSyncing,
    triggerFullFinancialSync,
    resetToCleanProductionLedger,
    loadDemoSandboxData,
  } = useFinanceStore();

  const [updateChecking, setUpdateChecking] = useState(false);
  const [updateManifest, setUpdateManifest] = useState<AppUpdateManifest | null>(null);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [showIconModal, setShowIconModal] = useState(false);
  const [showAmbientModal, setShowAmbientModal] = useState(false);
  const { activeIconConfig } = useAppIcon();
  const { activeConfig: activeAmbientConfig, moodSetting } = useAmbientMood();

  const handleCheckUpdates = async () => {
    setUpdateChecking(true);
    try {
      const res = await checkForAppUpdate(true);
      if (res.updateAvailable && res.manifest) {
        setUpdateManifest(res.manifest);
        setShowUpdateModal(true);
      } else {
        Alert.alert(
          "You're Up to Date",
          `FinancesOS v${CURRENT_APP_VERSION} (Build ${CURRENT_APP_BUILD}) is the latest version available.`
        );
      }
    } catch (err: any) {
      Alert.alert("Update Check Error", err?.message || "Failed to check for updates");
    } finally {
      setUpdateChecking(false);
    }
  };

  const [prefs, setPrefs] = useState({
    privacyMode: false,
  });

  useEffect(() => {
    void getSecurityPrefs().then(setPrefs);
      }, []);

  const patch = async (updates: any) => {
    const updated = await setSecurityPrefs(updates);
    setPrefs(updated);
    if (typeof updated.privacyMode === "boolean") {
      useFinanceStore.getState().setHideBalances(updated.privacyMode);
    }
  };

  const handleResetToClean = () => {
    const doReset = async () => {
      try {
                await resetToCleanProductionLedger();
        if (Platform.OS === "web") {
          window.alert(
            "Ledger Reset Complete: All test/demo data has been permanently cleared. Your ledger is 100% clean."
          );
        } else {
          Alert.alert(
            "Ledger Reset Complete",
            "All test data has been cleared. The app is in 100% clean production mode with 0 fake accounts or transactions."
          );
        }
      } catch (err: any) {
        logger.error("Clean ledger reset error");
        Alert.alert("Reset Error", err?.message || "Failed to purge ledger.");
      }
    };

    if (Platform.OS === "web" && typeof window !== "undefined") {
      const confirmed = window.confirm(
        "Reset to Pure Clean Ledger?\n\nThis will permanently purge all test/demo accounts, transactions, and sample assets from your device and cloud storage.\n\nYour ledger will be 100% clean and ready for real data. Continue?"
      );
      if (confirmed) {
        void doReset();
      }
      return;
    }

    Alert.alert(
      "Reset to Pure Clean Ledger",
      "This will permanently purge all test/demo accounts, transactions, and sample assets from your device.\n\nYour ledger will be 100% clean and ready for your real bank and banking data.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Purge & Reset",
          style: "destructive",
          onPress: () => void doReset(),
        },
      ]
    );
  };

  const handleLoadDemo = () => {
    const doLoad = async () => {
      await loadDemoSandboxData();
      if (Platform.OS === "web" && typeof window !== "undefined") {
        window.alert("Preview Loaded: Sample sandbox data loaded for UI testing.");
      } else {
        Alert.alert("Preview Loaded", "Sample sandbox data loaded for UI testing.");
      }
    };

    if (Platform.OS === "web" && typeof window !== "undefined") {
      const confirmed = window.confirm(
        "Load Preview Sandbox Data?\n\nThis will load sample demo accounts to preview features. You can wipe them anytime with 'Reset to Pure Clean Ledger'."
      );
      if (confirmed) {
        void doLoad();
      }
      return;
    }

    Alert.alert(
      "Load Preview Sandbox Data",
      "This will load sample demo accounts to preview features. You can wipe them anytime with 'Reset to Pure Clean Ledger'.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Load Preview",
          onPress: () => void doLoad(),
        },
      ]
    );
  };

  const handleSignOut = async () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out of Finance OS?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: async () => {
          await signOut();
          router.replace("/auth");
        },
      },
    ]);
  };

  const handleManualSync = async () => {
    try {
      const result = await triggerFullFinancialSync();
      Alert.alert(
        result.success ? "Cloud Sync Complete" : "Sync Not Complete",
        result.message,
        [{ text: "OK" }]
      );
    } catch (err: any) {
      Alert.alert("Sync Error", err?.message || "Failed to complete financial auto-sync.");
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
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace("/(tabs)/home");
            }
          }}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </Pressable>

        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={s.title}>Settings</Text>
          <Text style={s.sub}>Preferences, appearance, cloud sync & security</Text>
        </View>
      </View>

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
              style={[s.themeButton, isActive && s.themeButtonActive]}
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
          style={s.themeButton}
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
          style={s.themeButton}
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

        <Pressable
          style={[s.syncBtn, isAutoSyncing && s.syncBtnDisabled]}
          onPress={handleManualSync}
          disabled={isAutoSyncing}
          accessibilityRole="button"
            accessibilityLabel="Sync cloud records"
        >
          {isAutoSyncing ? (
            <ActivityIndicator size="small" color="#0B0F19" />
          ) : (
            <Ionicons name="refresh" size={16} color="#0B0F19" />
          )}
          <Text style={s.syncBtnText}>
            {isAutoSyncing ? "Syncing records…" : "Sync cloud records"}
          </Text>
        </Pressable>
      </View>

      {/* Data Import Tools */}
      <Text style={[s.sectionHeader, { marginTop: 20 }]}>DATA IMPORT TOOLS</Text>

      <Pressable
        style={s.rowBtn}
        onPress={() => router.push("/sms-tracker" as any)}
        accessibilityRole="button"
        accessibilityLabel="Open SMS transaction parser"
      >
        <View style={s.rowIconBox}>
          <Ionicons name="chatbubbles-outline" size={18} color={colors.violet} />
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={s.cardTitle}>SMS Transaction Parser</Text>
          <Text style={s.cardSub}>Parse messages you paste or copy; no automatic SMS access</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.secondary} />
      </Pressable>

      <Pressable
        style={s.rowBtn}
        onPress={() => router.push("/accounts")}
        accessibilityRole="button"
        accessibilityLabel="Bank Accounts and Cards"
      >
        <View style={s.rowIconBox}>
          <Ionicons name="card-outline" size={18} color={colors.primary} />
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={s.cardTitle}>Bank Accounts & Cards</Text>
          <Text style={s.cardSub}>Manage linked financial institutions</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.secondary} />
      </Pressable>

      {/* Provider Setup */}
      <Text style={[s.sectionHeader, { marginTop: 20 }]}>FINANCIAL PROVIDERS</Text>

      <Pressable
        style={s.rowBtn}
        onPress={() => router.push("/connections")}
        accessibilityRole="button"
        accessibilityLabel="View financial provider connections"
      >
        <View style={[s.rowIconBox, { backgroundColor: "rgba(56, 189, 248, 0.12)" }]}>
          <Ionicons name="key-outline" size={18} color={colors.primary} />
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={s.cardTitle}>Provider Connections</Text>
          <Text style={s.cardSub}>
            Credentials are configured on the server and are never entered in this app
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.secondary} />
      </Pressable>

      {/* Security & Privacy Section */}
      <Text style={[s.sectionHeader, { marginTop: 20 }]}>SECURITY & PRIVACY</Text>

      <View style={s.card}>
        <View style={{ flex: 1 }}>
          <Text style={s.cardTitle}>Privacy Mode</Text>
          <Text style={s.cardSub}>Mask sensitive balances & account numbers</Text>
        </View>
        <Switch
          value={prefs.privacyMode}
          onValueChange={(v) => patch({ privacyMode: v })}
          trackColor={{ false: colors.border, true: colors.primary }}
        />
      </View>

      <Pressable
        style={s.rowBtn}
        onPress={() => router.push("/security")}
        accessibilityRole="button"
        accessibilityLabel="Privacy and credential safety"
      >
        <View style={s.rowIconBox}>
          <Ionicons name="shield-checkmark-outline" size={18} color={colors.green} />
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={s.cardTitle}>Privacy & Credential Safety</Text>
          <Text style={s.cardSub}>Privacy mode and sensitive-data guidance</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.secondary} />
      </Pressable>

      {/* Production Clean Ledger & Data Management */}
      <Text style={[s.sectionHeader, { marginTop: 20 }]}>PRODUCTION DATA MANAGEMENT</Text>

      <Pressable
        style={s.cleanLedgerBtn}
        onPress={handleResetToClean}
        accessibilityRole="button"
        accessibilityLabel="Reset to Pure Clean Ledger"
      >
        <Ionicons name="trash-bin-outline" size={18} color={colors.rose} />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={s.cleanLedgerTitle}>Reset to Pure Clean Ledger</Text>
          <Text style={s.cleanLedgerSub}>
            Wipe all sample records • Start with 0 accounts & 0 fake data
          </Text>
        </View>
      </Pressable>

      {/* Sign Out Button */}
      <Pressable
        style={s.logoutBtn}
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
          Finance OS Enterprise � v0.1.0 Universal
        </Text>
      </View>

      <AmbientTimeThemeModal visible={showAmbientModal} onClose={() => setShowAmbientModal(false)} />
      <AppIconSelectorModal visible={showIconModal} onClose={() => setShowIconModal(false)} />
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
    color: "#0B0F19",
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
  cleanLedgerBtn: {
    backgroundColor: "rgba(244, 63, 94, 0.08)",
    borderRadius: 18,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "rgba(244, 63, 94, 0.22)",
  },
  cleanLedgerTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.rose,
  },
  cleanLedgerSub: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.secondary,
    marginTop: 2,
  },
  demoSandboxBtn: {
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginBottom: 10,
  },
  demoSandboxText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.secondary,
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
});
