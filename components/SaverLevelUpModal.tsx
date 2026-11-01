import React, { useEffect, useRef } from "react";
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
import { Ionicons } from "@expo/vector-icons";
import { useSaverXp } from "../lib/xpLevelSystem";

interface SaverLevelUpModalProps {
  visible: boolean;
  onClose: () => void;
}

export const SaverLevelUpModal: React.FC<SaverLevelUpModalProps> = ({
  visible,
  onClose,
}) => {
  const { profile, currentRank, nextRank, progressRatio } = useSaverXp();

  const slideAnim = useRef(new Animated.Value(350)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.spring(slideAnim, {
        toValue: 0,
        damping: 24,
        stiffness: 220,
        useNativeDriver: true,
      }).start();

      progressAnim.setValue(0);
      Animated.timing(progressAnim, {
        toValue: progressRatio,
        duration: 900,
        useNativeDriver: false,
      }).start();
    } else {
      slideAnim.setValue(350);
    }
  }, [visible, progressRatio, slideAnim, progressAnim]);

  const progressPercentWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0%", "100%"],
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
          accessibilityLabel="Close XP Level Modal"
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
              <View style={[styles.headerIconBadge, { backgroundColor: currentRank.color + "20" }]}>
                <Ionicons name="trophy" size={20} color={currentRank.color} />
              </View>
              <View>
                <Text style={styles.title}>Saver Level & XP Vault</Text>
                <Text style={styles.subtitle}>Financial Discipline Progression</Text>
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

          {/* Current Rank Showcase Card */}
          <View style={[styles.rankCard, { borderColor: currentRank.color + "50" }]}>
            <View style={styles.rankCardTop}>
              <View style={[styles.rankBadgeIcon, { backgroundColor: currentRank.color }]}>
                <Ionicons name={currentRank.badgeIcon as any} size={28} color="#000000" />
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.levelRow}>
                  <Text style={[styles.levelTag, { color: currentRank.color }]}>
                    LEVEL {currentRank.level}
                  </Text>
                  <Text style={styles.totalXpTag}>{profile.totalXp} Total XP</Text>
                </View>
                <Text style={styles.rankTitle}>{currentRank.name}</Text>
              </View>
            </View>

            {/* Progress to Next Level */}
            <View style={styles.progressSection}>
              <View style={styles.progressLabels}>
                <Text style={styles.progressLabelLeft}>Progress to {nextRank?.name || "Max Rank"}</Text>
                <Text style={styles.progressLabelRight}>
                  {nextRank ? `${profile.totalXp} / ${nextRank.minXp} XP` : "MAX RANK ACHIEVED"}
                </Text>
              </View>
              <View style={styles.progressTrack}>
                <Animated.View
                  style={[
                    styles.progressBar,
                    {
                      width: progressPercentWidth,
                      backgroundColor: currentRank.color,
                    },
                  ]}
                />
              </View>
            </View>
          </View>

          <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
            {/* Active Tier Perks */}
            <Text style={styles.sectionHeader}>ACTIVE LEVEL PERKS</Text>
            <View style={styles.perksContainer}>
              {currentRank.perks.map((perk, i) => (
                <View key={i} style={styles.perkItem}>
                  <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                  <Text style={styles.perkText}>{perk}</Text>
                </View>
              ))}
            </View>

            {/* Next Tier Perks Preview */}
            {nextRank && (
              <>
                <Text style={[styles.sectionHeader, { marginTop: 14 }]}>
                  UNLOCKED AT LEVEL {nextRank.level} ({nextRank.name})
                </Text>
                <View style={styles.nextPerksContainer}>
                  {nextRank.perks.map((perk, i) => (
                    <View key={i} style={styles.perkItem}>
                      <Ionicons name="lock-closed-outline" size={15} color="#64748B" />
                      <Text style={[styles.perkText, { color: "#94A3B8" }]}>{perk}</Text>
                    </View>
                  ))}
                </View>
              </>
            )}

            {/* Recent XP Activity Ledger */}
            <Text style={[styles.sectionHeader, { marginTop: 14 }]}>RECENT DISCIPLINE ACTIONS</Text>
            <View style={styles.ledgerContainer}>
              {profile.history.map((h) => (
                <View key={h.id} style={styles.ledgerRow}>
                  <View style={styles.ledgerLeft}>
                    <Ionicons name="flash-outline" size={14} color="#38BDF8" />
                    <Text style={styles.ledgerAction}>{h.action}</Text>
                  </View>
                  <Text style={styles.ledgerXp}>+{h.xp} XP</Text>
                </View>
              ))}
            </View>
          </ScrollView>

          {/* Action Button */}
          <Pressable
            style={[styles.doneBtn, { backgroundColor: currentRank.color }]}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Done"
          >
            <Text style={styles.doneBtnText}>Continue Building Wealth</Text>
          </Pressable>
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
  rankCard: {
    backgroundColor: "#111625",
    borderRadius: 20,
    borderWidth: 2,
    padding: 16,
    marginBottom: 16,
  },
  rankCardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 14,
  },
  rankBadgeIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  levelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  levelTag: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
  },
  totalXpTag: {
    fontSize: 11,
    fontWeight: "700",
    color: "#94A3B8",
  },
  rankTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#F8FAFC",
    marginTop: 2,
  },
  progressSection: {},
  progressLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  progressLabelLeft: {
    fontSize: 11,
    color: "#94A3B8",
  },
  progressLabelRight: {
    fontSize: 11,
    fontWeight: "700",
    color: "#F8FAFC",
  },
  progressTrack: {
    height: 7,
    borderRadius: 4,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    overflow: "hidden",
  },
  progressBar: {
    height: "100%",
  },
  scrollContent: {
    maxHeight: 280,
  },
  sectionHeader: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.8,
    color: "#64748B",
    marginBottom: 8,
  },
  perksContainer: {
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderRadius: 14,
    padding: 12,
    gap: 8,
  },
  nextPerksContainer: {
    backgroundColor: "rgba(255, 255, 255, 0.02)",
    borderRadius: 14,
    padding: 12,
    gap: 8,
  },
  perkItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  perkText: {
    fontSize: 12,
    color: "#F8FAFC",
    fontWeight: "600",
  },
  ledgerContainer: {
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderRadius: 14,
    padding: 12,
    gap: 10,
  },
  ledgerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  ledgerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  ledgerAction: {
    fontSize: 12,
    color: "#F8FAFC",
  },
  ledgerXp: {
    fontSize: 12,
    fontWeight: "800",
    color: "#38BDF8",
  },
  doneBtn: {
    width: "100%",
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 14,
  },
  doneBtnText: {
    fontSize: 14,
    fontWeight: "800",
    color: "#000000",
  },
});

