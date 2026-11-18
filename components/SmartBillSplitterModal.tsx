import React, { useEffect, useState } from "react";
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import * as Clipboard from "expo-clipboard";
import { Ionicons } from "@expo/vector-icons";
import { formatINR } from "@/lib/finance";
import {
  generateShareableSettlementText,
  splitBillEqually,
} from "../lib/billSplitter";

interface SmartBillSplitterModalProps {
  visible: boolean;
  onClose: () => void;
  initialAmount?: number;
  initialTitle?: string;
  onUpdateShare?: (updatedAmount: number) => void;
}

const createHostParticipant = () => [
  { id: "host", name: "You (Host)", isPaid: true },
];

export const SmartBillSplitterModal: React.FC<SmartBillSplitterModalProps> = ({
  visible,
  onClose,
  initialAmount = 0,
  initialTitle = "Split Expense",
  onUpdateShare,
}) => {
  const [title, setTitle] = useState(initialTitle);
  const [totalAmount, setTotalAmount] = useState(
    Number.isFinite(initialAmount) && initialAmount > 0 ? String(initialAmount) : ""
  );
  const [participants, setParticipants] = useState(createHostParticipant);
  const [newPersonName, setNewPersonName] = useState("");
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setTitle(initialTitle.trim() || "Split Expense");
    setTotalAmount(
      Number.isFinite(initialAmount) && initialAmount > 0 ? String(initialAmount) : ""
    );
    setParticipants(createHostParticipant());
    setNewPersonName("");
    setCopyFeedback(null);
  }, [visible, initialAmount, initialTitle]);

  const amountValue = Number.parseFloat(totalAmount);
  const parsedTotal = Number.isFinite(amountValue) && amountValue > 0 ? amountValue : 0;
  const summary = splitBillEqually(title, parsedTotal, participants);
  const canSplit = summary.totalAmount > 0 && participants.length > 1;

  const handleTogglePaid = (id: string) => {
    try {
      if (Platform.OS !== "web") {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch {}

    setParticipants((prev) =>
      prev.map((p) => (p.id === id ? { ...p, isPaid: !p.isPaid } : p))
    );
  };

  const handleAddPerson = () => {
    const name = newPersonName.trim();
    if (!name) {
      Alert.alert("Name required", "Enter a participant name first.");
      return;
    }
    if (participants.some((participant) => participant.name.toLocaleLowerCase() === name.toLocaleLowerCase())) {
      Alert.alert("Already added", "That participant is already in this split.");
      return;
    }
    try {
      if (Platform.OS !== "web") {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
    } catch {}

    setParticipants((prev) => [
      ...prev,
      {
        id: `p-${Date.now()}-${prev.length}`,
        name,
        isPaid: false,
      },
    ]);
    setNewPersonName("");
  };

  const handleRemovePerson = (id: string) => {
    if (id === "host") return;
    setParticipants((prev) => prev.filter((p) => p.id !== id));
  };

  const handleCopySettlement = async () => {
    if (!canSplit) return;
    try {
      const text = generateShareableSettlementText(
        title,
        summary.totalAmount,
        summary.participants
      );
      await Clipboard.setStringAsync(text);
      if (Platform.OS !== "web") {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      setCopyFeedback("Split breakdown copied.");
      setTimeout(() => setCopyFeedback(null), 2500);
    } catch {
      Alert.alert("Copy failed", "Could not copy the split breakdown.");
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.iconCircle}>
                <Ionicons name="people" size={20} color="#10B981" />
              </View>
              <View>
                <Text style={styles.title}>SMART BILL SPLITTER</Text>
                <Text style={styles.subtitle}>Divide this amount between people</Text>
              </View>
            </View>

            <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={12}>
              <Ionicons name="close" size={20} color="#94A3B8" />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            {/* Bill Name & Amount Inputs */}
            <View style={styles.inputSection}>
              <View style={styles.inputBox}>
                <Text style={styles.inputLabel}>BILL TITLE</Text>
                <TextInput
                  value={title}
                  onChangeText={setTitle}
                  placeholder="e.g. Goa Dinner"
                  placeholderTextColor="#64748B"
                  style={styles.textInput}
                  accessibilityLabel="Split title"
                />
              </View>

              <View style={styles.inputBox}>
                <Text style={styles.inputLabel}>TOTAL AMOUNT (₹)</Text>
                <TextInput
                  value={totalAmount}
                  onChangeText={setTotalAmount}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor="#64748B"
                  style={[styles.textInput, styles.amountInput]}
                  accessibilityLabel="Total amount to split"
                />
              </View>
            </View>

            {/* Settlement Status Banner */}
            <View style={styles.summaryBanner}>
              <View style={styles.summaryMetric}>
                <Text style={styles.summaryLabel}>EACH PAYS</Text>
                <Text style={styles.summaryAmount}>
                  ₹{(summary.participants[0]?.amount || 0).toLocaleString("en-IN")}
                </Text>
              </View>

              <View style={styles.summaryDivider} />

              <View style={styles.summaryMetric}>
                <Text style={styles.summaryLabel}>SETTLED</Text>
                <Text style={[styles.summaryAmount, { color: "#34D399" }]}>
                  ₹{summary.settledAmount.toLocaleString("en-IN")}
                </Text>
              </View>

              <View style={styles.summaryDivider} />

              <View style={styles.summaryMetric}>
                <Text style={styles.summaryLabel}>PENDING</Text>
                <Text style={[styles.summaryAmount, { color: "#F87171" }]}>
                  ₹{summary.remainingAmount.toLocaleString("en-IN")}
                </Text>
              </View>
            </View>

            {/* Feedback Toast */}
            {copyFeedback && (
              <View style={styles.feedbackToast}>
                <Ionicons name="checkmark-circle" size={14} color="#10B981" />
                <Text style={styles.feedbackText}>{copyFeedback}</Text>
              </View>
            )}

            {/* Participants List */}
            <View style={styles.participantsSection}>
              <Text style={styles.sectionHeader}>
                PARTICIPANTS ({summary.participants.length}) • TAP TO TOGGLE PAID
              </Text>

              {summary.participants.map((p) => (
                <View key={p.id} style={styles.participantRow}>
                  <Pressable
                    onPress={() => handleTogglePaid(p.id)}
                    style={styles.participantLeft}
                    accessibilityRole="checkbox"
                    accessibilityLabel={`${p.name}, ${p.isPaid ? "paid" : "not paid"}`}
                    accessibilityState={{ checked: p.isPaid }}
                  >
                    <View
                      style={[
                        styles.checkCircle,
                        p.isPaid && styles.checkCircleActive,
                      ]}
                    >
                      {p.isPaid && <Ionicons name="checkmark" size={13} color="#000000" />}
                    </View>

                    <View>
                      <Text style={[styles.participantName, p.isPaid && styles.participantPaidText]}>
                        {p.name}
                      </Text>
                      <Text style={styles.participantShare}>
                        ₹{p.amount.toLocaleString("en-IN")} • {p.percentage}% share
                      </Text>
                    </View>
                  </Pressable>

                  <View style={styles.participantRight}>
                    {p.id !== "host" && (
                      <Pressable
                        onPress={() => handleRemovePerson(p.id)}
                        style={styles.removeBtn}
                        hitSlop={8}
                        accessibilityRole="button"
                        accessibilityLabel={`Remove ${p.name}`}
                      >
                        <Ionicons name="trash-outline" size={14} color="#64748B" />
                      </Pressable>
                    )}
                  </View>
                </View>
              ))}

              {/* Add New Person Input */}
              <View style={styles.addPersonRow}>
                <TextInput
                  value={newPersonName}
                  onChangeText={setNewPersonName}
                  placeholder="Add participant name"
                  placeholderTextColor="#64748B"
                  style={styles.addPersonInput}
                  accessibilityLabel="Participant name"
                />
                <Pressable
                  onPress={handleAddPerson}
                  style={styles.addPersonBtn}
                  accessibilityRole="button"
                  accessibilityLabel="Add participant"
                >
                  <Text style={styles.addPersonBtnText}>Add</Text>
                </Pressable>
              </View>
            </View>

            {/* Action Share Buttons */}
            <View style={styles.actionsBox}>
              {onUpdateShare && (
                <Pressable
                  onPress={() => {
                    if (!canSplit) return;
                    const myShare = summary.participants[0]?.amount || 0;
                    onUpdateShare(myShare);
                    onClose();
                  }}
                  disabled={!canSplit}
                  style={({ pressed }) => [
                    styles.applyShareBtn,
                    !canSplit && styles.disabledAction,
                    pressed && { opacity: 0.85 },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={`Update transaction to my share, ${formatINR(summary.participants[0]?.amount || 0)}`}
                >
                  <Ionicons name="wallet-outline" size={16} color="#000000" />
                  <Text style={styles.applyShareBtnText}>
                    Update Transaction to My Share (₹{(summary.participants[0]?.amount || 0).toLocaleString("en-IN")})
                  </Text>
                </Pressable>
              )}

              <Pressable
                onPress={handleCopySettlement}
                disabled={!canSplit}
                style={({ pressed }) => [
                  styles.shareBtn,
                  !canSplit && styles.disabledAction,
                  pressed && { opacity: 0.85 },
                ]}
                accessibilityRole="button"
                accessibilityLabel="Copy split breakdown"
              >
                <Ionicons name="copy-outline" size={18} color="#052E16" />
                <Text style={styles.shareBtnText}>Copy split breakdown</Text>
              </Pressable>
              {!canSplit && (
                <Text style={styles.splitHint}>
                  Enter an amount and add at least one participant to continue.
                </Text>
              )}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.78)",
    justifyContent: "flex-end",
  },
  modalContainer: {
    backgroundColor: "#0A0E17",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: "90%",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === "ios" ? 40 : 24,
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
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "rgba(16, 185, 129, 0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 16,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: 0.6,
  },
  subtitle: {
    fontSize: 12,
    color: "#94A3B8",
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  scrollContent: {
    paddingBottom: 24,
    gap: 14,
  },
  inputSection: {
    flexDirection: "row",
    gap: 10,
  },
  inputBox: {
    flex: 1,
    backgroundColor: "#111827",
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: "800",
    color: "#64748B",
    marginBottom: 4,
  },
  textInput: {
    fontSize: 14,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  amountInput: {
    fontSize: 16,
    color: "#34D399",
    fontWeight: "900",
  },
  summaryBanner: {
    flexDirection: "row",
    backgroundColor: "#0D131F",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.06)",
    alignItems: "center",
  },
  summaryMetric: {
    flex: 1,
    alignItems: "center",
  },
  summaryDivider: {
    width: 1,
    height: 36,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
  },
  summaryLabel: {
    fontSize: 9,
    fontWeight: "800",
    color: "#94A3B8",
  },
  summaryAmount: {
    fontSize: 16,
    fontWeight: "900",
    color: "#F8FAFC",
    marginTop: 2,
  },
  feedbackToast: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.3)",
  },
  feedbackText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#34D399",
  },
  participantsSection: {
    backgroundColor: "#111827",
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    gap: 10,
  },
  sectionHeader: {
    fontSize: 10,
    fontWeight: "800",
    color: "#64748B",
    letterSpacing: 0.6,
  },
  participantRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.05)",
  },
  participantLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: "#64748B",
    alignItems: "center",
    justifyContent: "center",
  },
  checkCircleActive: {
    backgroundColor: "#10B981",
    borderColor: "#10B981",
  },
  participantName: {
    fontSize: 13,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  participantPaidText: {
    textDecorationLine: "line-through",
    color: "#94A3B8",
  },
  participantShare: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 1,
  },
  participantRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  removeBtn: {
    padding: 4,
  },
  addPersonRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 4,
  },
  addPersonInput: {
    flex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 12,
    color: "#FFFFFF",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  addPersonBtn: {
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  addPersonBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  actionsBox: {
    marginTop: 6,
  },
  applyShareBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#10B981",
    paddingVertical: 14,
    borderRadius: 16,
    marginBottom: 10,
  },
  disabledAction: {
    opacity: 0.45,
  },
  applyShareBtnText: {
    fontSize: 13,
    fontWeight: "900",
    color: "#000000",
  },
  shareBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#10B981",
    paddingVertical: 14,
    borderRadius: 16,
  },
  shareBtnText: {
    fontSize: 14,
    fontWeight: "900",
    color: "#000000",
  },
  splitHint: {
    marginTop: 10,
    fontSize: 12,
    lineHeight: 17,
    color: "#94A3B8",
    textAlign: "center",
  },
});
