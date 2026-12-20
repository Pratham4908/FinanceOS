import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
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
import * as Clipboard from "expo-clipboard";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ThemeColors, useTheme } from "@/constants/theme";
import { showAlert } from "@/lib/dialog";
import { formatINR } from "@/lib/finance";
import { triggerHaptic } from "@/lib/haptics";
import { createId } from "@/lib/id";
import { useFinanceStore } from "@/lib/store";
import { Transaction } from "@/lib/types";
import {
  CategorySplitItem,
  SplitMode,
  calculateBillSplit,
  generateShareableSettlementText,
  validateCategorySplits,
} from "../lib/billSplitter";

const SPLIT_CATEGORIES = [
  "Food",
  "Shopping",
  "Transport",
  "Bills",
  "Groceries",
  "Education",
  "Entertainment",
  "Healthcare",
  "Rent",
  "Travel",
  "Subscriptions",
  "Other",
];

interface ParticipantDraft {
  id: string;
  name: string;
  isPaid: boolean;
  customAmount: string;
}

interface CategoryRowDraft {
  id: string;
  category: string;
  amount: string;
  note: string;
}

interface SmartBillSplitterModalProps {
  visible: boolean;
  onClose: () => void;
  initialAmount?: number;
  initialTitle?: string;
  transaction?: Transaction | null;
  onUpdateShare?: (updatedAmount: number) => Promise<void> | void;
  onSplitCategories?: (tx: Transaction, items: CategorySplitItem[]) => Promise<void> | void;
}

const createHostParticipant = (initialAmt: number): ParticipantDraft[] => [
  {
    id: "host",
    name: "You (Host)",
    isPaid: true,
    customAmount: initialAmt > 0 ? String(initialAmt) : "",
  },
];

const createInitialCategoryRows = (tx?: Transaction | null): CategoryRowDraft[] => {
  const total = tx && Number.isFinite(tx.amount) && tx.amount > 0 ? Math.round(tx.amount * 100) / 100 : 0;
  const firstHalf = Math.round((total / 2) * 100) / 100;
  const secondHalf = Math.round((total - firstHalf) * 100) / 100;
  const firstCat = tx?.category && SPLIT_CATEGORIES.includes(tx.category) ? tx.category : tx?.category || "Food";
  const secondCat = firstCat === "Shopping" ? "Food" : "Shopping";
  return [
    {
      id: "cat-1",
      category: firstCat,
      amount: firstHalf > 0 ? String(firstHalf) : "",
      note: "",
    },
    {
      id: "cat-2",
      category: secondCat,
      amount: secondHalf > 0 ? String(secondHalf) : "",
      note: "",
    },
  ];
};

