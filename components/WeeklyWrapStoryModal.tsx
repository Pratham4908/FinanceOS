import React, { useState } from "react";
import {
  Dimensions,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { generateWeeklyWrap, WeeklyWrapData } from "../lib/weeklyWrapStories";

interface WeeklyWrapStoryModalProps {
  visible: boolean;
  onClose: () => void;
  wrapData?: WeeklyWrapData;
}

export const WeeklyWrapStoryModal: React.FC<WeeklyWrapStoryModalProps> = ({
  visible,
  onClose,
  wrapData,
}) => {
  const data = wrapData || generateWeeklyWrap();
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);

  const activeSlide = data.slides[currentSlideIndex] || data.slides[0];

  const handleNext = () => {
    try {
      if (Platform.OS !== "web") {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch {}

    if (currentSlideIndex < data.slides.length - 1) {
      setCurrentSlideIndex((prev) => prev + 1);
    } else {
      onClose();
      setCurrentSlideIndex(0);
    }
  };

  const handlePrev = () => {
    try {
      if (Platform.OS !== "web") {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch {}

    if (currentSlideIndex > 0) {
      setCurrentSlideIndex((prev) => prev - 1);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        {/* Top Story Progress Bars */}
        <View style={styles.progressBarRow}>
          {data.slides.map((s, idx) => (
            <View key={s.id} style={styles.barTrack}>
              <View
                style={[
                  styles.barFill,
                  idx < currentSlideIndex
                    ? { width: "100%", backgroundColor: "#FFFFFF" }
                    : idx === currentSlideIndex
                    ? { width: "100%", backgroundColor: activeSlide.accentColor }
                    : { width: "0%" },
                ]}
              />
            </View>
          ))}
        </View>

        {/* Story Header */}
        <View style={styles.storyHeader}>
          <View style={styles.headerTitleBox}>
            <Text style={styles.headerLabel}>{data.weekLabel}</Text>
            <Text style={[styles.headerTag, { color: activeSlide.accentColor }]}>
              {activeSlide.tag}
            </Text>
          </View>

          <Pressable
            onPress={onClose}
            style={({ pressed }) => [
              styles.closeBtn,
              pressed && { opacity: 0.7 },
            ]}
            hitSlop={14}
          >
            <Ionicons name="close" size={24} color="#FFFFFF" />
          </Pressable>
        </View>

        {/* Tap gesture zones (Left = Prev, Right = Next) */}
        <Pressable
          style={styles.tapZoneLeft}
          onPress={handlePrev}
        />
        <Pressable
          style={styles.tapZoneRight}
          onPress={handleNext}
        />

        {/* Center Story Content Card */}
        <View style={styles.centerContainer} pointerEvents="box-none">
          {/* Badge */}
          {activeSlide.badge && (
            <View
              style={[
                styles.badgePill,
                { backgroundColor: activeSlide.accentColor + "22", borderColor: activeSlide.accentColor },
              ]}
            >
              <Text style={[styles.badgeText, { color: activeSlide.accentColor }]}>
                {activeSlide.badge}
              </Text>
            </View>
          )}

          {/* Big Emoji */}
          <Text style={styles.emojiText}>{activeSlide.emoji}</Text>

          {/* Headline */}
          <Text style={styles.headlineText}>{activeSlide.headline}</Text>

          {/* Big Metric Box */}
          <View
            style={[
              styles.metricCard,
              { borderColor: activeSlide.accentColor + "44" },
            ]}
          >
            <Text style={[styles.metricValue, { color: activeSlide.accentColor }]}>
              {activeSlide.metric}
            </Text>
            <Text style={styles.metricLabel}>{activeSlide.metricLabel}</Text>
          </View>

          {/* Highlight Description */}
          <Text style={styles.highlightText}>{activeSlide.highlight}</Text>
        </View>

        {/* Bottom Story Controls */}
        <View style={styles.bottomControls} pointerEvents="box-none">
          <Pressable
            onPress={handleNext}
            style={({ pressed }) => [
              styles.nextBtn,
              { backgroundColor: activeSlide.accentColor },
              pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] },
            ]}
          >
            <Text style={styles.nextBtnText}>
              {currentSlideIndex === data.slides.length - 1 ? "Finish Story ✓" : "Next Slide →"}
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};

const { width, height } = Dimensions.get("window");

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "#070B14",
    paddingTop: Platform.OS === "ios" ? 54 : 32,
    paddingBottom: Platform.OS === "ios" ? 44 : 24,
    paddingHorizontal: 20,
    justifyContent: "space-between",
  },
  progressBarRow: {
    flexDirection: "row",
    gap: 6,
    zIndex: 10,
  },
  barTrack: {
    flex: 1,
    height: 4,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    borderRadius: 2,
    overflow: "hidden",
  },
  barFill: {
    height: "100%",
    borderRadius: 2,
  },
  storyHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 14,
    zIndex: 10,
  },
  headerTitleBox: {
    gap: 2,
  },
  headerLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: "#94A3B8",
  },
  headerTag: {
    fontSize: 14,
    fontWeight: "900",
    letterSpacing: 0.8,
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  tapZoneLeft: {
    position: "absolute",
    top: 90,
    bottom: 100,
    left: 0,
    width: "35%",
    zIndex: 5,
  },
  tapZoneRight: {
    position: "absolute",
    top: 90,
    bottom: 100,
    right: 0,
    width: "65%",
    zIndex: 5,
  },
  centerContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    gap: 16,
    zIndex: 8,
  },
  badgePill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 0.6,
  },
  emojiText: {
    fontSize: 54,
  },
  headlineText: {
    fontSize: 24,
    fontWeight: "900",
    color: "#FFFFFF",
    textAlign: "center",
    lineHeight: 30,
  },
  metricCard: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 24,
    paddingVertical: 22,
    paddingHorizontal: 32,
    borderWidth: 1.5,
    alignItems: "center",
    width: "100%",
    gap: 6,
  },
  metricValue: {
    fontSize: 38,
    fontWeight: "900",
  },
  metricLabel: {
    fontSize: 13,
    color: "#94A3B8",
    fontWeight: "600",
    textAlign: "center",
  },
  highlightText: {
    fontSize: 14,
    color: "#CBD5E1",
    textAlign: "center",
    lineHeight: 20,
    maxWidth: "90%",
  },
  bottomControls: {
    zIndex: 10,
    paddingTop: 10,
  },
  nextBtn: {
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  nextBtnText: {
    fontSize: 14,
    fontWeight: "900",
    color: "#000000",
    letterSpacing: 0.4,
  },
});

