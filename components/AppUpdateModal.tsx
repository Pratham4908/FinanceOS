import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme, ThemeColors } from "@/constants/theme";
import {
  AppUpdateManifest,
  downloadAndInstallApk,
  dismissUpdate,
} from "@/lib/appUpdater";

interface AppUpdateModalProps {
  visible: boolean;
  manifest: AppUpdateManifest | null;
  onClose: () => void;
}

export function AppUpdateModal({
  visible,
  manifest,
  onClose,
}: AppUpdateModalProps) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);

  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!manifest) return null;

  const handleUpdateNow = async () => {
    if (downloading) return;
    setDownloading(true);
    setProgress(0);
    setErrorMessage(null);

    try {
      const primaryUrl = (manifest.apkUrl || "").trim();
      const fallbackUrl = (manifest.directDownloadUrl || "").trim();
      const candidateUrls = [primaryUrl, fallbackUrl].filter(
        (u, idx, arr) => Boolean(u) && arr.indexOf(u) === idx
      );

      let result: { success: boolean; error?: string } = {
        success: false,
        error: "Update download URL is missing from manifest.",
      };
      for (const candidate of candidateUrls) {
        result = await downloadAndInstallApk(
          candidate,
          (pct) => {
            setProgress(pct);
          },
          manifest.sha256
        );
        if (result.success) break;
      }

      if (!result.success) {
        setErrorMessage(result.error || "Failed to download update APK.");
      } else {
        onClose();
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to download update APK."
      );
    } finally {
      setDownloading(false);
    }
  };

  const handleDismiss = async () => {
    await dismissUpdate(manifest.versionCode);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={s.overlay}>
        <View style={s.card}>
          {/* Header Glow Pill */}
          <View style={s.headerPill}>
            <Ionicons name="sparkles" size={14} color="#FBBF24" />
            <Text style={s.headerPillText}>UPDATE AVAILABLE</Text>
          </View>

          {/* Title & Version */}
          <Text style={s.title}>{manifest.title || "New Version Ready"}</Text>
          <View style={s.versionRow}>
            <View style={s.versionBadge}>
              <Text style={s.versionBadgeText}>v{manifest.version}</Text>
            </View>
            <Text style={s.buildSub}>Build {manifest.versionCode} · {manifest.releaseDate}</Text>
          </View>

          {/* Release Notes / What's New */}
          <Text style={s.sectionHeader}>WHAT'S NEW</Text>
          <View style={s.changelogContainer}>
            {manifest.changelog && manifest.changelog.length > 0 ? (
              manifest.changelog.map((item, idx) => (
                <View key={idx} style={s.changelogItem}>
                  <Ionicons name="checkmark-circle" size={15} color={colors.green} style={{ marginTop: 2 }} />
                  <Text style={s.changelogText}>{item}</Text>
                </View>
              ))
            ) : (
              <Text style={s.changelogText}>
                {manifest.releaseNotes || "Performance enhancements and bug fixes."}
              </Text>
            )}
          </View>

          {/* Progress Bar during download */}
          {downloading && (
            <View style={s.progressWrap}>
              <View style={s.progressRow}>
                <Text style={s.progressLabel}>
                  {progress < 100 ? "Downloading update..." : "Launching installer..."}
                </Text>
                <Text style={s.progressPercent}>{progress}%</Text>
              </View>
              <View style={s.progressTrack}>
                <View style={[s.progressFill, { width: `${Math.max(5, progress)}%` }]} />
              </View>
            </View>
          )}

          {/* Error Message if any */}
          {errorMessage && (
            <View style={s.errorBox}>
              <Ionicons name="alert-circle" size={16} color={colors.rose} />
              <Text style={s.errorText}>{errorMessage}</Text>
            </View>
          )}

          {/* Actions */}
          <View style={s.actionsContainer}>
            <Pressable
              style={[s.primaryBtn, downloading && { opacity: 0.7 }]}
              disabled={downloading}
              onPress={handleUpdateNow}
            >
              {downloading ? (
                <ActivityIndicator size="small" color={colors.onPrimary} />
              ) : (
                <>
                  <Ionicons name="cloud-download-outline" size={18} color={colors.onPrimary} />
                  <Text style={s.primaryBtnText}>Update Directly Now</Text>
                </>
              )}
            </Pressable>

            {!manifest.mandatory && !downloading && (
              <Pressable style={s.dismissBtn} onPress={handleDismiss}>
                <Text style={s.dismissBtnText}>Remind Me Later</Text>
              </Pressable>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: "rgba(0, 0, 0, 0.78)",
      justifyContent: "center",
      alignItems: "center",
      padding: 20,
    },
    card: {
      width: "100%",
      maxWidth: 420,
      backgroundColor: colors.card,
      borderRadius: 24,
      padding: 22,
      borderWidth: 1,
      borderColor: "rgba(16, 185, 129, 0.35)",
      shadowColor: colors.green,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.2,
      shadowRadius: 20,
      elevation: 10,
    },
    headerPill: {
      flexDirection: "row",
      alignItems: "center",
      alignSelf: "flex-start",
      gap: 5,
      backgroundColor: "rgba(245, 158, 11, 0.12)",
      borderColor: "rgba(245, 158, 11, 0.35)",
      borderWidth: 1,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 8,
      marginBottom: 12,
    },
    headerPillText: {
      fontSize: 10,
      fontWeight: "900",
      letterSpacing: 0.8,
      color: "#FBBF24",
    },
    title: {
      fontSize: 20,
      fontWeight: "900",
      color: colors.text,
      letterSpacing: -0.3,
      marginBottom: 4,
    },
    versionRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginBottom: 16,
    },
    versionBadge: {
      backgroundColor: "rgba(16, 185, 129, 0.15)",
      borderColor: "rgba(16, 185, 129, 0.3)",
      borderWidth: 1,
      paddingHorizontal: 7,
      paddingVertical: 2,
      borderRadius: 6,
    },
    versionBadgeText: {
      fontSize: 11,
      fontWeight: "800",
      color: colors.green,
    },
    buildSub: {
      fontSize: 12,
      color: colors.secondary,
    },
    sectionHeader: {
      fontSize: 10,
      fontWeight: "900",
      color: colors.muted,
      letterSpacing: 1,
      marginBottom: 8,
    },
    changelogContainer: {
      backgroundColor: colors.backgroundElevated,
      borderRadius: 14,
      padding: 12,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 16,
      gap: 8,
    },
    changelogItem: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 8,
    },
    changelogText: {
      flex: 1,
      fontSize: 12.5,
      color: colors.text,
      lineHeight: 18,
    },
    progressWrap: {
      marginBottom: 14,
    },
    progressRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 6,
    },
    progressLabel: {
      fontSize: 11.5,
      fontWeight: "700",
      color: colors.text,
    },
    progressPercent: {
      fontSize: 12,
      fontWeight: "900",
      color: colors.green,
    },
    progressTrack: {
      height: 8,
      borderRadius: 4,
      backgroundColor: "rgba(255, 255, 255, 0.08)",
      overflow: "hidden",
    },
    progressFill: {
      height: "100%",
      backgroundColor: colors.green,
      borderRadius: 4,
    },
    errorBox: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: "rgba(244, 63, 94, 0.12)",
      borderColor: "rgba(244, 63, 94, 0.25)",
      borderWidth: 1,
      padding: 10,
      borderRadius: 10,
      marginBottom: 12,
    },
    errorText: {
      flex: 1,
      fontSize: 11.5,
      color: colors.rose,
    },
    actionsContainer: {
      gap: 10,
      marginTop: 4,
    },
    primaryBtn: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      backgroundColor: colors.primary,
      height: 48,
      borderRadius: 14,
      shadowColor: colors.primary,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.25,
      shadowRadius: 8,
      elevation: 3,
    },
    primaryBtnText: {
      fontSize: 14,
      fontWeight: "900",
      color: colors.onPrimary,
    },
    dismissBtn: {
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 10,
    },
    dismissBtnText: {
      fontSize: 12.5,
      fontWeight: "700",
      color: colors.secondary,
    },
  });
}
