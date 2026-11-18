import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { MysteryCard, useScratchCards } from "../lib/scratchCards";

interface MysteryScratchCardModalProps {
  visible: boolean;
  onClose: () => void;
}

export const MysteryScratchCardModal: React.FC<MysteryScratchCardModalProps> = ({
  visible,
  onClose,
}) => {
  const { cards, revealCard } = useScratchCards();
  const [activeCardIndex, setActiveCardIndex] = useState(0);
  const [scratchedProgress, setScratchedProgress] = useState(0);
  const [scratchError, setScratchError] = useState<string | null>(null);

  const foilOpacity = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(350)).current;
  const scratchedGrid = useRef(new Set<number>()).current;
  const completionRef = useRef(false);

  const currentCard: MysteryCard | undefined = cards[activeCardIndex] || cards[0];

  useEffect(() => {
    if (visible) {
      scratchedGrid.clear();
      setScratchedProgress(currentCard?.isScratched ? 100 : 0);
      foilOpacity.setValue(currentCard?.isScratched ? 0 : 1);
      setScratchError(null);
      completionRef.current = false;

      Animated.spring(slideAnim, {
        toValue: 0,
        damping: 24,
        stiffness: 220,
        useNativeDriver: true,
      }).start();
    } else {
      slideAnim.setValue(350);
    }
  }, [visible, activeCardIndex, currentCard?.isScratched, slideAnim, foilOpacity, scratchedGrid]);

  const handleScratchMove = (x: number, y: number) => {
    if (!currentCard || currentCard.isScratched) return;

    // Discretize into a 6x6 grid (36 cells)
    const cellX = Math.floor(Math.max(0, Math.min(x, 260)) / 43);
    const cellY = Math.floor(Math.max(0, Math.min(y, 160)) / 27);
    const cellIndex = cellY * 6 + cellX;

    if (!scratchedGrid.has(cellIndex)) {
      scratchedGrid.add(cellIndex);
      const ratio = Math.min(100, Math.round((scratchedGrid.size / 24) * 100));
      setScratchedProgress(ratio);

      // Fade foil
      foilOpacity.setValue(Math.max(0, 1 - ratio / 70));

      if (scratchedGrid.size % 4 === 0) {
        try {
          if (Platform.OS !== "web") {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }
        } catch {}
      }

      if (ratio >= 60 && !currentCard.isScratched) {
        completeScratch();
      }
    }
  };

  const completeScratch = () => {
    if (!currentCard || currentCard.isScratched || completionRef.current) return;
    completionRef.current = true;
    Animated.timing(foilOpacity, {
      toValue: 0,
      duration: 350,
      useNativeDriver: true,
    }).start(async ({ finished }) => {
      if (!finished) {
        completionRef.current = false;
        return;
      }
      try {
        if (Platform.OS !== "web") {
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
      } catch {}
      try {
        const saved = await revealCard(currentCard.id);
        if (!saved) throw new Error("Tip could not be saved.");
        setScratchedProgress(100);
      } catch {
        setScratchError("This tip could not be saved on this device. Try again.");
        completionRef.current = false;
        foilOpacity.setValue(1);
      }
    });
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderMove: (evt) => {
        const { locationX, locationY } = evt.nativeEvent;
        handleScratchMove(locationX, locationY);
      },
      onPanResponderRelease: () => {},
    })
  ).current;

  if (!currentCard) return null;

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
          accessibilityLabel="Close Scratch Cards"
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
              <View style={styles.headerIconBadge}>
                <Ionicons name="sparkles" size={20} color="#F59E0B" />
              </View>
              <View>
                <Text style={styles.title}>Money Tips</Text>
                <Text style={styles.subtitle}>
                  Tip {activeCardIndex + 1} of {cards.length} • Scratch to Reveal
                </Text>
              </View>
            </View>
            <Pressable
              onPress={onClose}
              style={styles.closeBtn}
              accessibilityRole="button"
              accessibilityLabel="Close"
            >
              <Ionicons name="close" size={22} color="#94A3B8" />
            </Pressable>
          </View>

          {/* Navigation Controls */}
          <View style={styles.navRow}>
            <Pressable
              style={[styles.navBtn, activeCardIndex === 0 && styles.navBtnDisabled]}
              onPress={() => activeCardIndex > 0 && setActiveCardIndex(activeCardIndex - 1)}
              disabled={activeCardIndex === 0}
              accessibilityRole="button"
              accessibilityLabel="Previous Card"
            >
              <Ionicons name="chevron-back" size={16} color={activeCardIndex === 0 ? "#475569" : "#F8FAFC"} />
              <Text style={[styles.navBtnText, activeCardIndex === 0 && { color: "#475569" }]}>Prev</Text>
            </Pressable>

            <View style={styles.dotsRow}>
              {cards.map((c, i) => (
                <View
                  key={c.id}
                  style={[
                    styles.dot,
                    i === activeCardIndex && styles.dotActive,
                    c.isScratched && styles.dotScratched,
                  ]}
                />
              ))}
            </View>

            <Pressable
              style={[styles.navBtn, activeCardIndex === cards.length - 1 && styles.navBtnDisabled]}
              onPress={() => activeCardIndex < cards.length - 1 && setActiveCardIndex(activeCardIndex + 1)}
              disabled={activeCardIndex === cards.length - 1}
              accessibilityRole="button"
              accessibilityLabel="Next Card"
            >
              <Text style={[styles.navBtnText, activeCardIndex === cards.length - 1 && { color: "#475569" }]}>Next</Text>
              <Ionicons name="chevron-forward" size={16} color={activeCardIndex === cards.length - 1 ? "#475569" : "#F8FAFC"} />
            </Pressable>
          </View>

          {/* Interactive Scratch Card Area */}
          <View style={styles.cardWrapper}>
            {/* UNDERLYING CARD CONTENT (Revealed by Scratching) */}
            <View style={[styles.cardBase, { borderColor: currentCard.accentColor + "40" }]}>
              <View style={[styles.cardHeaderRow, { backgroundColor: currentCard.accentColor + "15" }]}>
                <Ionicons name={currentCard.icon as any} size={20} color={currentCard.accentColor} />
                <Text style={[styles.cardCategoryText, { color: currentCard.accentColor }]}>
                  {currentCard.category.toUpperCase().replace("_", " ")}
                </Text>
                <View style={[styles.rewardTag, { backgroundColor: currentCard.accentColor }]}>
                  <Text style={styles.rewardTagText}>{currentCard.rewardValue}</Text>
                </View>
              </View>

              <View style={styles.cardContent}>
                <Text style={styles.cardTitle}>{currentCard.title}</Text>
                <Text style={styles.cardDesc}>{currentCard.description}</Text>
              </View>

              <View style={styles.cardFooter}>
                <Ionicons name="checkmark-circle" size={14} color="#10B981" />
                <Text style={styles.cardFooterText}>General information · consider your own circumstances</Text>
              </View>
            </View>

            {/* HOLOGRAPHIC METALLIC SCRATCH FOIL OVERLAY */}
            <Animated.View
              style={[
                styles.foilOverlay,
                { opacity: foilOpacity },
              ]}
              pointerEvents={currentCard.isScratched ? "none" : "auto"}
              {...panResponder.panHandlers}
            >
              <View style={styles.foilPattern}>
                <Ionicons name="sparkles" size={28} color="#FEF08A" />
                <Text style={styles.foilPrompt}>Scratch to Reveal</Text>
                <Text style={styles.foilHint}>Swipe your finger across</Text>
                <View style={styles.progressBar}>
                  <View style={[styles.progressFill, { width: `${scratchedProgress}%` }]} />
                </View>
                <Text style={styles.progressPercent}>{scratchedProgress}% revealed</Text>
              </View>
            </Animated.View>
          </View>

          {scratchError && <Text style={styles.scratchError}>{scratchError}</Text>}

          {/* Action Button: reveal the tip */}
          {!currentCard.isScratched ? (
            <Pressable
              style={styles.revealAllBtn}
              onPress={completeScratch}
              accessibilityRole="button"
              accessibilityLabel="Reveal money tip"
            >
              <Ionicons name="color-wand-outline" size={16} color="#38BDF8" />
              <Text style={styles.revealAllBtnText}>Reveal tip</Text>
            </Pressable>
          ) : (
            <View style={styles.revealedBanner}>
              <Ionicons name="checkmark-circle" size={18} color="#10B981" />
              <Text style={styles.revealedBannerText}>Tip revealed and marked as read on this device</Text>
            </View>
          )}
        </Animated.View>

      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0, 0, 0, 0.78)",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  container: {
    backgroundColor: "#0B0F19",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: Platform.OS === "ios" ? 36 : 24,
    alignItems: "center",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
    marginBottom: 14,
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
    backgroundColor: "rgba(245, 158, 11, 0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
    color: "#F8FAFC",
  },
  subtitle: {
    fontSize: 12,
    color: "#94A3B8",
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
  },
  navRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
    marginBottom: 16,
  },
  navBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
  },
  navBtnDisabled: {
    opacity: 0.4,
  },
  navBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#F8FAFC",
  },
  dotsRow: {
    flexDirection: "row",
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
  },
  dotActive: {
    backgroundColor: "#F59E0B",
    width: 14,
  },
  dotScratched: {
    backgroundColor: "#10B981",
  },
  cardWrapper: {
    width: 290,
    height: 190,
    position: "relative",
    borderRadius: 20,
    overflow: "hidden",
    marginVertical: 10,
  },
  cardBase: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#111625",
    borderRadius: 20,
    borderWidth: 2,
    justifyContent: "space-between",
  },
  cardHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  cardCategoryText: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  rewardTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  rewardTagText: {
    fontSize: 10,
    fontWeight: "900",
    color: "#000000",
  },
  cardContent: {
    paddingHorizontal: 14,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#F8FAFC",
    marginBottom: 6,
  },
  cardDesc: {
    fontSize: 12,
    color: "#94A3B8",
    lineHeight: 17,
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.06)",
  },
  cardFooterText: {
    fontSize: 10,
    color: "#64748B",
    fontWeight: "600",
  },
  foilOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#1E293B",
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#FBBF24",
  },
  foilPattern: {
    alignItems: "center",
    padding: 16,
  },
  foilPrompt: {
    fontSize: 16,
    fontWeight: "800",
    color: "#FEF08A",
    marginTop: 6,
    letterSpacing: 0.5,
  },
  foilHint: {
    fontSize: 11,
    color: "#94A3B8",
    marginTop: 2,
  },
  progressBar: {
    width: 140,
    height: 5,
    borderRadius: 3,
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    marginTop: 12,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#FBBF24",
  },
  progressPercent: {
    fontSize: 10,
    color: "#94A3B8",
    marginTop: 4,
    fontWeight: "600",
  },
  revealAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: "rgba(56, 189, 248, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.3)",
    marginTop: 12,
  },
  revealAllBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#38BDF8",
  },
  scratchError: {
    color: "#FCA5A5",
    fontSize: 12,
    lineHeight: 17,
    marginTop: 10,
    textAlign: "center",
  },
  revealedBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: "rgba(16, 185, 129, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.3)",
    marginTop: 12,
  },
  revealedBannerText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#10B981",
  },
});
