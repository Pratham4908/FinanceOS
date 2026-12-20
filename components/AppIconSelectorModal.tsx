import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { triggerHaptic } from "@/lib/haptics";
import { Ionicons } from "@expo/vector-icons";
import { ThemeColors, useTheme } from "../constants/theme";
import {
  APP_ICONS,
  AppIconId,
  useAppIcon,
} from "../constants/appIcons";

interface AppIconSelectorModalProps {
  visible: boolean;
  onClose: () => void;
}

export const AppIconSelectorModal: React.FC<AppIconSelectorModalProps> = ({
  visible,
  onClose,
}) => {
  const { colors, isLight } = useTheme();
  const styles = useMemo(() => createStyles(colors, isLight), [colors, isLight]);
  const { currentIconId, activeIconConfig, selectAppIcon } = useAppIcon();
  const [selectedIcon, setSelectedIcon] = useState<AppIconId>(currentIconId);
  const [justApplied, setJustApplied] = useState(false);

  const slideAnim = useRef(new Animated.Value(350)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    let pulseLoop: Animated.CompositeAnimation | null = null;
    if (visible) {
      setSelectedIcon(currentIconId);
      setJustApplied(false);

      Animated.spring(slideAnim, {
        toValue: 0,
        damping: 24,
        stiffness: 220,
        useNativeDriver: Platform.OS !== "web",
      }).start();

      pulseLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.05,
            duration: 1500,
            useNativeDriver: Platform.OS !== "web",
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1500,
            useNativeDriver: Platform.OS !== "web",
          }),
        ])
      );
      pulseLoop.start();
    } else {
      slideAnim.setValue(350);
    }
    return () => {
      pulseLoop?.stop();
      slideAnim.stopAnimation();
    };
  }, [visible, currentIconId, slideAnim, pulseAnim]);

  const handlePick = async (id: AppIconId) => {
    setSelectedIcon(id);
    try {
      if (Platform.OS !== "web") {
        await triggerHaptic("light");
      }
    } catch {}
  };

  const handleApply = async () => {
    await selectAppIcon(selectedIcon);
    setJustApplied(true);
    try {
      if (Platform.OS !== "web") {
        await triggerHaptic("success");
      }
    } catch {}

    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      onClose();
    }, 900);
  };

  const previewConfig = APP_ICONS[selectedIcon] || activeIconConfig;

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable
          style={styles.backdrop}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close Icon Studio"
        />

        <Animated.View
          style={[
            styles.container,
            { transform: [{ translateY: slideAnim }] },
          ]}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={[styles.headerIconBadge, { backgroundColor: previewConfig.glowColor }]}>
                <Ionicons name="apps-outline" size={20} color={previewConfig.letterColor} />
              </View>
              <View>
                <Text style={styles.title}>Custom App Icons</Text>
                <Text style={styles.subtitle}>In-App Brand & Preview Aesthetics (launcher icon stays default)</Text>
              </View>
            </View>
            <Pressable
              onPress={onClose}
              style={styles.closeBtn}
              accessibilityRole="button"
              accessibilityLabel="Close"
            >
              <Ionicons name="close" size={22} color={colors.secondary} />
            </Pressable>
          </View>

          {/* Interactive Simulated Smartphone Home Screen */}
          <View style={styles.homeScreenCard}>
            <Text style={styles.previewHeaderLabel}>HOME SCREEN PREVIEW</Text>
            <View style={styles.simulatedDock}>
              {/* Other dummy apps */}
              <View style={styles.dummyApp}>
                <View style={[styles.dummyAppIcon, { backgroundColor: "#3B82F6" }]}>
                  <Ionicons name="chatbubble" size={18} color="#FFFFFF" />
                </View>
                <Text style={styles.dummyAppName}>Messages</Text>
              </View>

              {/* FinancesOS Featured App */}
              <Animated.View
                style={[
                  styles.featuredApp,
                  { transform: [{ scale: pulseAnim }] },
                ]}
              >
                <View
                  style={[
                    styles.featuredAppIcon,
                    {
                      backgroundColor: previewConfig.primaryColor,
                      borderColor: previewConfig.borderColor,
                    },
                  ]}
                >
                  <Text style={[styles.featuredAppMonogram, { color: previewConfig.letterColor }]}>
                    F
                  </Text>
                  <View
                    style={[
                      styles.featuredAppSubDot,
                      { backgroundColor: previewConfig.letterColor },
                    ]}
                  />
                </View>
                <Text style={styles.featuredAppName}>Finance OS</Text>
              </Animated.View>

              {/* Other dummy apps */}
              <View style={styles.dummyApp}>
                <View style={[styles.dummyAppIcon, { backgroundColor: "#10B981" }]}>
                  <Ionicons name="call" size={18} color="#FFFFFF" />
                </View>
                <Text style={styles.dummyAppName}>Phone</Text>
              </View>

              <View style={styles.dummyApp}>
                <View style={[styles.dummyAppIcon, { backgroundColor: "#8B5CF6" }]}>
                  <Ionicons name="camera" size={18} color="#FFFFFF" />
                </View>
                <Text style={styles.dummyAppName}>Camera</Text>
              </View>
            </View>
          </View>

          {/* Icon Choices Grid */}
          <ScrollView style={styles.iconsList} showsVerticalScrollIndicator={false}>
            {(Object.keys(APP_ICONS) as AppIconId[]).map((id) => {
              const icon = APP_ICONS[id];
              const isSelected = selectedIcon === id;

              return (
                <Pressable
                  key={id}
                  style={[
                    styles.iconItem,
                    isSelected && [
                      styles.iconItemSelected,
                      { borderColor: icon.primaryColor === "#FFFFFF" ? "#64748B" : icon.primaryColor },
                    ],
                  ]}
                  onPress={() => handlePick(id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Select ${icon.name} app icon`}
                >
                  {/* Icon Tile */}
                  <View
                    style={[
                      styles.iconTile,
                      {
                        backgroundColor: icon.primaryColor,
                        borderColor: icon.borderColor,
                      },
                    ]}
                  >
                    <Text style={[styles.iconTileLetter, { color: icon.letterColor }]}>
                      F
                    </Text>
                  </View>

                  {/* Icon Metadata */}
                  <View style={styles.iconMeta}>
                    <View style={styles.iconNameRow}>
                      <Text style={styles.iconName}>{icon.name}</Text>
                      <View
                        style={[
                          styles.tagBadge,
                          { backgroundColor: isLight ? colors.surface : icon.glowColor },
                        ]}
                      >
                        <Text
                          style={[
                            styles.tagText,
                            {
                              color: isLight
                                ? colors.text
                                : icon.letterColor === "#0F172A"
                                ? "#0F172A"
                                : icon.letterColor,
                            },
                          ]}
                        >
                          {icon.tag}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.iconSubtitle} numberOfLines={2}>
                      {icon.subtitle}
                    </Text>
                  </View>

                  {/* Radio / Selection Indicator */}
                  <View
                    style={[
                      styles.radioCircle,
                      isSelected && {
                        borderColor: "#38BDF8",
                        backgroundColor: "rgba(56, 189, 248, 0.2)",
                      },
                    ]}
                  >
                    {isSelected && <View style={styles.radioInner} />}
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Action Button */}
          <Pressable
            style={[
              styles.applyBtn,
              {
                backgroundColor: justApplied
                  ? "#10B981"
                  : previewConfig.primaryColor === "#FFFFFF"
                  ? "#38BDF8"
                  : previewConfig.primaryColor,
              },
            ]}
            onPress={handleApply}
            accessibilityRole="button"
            accessibilityLabel={justApplied ? "Icon Applied" : "Set as Default Icon"}
          >
            <Ionicons
              name={justApplied ? "checkmark-circle" : "sparkles"}
              size={18}
              color={previewConfig.primaryColor === "#FFFFFF" ? "#000000" : "#FFFFFF"}
            />
            <Text
              style={[
                styles.applyBtnText,
                { color: previewConfig.primaryColor === "#FFFFFF" ? "#000000" : "#FFFFFF" },
              ]}
            >
              {justApplied ? "In-App Icon Applied!" : `Set "${previewConfig.name}" as Icon`}
            </Text>
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
};

const createStyles = (colors: ThemeColors, isLight: boolean) => StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: isLight ? "rgba(15, 23, 42, 0.45)" : "rgba(0, 0, 0, 0.75)",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  container: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: Platform.OS === "ios" ? 36 : 24,
    maxHeight: "88%",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  headerIconBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 17,
    fontWeight: "700",
    color: colors.text,
  },
  subtitle: {
    fontSize: 12,
    color: colors.secondary,
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: colors.surface,
  },
  homeScreenCard: {
    backgroundColor: "rgba(15, 23, 42, 0.8)",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    padding: 16,
    marginBottom: 16,
    alignItems: "center",
  },
  previewHeaderLabel: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
    color: "#64748B",
    marginBottom: 14,
  },
  simulatedDock: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    width: "100%",
  },
  dummyApp: {
    alignItems: "center",
    gap: 6,
    opacity: 0.55,
  },
  dummyAppIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  dummyAppName: {
    fontSize: 10,
    color: "#94A3B8",
  },
  featuredApp: {
    alignItems: "center",
    gap: 6,
  },
  featuredAppIcon: {
    width: 52,
    height: 52,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 8,
  },
  featuredAppMonogram: {
    fontSize: 26,
    fontWeight: "900",
    fontFamily: Platform.OS === "ios" ? "Georgia" : "serif",
  },
  featuredAppSubDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    position: "absolute",
    bottom: 5,
  },
  featuredAppName: {
    fontSize: 11,
    fontWeight: "700",
    color: "#F8FAFC",
  },
  iconsList: {
    maxHeight: 250,
  },
  iconItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 16,
    backgroundColor: colors.cardElevated,
    borderWidth: 1.5,
    borderColor: colors.border,
    marginBottom: 8,
    gap: 12,
  },
  iconItemSelected: {
    backgroundColor: isLight ? colors.surfaceBlue : "rgba(255, 255, 255, 0.08)",
  },
  iconTile: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  iconTileLetter: {
    fontSize: 22,
    fontWeight: "900",
    fontFamily: Platform.OS === "ios" ? "Georgia" : "serif",
  },
  iconMeta: {
    flex: 1,
  },
  iconNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iconName: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.text,
  },
  tagBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  tagText: {
    fontSize: 9,
    fontWeight: "800",
  },
  iconSubtitle: {
    fontSize: 11,
    color: colors.secondary,
    marginTop: 2,
  },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#38BDF8",
  },
  applyBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 16,
    paddingVertical: 14,
    borderRadius: 14,
  },
  applyBtnText: {
    fontSize: 14,
    fontWeight: "700",
  },
});

