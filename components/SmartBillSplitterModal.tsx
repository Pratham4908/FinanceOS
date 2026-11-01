import React, { useState } from "react";
import {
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
import {
  BillParticipant,
  generateShareableSettlementText,
  generateUpiDeepLink,
  splitBillEqually,
} from "../lib/billSplitter";

interface SmartBillSplitterModalProps {
  visible: boolean;
  onClose: () => void;
  initialAmount?: number;
  initialTitle?: string;
  myUpiId?: string;
  onUpdateShare?: (updatedAmount: number) => void;
}

export const SmartBillSplitterModal: React.FC<SmartBillSplitterModalProps> = ({
  visible,
  onClose,
  initialAmount = 1800,
  initialTitle = "Dinner & Drinks",
  myUpiId = "prathamesh@okhdfcbank",
  onUpdateShare,
}) => {
  const [title, setTitle] = useState(initialTitle);
  const [totalAmount, setTotalAmount] = useState(String(initialAmount));
  const [participants, setParticipants] = useState<Array<Omit<BillParticipant, "amount">>>([
    { id: "p1", name: "You (Host)", upiId: myUpiId, isPaid: true },
    { id: "p2", name: "Priya", upiId: "priya@okaxis", isPaid: false },
    { id: "p3", name: "Rahul", upiId: "rahul@paytm", isPaid: false },
  ]);
  const [newPersonName, setNewPersonName] = useState("");
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);

  const parsedTotal = parseFloat(totalAmount) || 0;
  const summary = splitBillEqually(title, parsedTotal, participants);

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
    if (!newPersonName.trim()) return;
    try {
      if (Platform.OS !== "web") {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
    } catch {}

    setParticipants((prev) => [
      ...prev,
      {
        id: `p-${Date.now()}`,
        name: newPersonName.trim(),
        isPaid: false,
      },
    ]);
    setNewPersonName("");
  };

  const handleRemovePerson = (id: string) => {
    if (participants.length <= 2) return;
    setParticipants((prev) => prev.filter((p) => p.id !== id));
  };

  const handleCopySettlement = async () => {
    try {
      const text = generateShareableSettlementText(
        title,
        parsedTotal,
        myUpiId,
        "Alex",
        summary.participants
      );
      await Clipboard.setStringAsync(text);
      if (Platform.OS !== "web") {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      setCopyFeedback("Settlement Copied to Clipboard!");
      setTimeout(() => setCopyFeedback(null), 2500);
    } catch {}
  };

  const handleCopyUpiLink = async (p: BillParticipant) => {
    try {
      const link = generateUpiDeepLink({
        upiId: myUpiId,
        payeeName: "Alex",
        amount: p.amount,
        note: `${title} share`,
      });
      await Clipboard.setStringAsync(link);
      if (Platform.OS !== "web") {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      setCopyFeedback(`UPI link for ${p.name} copied!`);
      setTimeout(() => setCopyFeedback(null), 2500);
    } catch {}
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
                <Text style={styles.subtitle}>Equalizer & UPI Deep-Link Generator</Text>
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
                    <Pressable
                      onPress={() => handleCopyUpiLink(p)}
                      style={styles.upiBtn}
                    >
                      <Ionicons name="qr-code-outline" size={14} color="#38BDF8" />
                      <Text style={styles.upiBtnText}>UPI Link</Text>
                    </Pressable>

                    {participants.length > 2 && (
                      <Pressable
                        onPress={() => handleRemovePerson(p.id)}
                        style={styles.removeBtn}
                        hitSlop={8}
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
                  placeholder="+ Add friend name"
                  placeholderTextColor="#64748B"
                  style={styles.addPersonInput}
                />
                <Pressable onPress={handleAddPerson} style={styles.addPersonBtn}>
                  <Text style={styles.addPersonBtnText}>Add</Text>
                </Pressable>
              </View>
            </View>

            {/* Action Share Buttons */}
            <View style={styles.actionsBox}>
              {onUpdateShare && (
                <Pressable
                  onPress={() => {
                    const myShare = summary.participants[0]?.amount || 0;
                    onUpdateShare(myShare);
                    onClose();
                  }}
                  style={({ pressed }) => [
                    styles.applyShareBtn,
                    pressed && { opacity: 0.85 },
                  ]}
                >
                  <Ionicons name="wallet-outline" size={16} color="#000000" />
                  <Text style={styles.applyShareBtnText}>
                    Update Transaction to My Share (₹{(summary.participants[0]?.amount || 0).toLocaleString("en-IN")})
                  </Text>
                </Pressable>
              )}

              <Pressable
                onPress={handleCopySettlement}
                style={({ pressed }) => [
                  styles.shareBtn,
                  pressed && { opacity: 0.85 },
                ]}
              >
                <Ionicons name="logo-whatsapp" size={18} color="#000000" />
                <Text style={styles.shareBtnText}>Share Breakdown via WhatsApp</Text>
              </Pressable>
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
  upiBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(56, 189, 248, 0.12)",
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
  },
  upiBtnText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#38BDF8",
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
    backgroundColor: "#25D366", // WhatsApp Green
    paddingVertical: 14,
    borderRadius: 16,
  },
  shareBtnText: {
    fontSize: 14,
    fontWeight: "900",
    color: "#000000",
  },
});
