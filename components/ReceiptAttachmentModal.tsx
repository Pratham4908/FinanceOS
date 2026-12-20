import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { triggerHaptic } from "@/lib/haptics";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ThemeColors, useTheme } from "../constants/theme";
import { showAlert } from "@/lib/dialog";
import { formatINR } from "@/lib/finance";
import { createId } from "@/lib/id";
import { Transaction } from "../lib/types";
import { getTransactionDisplaySign } from "../lib/transactionFilters";
import { scanReceiptWithGemini, ScannedReceiptResult } from "../lib/geminiService";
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
  const { colors, isLight } = useTheme();
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => createStyles(colors, isLight), [colors, isLight]);
  const { updateTransaction, hideBalances } = useFinanceStore();

  const [note, setNote] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [customTagInput, setCustomTagInput] = useState("");
  const [receiptUri, setReceiptUri] = useState<string | undefined>(undefined);
  const [isZoomed, setIsZoomed] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [saving, setSaving] = useState(false);
  const [scanningReceipt, setScanningReceipt] = useState(false);
  const [scanResult, setScanResult] = useState<ScannedReceiptResult | null>(null);

  const slideAnim = useRef(new Animated.Value(350)).current;
  const zoomScaleAnim = useRef(new Animated.Value(1)).current;
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      slideAnim.stopAnimation();
      zoomScaleAnim.stopAnimation();
    };
  }, [slideAnim, zoomScaleAnim]);

  useEffect(() => {
    if (visible && transaction) {
      setNote(transaction.note || "");
      setTags(transaction.tags || []);
      setReceiptUri(transaction.receiptUri);
      setCustomTagInput("");
      setSavedSuccess(false);
      setSaving(false);
      setScanningReceipt(false);
      setScanResult(null);
      setIsZoomed(false);
      zoomScaleAnim.setValue(1);

      Animated.spring(slideAnim, {
        toValue: 0,
        damping: 24,
        stiffness: 220,
        useNativeDriver: Platform.OS !== "web",
      }).start();
    } else {
      slideAnim.setValue(350);
    }
  }, [visible, transaction, slideAnim, zoomScaleAnim]);

  if (!transaction) return null;

  const handleToggleTag = (tag: string) => {
    try {
      if (Platform.OS !== "web") {
        void triggerHaptic("light");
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

  const handleGenerateReferenceCard = () => {
    try {
      if (Platform.OS !== "web") {
        void triggerHaptic("success");
      }
    } catch {}
    const refId = `REF-${transaction.id.slice(0, 8).toUpperCase()}`;
    setReceiptUri(`ref-note:${refId}`);
    if (!tags.includes("#reimbursable")) {
      setTags([...tags, "#reimbursable"]);
    }
  };

  const handleAttachReceiptFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["image/*", "application/pdf"],
        copyToCacheDirectory: true,
      });
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      let nextUri = asset.uri;
      if (Platform.OS !== "web" && FileSystem.documentDirectory) {
        const receiptsDir = `${FileSystem.documentDirectory}receipts/`;
        await FileSystem.makeDirectoryAsync(receiptsDir, { intermediates: true });
        const ext = (asset.name || "").split(".").pop()?.replace(/[^a-zA-Z0-9]/g, "") || "bin";
        const destUri = `${receiptsDir}receipt-${createId()}.${ext}`;
        await FileSystem.copyAsync({ from: asset.uri, to: destUri });
        nextUri = destUri;
      }
      setReceiptUri(nextUri);
      void triggerHaptic("success");
    } catch (error) {
      showAlert(
        "Attachment failed",
        error instanceof Error ? error.message : "Could not attach receipt file."
      );
    }
  };

  const handleToggleZoom = () => {
    void triggerHaptic("medium");

    const toVal = isZoomed ? 1 : 1.4;
    setIsZoomed(!isZoomed);
    Animated.spring(zoomScaleAnim, {
      toValue: toVal,
      friction: 6,
      useNativeDriver: Platform.OS !== "web",
    }).start();
  };

  const handleScanReceiptWithGemini = async () => {
    if (!receiptUri || scanningReceipt) return;
    if (
      receiptUri.startsWith("ref-note:") ||
      receiptUri.startsWith("digital-voucher:") ||
      receiptUri.toLowerCase().endsWith(".pdf") ||
      receiptUri.startsWith("data:application/pdf")
    ) {
      showAlert("Image Required", "Attach a receipt photo (JPEG, PNG, or WebP) to scan with Gemini AI.");
      return;
    }

    setScanningReceipt(true);
    try {
      let mimeType = "image/jpeg";
      let base64Data = "";

      if (receiptUri.startsWith("data:")) {
        const match = receiptUri.match(/^data:([^;]+);base64,(.+)$/);
        if (match) {
          mimeType = match[1];
          base64Data = match[2];
        }
      } else if (Platform.OS !== "web") {
        const lower = receiptUri.toLowerCase();
        mimeType = lower.endsWith(".png") ? "image/png" : lower.endsWith(".webp") ? "image/webp" : "image/jpeg";
        base64Data = await FileSystem.readAsStringAsync(receiptUri, { encoding: "base64" });
      } else {
        const res = await fetch(receiptUri);
        const blob = await res.blob();
        mimeType = blob.type || "image/jpeg";
        const buf = await blob.arrayBuffer();
        const bytes = new Uint8Array(buf);
        let bin = "";
        for (let i = 0; i < bytes.length; i += 8192) {
          bin += String.fromCharCode(...bytes.subarray(i, i + 8192));
        }
        base64Data = globalThis.btoa(bin);
      }

      if (!base64Data) {
        showAlert("Scan Unavailable", "Could not read receipt image bytes.");
        return;
      }

      const scanned = await scanReceiptWithGemini(base64Data, mimeType);
      if (!scanned) {
        showAlert(
          "Gemini Not Connected",
          "Connect a Google Gemini API key in Settings (or sign in to your configured Supabase Edge Function) to scan receipts."
        );
        return;
      }

      setScanResult(scanned);
      if (scanned.suggestedTags.length > 0) {
        setTags((prev) => Array.from(new Set([...prev, ...scanned.suggestedTags])));
      }
      if (!note.trim() && scanned.itemsSummary) {
        setNote(scanned.itemsSummary);
      }
      void triggerHaptic("success");
    } catch (error) {
      showAlert(
        "Receipt Scan Failed",
        error instanceof Error ? error.message : "Could not analyze this receipt with Gemini AI."
      );
    } finally {
      setScanningReceipt(false);
    }
  };

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const patchPayload: Partial<Transaction> = {
        note: note.trim() || undefined,
        tags: tags.length > 0 ? tags : undefined,
        receiptUri: receiptUri || undefined,
      };
      await updateTransaction(transaction.id, patchPayload);
      void triggerHaptic("success");
      setSavedSuccess(true);
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        onClose();
      }, 700);
    } catch (error) {
      showAlert(
        "Save failed",
        error instanceof Error ? error.message : "Could not save receipt details."
      );
    } finally {
      setSaving(false);
    }
  };

  const txSign = getTransactionDisplaySign(transaction);
  const formattedAmount = `${txSign.prefix}${hideBalances ? "••••" : formatINR(transaction.amount)}`;

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <Pressable
          style={styles.backdrop}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close receipt modal"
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
              <View style={styles.headerIconBadge}>
                <Ionicons name="receipt-outline" size={20} color={colors.green} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.title} numberOfLines={1}>Receipt & Notes</Text>
                <Text style={styles.subtitle} numberOfLines={1}>Transaction Notes, Tags & Reference</Text>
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
                {
                  color:
                    txSign.kind === "income"
                      ? colors.green
                      : txSign.kind === "transfer"
                      ? colors.primary
                      : colors.red,
                },
              ]}
            >
              {formattedAmount}
            </Text>
          </View>

          <ScrollView style={styles.scrollArea} showsVerticalScrollIndicator={false}>
            {/* Receipt Section */}
            <Text style={styles.sectionTitle}>REFERENCE & DOCUMENTATION</Text>

            {receiptUri ? (
              <View style={styles.receiptPreviewContainer}>
                {receiptUri.startsWith("digital-voucher:") || receiptUri.startsWith("ref-note:") ? (
                  <View style={styles.digitalVoucherBox}>
                    <View style={styles.voucherHeader}>
                      <Ionicons name="document-text" size={18} color={colors.green} />
                      <Text style={styles.voucherTitle}>LOCAL RECEIPT REFERENCE</Text>
                    </View>
                    <Text style={styles.voucherId}>
                      {receiptUri.replace("digital-voucher:", "").replace("ref-note:", "")}
                    </Text>
                    <View style={styles.voucherDivider} />
                    <View style={styles.voucherRow}>
                      <Text style={styles.voucherLabel}>Merchant:</Text>
                      <Text style={styles.voucherVal}>{transaction.merchant || "Direct Entry"}</Text>
                    </View>
                    <View style={styles.voucherRow}>
                      <Text style={styles.voucherLabel}>Amount:</Text>
                      <Text style={[styles.voucherVal, { color: colors.green, fontWeight: "800" }]}>
                        {hideBalances ? "••••" : formatINR(transaction.amount)}
                      </Text>
                    </View>
                    <View style={styles.voucherRow}>
                      <Text style={styles.voucherLabel}>Entry ID:</Text>
                      <Text style={styles.voucherHash}>{transaction.id.slice(0, 18)}</Text>
                    </View>
                  </View>
                ) : receiptUri.toLowerCase().endsWith(".pdf") || receiptUri.startsWith("data:application/pdf") ? (
                  <View style={styles.digitalVoucherBox}>
                    <View style={styles.voucherHeader}>
                      <Ionicons name="document" size={18} color={colors.primary} />
                      <Text style={styles.voucherTitle}>ATTACHED PDF RECEIPT</Text>
                    </View>
                    <Text style={styles.voucherHash} numberOfLines={2}>
                      {receiptUri.split("/").pop() || receiptUri}
                    </Text>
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
                  {!receiptUri.startsWith("ref-note:") &&
                    !receiptUri.startsWith("digital-voucher:") &&
                    !receiptUri.toLowerCase().endsWith(".pdf") &&
                    !receiptUri.startsWith("data:application/pdf") && (
                      <Pressable
                        style={[styles.generateVoucherBtn, { marginRight: 8, opacity: scanningReceipt ? 0.65 : 1 }]}
                        disabled={scanningReceipt}
                        onPress={() => void handleScanReceiptWithGemini()}
                        accessibilityRole="button"
                        accessibilityLabel="Scan receipt with Gemini AI"
                      >
                        <Ionicons name="sparkles-outline" size={14} color={colors.primary} />
                        <Text style={[styles.generateVoucherText, { color: colors.primary }]}>
                          {scanningReceipt ? "Scanning…" : "Scan with Gemini"}
                        </Text>
                      </Pressable>
                    )}
                  <Pressable
                    style={styles.removeReceiptBtn}
                    onPress={() => {
                      setReceiptUri(undefined);
                      setScanResult(null);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel="Remove reference attachment"
                  >
                    <Ionicons name="trash-outline" size={14} color={colors.red} />
                    <Text style={styles.removeReceiptText}>Remove Reference</Text>
                  </Pressable>
                </View>

                {scanResult && (
                  <View style={[styles.digitalVoucherBox, { marginTop: 10 }]}>
                    <View style={styles.voucherHeader}>
                      <Ionicons name="sparkles" size={16} color={colors.primary} />
                      <Text style={styles.voucherTitle}>GEMINI RECEIPT EXTRACTION</Text>
                    </View>
                    <Text style={styles.voucherLabel}>
                      {scanResult.merchant || "Detected Receipt"} · {scanResult.category}
                      {scanResult.amount ? ` · ₹${scanResult.amount.toLocaleString("en-IN")}` : ""}
                    </Text>
                    <Text style={[styles.voucherHash, { marginTop: 4 }]}>{scanResult.itemsSummary}</Text>
                    <Pressable
                      style={[styles.generateVoucherBtn, { marginTop: 8, alignSelf: "flex-start" }]}
                      onPress={() => {
                        void updateTransaction(transaction.id, {
                          merchant: scanResult.merchant || transaction.merchant,
                          category: scanResult.category || transaction.category,
                          amount: scanResult.amount || transaction.amount,
                          paymentMethod: scanResult.paymentMethod || transaction.paymentMethod,
                          note: scanResult.itemsSummary || note,
                          tags: Array.from(new Set([...tags, ...scanResult.suggestedTags])),
                        });
                        showAlert("Applied Receipt Details", "Transaction updated with Gemini's scanned receipt fields.");
                      }}
                    >
                      <Ionicons name="checkmark-circle-outline" size={14} color={colors.green} />
                      <Text style={styles.generateVoucherText}>Apply to Transaction</Text>
                    </Pressable>
                  </View>
                )}
              </View>
            ) : (
              <View style={styles.emptyReceiptDropzone}>
                <View style={styles.dropzoneIconBox}>
                  <Ionicons name="document-attach-outline" size={26} color={colors.muted} />
                </View>
                <Text style={styles.dropzoneTitle}>No Reference Card Attached</Text>
                <Text style={styles.dropzoneSubtitle}>
                  Keep a structured reference tag & note for expense reimbursements or tracking.
                </Text>
                <View style={styles.dropzoneBtnRow}>
                  <Pressable
                    style={styles.generateVoucherBtn}
                    onPress={() => void handleAttachReceiptFile()}
                    accessibilityRole="button"
                    accessibilityLabel="Attach Image or PDF Receipt"
                  >
                    <Ionicons name="image-outline" size={15} color={colors.primary} />
                    <Text style={[styles.generateVoucherText, { color: colors.primary }]}>
                      Attach Image / PDF
                    </Text>
                  </Pressable>
                  <Pressable
                    style={styles.generateVoucherBtn}
                    onPress={handleGenerateReferenceCard}
                    accessibilityRole="button"
                    accessibilityLabel="Attach Reference Card"
                  >
                    <Ionicons name="document-text-outline" size={15} color={colors.green} />
                    <Text style={styles.generateVoucherText}>Attach Reference Card</Text>
                  </Pressable>
                </View>
              </View>
            )}

            {/* Tags Section */}
            <Text style={[styles.sectionTitle, { marginTop: 12 }]}>EXPENSE TAGS</Text>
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
                  <Ionicons name="close-circle" size={14} color={colors.green} />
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
                  <Ionicons name="add" size={12} color={colors.secondary} />
                  <Text style={styles.presetTagText}>{p}</Text>
                </Pressable>
              ))}
            </ScrollView>

            {/* Custom Tag Input */}
            <View style={styles.customTagRow}>
              <TextInput
                style={styles.customTagInput}
                placeholder="Add custom tag (e.g. #trip)"
                placeholderTextColor={colors.muted}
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
              placeholderTextColor={colors.muted}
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
              savedSuccess && { backgroundColor: colors.green },
              saving && { opacity: 0.65 },
            ]}
            onPress={() => void handleSave()}
            disabled={saving}
            accessibilityRole="button"
            accessibilityLabel={savedSuccess ? "Saved" : "Save Attachments"}
          >
            <Ionicons
              name={savedSuccess ? "checkmark-circle" : "save-outline"}
              size={18}
              color={colors.onPrimary}
            />
            <Text style={styles.saveBtnText}>
              {saving ? "Saving..." : savedSuccess ? "Notes & Tags Saved!" : "Save Attachments & Notes"}
            </Text>
          </Pressable>
        </Animated.View>
      </KeyboardAvoidingView>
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
    maxHeight: "90%",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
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
    backgroundColor: colors.lightGreen,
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
  txSummaryCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.cardElevated,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 10,
  },
  txSummaryLeft: {
    flex: 1,
  },
  txMerchant: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.text,
  },
  txCategory: {
    fontSize: 12,
    color: colors.secondary,
    marginTop: 2,
  },
  txAmount: {
    fontSize: 17,
    fontWeight: "800",
  },
  scrollArea: {
    flexShrink: 1,
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
    color: colors.muted,
    marginBottom: 10,
  },
  emptyReceiptDropzone: {
    alignItems: "center",
    justifyContent: "center",
    padding: 14,
    borderRadius: 16,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: colors.border,
    backgroundColor: colors.cardElevated,
  },
  dropzoneIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  dropzoneTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.text,
  },
  dropzoneSubtitle: {
    fontSize: 11,
    color: colors.secondary,
    textAlign: "center",
    marginTop: 4,
    marginBottom: 8,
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
    backgroundColor: colors.lightGreen,
    borderWidth: 1,
    borderColor: isLight ? "rgba(5, 150, 105, 0.35)" : "rgba(16, 185, 129, 0.3)",
  },
  generateVoucherText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.green,
  },
  receiptPreviewContainer: {
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.cardElevated,
    padding: 14,
  },
  digitalVoucherBox: {
    borderRadius: 12,
    backgroundColor: colors.backgroundElevated,
    borderWidth: 1,
    borderColor: isLight ? "rgba(5, 150, 105, 0.3)" : "rgba(16, 185, 129, 0.25)",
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
    color: colors.green,
    letterSpacing: 0.5,
  },
  voucherId: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.text,
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    marginTop: 4,
  },
  voucherDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 10,
  },
  voucherRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  voucherLabel: {
    fontSize: 11,
    color: colors.secondary,
  },
  voucherVal: {
    fontSize: 11,
    color: colors.text,
  },
  voucherHash: {
    fontSize: 10,
    color: colors.muted,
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
    color: colors.red,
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
    backgroundColor: colors.lightGreen,
    borderWidth: 1,
    borderColor: isLight ? "rgba(5, 150, 105, 0.35)" : "rgba(16, 185, 129, 0.35)",
  },
  activeTagText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.green,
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
    backgroundColor: colors.cardElevated,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: 6,
  },
  presetTagText: {
    fontSize: 11,
    color: colors.secondary,
  },
  customTagRow: {
    flexDirection: "row",
    gap: 8,
  },
  customTagInput: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 12,
    color: colors.text,
  },
  addTagBtn: {
    backgroundColor: colors.lightBlue,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: 10,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  addTagBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.primary,
  },
  notesInput: {
    backgroundColor: colors.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    fontSize: 13,
    color: colors.text,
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
    backgroundColor: colors.primary,
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.onPrimary,
  },
});

