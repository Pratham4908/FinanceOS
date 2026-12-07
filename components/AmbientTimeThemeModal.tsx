import React, { useEffect, useMemo, useRef } from "react";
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
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ThemeColors, useTheme } from "../constants/theme";
import {
  AMBIENT_MOODS,
  AmbientMoodConfig,
  AmbientMoodId,
  resolveTimeOfDay,
  useAmbientMood,
} from "../constants/ambientTheme";

interface AmbientTimeThemeModalProps {
  visible: boolean;
  onClose: () => void;
}

export const AmbientTimeThemeModal: React.FC<AmbientTimeThemeModalProps> = ({
  visible,
  onClose,
}) => {
  const { colors, isLight } = useTheme();
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => createStyles(colors, isLight), [colors, isLight]);
  const { moodSetting, resolvedMood, activeConfig, selectMood } = useAmbientMood();

  const shimmerAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(300)).current;

  useEffect(() => {
    if (visible) {
      Animated.spring(slideAnim, {
        toValue: 0,
        damping: 24,
        stiffness: 220,
        useNativeDriver: true,
      }).start();

      const shimmerLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(shimmerAnim, {
            toValue: 1,
            duration: 2200,
            useNativeDriver: true,
          }),
          Animated.delay(800),
          Animated.timing(shimmerAnim, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
        ])
      );
      shimmerLoop.start();
      return () => shimmerLoop.stop();
    } else {
      slideAnim.setValue(300);
    }
  }, [visible, shimmerAnim, slideAnim]);

  const handleSelect = async (mood: AmbientMoodId) => {
    try {
      if (Platform.OS !== "web") {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
    } catch {}
    await selectMood(mood);
  };

  const shimmerTranslateX = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-180, 320],
  });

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
          accessibilityLabel="Close Ambient Theme Studio"
        />

        <Animated.View
          style={[
            styles.container,
            { paddingBottom: Math.max(insets.bottom, 16) + 12 },
            { transform: [{ translateY: slideAnim }] },
          ]}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={[styles.headerIconBadge, { backgroundColor: activeConfig.glowColor }]}>
                <Ionicons name="color-palette-outline" size={20} color={activeConfig.primaryAccent} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.title} numberOfLines={1}>Ambient Lighting Studio</Text>
                <Text style={styles.subtitle} numberOfLines={1}>Dynamic Time-of-Day Atmosphere</Text>
              </View>
            </View>
            <Pressable
              onPress={onClose}
              style={styles.closeButton}
              accessibilityRole="button"
              accessibilityLabel="Close"
            >
              <Ionicons name="close" size={22} color={colors.secondary} />
            </Pressable>
          </View>

          {/* Live Preview Card */}
          <View style={[styles.previewContainer, { borderColor: activeConfig.primaryAccent + "40" }]}>
            <View style={[styles.previewGradient, { backgroundColor: activeConfig.gradient[0] }]}>
              {/* Shimmer effect */}
              <Animated.View
                style={[
                  styles.shimmerBar,
                  {
                    transform: [{ translateX: shimmerTranslateX }, { rotate: "25deg" }],
                    backgroundColor: activeConfig.primaryAccent + "30",
                  },
                ]}
              />

              <View style={styles.previewTop}>
                <View style={styles.previewBadge}>
                  <Ionicons name={activeConfig.icon} size={14} color={activeConfig.primaryAccent} />
                  <Text style={[styles.previewBadgeText, { color: activeConfig.primaryAccent }]}>
                    {moodSetting === "auto" ? `LIVE: ${activeConfig.name}` : activeConfig.name}
                  </Text>
                </View>
                <Text style={styles.previewHours}>{activeConfig.hours}</Text>
              </View>

              <Text style={styles.previewTagline}>{activeConfig.tagline}</Text>

              <View style={styles.previewBottom}>
                <View style={styles.previewAccentRow}>
                  <View style={[styles.colorDot, { backgroundColor: activeConfig.primaryAccent }]} />
                  <View style={[styles.colorDot, { backgroundColor: activeConfig.secondaryAccent }]} />
                  <Text style={styles.previewStatus}>
                    {moodSetting === "auto" ? "Synchronized to Local Clock" : "Locked Preset"}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Options */}
          <ScrollView style={styles.optionsList} showsVerticalScrollIndicator={false}>
            {/* Auto Dynamic Option */}
            <Pressable
              style={[
                styles.optionItem,
                moodSetting === "auto" && [
                  styles.optionItemSelected,
                  { borderColor: activeConfig.primaryAccent },
                ],
              ]}
              onPress={() => handleSelect("auto")}
              accessibilityRole="button"
              accessibilityLabel="Automatic Time of Day Mode"
            >
              <View style={[styles.optionIconBox, { backgroundColor: "rgba(56, 189, 248, 0.15)" }]}>
                <Ionicons name="time-outline" size={20} color="#38BDF8" />
              </View>
              <View style={styles.optionContent}>
                <View style={styles.optionTitleRow}>
                  <Text style={styles.optionName}>Automatic (Time-of-Day)</Text>
                  {moodSetting === "auto" && (
                    <View style={[styles.activePill, { backgroundColor: activeConfig.primaryAccent }]}>
                      <Text style={styles.activePillText}>ACTIVE</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.optionDesc}>
                  Shifts seamlessly with your local clock (Dawn → Emerald → Midnight)
                </Text>
              </View>
            </Pressable>

            {/* Individual Fixed Presets */}
            {(Object.keys(AMBIENT_MOODS) as Array<keyof typeof AMBIENT_MOODS>).map((key) => {
              const item: AmbientMoodConfig = AMBIENT_MOODS[key];
              const isSelected = moodSetting === key;

              return (
                <Pressable
                  key={key}
                  style={[
                    styles.optionItem,
                    isSelected && [
                      styles.optionItemSelected,
                      { borderColor: item.primaryAccent },
                    ],
                  ]}
                  onPress={() => handleSelect(key)}
                  accessibilityRole="button"
                  accessibilityLabel={`Select ${item.name}`}
                >
                  <View style={[styles.optionIconBox, { backgroundColor: item.glowColor }]}>
                    <Ionicons name={item.icon} size={20} color={item.primaryAccent} />
                  </View>
                  <View style={styles.optionContent}>
                    <View style={styles.optionTitleRow}>
                      <Text style={styles.optionName}>{item.name}</Text>
                      <Text style={styles.optionHours}>{item.hours}</Text>
                      {isSelected && (
                        <View style={[styles.activePill, { backgroundColor: item.primaryAccent }]}>
                          <Text style={styles.activePillText}>ACTIVE</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.optionDesc}>{item.tagline}</Text>
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Bottom Confirmation Button */}
          <Pressable
            style={[styles.applyButton, { backgroundColor: activeConfig.primaryAccent }]}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Done"
          >
            <Text style={styles.applyButtonText}>Apply Ambient Atmosphere</Text>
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
    backgroundColor: isLight ? "rgba(15, 23, 42, 0.45)" : "rgba(0, 0, 0, 0.72)",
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
    maxHeight: "85%",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  headerLeft: {
    flex: 1,
    minWidth: 0,
    marginRight: 8,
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
  closeButton: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: colors.surface,
  },
  previewContainer: {
    borderRadius: 20,
    borderWidth: 1.5,
    overflow: "hidden",
    marginBottom: 20,
  },
  previewGradient: {
    padding: 18,
    position: "relative",
    overflow: "hidden",
  },
  shimmerBar: {
    position: "absolute",
    top: -50,
    bottom: -50,
    width: 60,
  },
  previewTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  previewBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  previewBadgeText: {
    fontSize: 12,
    fontWeight: "700",
  },
  previewHours: {
    fontSize: 11,
    color: "#94A3B8",
    fontWeight: "500",
  },
  previewTagline: {
    fontSize: 15,
    fontWeight: "600",
    color: "#F8FAFC",
    marginBottom: 14,
  },
  previewBottom: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  previewAccentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  colorDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  previewStatus: {
    fontSize: 11,
    color: "#94A3B8",
    marginLeft: 4,
  },
  optionsList: {
    maxHeight: 260,
  },
  optionItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 16,
    backgroundColor: colors.cardElevated,
    borderWidth: 1.5,
    borderColor: colors.border,
    marginBottom: 10,
    gap: 12,
  },
  optionItemSelected: {
    backgroundColor: isLight ? colors.surfaceBlue : "rgba(255, 255, 255, 0.08)",
  },
  optionIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  optionContent: {
    flex: 1,
  },
  optionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  optionName: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
  },
  optionHours: {
    fontSize: 11,
    color: colors.muted,
  },
  activePill: {
    marginLeft: "auto",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  activePillText: {
    fontSize: 9,
    fontWeight: "800",
    color: "#000000",
  },
  optionDesc: {
    fontSize: 11,
    color: colors.secondary,
    marginTop: 2,
  },
  applyButton: {
    marginTop: 16,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
  },
  applyButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#000000",
  },
});