export const SmartBillSplitterModal: React.FC<SmartBillSplitterModalProps> = ({
  visible,
  onClose,
  initialAmount = 0,
  initialTitle = "Split Expense",
  transaction = null,
  onUpdateShare,
  onSplitCategories,
}) => {
  const { colors, isLight } = useTheme();
  const hideBalances = useFinanceStore((s) => s.hideBalances);
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => createStyles(colors, isLight), [colors, isLight]);
  const copyFeedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyFeedbackTimerRef.current) {
        clearTimeout(copyFeedbackTimerRef.current);
      }
    };
  }, []);

  const effectiveAmount = transaction?.amount ?? initialAmount;
  const effectiveTitle = transaction?.merchant || transaction?.category || initialTitle;
  const supportsCategorySplit = Boolean(transaction && onSplitCategories);

  const [activeTab, setActiveTab] = useState<"people" | "categories">("people");
  const [splitMode, setSplitMode] = useState<Extract<SplitMode, "equal" | "exact">>("equal");
  const [title, setTitle] = useState(effectiveTitle);
  const [totalAmount, setTotalAmount] = useState(
    Number.isFinite(effectiveAmount) && effectiveAmount > 0 ? String(effectiveAmount) : ""
  );
  const [participants, setParticipants] = useState<ParticipantDraft[]>(() =>
    createHostParticipant(effectiveAmount)
  );
  const [newPersonName, setNewPersonName] = useState("");
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);

  const [categoryRows, setCategoryRows] = useState<CategoryRowDraft[]>(() =>
    createInitialCategoryRows(transaction)
  );
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!visible) return;
    const baseAmt = transaction?.amount ?? initialAmount;
    const baseTitle = transaction?.merchant || transaction?.category || initialTitle;
    setActiveTab("people");
    setSplitMode("equal");
    setTitle((baseTitle || "Split Expense").trim());
    setTotalAmount(Number.isFinite(baseAmt) && baseAmt > 0 ? String(baseAmt) : "");
    setParticipants(createHostParticipant(baseAmt));
    setNewPersonName("");
    setCopyFeedback(null);
    setCategoryRows(createInitialCategoryRows(transaction));
    setSubmitting(false);
  }, [visible, initialAmount, initialTitle, transaction]);

  const amountValue = Number.parseFloat(totalAmount);
  const parsedTotal = Number.isFinite(amountValue) && amountValue > 0 ? amountValue : 0;

  const summary = useMemo(
    () =>
      calculateBillSplit(
        title,
        parsedTotal,
        splitMode,
        participants.map((p) => ({
          id: p.id,
          name: p.name,
          isPaid: p.isPaid,
          amount: Number.parseFloat(p.customAmount) || 0,
        }))
      ),
    [title, parsedTotal, splitMode, participants]
  );

  const canSplitPeople =
    summary.totalAmount > 0 && participants.length > 1 && summary.isBalanced;

  const parsedCategoryItems: CategorySplitItem[] = useMemo(
    () =>
      categoryRows.map((r) => ({
        id: r.id,
        category: r.category,
        amount: Number.parseFloat(r.amount) || 0,
        note: r.note.trim() || undefined,
      })),
    [categoryRows]
  );

  const categoryValidation = useMemo(
    () => validateCategorySplits(transaction?.amount || parsedTotal, parsedCategoryItems),
    [transaction?.amount, parsedTotal, parsedCategoryItems]
  );

  const handleSwitchMode = (nextMode: "equal" | "exact") => {
    if (nextMode === splitMode) return;
    if (nextMode === "exact") {
      setParticipants((prev) =>
        prev.map((p) => {
          const match = summary.participants.find((sp) => sp.id === p.id);
          return {
            ...p,
            customAmount: match && match.amount > 0 ? String(match.amount) : "",
          };
        })
      );
    }
    setSplitMode(nextMode);
  };

  const handleTogglePaid = (id: string) => {
    try {
      if (Platform.OS !== "web") {
        void triggerHaptic("light");
      }
    } catch {}

    setParticipants((prev) =>
      prev.map((p) => (p.id === id ? { ...p, isPaid: !p.isPaid } : p))
    );
  };

  const handleAddPerson = () => {
    const name = newPersonName.trim();
    if (!name) {
      showAlert("Name required", "Enter a participant name first.");
      return;
    }
    if (
      participants.some(
        (participant) => participant.name.toLocaleLowerCase() === name.toLocaleLowerCase()
      )
    ) {
      showAlert("Already added", "That participant is already in this split.");
      return;
    }
    try {
      if (Platform.OS !== "web") {
        void triggerHaptic("medium");
      }
    } catch {}

    setParticipants((prev) => [
      ...prev,
      {
        id: `p-${createId()}`,
        name,
        isPaid: false,
        customAmount:
          splitMode === "exact" && summary.unallocatedAmount > 0
            ? String(summary.unallocatedAmount)
            : "",
      },
    ]);
    setNewPersonName("");
  };

  const handleRemovePerson = (id: string) => {
    if (id === "host") return;
    setParticipants((prev) => prev.filter((p) => p.id !== id));
  };

  const handleAutoBalancePerson = (id: string) => {
    const current = Number.parseFloat(
      participants.find((p) => p.id === id)?.customAmount || "0"
    ) || 0;
    const adjusted = Math.round((current + summary.unallocatedAmount) * 100) / 100;
    if (adjusted < 0) return;
    setParticipants((prev) =>
      prev.map((p) => (p.id === id ? { ...p, customAmount: String(adjusted) } : p))
    );
  };

  const handleCopySettlement = async () => {
    if (!canSplitPeople) return;
    try {
      const text = generateShareableSettlementText(
        title,
        summary.totalAmount,
        summary.participants
      );
      await Clipboard.setStringAsync(text);
      if (Platform.OS !== "web") {
        void triggerHaptic("success");
      }
      setCopyFeedback("Split breakdown copied.");
      if (copyFeedbackTimerRef.current) clearTimeout(copyFeedbackTimerRef.current);
      copyFeedbackTimerRef.current = setTimeout(() => setCopyFeedback(null), 2500);
    } catch {
      showAlert("Copy failed", "Could not copy the split breakdown.");
    }
  };

  const handleApplyMyShare = async () => {
    if (!canSplitPeople || !onUpdateShare || submitting) return;
    const myShare = summary.participants[0]?.amount || 0;
    if (myShare <= 0) {
      showAlert("Invalid Share", "Your share must be greater than zero.");
      return;
    }
    setSubmitting(true);
    try {
      await onUpdateShare(myShare);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddCategoryRow = () => {
    const used = new Set(categoryRows.map((r) => r.category));
    const nextCat = SPLIT_CATEGORIES.find((c) => !used.has(c)) || "Other";
    const fill = categoryValidation.remaining > 0 ? String(categoryValidation.remaining) : "";
    setCategoryRows((prev) => [
      ...prev,
      {
        id: `cat-${createId()}`,
        category: nextCat,
        amount: fill,
        note: "",
      },
    ]);
  };

  const handleRemoveCategoryRow = (id: string) => {
    if (categoryRows.length <= 2) return;
    setCategoryRows((prev) => prev.filter((r) => r.id !== id));
  };

  const handleFillRemainingCategory = (id: string) => {
    if (categoryValidation.remaining === 0) return;
    const current = Number.parseFloat(
      categoryRows.find((r) => r.id === id)?.amount || "0"
    ) || 0;
    const adjusted = Math.round((current + categoryValidation.remaining) * 100) / 100;
    if (adjusted <= 0) return;
    setCategoryRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, amount: String(adjusted) } : r))
    );
  };

  const handleApplyCategorySplit = async () => {
    if (!transaction || !onSplitCategories || submitting) return;
    if (!categoryValidation.valid) {
      showAlert("Check Split Amounts", categoryValidation.error || "Please balance all category splits.");
      return;
    }
    setSubmitting(true);
    try {
      await onSplitCategories(transaction, parsedCategoryItems);
      if (Platform.OS !== "web") {
        void triggerHaptic("success");
      }
      onClose();
    } catch (err: any) {
      showAlert("Split Failed", err?.message || "Could not split this transaction.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent statusBarTranslucent onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.modalOverlay}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.modalContainer, { paddingBottom: Math.max(insets.bottom, 16) + 10 }]}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.iconCircle}>
                <Ionicons
                  name={activeTab === "categories" ? "git-branch-outline" : "people"}
                  size={20}
                  color={colors.green}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>
                  {activeTab === "categories" ? "SPLIT BY CATEGORY" : "SPLIT TRANSACTION"}
                </Text>
                <Text style={styles.subtitle} numberOfLines={1}>
                  {activeTab === "categories"
                    ? "Break one expense across budgets & categories"
                    : "Split bill with friends or by category"}
                </Text>
              </View>
            </View>

            <Pressable
              onPress={onClose}
              style={styles.closeBtn}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Close splitter"
            >
              <Ionicons name="close" size={20} color={colors.secondary} />
            </Pressable>
          </View>

          {/* Primary Feature Mode Switcher when splitting a recorded transaction */}
          {supportsCategorySplit && (
            <View style={styles.tabBar}>
              <Pressable
                style={[styles.tabPill, activeTab === "people" && styles.tabPillActive]}
                onPress={() => setActiveTab("people")}
                accessibilityRole="tab"
                accessibilityState={{ selected: activeTab === "people" }}
              >
                <Ionicons
                  name="people-outline"
                  size={14}
                  color={activeTab === "people" ? colors.onPrimary : colors.secondary}
                />
                <Text
                  style={[
                    styles.tabPillText,
                    activeTab === "people" && styles.tabPillTextActive,
                  ]}
                >
                  Split Bill (People)
                </Text>
              </Pressable>

              <Pressable
                style={[styles.tabPill, activeTab === "categories" && styles.tabPillActive]}
                onPress={() => setActiveTab("categories")}
                accessibilityRole="tab"
                accessibilityState={{ selected: activeTab === "categories" }}
              >
                <Ionicons
                  name="pricetags-outline"
                  size={14}
                  color={activeTab === "categories" ? colors.onPrimary : colors.secondary}
                />
                <Text
                  style={[
                    styles.tabPillText,
                    activeTab === "categories" && styles.tabPillTextActive,
                  ]}
                >
                  Split Categories
                </Text>
              </Pressable>
            </View>
          )}

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            {activeTab === "people" ? (
              <>
                {/* Bill Name & Amount Inputs */}
                <View style={styles.inputSection}>
                  <View style={styles.inputBox}>
                    <Text style={styles.inputLabel}>BILL TITLE</Text>
                    <TextInput
                      value={title}
                      onChangeText={setTitle}
                      placeholder="e.g. Goa Dinner"
                      placeholderTextColor={colors.muted}
                      style={styles.textInput}
                      accessibilityLabel="Split title"
                    />
                  </View>

                  <View style={styles.inputBox}>
                    <Text style={styles.inputLabel}>TOTAL AMOUNT (₹)</Text>
                    <TextInput
                      value={totalAmount}
                      onChangeText={setTotalAmount}
                      keyboardType="decimal-pad"
                      placeholder="0"
                      placeholderTextColor={colors.muted}
                      style={[styles.textInput, styles.amountInput]}
                      accessibilityLabel="Total amount to split"
                    />
                  </View>
                </View>

                {/* Equal vs Exact Mode Toggle */}
                <View style={styles.modeRow}>
                  <Text style={styles.modeLabel}>SPLIT METHOD</Text>
                  <View style={styles.modePills}>
                    <Pressable
                      style={[styles.modeChip, splitMode === "equal" && styles.modeChipActive]}
                      onPress={() => handleSwitchMode("equal")}
                    >
                      <Text
                        style={[
                          styles.modeChipText,
                          splitMode === "equal" && styles.modeChipTextActive,
                        ]}
                      >
                        Equal
                      </Text>
                    </Pressable>
                    <Pressable
                      style={[styles.modeChip, splitMode === "exact" && styles.modeChipActive]}
                      onPress={() => handleSwitchMode("exact")}
                    >
                      <Text
                        style={[
                          styles.modeChipText,
                          splitMode === "exact" && styles.modeChipTextActive,
                        ]}
                      >
                        Custom ₹
                      </Text>
                    </Pressable>
                  </View>
                </View>

                {/* Settlement Status Banner */}
                <View style={styles.summaryBanner}>
                  <View style={styles.summaryMetric}>
                    <Text style={styles.summaryLabel}>YOU PAY</Text>
                    <Text style={styles.summaryAmount}>
                      ₹{(summary.participants[0]?.amount || 0).toLocaleString("en-IN")}
                    </Text>
                  </View>

                  <View style={styles.summaryDivider} />

                  <View style={styles.summaryMetric}>
                    <Text style={styles.summaryLabel}>SETTLED</Text>
                    <Text style={[styles.summaryAmount, { color: colors.green }]}>
                      ₹{summary.settledAmount.toLocaleString("en-IN")}
                    </Text>
                  </View>

                  <View style={styles.summaryDivider} />

                  <View style={styles.summaryMetric}>
                    <Text style={styles.summaryLabel}>PENDING</Text>
                    <Text style={[styles.summaryAmount, { color: colors.red }]}>
                      ₹{summary.remainingAmount.toLocaleString("en-IN")}
                    </Text>
                  </View>
                </View>

                {splitMode === "exact" && !summary.isBalanced && summary.totalAmount > 0 && (
                  <View style={styles.warningBanner}>
                    <Ionicons name="alert-circle" size={15} color={colors.gold} />
                    <Text style={styles.warningText}>
                      {summary.unallocatedAmount > 0
                        ? `₹${summary.unallocatedAmount.toLocaleString("en-IN")} left to allocate`
                        : `Custom split exceeds total by ₹${Math.abs(summary.unallocatedAmount).toLocaleString("en-IN")}`}
                    </Text>
                  </View>
                )}

                {/* Feedback Toast */}
                {copyFeedback && (
                  <View style={styles.feedbackToast}>
                    <Ionicons name="checkmark-circle" size={14} color={colors.green} />
                    <Text style={styles.feedbackText}>{copyFeedback}</Text>
                  </View>
                )}

                {/* Participants List */}
                <View style={styles.participantsSection}>
                  <Text style={styles.sectionHeader}>
                    PARTICIPANTS ({summary.participants.length}) • TAP TO TOGGLE PAID
                  </Text>

                  {participants.map((rawP) => {
                    const p =
                      summary.participants.find((sp) => sp.id === rawP.id) || {
                        ...rawP,
                        amount: 0,
                        percentage: 0,
                      };
                    return (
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
                            {p.isPaid && (
                              <Ionicons name="checkmark" size={13} color={colors.onPrimary} />
                            )}
                          </View>

                          <View style={{ flex: 1 }}>
                            <Text style={[styles.participantName, p.isPaid && styles.participantPaidText]}>
                              {p.name}
                            </Text>
                            <Text style={styles.participantShare}>
                              ₹{p.amount.toLocaleString("en-IN")} • {p.percentage || 0}% share
                            </Text>
                          </View>
                        </Pressable>

                        <View style={styles.participantRight}>
                          {splitMode === "exact" && (
                            <View style={styles.customAmtWrap}>
                              <Text style={styles.rupeeMini}>₹</Text>
                              <TextInput
                                value={rawP.customAmount}
                                onChangeText={(val) =>
                                  setParticipants((prev) =>
                                    prev.map((item) =>
                                      item.id === rawP.id ? { ...item, customAmount: val } : item
                                    )
                                  )
                                }
                                keyboardType="decimal-pad"
                                placeholder="0"
                                placeholderTextColor={colors.muted}
                                style={styles.customAmtInput}
                                accessibilityLabel={`Custom amount for ${p.name}`}
                              />
                              {!summary.isBalanced && summary.unallocatedAmount > 0 && (
                                <Pressable
                                  style={styles.fillChip}
                                  onPress={() => handleAutoBalancePerson(rawP.id)}
                                >
                                  <Text style={styles.fillChipText}>+Rem</Text>
                                </Pressable>
                              )}
                            </View>
                          )}

                          {p.id !== "host" && (
                            <Pressable
                              onPress={() => handleRemovePerson(p.id)}
                              style={styles.removeBtn}
                              hitSlop={8}
                              accessibilityRole="button"
                              accessibilityLabel={`Remove ${p.name}`}
                            >
                              <Ionicons name="trash-outline" size={15} color={colors.muted} />
                            </Pressable>
                          )}
                        </View>
                      </View>
                    );
                  })}

                  {/* Add New Person Input */}
                  <View style={styles.addPersonRow}>
                    <TextInput
                      value={newPersonName}
                      onChangeText={setNewPersonName}
                      placeholder="Add participant name"
                      placeholderTextColor={colors.muted}
                      style={styles.addPersonInput}
                      onSubmitEditing={handleAddPerson}
                      returnKeyType="done"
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
                      onPress={() => void handleApplyMyShare()}
                      disabled={!canSplitPeople || submitting}
                      style={({ pressed }) => [
                        styles.applyShareBtn,
                        (!canSplitPeople || submitting) && styles.disabledAction,
                        pressed && { opacity: 0.85 },
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={`Update transaction to my share, ${hideBalances ? "hidden amount" : formatINR(summary.participants[0]?.amount || 0)}`}
                    >
                      {submitting ? (
                        <ActivityIndicator size="small" color={colors.onPrimary} />
                      ) : (
                        <>
                          <Ionicons name="wallet-outline" size={16} color={colors.onPrimary} />
                          <Text style={styles.applyShareBtnText}>
                            Keep Only My Share ({hideBalances ? "••••" : formatINR(summary.participants[0]?.amount || 0)})
                          </Text>
                        </>
                      )}
                    </Pressable>
                  )}

                  <Pressable
                    onPress={handleCopySettlement}
                    disabled={!canSplitPeople}
                    style={({ pressed }) => [
                      styles.shareBtn,
                      !canSplitPeople && styles.disabledAction,
                      pressed && { opacity: 0.85 },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Copy split breakdown"
                  >
                    <Ionicons name="copy-outline" size={18} color={colors.primary} />
                    <Text style={styles.shareBtnText}>Copy Split Breakdown</Text>
                  </Pressable>
                  {!canSplitPeople && (
                    <Text style={styles.splitHint}>
                      {participants.length < 2
                        ? "Add at least one more person to split this transaction."
                        : "Make sure custom participant amounts add up to the bill total."}
                    </Text>
                  )}
                </View>
              </>
            ) : (
              /* CATEGORY SPLIT WORKFLOW */
              <>
                <View style={styles.catSummaryCard}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.inputLabel}>ORIGINAL EXPENSE</Text>
                    <Text style={styles.catTxMerchant} numberOfLines={1}>
                      {transaction?.merchant || transaction?.category || title}
                    </Text>
                    <Text style={styles.catBalanceNote}>
                      Bank balance stays unchanged — itemized cleanly across categories.
                    </Text>
                  </View>
                  <View style={styles.catTotalPill}>
                    <Text style={styles.catTotalLabel}>TOTAL</Text>
                    <Text style={styles.catTotalValue}>
                      {hideBalances ? "••••" : formatINR(transaction?.amount || parsedTotal)}
                    </Text>
                  </View>
                </View>

                <View
                  style={[
                    styles.balanceStatusPill,
                    categoryValidation.valid ? styles.balanceStatusOk : styles.balanceStatusWarn,
                  ]}
                >
                  <Ionicons
                    name={categoryValidation.valid ? "checkmark-circle" : "scale-outline"}
                    size={16}
                    color={categoryValidation.valid ? colors.green : colors.gold}
                  />
                  <Text
                    style={[
                      styles.balanceStatusText,
                      { color: categoryValidation.valid ? colors.green : colors.gold },
                    ]}
                  >
                    {categoryValidation.valid
                      ? `Allocated ${hideBalances ? "••••" : formatINR(categoryValidation.assignedTotal)} — Ready to split ✓`
                      : categoryValidation.error}
                  </Text>
                </View>

                <View style={styles.participantsSection}>
                  <Text style={styles.sectionHeader}>
                    CATEGORY ITEMS ({categoryRows.length})
                  </Text>

                  {categoryRows.map((row, idx) => (
                    <View key={row.id} style={styles.catRowCard}>
                      <View style={styles.catRowTop}>
                        <Text style={styles.catIndexText}>Split #{idx + 1}</Text>
                        <View style={styles.catRowTopActions}>
                          {categoryValidation.remaining > 0 && (
                            <Pressable
                              style={styles.fillChip}
                              onPress={() => handleFillRemainingCategory(row.id)}
                            >
                              <Text style={styles.fillChipText}>
                                + Fill ₹{categoryValidation.remaining.toLocaleString("en-IN")}
                              </Text>
                            </Pressable>
                          )}
                          {categoryRows.length > 2 && (
                            <Pressable
                              onPress={() => handleRemoveCategoryRow(row.id)}
                              style={styles.removeBtn}
                              hitSlop={8}
                              accessibilityRole="button"
                              accessibilityLabel={`Remove category line ${idx + 1}`}
                            >
                              <Ionicons name="trash-outline" size={16} color={colors.red} />
                            </Pressable>
                          )}
                        </View>
                      </View>

                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        style={styles.catChipsRow}
                      >
                        {SPLIT_CATEGORIES.map((cat) => {
                          const selected = row.category === cat;
                          return (
                            <Pressable
                              key={cat}
                              style={[styles.catChip, selected && styles.catChipSelected]}
                              onPress={() =>
                                setCategoryRows((prev) =>
                                  prev.map((item) =>
                                    item.id === row.id ? { ...item, category: cat } : item
                                  )
                                )
                              }
                            >
                              <Text
                                style={[
                                  styles.catChipText,
                                  selected && styles.catChipTextSelected,
                                ]}
                              >
                                {cat}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </ScrollView>

                      <View style={styles.catInputsRow}>
                        <View style={styles.catAmountBox}>
                          <Text style={styles.rupeeMini}>₹</Text>
                          <TextInput
                            value={row.amount}
                            onChangeText={(val) =>
                              setCategoryRows((prev) =>
                                prev.map((item) =>
                                  item.id === row.id ? { ...item, amount: val } : item
                                )
                              )
                            }
                            keyboardType="decimal-pad"
                            placeholder="0"
                            placeholderTextColor={colors.muted}
                            style={styles.catAmountInput}
                            accessibilityLabel={`Amount for split line ${idx + 1}`}
                          />
                        </View>
                        <TextInput
                          value={row.note}
                          onChangeText={(val) =>
                            setCategoryRows((prev) =>
                              prev.map((item) =>
                                item.id === row.id ? { ...item, note: val } : item
                              )
                            )
                          }
                          placeholder="Label (optional)"
                          placeholderTextColor={colors.muted}
                          style={styles.catNoteInput}
                          accessibilityLabel={`Label for split line ${idx + 1}`}
                        />
                      </View>
                    </View>
                  ))}

                  <Pressable
                    style={styles.addCatLineBtn}
                    onPress={handleAddCategoryRow}
                    accessibilityRole="button"
                    accessibilityLabel="Add another category split line"
                  >
                    <Ionicons name="add-circle-outline" size={16} color={colors.primary} />
                    <Text style={styles.addCatLineText}>Add Another Category</Text>
                  </Pressable>
                </View>
              </>
            )}
          </ScrollView>

          {activeTab === "categories" && supportsCategorySplit && (
            <View style={styles.stickyFooter}>
              <Pressable
                onPress={() => void handleApplyCategorySplit()}
                disabled={!categoryValidation.valid || submitting}
                style={({ pressed }) => [
                  styles.applyShareBtn,
                  (!categoryValidation.valid || submitting) && styles.disabledAction,
                  pressed && { opacity: 0.85 },
                ]}
                accessibilityRole="button"
                accessibilityLabel="Save Category Split"
              >
                {submitting ? (
                  <ActivityIndicator size="small" color={colors.onPrimary} />
                ) : (
                  <>
                    <Ionicons name="git-branch-outline" size={18} color={colors.onPrimary} />
                    <Text style={styles.applyShareBtnText}>
                      Split into {categoryRows.length} Transactions
                    </Text>
                  </>
                )}
              </Pressable>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const createStyles = (colors: ThemeColors, isLight: boolean) => StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: isLight ? "rgba(15, 23, 42, 0.45)" : "rgba(0, 0, 0, 0.78)",
    justifyContent: "flex-end",
  },
  modalContainer: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: "92%",
    borderWidth: 1,
    borderColor: colors.border,
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === "ios" ? 38 : 22,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  headerLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginRight: 10,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.lightGreen,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 15,
    fontWeight: "900",
    color: colors.text,
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 11.5,
    color: colors.secondary,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  tabBar: {
    flexDirection: "row",
    backgroundColor: colors.cardElevated,
    borderRadius: 14,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 6,
    marginBottom: 14,
  },
  tabPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
  },
  tabPillActive: {
    backgroundColor: colors.primary,
  },
  tabPillText: {
    fontSize: 12,
    fontWeight: "800",
    color: colors.secondary,
  },
  tabPillTextActive: {
    color: colors.onPrimary,
  },
  scrollContent: {
    paddingBottom: 20,
    gap: 12,
  },
  inputSection: {
    flexDirection: "row",
    gap: 10,
  },
  inputBox: {
    flex: 1,
    backgroundColor: colors.cardElevated,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: "800",
    color: colors.muted,
    marginBottom: 4,
  },
  textInput: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.text,
  },
  amountInput: {
    fontSize: 16,
    color: colors.green,
    fontWeight: "900",
  },
  modeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  modeLabel: {
    fontSize: 10,
    fontWeight: "800",
    color: colors.muted,
    letterSpacing: 0.6,
  },
  modePills: {
    flexDirection: "row",
    backgroundColor: colors.cardElevated,
    borderRadius: 10,
    padding: 3,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 4,
  },
  modeChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
  },
  modeChipActive: {
    backgroundColor: colors.primary,
  },
  modeChipText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: colors.secondary,
  },
  modeChipTextActive: {
    color: colors.onPrimary,
    fontWeight: "800",
  },
  summaryBanner: {
    flexDirection: "row",
    backgroundColor: colors.cardElevated,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
  },
  summaryMetric: {
    flex: 1,
    alignItems: "center",
  },
  summaryDivider: {
    width: 1,
    height: 36,
    backgroundColor: colors.border,
  },
  summaryLabel: {
    fontSize: 9,
    fontWeight: "800",
    color: colors.secondary,
  },
  summaryAmount: {
    fontSize: 16,
    fontWeight: "900",
    color: colors.text,
    marginTop: 2,
  },
  warningBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.lightGold,
    borderWidth: 1,
    borderColor: isLight ? "rgba(217, 119, 6, 0.35)" : "rgba(245, 158, 11, 0.35)",
    borderRadius: 12,
    padding: 10,
  },
  warningText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.gold,
    flex: 1,
  },
  feedbackToast: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.lightGreen,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: isLight ? "rgba(5, 150, 105, 0.35)" : "rgba(16, 185, 129, 0.3)",
  },
  feedbackText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.green,
  },
  participantsSection: {
    backgroundColor: colors.cardElevated,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
  },
  sectionHeader: {
    fontSize: 10,
    fontWeight: "800",
    color: colors.muted,
    letterSpacing: 0.6,
  },
  participantRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 8,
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
    borderColor: colors.muted,
    alignItems: "center",
    justifyContent: "center",
  },
  checkCircleActive: {
    backgroundColor: colors.green,
    borderColor: colors.green,
  },
  participantName: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.text,
  },
  participantPaidText: {
    textDecorationLine: "line-through",
    color: colors.secondary,
  },
  participantShare: {
    fontSize: 11,
    color: colors.secondary,
    marginTop: 1,
  },
  participantRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  customAmtWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 8,
    height: 34,
    gap: 4,
  },
  rupeeMini: {
    fontSize: 12,
    fontWeight: "800",
    color: colors.secondary,
  },
  customAmtInput: {
    minWidth: 46,
    fontSize: 12.5,
    fontWeight: "800",
    color: colors.text,
    paddingVertical: 0,
  },
  fillChip: {
    backgroundColor: colors.lightBlue,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 7,
  },
  fillChipText: {
    fontSize: 10,
    fontWeight: "800",
    color: colors.primary,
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
    backgroundColor: colors.background,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 12.5,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
  },
  addPersonBtn: {
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  addPersonBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.text,
  },
  actionsBox: {
    marginTop: 4,
    gap: 10,
  },
  applyShareBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: 16,
  },
  disabledAction: {
    opacity: 0.45,
  },
  applyShareBtnText: {
    fontSize: 13.5,
    fontWeight: "900",
    color: colors.onPrimary,
  },
  shareBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: colors.lightBlue,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    paddingVertical: 13,
    borderRadius: 16,
  },
  shareBtnText: {
    fontSize: 13.5,
    fontWeight: "900",
    color: colors.primary,
  },
  splitHint: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.secondary,
    textAlign: "center",
  },
  catSummaryCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.cardElevated,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  catTxMerchant: {
    fontSize: 15,
    fontWeight: "900",
    color: colors.text,
  },
  catBalanceNote: {
    fontSize: 11,
    color: colors.secondary,
    marginTop: 3,
    lineHeight: 15,
  },
  catTotalPill: {
    backgroundColor: colors.lightBlue,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignItems: "flex-end",
  },
  catTotalLabel: {
    fontSize: 9,
    fontWeight: "800",
    color: colors.primary,
    letterSpacing: 0.6,
  },
  catTotalValue: {
    fontSize: 16,
    fontWeight: "900",
    color: colors.text,
    marginTop: 2,
  },
  balanceStatusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  balanceStatusOk: {
    backgroundColor: colors.lightGreen,
    borderColor: isLight ? "rgba(5, 150, 105, 0.3)" : "rgba(16, 185, 129, 0.3)",
  },
  balanceStatusWarn: {
    backgroundColor: colors.lightGold,
    borderColor: isLight ? "rgba(217, 119, 6, 0.35)" : "rgba(245, 158, 11, 0.35)",
  },
  balanceStatusText: {
    fontSize: 12,
    fontWeight: "800",
    flex: 1,
  },
  catRowCard: {
    backgroundColor: colors.background,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  catRowTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  catIndexText: {
    fontSize: 11,
    fontWeight: "800",
    color: colors.secondary,
  },
  catRowTopActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  catChipsRow: {
    flexDirection: "row",
  },
  catChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 9,
    backgroundColor: colors.cardElevated,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: 6,
  },
  catChipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  catChipText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.secondary,
  },
  catChipTextSelected: {
    color: colors.onPrimary,
    fontWeight: "800",
  },
  catInputsRow: {
    flexDirection: "row",
    gap: 8,
  },
  catAmountBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.cardElevated,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 10,
    height: 40,
    width: 112,
    gap: 4,
  },
  catAmountInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: "900",
    color: colors.green,
    paddingVertical: 0,
  },
  catNoteInput: {
    flex: 1,
    backgroundColor: colors.cardElevated,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 10,
    height: 40,
    fontSize: 12,
    color: colors.text,
  },
  addCatLineBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.borderStrong,
  },
  addCatLineText: {
    fontSize: 12.5,
    fontWeight: "800",
    color: colors.primary,
  },
  stickyFooter: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
