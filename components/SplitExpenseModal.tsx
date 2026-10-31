import React, { useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { formatINR } from "@/lib/finance";
import { Transaction } from "@/lib/types";

export interface SplitExpenseModalProps {
  visible: boolean;
  transaction: Transaction | null;
  onClose: () => void;
  onUpdateShare?: (updatedAmount: number) => void;
}

export function SplitExpenseModal({
  visible,
  transaction,
  onClose,
  onUpdateShare,
}: SplitExpenseModalProps) {
  const [splitCount, setSplitCount] = useState<number>(2);
  const [copied, setCopied] = useState<boolean>(false);

  if (!transaction) return null;

  const totalAmount = transaction.amount;
  const perPersonShare = Math.round((totalAmount / splitCount) * 100) / 100;

  const handleCopyMessage = async () => {
    const text = `Hey! Here's the split for ${transaction.merchant || transaction.category || "our expense"} (Total: ${formatINR(totalAmount)}):\nYour share is ${formatINR(perPersonShare)}. Please send it via UPI! 💸`;
    await Clipboard.setStringAsync(text);
    setCopied(true);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setTimeout(() => setCopied(false), 3000);
  };

  const handleApplyShare = () => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    if (onUpdateShare) {
      onUpdateShare(perPersonShare);
    }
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
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={s.sheet}>
          {/* Header */}
          <View style={s.header}>
            <View style={s.iconCircle}>
              <Ionicons name="people-outline" size={24} color="#38BDF8" />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={s.title}>Split Expense</Text>
              <Text style={s.subTitle}>
                {transaction.merchant || transaction.category} • Total {formatINR(totalAmount)}
              </Text>
            </View>
            <Pressable onPress={onClose} style={s.closeBtn}>
              <Ionicons name="close" size={20} color="#94A3B8" />
            </Pressable>
          </View>

          {/* Number of People Selector */}
          <Text style={s.sectionLabel}>Split with how many people?</Text>
          <View style={s.countRow}>
            {[2, 3, 4, 5, 6].map((num) => {
              const isSelected = splitCount === num;
              return (
                <Pressable
                  key={num}
                  style={[s.countPill, isSelected && s.countPillSelected]}
                  onPress={() => {
                    void Haptics.selectionAsync();
                    setSplitCount(num);
                  }}
                >
                  <Text style={[s.countPillText, isSelected && s.countPillTextSelected]}>
                    {num} people
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Share Breakdown Card */}
          <View style={s.breakdownCard}>
            <View style={s.shareRow}>
              <Text style={s.shareLabel}>Each Person Pays</Text>
              <Text style={s.shareValue}>{formatINR(perPersonShare)}</Text>
            </View>
            <View style={s.divider} />
            <View style={s.shareRow}>
              <Text style={s.shareSubLabel}>Your New Ledger Expense</Text>
              <Text style={s.shareSubValue}>{formatINR(perPersonShare)}</Text>
            </View>
          </View>

          {/* Action Buttons */}
          <View style={s.actionsCol}>
            <Pressable style={s.copyBtn} onPress={handleCopyMessage}>
              <Ionicons
                name={copied ? "checkmark-circle" : "logo-whatsapp"}
                size={18}
                color={copied ? "#10B981" : "#22C55E"}
              />
              <Text style={[s.copyBtnText, copied && { color: "#10B981" }]}>
                {copied ? "Split Message Copied!" : "Copy WhatsApp Split Message"}
              </Text>
            </Pressable>

            {onUpdateShare && (
              <Pressable style={s.applyBtn} onPress={handleApplyShare}>
                <Ionicons name="checkmark-done-outline" size={18} color="#052E16" />
                <Text style={s.applyBtnText}>
                  Update My Expense to {formatINR(perPersonShare)}
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.75)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  sheet: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: "#0F172A",
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.25)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.4,
    shadowRadius: 18,
    elevation: 8,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 18,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "rgba(56, 189, 248, 0.12)",
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    fontSize: 18,
    fontWeight: "900",
    color: "#FFFFFF",
  },
  subTitle: {
    fontSize: 12,
    color: "#94A3B8",
    fontWeight: "600",
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
  },
  sectionLabel: {
    fontSize: 11.5,
    fontWeight: "800",
    color: "#94A3B8",
    marginBottom: 10,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  countRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 16,
  },
  countPill: {
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  countPillSelected: {
    backgroundColor: "#0284C7",
    borderColor: "#38BDF8",
  },
  countPillText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#94A3B8",
  },
  countPillTextSelected: {
    color: "#FFFFFF",
    fontWeight: "900",
  },
  breakdownCard: {
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.06)",
    marginBottom: 18,
  },
  shareRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  shareLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: "#94A3B8",
  },
  shareValue: {
    fontSize: 22,
    fontWeight: "900",
    color: "#38BDF8",
  },
  divider: {
    height: 1,
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    marginVertical: 10,
  },
  shareSubLabel: {
    fontSize: 11.5,
    color: "#64748B",
    fontWeight: "600",
  },
  shareSubValue: {
    fontSize: 13,
    color: "#34D399",
    fontWeight: "800",
  },
  actionsCol: {
    gap: 10,
  },
  copyBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "rgba(34, 197, 94, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(34, 197, 94, 0.3)",
    paddingVertical: 12,
    borderRadius: 14,
  },
  copyBtnText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#22C55E",
  },
  applyBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#10B981",
    paddingVertical: 12,
    borderRadius: 14,
  },
  applyBtnText: {
    fontSize: 13,
    fontWeight: "900",
    color: "#052E16",
  },
});
