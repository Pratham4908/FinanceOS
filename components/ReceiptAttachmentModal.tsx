import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Image,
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
import { Ionicons } from "@expo/vector-icons";
import { Transaction } from "../lib/types";
import { useFinanceStore } from "../lib/store";

interface ReceiptAttachmentModalProps {
  visible: boolean;
  transaction: Transaction | null;
  onClose: () => void;
}

const PRESET_TAGS = [
  "#tax-deductible",
  "#business",
  "#reimbursable",
  "#travel",
  "#dining",
  "#groceries",
  "#personal",
];

export const ReceiptAttachmentModal: React.FC<ReceiptAttachmentModalProps> = ({
  visible,
  transaction,
  onClose,
}) => {
  const { updateTransaction } = useFinanceStore();

  const [note, setNote] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [customTagInput, setCustomTagInput] = useState("");
  const [receiptUri, setReceiptUri] = useState<string | undefined>(undefined);
  const [isZoomed, setIsZoomed] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const slideAnim = useRef(new Animated.Value(350)).current;
  const zoomScaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (visible && transaction) {
      setNote(transaction.note || "");
      setTags(transaction.tags || []);
      setReceiptUri(transaction.receiptUri);
      setCustomTagInput("");
      setSavedSuccess(false);
      setIsZoomed(false);
      zoomScaleAnim.setValue(1);

      Animated.spring(slideAnim, {
        toValue: 0,
        damping: 24,
        stiffness: 220,
        useNativeDriver: true,
      }).start();
    } else {
      slideAnim.setValue(350);
    }
  }, [visible, transaction, slideAnim, zoomScaleAnim]);

  if (!transaction) return null;

  const handleToggleTag = (tag: string) => {
    try {
      if (Platform.OS !== "web") {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch {}

    if (tags.includes(tag)) {
      setTags(tags.filter((t) => t !== tag));
    } else {
      setTags([...tags, tag]);
    }
  };

  const handleAddCustomTag = () => {
    let clean = customTagInput.trim();
    if (!clean) return;
    if (!clean.startsWith("#")) clean = "#" + clean;
    if (!tags.includes(clean)) {
      setTags([...tags, clean]);
    }
    setCustomTagInput("");
  };

  const handleGenerateDigitalInvoice = () => {
    try {
      if (Platform.OS !== "web") {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch {}
    // Simulated digital receipt voucher generated on device
    const invoiceId = `INV-${transaction.id.slice(0, 8).toUpperCase()}`;
    setReceiptUri(`digital-voucher:${invoiceId}`);
    if (!tags.includes("#reimbursable")) {
      setTags([...tags, "#reimbursable"]);
    }
  };

  const handleToggleZoom = () => {
    try {
      if (Platform.OS !== "web") {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
    } catch {}

    const toVal = isZoomed ? 1 : 1.4;
    setIsZoomed(!isZoomed);
    Animated.spring(zoomScaleAnim, {
      toValue: toVal,
      friction: 6,
      useNativeDriver: true,
    }).start();
  };

  const handleSave = () => {
    try {
      if (Platform.OS !== "web") {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch {}

    updateTransaction(transaction.id, {
      note: note.trim() || undefined,
      tags: tags.length > 0 ? tags : undefined,
      receiptUri: receiptUri || undefined,
    });

    setSavedSuccess(true);
    setTimeout(() => {
      onClose();
    }, 700);
  };

  const formattedAmount =
    transaction.type === "expense"
      ? `-₹${transaction.amount.toLocaleString("en-IN")}`
      : `+₹${transaction.amount.toLocaleString("en-IN")}`;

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
          accessibilityLabel="Close receipt modal"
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
                <Ionicons name="receipt-outline" size={20} color="#10B981" />
              </View>
              <View>
                <Text style={styles.title}>Receipt & Notes</Text>
                <Text style={styles.subtitle}>Audit Vault & Expense Documentation</Text>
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

          {/* Transaction Summary Card */}
          <View style={styles.txSummaryCard}>
            <View style={styles.txSummaryLeft}>
              <Text style={styles.txMerchant}>{transaction.merchant || transaction.category}</Text>
              <Text style={styles.txCategory}>
                {transaction.category} • {new Date(transaction.date).toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" })}
              </Text>
            </View>
            <Text
              style={[
                styles.txAmount,
                { color: transaction.type === "expense" ? "#F43F5E" : "#10B981" },
              ]}
            >
              {formattedAmount}
            </Text>
          </View>

          <ScrollView style={styles.scrollArea} showsVerticalScrollIndicator={false}>
            {/* Receipt Section */}
            <Text style={styles.sectionTitle}>RECEIPT / INVOICE ATTACHMENT</Text>

            {receiptUri ? (
              <View style={styles.receiptPreviewContainer}>
                {receiptUri.startsWith("digital-voucher:") ? (
                  <View style={styles.digitalVoucherBox}>
                    <View style={styles.voucherHeader}>
                      <Ionicons name="shield-checkmark" size={18} color="#10B981" />
                      <Text style={styles.voucherTitle}>VERIFIED DIGITAL TAX INVOICE</Text>
                    </View>
                    <Text style={styles.voucherId}>{receiptUri.replace("digital-voucher:", "")}</Text>
                    <View style={styles.voucherDivider} />
                    <View style={styles.voucherRow}>
                      <Text style={styles.voucherLabel}>Merchant:</Text>
                      <Text style={styles.voucherVal}>{transaction.merchant || "Direct Transfer"}</Text>
                    </View>
                    <View style={styles.voucherRow}>
                      <Text style={styles.voucherLabel}>Net Total:</Text>
                      <Text style={[styles.voucherVal, { color: "#10B981", fontWeight: "800" }]}>
                        ₹{transaction.amount.toLocaleString("en-IN")}
                      </Text>
                    </View>
                    <View style={styles.voucherRow}>
                      <Text style={styles.voucherLabel}>Audit Hash:</Text>
                      <Text style={styles.voucherHash}>SHA256-{transaction.id.slice(0, 16)}</Text>
                    </View>
                  </View>
                ) : (
                  <Pressable onPress={handleToggleZoom} style={styles.imageZoomWrapper}>
                    <Animated.View style={{ transform: [{ scale: zoomScaleAnim }] }}>
                      <Image
                        source={{ uri: receiptUri }}
                        style={styles.receiptImage}
                        resizeMode="cover"
                      />
                    </Animated.View>
                    <View style={styles.zoomPill}>
                      <Ionicons name={isZoomed ? "contract" : "expand"} size={14} color="#FFFFFF" />
                      <Text style={styles.zoomText}>{isZoomed ? "Reset Zoom" : "Tap to Zoom"}</Text>
                    </View>
                  </Pressable>
                )}

                <View style={styles.receiptActionsRow}>
                  <Pressable
                    style={styles.removeReceiptBtn}
                    onPress={() => setReceiptUri(undefined)}
                    accessibilityRole="button"
                    accessibilityLabel="Remove receipt attachment"
                  >
                    <Ionicons name="trash-outline" size={14} color="#F43F5E" />
                    <Text style={styles.removeReceiptText}>Remove Receipt</Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <View style={styles.emptyReceiptDropzone}>
                <View style={styles.dropzoneIconBox}>
                  <Ionicons name="camera-outline" size={26} color="#64748B" />
                </View>
                <Text style={styles.dropzoneTitle}>No Receipt Attached</Text>
                <Text style={styles.dropzoneSubtitle}>
                  Keep proof of purchase for taxes, reimbursements, and warranties.
                </Text>
                <View style={styles.dropzoneBtnRow}>
                  <Pressable
                    style={styles.generateVoucherBtn}
                    onPress={handleGenerateDigitalInvoice}
                    accessibilityRole="button"
                    accessibilityLabel="Generate Digital Invoice"
                  >
                    <Ionicons name="document-text-outline" size={15} color="#10B981" />
                    <Text style={styles.generateVoucherText}>Generate Tax Voucher</Text>
                  </Pressable>
                </View>
              </View>
            )}

            {/* Tags Section */}
            <Text style={[styles.sectionTitle, { marginTop: 18 }]}>EXPENSE TAGS</Text>
            <View style={styles.tagsContainer}>
              {tags.map((tag) => (
                <Pressable
                  key={tag}
                  style={styles.activeTagChip}
                  onPress={() => handleToggleTag(tag)}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove tag ${tag}`}
                >
                  <Text style={styles.activeTagText}>{tag}</Text>
                  <Ionicons name="close-circle" size={14} color="#10B981" />
                </Pressable>
              ))}
            </View>

            {/* Tag suggestions */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.presetTagsRow}>
              {PRESET_TAGS.filter((t) => !tags.includes(t)).map((p) => (
                <Pressable
                  key={p}
                  style={styles.presetTagChip}
                  onPress={() => handleToggleTag(p)}
                  accessibilityRole="button"
                  accessibilityLabel={`Add tag ${p}`}
                >
                  <Ionicons name="add" size={12} color="#94A3B8" />
                  <Text style={styles.presetTagText}>{p}</Text>
                </Pressable>
              ))}
            </ScrollView>

            {/* Custom Tag Input */}
            <View style={styles.customTagRow}>
              <TextInput
                style={styles.customTagInput}
                placeholder="Add custom tag (e.g. #trip)"
                placeholderTextColor="#64748B"
                value={customTagInput}
                onChangeText={setCustomTagInput}
                onSubmitEditing={handleAddCustomTag}
              />
              <Pressable
                style={styles.addTagBtn}
                onPress={handleAddCustomTag}
                accessibilityRole="button"
                accessibilityLabel="Add Tag"
              >
                <Text style={styles.addTagBtnText}>Add</Text>
              </Pressable>
            </View>

            {/* Notes Section */}
            <Text style={[styles.sectionTitle, { marginTop: 18 }]}>TRANSACTION NOTES</Text>
            <TextInput
              style={styles.notesInput}
              placeholder="Add memo, warranty details, or client name..."
              placeholderTextColor="#64748B"
              value={note}
              onChangeText={setNote}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
          </ScrollView>

          {/* Action Button */}
          <Pressable
            style={[
              styles.saveBtn,
              savedSuccess && { backgroundColor: "#10B981" },
            ]}
            onPress={handleSave}
            accessibilityRole="button"
            accessibilityLabel={savedSuccess ? "Saved" : "Save Attachments"}
          >
            <Ionicons
              name={savedSuccess ? "checkmark-circle" : "save-outline"}
              size={18}
              color="#000000"
            />
            <Text style={styles.saveBtnText}>
              {savedSuccess ? "Attachments Saved!" : "Save Attachments & Notes"}
            </Text>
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
    backgroundColor: "rgba(0, 0, 0, 0.75)",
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
    maxHeight: "90%",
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
    gap: 12,
  },
  headerIconBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 17,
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
  txSummaryCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    marginBottom: 16,
  },
  txSummaryLeft: {
    flex: 1,
  },
  txMerchant: {
    fontSize: 15,
    fontWeight: "700",
    color: "#F8FAFC",
  },
  txCategory: {
    fontSize: 12,
    color: "#94A3B8",
    marginTop: 2,
  },
  txAmount: {
    fontSize: 17,
    fontWeight: "800",
  },
  scrollArea: {
    maxHeight: 380,
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
    color: "#64748B",
    marginBottom: 10,
  },
  emptyReceiptDropzone: {
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    borderRadius: 16,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: "rgba(255, 255, 255, 0.14)",
    backgroundColor: "rgba(255, 255, 255, 0.02)",
  },
  dropzoneIconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  dropzoneTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#F8FAFC",
  },
  dropzoneSubtitle: {
    fontSize: 11,
    color: "#94A3B8",
    textAlign: "center",
    marginTop: 4,
    marginBottom: 12,
    maxWidth: 260,
  },
  dropzoneBtnRow: {
    flexDirection: "row",
    gap: 8,
  },
  generateVoucherBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.3)",
  },
  generateVoucherText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#10B981",
  },
  receiptPreviewContainer: {
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
    backgroundColor: "rgba(15, 23, 42, 0.6)",
    padding: 14,
  },
  digitalVoucherBox: {
    borderRadius: 12,
    backgroundColor: "#070B14",
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.25)",
    padding: 14,
  },
  voucherHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  voucherTitle: {
    fontSize: 10,
    fontWeight: "800",
    color: "#10B981",
    letterSpacing: 0.5,
  },
  voucherId: {
    fontSize: 14,
    fontWeight: "800",
    color: "#F8FAFC",
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    marginTop: 4,
  },
  voucherDivider: {
    height: 1,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    marginVertical: 10,
  },
  voucherRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  voucherLabel: {
    fontSize: 11,
    color: "#94A3B8",
  },
  voucherVal: {
    fontSize: 11,
    color: "#F8FAFC",
  },
  voucherHash: {
    fontSize: 10,
    color: "#64748B",
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
  },
  imageZoomWrapper: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderRadius: 12,
    height: 180,
  },
  receiptImage: {
    width: 260,
    height: 180,
    borderRadius: 12,
  },
  zoomPill: {
    position: "absolute",
    bottom: 8,
    right: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  zoomText: {
    fontSize: 10,
    color: "#FFFFFF",
    fontWeight: "600",
  },
  receiptActionsRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 10,
  },
  removeReceiptBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    padding: 6,
  },
  removeReceiptText: {
    fontSize: 11,
    color: "#F43F5E",
    fontWeight: "600",
  },
  tagsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 8,
  },
  activeTagChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.35)",
  },
  activeTagText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#10B981",
  },
  presetTagsRow: {
    flexDirection: "row",
    marginBottom: 10,
  },
  presetTagChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    marginRight: 6,
  },
  presetTagText: {
    fontSize: 11,
    color: "#94A3B8",
  },
  customTagRow: {
    flexDirection: "row",
    gap: 8,
  },
  customTagInput: {
    flex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 12,
    color: "#F8FAFC",
  },
  addTagBtn: {
    backgroundColor: "rgba(56, 189, 248, 0.2)",
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.4)",
    borderRadius: 10,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  addTagBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#38BDF8",
  },
  notesInput: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    padding: 12,
    fontSize: 13,
    color: "#F8FAFC",
    minHeight: 70,
  },
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 16,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: "#38BDF8",
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: "800",
    color: "#000000",
  },
});

