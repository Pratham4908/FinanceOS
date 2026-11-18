import React, { useState } from "react";
import {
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
import { TrophyBadge, useTrophyBadges } from "../lib/badges";

interface BadgeShowcaseShelfProps {
  compact?: boolean;
}

export const BadgeShowcaseShelf: React.FC<BadgeShowcaseShelfProps> = ({ compact = false }) => {
  const { badges, unlockedCount, totalCount } = useTrophyBadges();
  const [inspectedBadge, setInspectedBadge] = useState<TrophyBadge | null>(null);

  const handleInspect = (badge: TrophyBadge) => {
    try {
      if (Platform.OS !== "web") {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
    } catch {}
    setInspectedBadge(badge);
  };

  return (
    <View style={styles.container}>
      {/* Shelf Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.headerIconBadge}>
            <Ionicons name="trophy-outline" size={18} color="#F59E0B" />
          </View>
          <View>
            <Text style={styles.title}>COLLECTIBLE BADGE SHELF</Text>
            <Text style={styles.subtitle}>Milestone ideas · criteria are not tracked yet</Text>
          </View>
        </View>

        <View style={styles.counterPill}>
          <Text style={styles.counterText}>
            {unlockedCount}/{totalCount} Unlocked
          </Text>
        </View>
      </View>

      {/* Horizontal Trophy Shelf */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.shelfScrollContent}
      >
        {badges.map((b) => (
          <Pressable
            key={b.id}
            style={[
              styles.badgeItem,
              b.isUnlocked && [
                styles.badgeItemUnlocked,
                { borderColor: b.borderColor, shadowColor: b.color },
              ],
            ]}
            onPress={() => handleInspect(b)}
            accessibilityRole="button"
            accessibilityLabel={`${b.title}. ${b.isUnlocked ? "Unlocked" : "Locked"}. Tap to inspect.`}
          >
            {/* Metallic Emblem Circle */}
            <View
              style={[
                styles.emblemCircle,
                b.isUnlocked
                  ? { backgroundColor: b.color + "20", borderColor: b.borderColor }
                  : styles.emblemCircleLocked,
              ]}
            >
              <Ionicons
                name={b.isUnlocked ? (b.icon as any) : "lock-closed"}
                size={22}
                color={b.isUnlocked ? b.color : "#64748B"}
              />
            </View>

            <Text style={[styles.badgeTitle, !b.isUnlocked && { color: "#64748B" }]} numberOfLines={1}>
              {b.title}
            </Text>

            <View
              style={[
                styles.tierPill,
                b.isUnlocked
                  ? { backgroundColor: b.color + "25" }
                  : { backgroundColor: "rgba(255, 255, 255, 0.05)" },
              ]}
            >
              <Text
                style={[
                  styles.tierText,
                  b.isUnlocked ? { color: b.color } : { color: "#64748B" },
                ]}
              >
                {b.tier.toUpperCase()}
              </Text>
            </View>
          </Pressable>
        ))}
      </ScrollView>

      {/* Shelf Bottom Rim */}
      <View style={styles.shelfRim} />

      {/* Inspection Modal */}
      {inspectedBadge && (
        <Modal
          visible={!!inspectedBadge}
          animationType="fade"
          transparent
          onRequestClose={() => setInspectedBadge(null)}
        >
          <View style={styles.modalOverlay}>
            <Pressable
              style={styles.modalBackdrop}
              onPress={() => setInspectedBadge(null)}
              accessibilityRole="button"
              accessibilityLabel="Close inspection"
            />

            <View style={[styles.modalCard, { borderColor: inspectedBadge.borderColor }]}>
              {/* Badge Emblem Showcase */}
              <View
                style={[
                  styles.modalEmblemLarge,
                  {
                    backgroundColor: inspectedBadge.color + "25",
                    borderColor: inspectedBadge.borderColor,
                    shadowColor: inspectedBadge.color,
                  },
                ]}
              >
                <Ionicons
                  name={inspectedBadge.isUnlocked ? (inspectedBadge.icon as any) : "lock-closed"}
                  size={46}
                  color={inspectedBadge.isUnlocked ? inspectedBadge.color : "#64748B"}
                />
              </View>

              <View
                style={[
                  styles.modalTierPill,
                  { backgroundColor: inspectedBadge.color + "25" },
                ]}
              >
                <Text style={[styles.modalTierText, { color: inspectedBadge.color }]}>
                  {inspectedBadge.tier.toUpperCase()} TIER
                </Text>
              </View>

              <Text style={styles.modalBadgeTitle}>{inspectedBadge.title}</Text>
              <Text style={styles.modalBadgeSubtitle}>{inspectedBadge.subtitle}</Text>

              <View style={styles.modalDivider} />

              <Text style={styles.modalCriteriaLabel}>HOW TO EARN</Text>
              <Text style={styles.modalCriteriaText}>{inspectedBadge.criteria}</Text>

              {inspectedBadge.isUnlocked && (
                <View style={styles.unlockedDateRow}>
                  <Ionicons name="checkmark-circle" size={14} color="#10B981" />
                  <Text style={styles.unlockedDateText}>
                    Unlocked on {inspectedBadge.unlockedDate}
                  </Text>
                </View>
              )}

              <Pressable
                style={[
                  styles.modalCloseBtn,
                  { backgroundColor: inspectedBadge.color },
                ]}
                onPress={() => setInspectedBadge(null)}
                accessibilityRole="button"
                accessibilityLabel="Close"
              >
                <Text style={styles.modalCloseBtnText}>Done</Text>
              </Pressable>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#111625",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    padding: 16,
    marginVertical: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  headerIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(245, 158, 11, 0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 12,
    fontWeight: "800",
    color: "#F8FAFC",
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 11,
    color: "#94A3B8",
    marginTop: 1,
  },
  counterPill: {
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  counterText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#F59E0B",
  },
  shelfScrollContent: {
    paddingVertical: 6,
    gap: 12,
  },
  badgeItem: {
    width: 96,
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.08)",
    padding: 10,
  },
  badgeItemUnlocked: {
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    elevation: 4,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  emblemCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  emblemCircleLocked: {
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderColor: "rgba(255, 255, 255, 0.1)",
  },
  badgeTitle: {
    fontSize: 11,
    fontWeight: "700",
    color: "#F8FAFC",
    textAlign: "center",
    marginBottom: 6,
  },
  tierPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  tierText: {
    fontSize: 9,
    fontWeight: "800",
  },
  shelfRim: {
    height: 4,
    borderRadius: 2,
    backgroundColor: "#FBBF24",
    marginTop: 14,
    opacity: 0.5,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.78)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  modalCard: {
    width: "100%",
    maxWidth: 320,
    backgroundColor: "#0B0F19",
    borderRadius: 24,
    borderWidth: 2,
    padding: 22,
    alignItems: "center",
  },
  modalEmblemLarge: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 3,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
    elevation: 8,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
  },
  modalTierPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    marginBottom: 8,
  },
  modalTierText: {
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.8,
  },
  modalBadgeTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#F8FAFC",
    textAlign: "center",
  },
  modalBadgeSubtitle: {
    fontSize: 12,
    color: "#94A3B8",
    textAlign: "center",
    marginTop: 2,
  },
  modalDivider: {
    width: "100%",
    height: 1,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    marginVertical: 14,
  },
  modalCriteriaLabel: {
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1,
    color: "#64748B",
    marginBottom: 4,
  },
  modalCriteriaText: {
    fontSize: 12,
    color: "#F8FAFC",
    textAlign: "center",
    lineHeight: 18,
  },
  unlockedDateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: "rgba(16, 185, 129, 0.12)",
  },
  unlockedDateText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#10B981",
  },
  modalCloseBtn: {
    width: "100%",
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 16,
  },
  modalCloseBtnText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#000000",
  },
});

