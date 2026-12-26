import React, { useEffect, useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTheme, ThemeColors } from "@/constants/theme";
import { formatINR } from "@/lib/finance";
import { useFinanceStore } from "@/lib/store";
import { FixedDeposit, Transaction } from "@/lib/types";
import { createId } from "@/lib/id";
import { showAlert, confirmAction } from "@/lib/dialog";
import {
  addMonthsToCalendarDate,
  calculateAccruedFdInterest,
  calculateEstimatedFdMaturity,
  formatCalendarDate,
  validateFixedDepositDraft,
} from "@/lib/fixedDeposits";

const FD_BANK_PRESETS = ["HDFC Bank", "SBI", "ICICI Bank", "Axis Bank", "Kotak Mahindra", "Bajaj Finance"];
const FD_RATE_PRESETS = ["6.50", "7.00", "7.25", "7.50", "8.00", "8.50"];
const FD_TENURE_PRESETS = [
  { label: "6M", months: 6 },
  { label: "1Y", months: 12 },
  { label: "18M", months: 18 },
  { label: "2Y", months: 24 },
  { label: "3Y", months: 36 },
  { label: "5Y · 80C", months: 60 },
];

export default function FixedDepositsScreen() {
  const { colors, isLight } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors, isLight]);
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();

  const {
    fixedDeposits,
    hideBalances,
    addFixedDeposit,
    updateFixedDeposit,
    deleteFixedDeposit,
    accounts,
    addTransaction,
  } = useFinanceStore();
  const mask = (v: number) => (hideBalances ? "••••••" : formatINR(v));

  const [showModal, setShowModal] = useState(false);
  const [editingFd, setEditingFd] = useState<FixedDeposit | null>(null);
  const [redeemFd, setRedeemFd] = useState<FixedDeposit | null>(null);
  const [redeemAccountId, setRedeemAccountId] = useState("");
  const [redeeming, setRedeeming] = useState(false);
  const [maturityManuallyEdited, setMaturityManuallyEdited] = useState(false);

  // Form States
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [depositAmount, setDepositAmount] = useState("");
  const [interestRate, setInterestRate] = useState("");
  const [compoundingFrequency, setCompoundingFrequency] = useState<
    "quarterly" | "monthly" | "cumulative" | "annual"
  >("quarterly");
  const [startDate, setStartDate] = useState("");
  const [maturityDate, setMaturityDate] = useState("");
  const [maturityAmount, setMaturityAmount] = useState("");
  const [periodicPayoutAmount, setPeriodicPayoutAmount] = useState("");
  const [autoRenewal, setAutoRenewal] = useState(false);
  const [payoutOption, setPayoutOption] = useState<
    "cumulative" | "monthly_payout" | "quarterly_payout"
  >("cumulative");
  const [taxSaver80C, setTaxSaver80C] = useState(false);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!showModal || maturityManuallyEdited) return;
    const p = Number(depositAmount);
    const r = Number(interestRate);
    const estimate = calculateEstimatedFdMaturity({
      principal: p,
      annualRate: r,
      compoundingFrequency,
      payoutOption,
      startDate,
      maturityDate,
    });
    if (!estimate) return;
    setMaturityAmount(String(estimate.maturityAmount));
    if (payoutOption !== "cumulative" && estimate.periodicPayoutAmount > 0) {
      setPeriodicPayoutAmount(String(estimate.periodicPayoutAmount));
    }
  }, [showModal, maturityManuallyEdited, depositAmount, interestRate, compoundingFrequency, payoutOption, startDate, maturityDate]);

  const applyEstimatedMaturity = () => {
    const estimate = calculateEstimatedFdMaturity({
      principal: Number(depositAmount),
      annualRate: Number(interestRate),
      compoundingFrequency,
      payoutOption,
      startDate,
      maturityDate,
    });
    if (!estimate) {
      showAlert("Missing Details", "Enter principal, interest rate, start date, and maturity date first.");
      return;
    }
    setMaturityManuallyEdited(false);
    setMaturityAmount(String(estimate.maturityAmount));
    if (payoutOption !== "cumulative" && estimate.periodicPayoutAmount > 0) {
      setPeriodicPayoutAmount(String(estimate.periodicPayoutAmount));
    }
  };

  const applyStartDateMonthsOffset = (monthsAgo: number) => {
    const base = new Date();
    base.setMonth(base.getMonth() - monthsAgo);
    const nextStart = formatCalendarDate(base);
    setStartDate(nextStart);
    if (!maturityDate || maturityDate <= nextStart) {
      setMaturityDate(addMonthsToCalendarDate(nextStart, taxSaver80C ? 60 : 12));
    }
  };

  const applyTenureMonths = (months: number) => {
    const baseStart = /^\d{4}-\d{2}-\d{2}$/.test(startDate) ? startDate : formatCalendarDate(new Date());
    if (!startDate) setStartDate(baseStart);
    setMaturityDate(addMonthsToCalendarDate(baseStart, months));
    if (months >= 60 && !taxSaver80C) {
      setTaxSaver80C(true);
    }
  };

  const openCreateModal = () => {
    const today = formatCalendarDate(new Date());
    setEditingFd(null);
    setMaturityManuallyEdited(false);
    setBankName("");
    setAccountNumber("");
    setDepositAmount("");
    setInterestRate("7.25");
    setCompoundingFrequency("quarterly");
    setStartDate(today);
    setMaturityDate(addMonthsToCalendarDate(today, 12));
    setMaturityAmount("");
    setPeriodicPayoutAmount("");
    setAutoRenewal(false);
    setPayoutOption("cumulative");
    setTaxSaver80C(false);
    setNotes("");

    setShowModal(true);
  };

  const openEditModal = (fd: FixedDeposit) => {
    setEditingFd(fd);
    setMaturityManuallyEdited(true);
    setBankName(fd.bankName);
    setAccountNumber(fd.accountNumber || "");
    setDepositAmount(String(fd.depositAmount));
    setInterestRate(String(fd.interestRate));
    setCompoundingFrequency(fd.compoundingFrequency);
    setStartDate(fd.startDate);
    setMaturityDate(fd.maturityDate);
    setMaturityAmount(String(fd.maturityAmount));
    setPeriodicPayoutAmount(fd.periodicPayoutAmount ? String(fd.periodicPayoutAmount) : "");
    setAutoRenewal(fd.autoRenewal);
    setPayoutOption(fd.payoutOption);
    setTaxSaver80C(!!fd.taxSaver80C);
    setNotes(fd.notes || "");

    setShowModal(true);
  };

  const handleSave = () => {
    const p = parseFloat(depositAmount);
    const r = parseFloat(interestRate);
    const matAmt = parseFloat(maturityAmount);
    const validation = validateFixedDepositDraft({
      bankName,
      depositAmount,
      interestRate,
      startDate,
      maturityDate,
      maturityAmount,
      payoutOption,
      periodicPayoutAmount,
      taxSaver80C,
    });
    if (!validation.valid) {
      showAlert("Check Fixed Deposit Details", validation.message);
      return;
    }

    const fdPayload: FixedDeposit = {
      id: editingFd ? editingFd.id : createId(),
      bankName: bankName.trim(),
      accountNumber: accountNumber.trim() || undefined,
      depositAmount: p,
      interestRate: r,
      compoundingFrequency,
      startDate,
      tenureMonths: validation.tenureMonths,
      maturityDate,
      maturityAmount: matAmt,
      periodicPayoutAmount: payoutOption === "cumulative" ? undefined : Number(periodicPayoutAmount),
      autoRenewal,
      payoutOption,
      taxSaver80C,
      notes: notes.trim() || undefined,
    };

    if (editingFd) {
      updateFixedDeposit(editingFd.id, fdPayload);
      showAlert("FD Updated", `${fdPayload.bankName} Fixed Deposit has been updated.`);
    } else {
      addFixedDeposit(fdPayload);
      showAlert("FD Added", `${fdPayload.bankName} Fixed Deposit of ${formatINR(p)} registered.`);
    }

    setShowModal(false);
  };

  const handleDelete = (id: string, name: string) => {
    void confirmAction({
      title: "Delete Fixed Deposit",
      message: `Are you sure you want to delete ${name}?`,
      confirmLabel: "Delete",
      destructive: true,
    }).then((confirmed) => {
      if (!confirmed) return;
      deleteFixedDeposit(id);
      showAlert("FD Deleted", `${name} deposit removed.`);
    });
  };

  const handleRedeemFd = (fd: FixedDeposit) => {
    const receivingAccounts = accounts.filter((account) => ["bank", "cash", "wallet"].includes(account.type));
    if (receivingAccounts.length === 0) {
      showAlert("No Receiving Account", "Add a bank, cash, or wallet account to record the maturity payout.");
      return;
    }
    const today = new Date();
    const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    if (todayKey < fd.maturityDate) {
      showAlert("Not Matured Yet", "FinanceOS cannot calculate early withdrawal penalties or the actual bank payout. Record the payout after the deposit matures.");
      return;
    }
    setRedeemAccountId(receivingAccounts.find((account) => account.type === "bank")?.id || receivingAccounts[0].id);
    setRedeemFd(fd);
  };

  const confirmRedeemFd = async () => {
    if (!redeemFd || redeeming) return;
    const receivingAccount = accounts.find((account) => account.id === redeemAccountId && ["bank", "cash", "wallet"].includes(account.type));
    if (!receivingAccount) {
      showAlert("Choose an Account", "Select a bank, cash, or wallet account for the payout.");
      return;
    }
    setRedeeming(true);
    const externalId = `fd-redemption:${redeemFd.id}`;
    try {
      const existing = useFinanceStore.getState().transactions.some((transaction) => transaction.externalId === externalId);
      if (!existing) {
        const transaction: Transaction = {
          id: createId(),
          accountId: receivingAccount.id,
          amount: redeemFd.maturityAmount,
          type: "income",
          category: "Investments",
          merchant: `${redeemFd.bankName} FD Maturity Payout`,
          note: `Recorded maturity payout for ${redeemFd.bankName} fixed deposit.`,
          date: new Date().toISOString(),
          paymentMethod: "Bank Transfer",
          source: "manual",
          externalId,
        };
        await addTransaction(transaction);
        const recorded = useFinanceStore.getState().transactions.some((item) => item.externalId === externalId);
        if (!recorded) throw new Error("The payout was not added to the ledger.");
      }
      deleteFixedDeposit(redeemFd.id);
      setRedeemFd(null);
      showAlert("Payout Recorded", `${formatINR(redeemFd.maturityAmount)} was recorded in ${receivingAccount.name}.`);
    } catch (error: any) {
      showAlert("Could Not Record Payout", error?.message || "The payout was not saved. The fixed deposit remains in your list.");
    } finally {
      setRedeeming(false);
    }
  };

  // Metrics
  const activeFds = fixedDeposits || [];
  const totalPrincipal = useMemo(
    () => activeFds.reduce((sum, fd) => sum + fd.depositAmount, 0),
    [activeFds]
  );
  const totalMaturityValue = useMemo(
    () => activeFds.reduce((sum, fd) => {
      const payoutMonths = fd.payoutOption === "monthly_payout" ? 1 : fd.payoutOption === "quarterly_payout" ? 3 : 0;
      const payoutCount = payoutMonths > 0 ? Math.floor(fd.tenureMonths / payoutMonths) : 0;
      return sum + fd.maturityAmount + (fd.periodicPayoutAmount || 0) * payoutCount;
    }, 0),
    [activeFds]
  );
  const totalInterestExpected = totalMaturityValue - totalPrincipal;

  return (
    <View style={s.container}>
      {/* Header */}
      <View style={[s.header, { paddingTop: Math.max(insets.top, 16) + 8 }]}>
        <Pressable
          style={s.backButton}
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace("/(tabs)/home");
            }
          }}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <View style={s.headerTitleWrap}>
          <Text style={s.headerTitle} numberOfLines={1}>Fixed Deposits (FDs)</Text>
          <Text style={s.headerSubtitle} numberOfLines={1}>Track balances and maturity dates</Text>
        </View>
        <Pressable
          style={s.addButton}
          onPress={openCreateModal}
          accessibilityRole="button"
          accessibilityLabel="Add Fixed Deposit"
        >
          <Ionicons name="add" size={22} color={colors.onPrimary} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[s.scrollContent, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Card */}
        <View style={s.heroCard}>
          <View style={s.heroTopRow}>
            <View style={s.heroIconWrap}>
              <Ionicons name="lock-closed" size={24} color={colors.gold} />
            </View>
            <View style={s.guaranteeBadge}>
              <Ionicons name="business-outline" size={12} color={colors.gold} />
              <Text style={s.guaranteeBadgeText}>TERM DEPOSITS</Text>
            </View>
          </View>

          <Text style={s.heroLabel}>TOTAL PRINCIPAL DEPOSITED</Text>
          <Text style={s.heroValue}>{mask(totalPrincipal)}</Text>

          {/* Metrics 3-Col Bar */}
          <View style={s.heroMetricsRow}>
            <View style={s.heroMetricItem}>
              <Text style={s.heroMetricLabel}>Expected return</Text>
              <Text style={[s.heroMetricVal, { color: colors.green }]}>
                {mask(totalMaturityValue)}
              </Text>
            </View>
            <View style={s.heroMetricDivider} />
            <View style={s.heroMetricItem}>
              <Text style={s.heroMetricLabel}>Expected interest</Text>
              <Text style={[s.heroMetricVal, { color: colors.primary }]}>
                {hideBalances ? "••••••" : `+${formatINR(totalInterestExpected)}`}
              </Text>
            </View>
            <View style={s.heroMetricDivider} />
            <View style={s.heroMetricItem}>
              <Text style={s.heroMetricLabel}>Active FDs</Text>
              <Text style={s.heroMetricVal}>{activeFds.length}</Text>
            </View>
          </View>
          <Text style={s.helperText}>Estimated from the amounts entered. FinanceOS does not verify FD terms with your bank.</Text>
        </View>

        {/* Section Header */}
        <View style={s.sectionHeaderRow}>
          <Text style={s.sectionTitle}>YOUR TERM DEPOSITS</Text>
          <Pressable onPress={openCreateModal} hitSlop={8}>
            <Text style={s.sectionActionText}>+ New FD</Text>
          </Pressable>
        </View>

        {/* List of FDs */}
        {activeFds.length === 0 ? (
          <View style={s.emptyCard}>
            <View style={s.emptyIconCircle}>
              <Ionicons name="receipt-outline" size={36} color={colors.secondary} />
            </View>
            <Text style={s.emptyTitle}>No Fixed Deposits Added</Text>
            <Text style={s.emptySubtitle}>
              Track your bank and NBFC term deposits, interest accruals, quarterly compounding, and
              maturity payouts in one secure place.
            </Text>
            <Pressable
              style={s.emptyAddButton}
              onPress={openCreateModal}
              accessibilityRole="button"
              accessibilityLabel="Add First FD"
            >
              <Ionicons name="add-circle" size={18} color={colors.onPrimary} />
              <Text style={s.emptyAddButtonText}>Add Your First Fixed Deposit</Text>
            </Pressable>
          </View>
        ) : (
          activeFds.map((fd) => {
            const accrual = calculateAccruedFdInterest(fd);
            const isMatured = accrual.status === "matured";
            const payoutMonths = fd.payoutOption === "monthly_payout" ? 1 : fd.payoutOption === "quarterly_payout" ? 3 : 0;
            const payoutCount = payoutMonths > 0 ? Math.floor(fd.tenureMonths / payoutMonths) : 0;
            const expectedReturn = fd.maturityAmount + (fd.periodicPayoutAmount || 0) * payoutCount;
            const expectedInterest = Math.max(0, expectedReturn - fd.depositAmount);

            return (
              <View key={fd.id} style={s.fdCard}>
                {/* FD Header */}
                <View style={s.fdHeaderRow}>
                  <View style={[s.fdBankInfo, { flex: 1, marginRight: 8 }]}>
                    <View style={s.bankIconCircle}>
                      <Ionicons name="business" size={18} color={colors.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.fdBankName} numberOfLines={1}>{fd.bankName}</Text>
                      <Text style={s.fdAccountNo} numberOfLines={1}>
                        {fd.accountNumber ? `A/C: ${fd.accountNumber}` : "Term Deposit"}
                      </Text>
                    </View>
                  </View>

                  <View style={s.rateBadge}>
                    <Text style={s.rateBadgeText}>{fd.interestRate}% p.a.</Text>
                  </View>
                </View>

                {/* Amounts Grid */}
                <View style={s.fdAmountsGrid}>
                  <View style={s.fdAmountBox}>
                    <Text style={s.fdAmountLabel}>Principal</Text>
                    <Text style={s.fdAmountVal} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{mask(fd.depositAmount)}</Text>
                  </View>
                  <View style={s.fdAmountDivider} />
                  <View style={s.fdAmountBox}>
                    <Text style={s.fdAmountLabel}>Maturity Amount</Text>
                    <Text style={[s.fdAmountVal, { color: colors.green }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
                      {mask(fd.maturityAmount)}
                    </Text>
                  </View>
                  <View style={s.fdAmountDivider} />
                  <View style={s.fdAmountBox}>
                    <Text style={s.fdAmountLabel}>Expected interest</Text>
                    <Text style={[s.fdAmountVal, { color: colors.primary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
                      {hideBalances ? "••••••" : `+${formatINR(expectedInterest)}`}
                    </Text>
                  </View>
                </View>

                <View style={s.accrualStrip}>
                  <Ionicons name="trending-up-outline" size={14} color={colors.green} />
                  <Text style={s.accrualStripText}>
                    {accrual.status === "upcoming"
                      ? `Deposit starts on ${fd.startDate}`
                      : isMatured
                      ? `Matured value: ${mask(accrual.accruedValue)}`
                      : `Est. accrued to date: ${hideBalances ? "••••••" : `+${formatINR(accrual.accruedInterest)} (value ~${formatINR(accrual.accruedValue)})`}`}
                  </Text>
                </View>

                {/* Progress Bar & Tenure */}
                <View style={s.tenureProgressWrap}>
                  <View style={s.progressBarTrack}>
                    <View
                      style={[
                        s.progressBarFill,
                        {
                          width: `${accrual.progressPercent}%`,
                          backgroundColor: isMatured ? colors.green : colors.primary,
                        },
                      ]}
                    />
                  </View>
                  <View style={s.progressLabelsRow}>
                    <Text style={[s.progressDateText, { textAlign: "left" }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                      Start {fd.startDate}
                    </Text>
                    <Text
                      style={[
                        s.progressRemainingText,
                        { color: isMatured ? colors.green : accrual.status === "upcoming" ? colors.primary : colors.gold, textAlign: "center" },
                      ]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.75}
                    >
                      {isMatured
                        ? "Matured"
                        : accrual.status === "upcoming"
                        ? "Starts soon"
                        : `${accrual.daysLeft}d left · ${accrual.progressPercent}%`}
                    </Text>
                    <Text style={[s.progressDateText, { textAlign: "right" }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                      Matures {fd.maturityDate}
                    </Text>
                  </View>
                </View>

                {/* Tags & Badges */}
                <View style={s.tagsRow}>
                  <View style={s.tagPill}>
                    <Text style={s.tagPillText}>
                      {fd.tenureMonths} Months ({fd.compoundingFrequency} compounding)
                    </Text>
                  </View>
                  <View style={s.tagPill}>
                    <Text style={s.tagPillText}>
                      Interest paid {fd.payoutOption === "cumulative" ? "at maturity" : fd.payoutOption === "monthly_payout" ? "monthly" : "quarterly"}
                    </Text>
                  </View>
                  {fd.taxSaver80C && (
                    <View style={[s.tagPill, { backgroundColor: "rgba(16, 185, 129, 0.15)" }]}>
                      <Text style={[s.tagPillText, { color: colors.green }]}>
                        Section 80C Tax-Saver
                      </Text>
                    </View>
                  )}
                  {fd.autoRenewal && (
                    <View style={[s.tagPill, { backgroundColor: "rgba(56, 189, 248, 0.15)" }]}>
                      <Text style={[s.tagPillText, { color: colors.primary }]}>
                        Renewal planned
                      </Text>
                    </View>
                  )}
                </View>

                {/* Notes if any */}
                {fd.notes ? <Text style={s.fdNotesText}>Note: {fd.notes}</Text> : null}

                {/* Card Actions */}
                <View style={s.fdCardActionsRow}>
                  <Pressable
                    style={[s.fdRedeemBtn, !isMatured && { opacity: 0.5 }]}
                    onPress={() => handleRedeemFd(fd)}
                    disabled={!isMatured}
                    accessibilityRole="button"
                    accessibilityLabel="Redeem FD to Bank Account"
                  >
                    <Ionicons name={isMatured ? "checkmark-done-circle" : "time-outline"} size={16} color={colors.green} />
                    <Text style={s.fdRedeemBtnText}>{isMatured ? "Record Maturity Payout" : "Available at Maturity"}</Text>
                  </Pressable>

                  <Pressable
                    style={s.fdEditBtn}
                    onPress={() => openEditModal(fd)}
                    accessibilityRole="button"
                    accessibilityLabel="Edit FD"
                  >
                    <Ionicons name="create-outline" size={16} color={colors.secondary} />
                    <Text style={s.fdEditBtnText}>Edit</Text>
                  </Pressable>

                  <Pressable
                    style={s.fdDeleteBtn}
                    onPress={() => handleDelete(fd.id, fd.bankName)}
                    accessibilityRole="button"
                    accessibilityLabel="Delete FD"
                  >
                    <Ionicons name="trash-outline" size={16} color={colors.red} />
                    <Text style={s.fdDeleteBtnText}>Delete</Text>
                  </Pressable>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Add / Edit Modal */}
      <Modal
        visible={showModal}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setShowModal(false)}
      >
        <KeyboardAvoidingView
          style={s.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <View style={[s.modalContainer, { paddingBottom: Math.max(insets.bottom, 16) + 12 }]}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>
                {editingFd ? "Edit Fixed Deposit" : "Add Fixed Deposit"}
              </Text>
              <Pressable
                onPress={() => setShowModal(false)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Close fixed deposit form"
              >
                <Ionicons name="close-circle" size={24} color={colors.secondary} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ maxHeight: Math.min(540, height * 0.68) }}>
              {/* Bank Name */}
              <Text style={s.inputLabel}>BANK / INSTITUTION *</Text>
              <TextInput
                style={s.textInput}
                placeholder="e.g. HDFC Bank, SBI, ICICI"
                placeholderTextColor={colors.muted}
                value={bankName}
                onChangeText={setBankName}
              />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.presetsRow}>
                {FD_BANK_PRESETS.map((bank) => (
                  <Pressable
                    key={bank}
                    style={[s.presetChip, bankName.trim() === bank && s.presetChipActive]}
                    onPress={() => setBankName(bank)}
                  >
                    <Text style={[s.presetChipText, bankName.trim() === bank && s.presetChipTextActive]}>{bank}</Text>
                  </Pressable>
                ))}
              </ScrollView>

              {/* Account / Certificate Number */}
              <Text style={s.inputLabel}>FD ACCOUNT / CERTIFICATE NUMBER</Text>
              <TextInput
                style={s.textInput}
                placeholder="e.g. FD-902188412"
                placeholderTextColor={colors.muted}
                value={accountNumber}
                onChangeText={setAccountNumber}
              />

              {/* Deposit Amount & Rate */}
              <View style={s.inputRow2}>
                <View style={{ flex: 1 }}>
                  <Text style={s.inputLabel}>DEPOSIT AMOUNT (₹) *</Text>
                  <TextInput
                    style={s.textInput}
                    keyboardType="numeric"
                    placeholder="e.g. 100000"
                    placeholderTextColor={colors.muted}
                    value={depositAmount}
                    onChangeText={setDepositAmount}
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={s.inputLabel}>INTEREST RATE (% P.A.) *</Text>
                  <TextInput
                    style={s.textInput}
                    keyboardType="numeric"
                    placeholder="e.g. 7.25"
                    placeholderTextColor={colors.muted}
                    value={interestRate}
                    onChangeText={setInterestRate}
                  />
                </View>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.presetsRow}>
                {FD_RATE_PRESETS.map((rate) => (
                  <Pressable
                    key={rate}
                    style={[s.presetChip, interestRate === rate && s.presetChipActive]}
                    onPress={() => setInterestRate(rate)}
                  >
                    <Text style={[s.presetChipText, interestRate === rate && s.presetChipTextActive]}>{rate}%</Text>
                  </Pressable>
                ))}
              </ScrollView>

              {/* Compounding Frequency */}
              <Text style={s.inputLabel}>COMPOUNDING FREQUENCY</Text>
              <View style={s.frequencyRow}>
                {(
                  [
                    { key: "quarterly", label: "Quarterly (Standard)" },
                    { key: "monthly", label: "Monthly" },
                    { key: "annual", label: "Annually" },
                  ] as const
                ).map((item) => (
                  <Pressable
                    key={item.key}
                    style={[
                      s.freqOption,
                      compoundingFrequency === item.key && s.freqOptionActive,
                    ]}
                    onPress={() => setCompoundingFrequency(item.key)}
                  >
                    <Text
                      style={[
                        s.freqOptionText,
                        compoundingFrequency === item.key && s.freqOptionTextActive,
                      ]}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={s.inputLabel}>INTEREST PAYOUT</Text>
              <View style={s.frequencyRow}>
                {([
                  { key: "cumulative", label: "At maturity" },
                  { key: "monthly_payout", label: "Monthly" },
                  { key: "quarterly_payout", label: "Quarterly" },
                ] as const).map((item) => (
                  <Pressable
                    key={item.key}
                    style={[s.freqOption, payoutOption === item.key && s.freqOptionActive]}
                    onPress={() => setPayoutOption(item.key)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: payoutOption === item.key }}
                    accessibilityLabel={`Interest paid ${item.label.toLowerCase()}`}
                  >
                    <Text style={[s.freqOptionText, payoutOption === item.key && s.freqOptionTextActive]}>{item.label}</Text>
                  </Pressable>
                ))}
              </View>

              {payoutOption !== "cumulative" && (
                <>
                  <Text style={s.inputLabel}>INTEREST PAID EACH {payoutOption === "monthly_payout" ? "MONTH" : "QUARTER"} (₹) *</Text>
                  <TextInput
                    style={s.textInput}
                    keyboardType="numeric"
                    placeholder="Enter the payout amount shown by your bank"
                    placeholderTextColor={colors.muted}
                    value={periodicPayoutAmount}
                    onChangeText={setPeriodicPayoutAmount}
                    accessibilityLabel="Interest amount paid each period"
                  />
                </>
              )}

              {/* Start Date Presets & Tenure Presets */}
              <Text style={s.inputLabel}>QUICK START DATE</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.presetsRow}>
                {[
                  { label: "Today", monthsAgo: 0 },
                  { label: "1M Ago", monthsAgo: 1 },
                  { label: "6M Ago", monthsAgo: 6 },
                  { label: "1Y Ago", monthsAgo: 12 },
                ].map((item) => (
                  <Pressable
                    key={item.label}
                    style={s.presetChip}
                    onPress={() => applyStartDateMonthsOffset(item.monthsAgo)}
                  >
                    <Text style={s.presetChipText}>{item.label}</Text>
                  </Pressable>
                ))}
              </ScrollView>

              <Text style={s.inputLabel}>TENURE PRESETS (SETS MATURITY DATE)</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.presetsRow}>
                {FD_TENURE_PRESETS.map((preset) => (
                  <Pressable
                    key={preset.label}
                    style={s.presetChip}
                    onPress={() => applyTenureMonths(preset.months)}
                  >
                    <Text style={s.presetChipText}>{preset.label}</Text>
                  </Pressable>
                ))}
              </ScrollView>

              {/* Start Date & Maturity Date */}
              <View style={s.inputRow2}>
                <View style={{ flex: 1 }}>
                  <Text style={s.inputLabel}>START DATE (YYYY-MM-DD) *</Text>
                  <TextInput
                    style={s.textInput}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={colors.muted}
                    value={startDate}
                    onChangeText={setStartDate}
                    accessibilityLabel="Fixed deposit start date, year month day"
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={s.inputLabel}>MATURITY DATE *</Text>
                  <TextInput
                    style={s.textInput}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={colors.muted}
                    value={maturityDate}
                    onChangeText={setMaturityDate}
                    accessibilityLabel="Fixed deposit maturity date, year month day"
                  />
                </View>
              </View>

              <View style={s.maturityLabelRow}>
                <Text style={[s.inputLabel, { marginBottom: 0 }]}>MATURITY AMOUNT (₹) *</Text>
                <Pressable onPress={applyEstimatedMaturity} hitSlop={8}>
                  <Text style={s.recalcText}>Auto-calculate estimate</Text>
                </Pressable>
              </View>
              <TextInput
                style={s.textInput}
                keyboardType="numeric"
                placeholder="Auto-calculated or enter bank maturity value"
                placeholderTextColor={colors.muted}
                value={maturityAmount}
                onChangeText={(text) => {
                  setMaturityManuallyEdited(true);
                  setMaturityAmount(text);
                }}
                accessibilityLabel="Fixed deposit maturity amount"
              />
              <Text style={s.helperText}>Calculated amounts are estimates. Enter the bank's quoted maturity amount for an exact record.</Text>
              {startDate && maturityDate && maturityDate > startDate ? (
                <Text style={s.helperText}>Term: {Math.max(1, Math.round((new Date(`${maturityDate}T00:00:00`).getTime() - new Date(`${startDate}T00:00:00`).getTime()) / (1000 * 60 * 60 * 24 * 30.4375)))} months</Text>
              ) : null}

              {/* Live Return Preview Card */}
              {payoutOption === "cumulative" && parseFloat(maturityAmount) > parseFloat(depositAmount) && (
                <View style={s.previewCard}>
                  <Ionicons name="sparkles" size={16} color={colors.green} />
                  <Text style={s.previewCardText}>
                    Expected Interest Gain:{" "}
                    <Text style={{ fontWeight: "900", color: colors.green }}>
                      {formatINR(
                        parseFloat(maturityAmount) - (parseFloat(depositAmount) || 0)
                      )}
                    </Text>
                  </Text>
                </View>
              )}

              {/* Toggles */}
              <View style={s.toggleRow}>
                <View style={{ flex: 1 }}>
                  <Text style={s.toggleLabel}>Tax-saver FD (80C)</Text>
                  <Text style={s.toggleSub}>Record only; tax eligibility is not verified</Text>
                </View>
                <Switch
                  value={taxSaver80C}
                  onValueChange={setTaxSaver80C}
                  thumbColor={taxSaver80C ? colors.green : colors.surfaceLight}
                  trackColor={{ false: colors.track, true: "rgba(16, 185, 129, 0.4)" }}
                />
              </View>

              <View style={s.toggleRow}>
                <View style={{ flex: 1 }}>
                  <Text style={s.toggleLabel}>Renewal planned</Text>
                  <Text style={s.toggleSub}>A note only; FinanceOS cannot instruct the bank</Text>
                </View>
                <Switch
                  value={autoRenewal}
                  onValueChange={setAutoRenewal}
                  thumbColor={autoRenewal ? colors.primary : colors.surfaceLight}
                  trackColor={{ false: colors.track, true: "rgba(56, 189, 248, 0.4)" }}
                />
              </View>

              {/* Notes */}
              <Text style={s.inputLabel}>NOTES / NOMINEE</Text>
              <TextInput
                style={s.textInput}
                placeholder="Add account details or a note"
                placeholderTextColor={colors.muted}
                value={notes}
                onChangeText={setNotes}
                accessibilityLabel="Fixed deposit notes or nominee"
              />
            </ScrollView>

            <View style={s.modalButtonsRow}>
              <Pressable
                style={[s.modalButton, { backgroundColor: colors.surface }]}
                onPress={() => setShowModal(false)}
                accessibilityRole="button"
                accessibilityLabel="Cancel fixed deposit form"
              >
                <Text style={[s.modalButtonText, { color: colors.text }]}>Cancel</Text>
              </Pressable>

              <Pressable
                style={[s.modalButton, { backgroundColor: colors.primary }]}
                onPress={handleSave}
                accessibilityRole="button"
                accessibilityLabel={editingFd ? "Save fixed deposit changes" : "Create fixed deposit"}
              >
                <Text style={[s.modalButtonText, { color: colors.onPrimary }]}>
                  {editingFd ? "Save Changes" : "Create FD"}
                </Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={!!redeemFd} transparent animationType="fade" onRequestClose={() => setRedeemFd(null)}>
        <View style={s.modalOverlay}>
          <View style={s.modalContainer}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Record maturity payout</Text>
              <Pressable onPress={() => setRedeemFd(null)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close payout form">
                <Ionicons name="close-circle" size={24} color={colors.secondary} />
              </Pressable>
            </View>
            {redeemFd ? (
              <>
                <Text style={s.helperText}>
                  This records the payout you received. FinanceOS does not contact the bank or verify the maturity amount.
                </Text>
                <Text style={s.inputLabel}>MATURITY AMOUNT</Text>
                <Text style={s.redeemAmount}>{formatINR(redeemFd.maturityAmount)}</Text>
                <Text style={s.inputLabel}>CREDIT TO ACCOUNT</Text>
                <ScrollView style={{ maxHeight: 210 }} showsVerticalScrollIndicator={false}>
                  {accounts.filter((account) => ["bank", "cash", "wallet"].includes(account.type)).map((account) => (
                    <Pressable
                      key={account.id}
                      onPress={() => setRedeemAccountId(account.id)}
                      accessibilityRole="button"
                      accessibilityLabel={`Credit maturity payout to ${account.name}`}
                      accessibilityState={{ selected: redeemAccountId === account.id }}
                      style={[s.redeemAccountChoice, redeemAccountId === account.id && s.redeemAccountChoiceSelected]}
                    >
                      <Text style={[s.accountChoiceName, redeemAccountId === account.id && { color: colors.primary }]}>{account.name}</Text>
                      <Text style={s.accountChoiceBalance}>{formatINR(account.balance)}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </>
            ) : null}
            <View style={s.modalButtonsRow}>
              <Pressable style={[s.modalButton, { backgroundColor: colors.surface }]} onPress={() => setRedeemFd(null)} disabled={redeeming}>
                <Text style={[s.modalButtonText, { color: colors.text }]}>Cancel</Text>
              </Pressable>
              <Pressable style={[s.modalButton, { backgroundColor: colors.primary }]} onPress={() => void confirmRedeemFd()} disabled={redeeming} accessibilityRole="button" accessibilityLabel="Record fixed deposit maturity payout">
                <Text style={[s.modalButtonText, { color: colors.onPrimary }]}>{redeeming ? "Recording…" : "Record payout"}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 20,
      paddingBottom: 14,
      backgroundColor: colors.backgroundElevated,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    backButton: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: colors.surface,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 12,
    },
    headerTitleWrap: {
      flex: 1,
      minWidth: 0,
    },
    headerTitle: {
      fontSize: 18,
      fontWeight: "800",
      color: colors.text,
      letterSpacing: -0.3,
    },
    headerSubtitle: {
      fontSize: 12,
      color: colors.secondary,
      marginTop: 2,
    },
    addButton: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
      marginLeft: 8,
    },
    scrollContent: {
      padding: 16,
      gap: 16,
    },
    heroCard: {
      backgroundColor: colors.cardElevated,
      borderRadius: 20,
      padding: 20,
      borderWidth: 1,
      borderColor: colors.border,
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.15,
      shadowRadius: 10,
      elevation: 4,
    },
    heroTopRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 12,
    },
    heroIconWrap: {
      width: 44,
      height: 44,
      borderRadius: 14,
      backgroundColor: "rgba(245, 158, 11, 0.15)",
      alignItems: "center",
      justifyContent: "center",
    },
    guaranteeBadge: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: "rgba(245, 158, 11, 0.12)",
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 20,
      gap: 6,
    },
    guaranteeBadgeText: {
      fontSize: 10,
      fontWeight: "800",
      color: colors.gold,
      letterSpacing: 0.3,
    },
    heroLabel: {
      fontSize: 11,
      fontWeight: "800",
      color: colors.secondary,
      letterSpacing: 0.8,
    },
    heroValue: {
      fontSize: 34,
      fontWeight: "900",
      color: colors.text,
      letterSpacing: -0.8,
      marginVertical: 4,
    },
    heroMetricsRow: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.surface,
      borderRadius: 14,
      paddingVertical: 10,
      paddingHorizontal: 14,
      marginTop: 14,
      justifyContent: "space-between",
    },
    heroMetricItem: {
      alignItems: "center",
      flex: 1,
    },
    heroMetricDivider: {
      width: 1,
      height: 24,
      backgroundColor: colors.border,
    },
    heroMetricLabel: {
      fontSize: 10,
      color: colors.secondary,
      fontWeight: "600",
    },
    heroMetricVal: {
      fontSize: 14,
      fontWeight: "800",
      color: colors.text,
      marginTop: 2,
    },
    sectionHeaderRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginTop: 8,
      paddingHorizontal: 4,
    },
    sectionTitle: {
      fontSize: 12,
      fontWeight: "800",
      color: colors.secondary,
      letterSpacing: 0.8,
    },
    sectionActionText: {
      fontSize: 12,
      fontWeight: "800",
      color: colors.primary,
    },
    emptyCard: {
      backgroundColor: colors.card,
      borderRadius: 18,
      padding: 28,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: colors.border,
      gap: 8,
    },
    emptyIconCircle: {
      width: 64,
      height: 64,
      borderRadius: 32,
      backgroundColor: colors.surface,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 6,
    },
    emptyTitle: {
      fontSize: 16,
      fontWeight: "800",
      color: colors.text,
    },
    emptySubtitle: {
      fontSize: 13,
      color: colors.secondary,
      textAlign: "center",
      lineHeight: 18,
      maxWidth: 300,
    },
    emptyAddButton: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.primary,
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderRadius: 12,
      marginTop: 10,
      gap: 8,
    },
    emptyAddButtonText: {
      fontSize: 13,
      fontWeight: "800",
      color: colors.onPrimary,
    },
    fdCard: {
      backgroundColor: colors.card,
      borderRadius: 18,
      padding: 16,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 12,
    },
    fdHeaderRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    fdBankInfo: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    bankIconCircle: {
      width: 38,
      height: 38,
      borderRadius: 12,
      backgroundColor: colors.surface,
      alignItems: "center",
      justifyContent: "center",
    },
    fdBankName: {
      fontSize: 15,
      fontWeight: "800",
      color: colors.text,
    },
    fdAccountNo: {
      fontSize: 11,
      color: colors.secondary,
      marginTop: 1,
    },
    rateBadge: {
      backgroundColor: "rgba(245, 158, 11, 0.15)",
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 10,
    },
    rateBadgeText: {
      fontSize: 12,
      fontWeight: "800",
      color: colors.gold,
    },
    fdAmountsGrid: {
      flexDirection: "row",
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: 10,
      alignItems: "center",
    },
    fdAmountBox: {
      flex: 1,
      alignItems: "center",
    },
    fdAmountDivider: {
      width: 1,
      height: 24,
      backgroundColor: colors.border,
    },
    fdAmountLabel: {
      fontSize: 10,
      fontWeight: "600",
      color: colors.secondary,
    },
    fdAmountVal: {
      fontSize: 13,
      fontWeight: "800",
      color: colors.text,
      marginTop: 2,
    },
    tenureProgressWrap: {
      gap: 4,
    },
    progressBarTrack: {
      height: 6,
      backgroundColor: colors.surface,
      borderRadius: 3,
      overflow: "hidden",
    },
    progressBarFill: {
      height: "100%",
      borderRadius: 3,
    },
    progressLabelsRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 4,
      marginTop: 2,
    },
    progressDateText: {
      flex: 1,
      minWidth: 0,
      flexShrink: 1,
      fontSize: 9,
      color: colors.secondary,
    },
    progressRemainingText: {
      flex: 1,
      minWidth: 0,
      flexShrink: 1,
      fontSize: 9,
      fontWeight: "700",
    },
    tagsRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 6,
    },
    tagPill: {
      backgroundColor: colors.surface,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 8,
    },
    tagPillText: {
      fontSize: 10,
      fontWeight: "600",
      color: colors.secondary,
    },
    fdNotesText: {
      fontSize: 11,
      color: colors.muted,
      fontStyle: "italic",
    },
    fdCardActionsRow: {
      flexDirection: "row",
      justifyContent: "flex-end",
      gap: 12,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      paddingTop: 10,
    },
    fdRedeemBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 8,
      backgroundColor: "rgba(16, 185, 129, 0.12)",
    },
    fdRedeemBtnText: {
      fontSize: 12,
      fontWeight: "700",
      color: colors.green,
    },
    fdEditBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 4,
    },
    fdEditBtnText: {
      fontSize: 12,
      fontWeight: "700",
      color: colors.secondary,
    },
    fdDeleteBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 4,
    },
    fdDeleteBtnText: {
      fontSize: 12,
      fontWeight: "700",
      color: colors.red,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: "rgba(0, 0, 0, 0.65)",
      justifyContent: "center",
      alignItems: "center",
      padding: 16,
    },
    modalContainer: {
      width: "100%",
      maxWidth: 480,
      backgroundColor: colors.cardElevated,
      borderRadius: 20,
      padding: 20,
      borderWidth: 1,
      borderColor: colors.border,
    },
    modalHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 14,
    },
    modalTitle: {
      fontSize: 18,
      fontWeight: "800",
      color: colors.text,
    },
    inputLabel: {
      fontSize: 10,
      fontWeight: "800",
      color: colors.secondary,
      marginBottom: 6,
      marginTop: 10,
      letterSpacing: 0.5,
    },
    textInput: {
      height: 46,
      backgroundColor: colors.surface,
      borderRadius: 12,
      paddingHorizontal: 12,
      fontSize: 13,
      color: colors.text,
      borderWidth: 1,
      borderColor: colors.border,
    },
    inputRow2: {
      flexDirection: "row",
      gap: 10,
    },
    frequencyRow: {
      flexDirection: "row",
      gap: 6,
    },
    freqOption: {
      flex: 1,
      paddingVertical: 8,
      borderRadius: 10,
      backgroundColor: colors.surface,
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
    },
    freqOptionActive: {
      backgroundColor: "rgba(56, 189, 248, 0.15)",
      borderColor: colors.primary,
    },
    freqOptionText: {
      fontSize: 11,
      fontWeight: "700",
      color: colors.secondary,
    },
    freqOptionTextActive: {
      color: colors.primary,
    },
    helperText: {
      color: colors.secondary,
      fontSize: 12,
      marginTop: -4,
      marginBottom: 10,
    },
    redeemAmount: {
      color: colors.green,
      fontSize: 22,
      fontWeight: "900",
      marginBottom: 6,
    },
    redeemAccountChoice: {
      minHeight: 48,
      borderRadius: 11,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 8,
      paddingHorizontal: 12,
    },
    redeemAccountChoiceSelected: {
      borderColor: colors.primary,
      backgroundColor: colors.surfaceLight,
    },
    accountChoiceName: {
      flex: 1,
      color: colors.text,
      fontSize: 12,
      fontWeight: "700",
    },
    accountChoiceBalance: {
      color: colors.secondary,
      fontSize: 11,
      marginLeft: 8,
    },
    previewCard: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: "rgba(16, 185, 129, 0.1)",
      padding: 10,
      borderRadius: 10,
      gap: 8,
      marginTop: 10,
      borderWidth: 1,
      borderColor: "rgba(16, 185, 129, 0.25)",
    },
    previewCardText: {
      fontSize: 12,
      color: colors.text,
    },
    toggleRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginTop: 12,
      paddingVertical: 4,
    },
    toggleLabel: {
      fontSize: 13,
      fontWeight: "700",
      color: colors.text,
    },
    toggleSub: {
      fontSize: 11,
      color: colors.secondary,
    },
    modalButtonsRow: {
      flexDirection: "row",
      gap: 10,
      marginTop: 16,
    },
    modalButton: {
      flex: 1,
      height: 46,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
    },
    modalButtonText: {
      fontSize: 14,
      fontWeight: "800",
    },
    presetsRow: {
      flexDirection: "row",
      gap: 6,
      paddingTop: 8,
      paddingBottom: 2,
    },
    presetChip: {
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 9,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    presetChipActive: {
      backgroundColor: "rgba(56, 189, 248, 0.15)",
      borderColor: colors.primary,
    },
    presetChipText: {
      fontSize: 11,
      fontWeight: "700",
      color: colors.secondary,
    },
    presetChipTextActive: {
      color: colors.primary,
    },
    maturityLabelRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginTop: 10,
      marginBottom: 6,
    },
    recalcText: {
      fontSize: 11,
      fontWeight: "800",
      color: colors.primary,
    },
    accrualStrip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: "rgba(16, 185, 129, 0.08)",
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: "rgba(16, 185, 129, 0.2)",
    },
    accrualStripText: {
      flex: 1,
      fontSize: 11,
      fontWeight: "700",
      color: colors.green,
    },
  });

