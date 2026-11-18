import React, { useMemo, useState } from "react";
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTheme, ThemeColors } from "@/constants/theme";
import { formatINR } from "@/lib/finance";
import { useFinanceStore } from "@/lib/store";
import { FixedDeposit } from "@/lib/types";
import { createId } from "@/lib/id";

const POPULAR_BANKS = [
  "State Bank of India (SBI)",
  "HDFC Bank",
  "ICICI Bank",
  "Axis Bank",
  "Kotak Mahindra Bank",
  "Punjab National Bank",
  "Post Office Time Deposit",
  "Bajaj Finance",
];

export default function FixedDepositsScreen() {
  const { colors, isLight } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors, isLight]);
  const insets = useSafeAreaInsets();

  const {
    fixedDeposits,
    addFixedDeposit,
    updateFixedDeposit,
    deleteFixedDeposit,
  } = useFinanceStore();

  const [showModal, setShowModal] = useState(false);
  const [editingFd, setEditingFd] = useState<FixedDeposit | null>(null);

  // Form States
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [depositAmount, setDepositAmount] = useState("");
  const [interestRate, setInterestRate] = useState("");
  const [compoundingFrequency, setCompoundingFrequency] = useState<
    "quarterly" | "monthly" | "cumulative" | "annual"
  >("quarterly");
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [tenureMonths, setTenureMonths] = useState("12");
  const [maturityDate, setMaturityDate] = useState("");
  const [maturityAmount, setMaturityAmount] = useState("");
  const [autoRenewal, setAutoRenewal] = useState(false);
  const [payoutOption, setPayoutOption] = useState<
    "cumulative" | "monthly_payout" | "quarterly_payout"
  >("cumulative");
  const [taxSaver80C, setTaxSaver80C] = useState(false);
  const [notes, setNotes] = useState("");

  // Auto-calculate maturity date and maturity amount
  const calculateCompoundInterest = (
    p: number,
    r: number,
    months: number,
    freq: "quarterly" | "monthly" | "cumulative" | "annual"
  ) => {
    if (isNaN(p) || p <= 0 || isNaN(r) || r <= 0 || isNaN(months) || months <= 0) {
      return { maturity: 0, interest: 0 };
    }

    const t = months / 12; // years
    let n = 4; // default quarterly compounding
    if (freq === "monthly") n = 12;
    if (freq === "annual") n = 1;
    if (freq === "cumulative") n = 4;

    const ratePerPeriod = r / 100 / n;
    const totalPeriods = n * t;
    const a = p * Math.pow(1 + ratePerPeriod, totalPeriods);
    const maturity = Math.round(a);
    const interest = Math.round(a - p);

    return { maturity, interest };
  };

  const handleTenureOrRateChange = (
    amtStr: string,
    rateStr: string,
    tenureStr: string,
    startStr: string,
    freq = compoundingFrequency
  ) => {
    const p = parseFloat(amtStr);
    const r = parseFloat(rateStr);
    const m = parseInt(tenureStr, 10);

    // Compute maturity date
    if (startStr && !isNaN(m) && m > 0) {
      try {
        const d = new Date(startStr);
        d.setMonth(d.getMonth() + m);
        setMaturityDate(d.toISOString().slice(0, 10));
      } catch {}
    }

    // Compute compound interest maturity value
    const { maturity } = calculateCompoundInterest(p, r, m, freq);
    if (maturity > 0) {
      setMaturityAmount(String(maturity));
    }
  };

  const openCreateModal = () => {
    setEditingFd(null);
    setBankName("HDFC Bank");
    setAccountNumber("");
    setDepositAmount("100000");
    setInterestRate("7.25");
    setCompoundingFrequency("quarterly");
    const today = new Date().toISOString().slice(0, 10);
    setStartDate(today);
    setTenureMonths("12");

    const futureDate = new Date();
    futureDate.setFullYear(futureDate.getFullYear() + 1);
    setMaturityDate(futureDate.toISOString().slice(0, 10));

    const { maturity } = calculateCompoundInterest(100000, 7.25, 12, "quarterly");
    setMaturityAmount(String(maturity));
    setAutoRenewal(true);
    setPayoutOption("cumulative");
    setTaxSaver80C(false);
    setNotes("");

    setShowModal(true);
  };

  const openEditModal = (fd: FixedDeposit) => {
    setEditingFd(fd);
    setBankName(fd.bankName);
    setAccountNumber(fd.accountNumber || "");
    setDepositAmount(String(fd.depositAmount));
    setInterestRate(String(fd.interestRate));
    setCompoundingFrequency(fd.compoundingFrequency);
    setStartDate(fd.startDate);
    setTenureMonths(String(fd.tenureMonths));
    setMaturityDate(fd.maturityDate);
    setMaturityAmount(String(fd.maturityAmount));
    setAutoRenewal(fd.autoRenewal);
    setPayoutOption(fd.payoutOption);
    setTaxSaver80C(!!fd.taxSaver80C);
    setNotes(fd.notes || "");

    setShowModal(true);
  };

  const handleSave = () => {
    const p = parseFloat(depositAmount);
    const r = parseFloat(interestRate);
    const m = parseInt(tenureMonths, 10);
    const matAmt = parseFloat(maturityAmount);

    if (!bankName.trim()) {
      Alert.alert("Missing Bank", "Please enter the bank or financial institution name.");
      return;
    }
    if (isNaN(p) || p <= 0) {
      Alert.alert("Invalid Amount", "Please enter a valid deposit amount.");
      return;
    }
    if (isNaN(r) || r <= 0) {
      Alert.alert("Invalid Rate", "Please enter a valid annual interest rate.");
      return;
    }
    if (isNaN(m) || m <= 0) {
      Alert.alert("Invalid Tenure", "Please enter the tenure in months.");
      return;
    }

    const finalMaturity =
      !isNaN(matAmt) && matAmt > 0
        ? matAmt
        : calculateCompoundInterest(p, r, m, compoundingFrequency).maturity;

    const fdPayload: FixedDeposit = {
      id: editingFd ? editingFd.id : createId(),
      bankName: bankName.trim(),
      accountNumber: accountNumber.trim() || undefined,
      depositAmount: p,
      interestRate: r,
      compoundingFrequency,
      startDate: startDate || new Date().toISOString().slice(0, 10),
      tenureMonths: m,
      maturityDate: maturityDate || new Date().toISOString().slice(0, 10),
      maturityAmount: finalMaturity,
      autoRenewal,
      payoutOption,
      taxSaver80C,
      notes: notes.trim() || undefined,
    };

    if (editingFd) {
      updateFixedDeposit(editingFd.id, fdPayload);
      Alert.alert("FD Updated", `${fdPayload.bankName} Fixed Deposit has been updated.`);
    } else {
      addFixedDeposit(fdPayload);
      Alert.alert("FD Added", `${fdPayload.bankName} Fixed Deposit of ${formatINR(p)} registered.`);
    }

    setShowModal(false);
  };

  const handleDelete = (id: string, name: string) => {
    const proceed = () => {
      deleteFixedDeposit(id);
      Alert.alert("FD Deleted", `${name} deposit removed.`);
    };

    if (Platform.OS === "web") {
      if (window.confirm(`Delete ${name} Fixed Deposit?`)) proceed();
    } else {
      Alert.alert("Delete Fixed Deposit", `Are you sure you want to delete ${name}?`, [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: proceed },
      ]);
    }
  };

  // Metrics
  const activeFds = fixedDeposits || [];
  const totalPrincipal = useMemo(
    () => activeFds.reduce((sum, fd) => sum + fd.depositAmount, 0),
    [activeFds]
  );
  const totalMaturityValue = useMemo(
    () => activeFds.reduce((sum, fd) => sum + fd.maturityAmount, 0),
    [activeFds]
  );
  const totalInterestExpected = totalMaturityValue - totalPrincipal;

  // Accrued interest to date
  const totalAccruedInterest = useMemo(() => {
    const today = new Date().getTime();
    return activeFds.reduce((sum, fd) => {
      const start = new Date(fd.startDate).getTime();
      const end = new Date(fd.maturityDate).getTime();
      if (today <= start) return sum;
      const totalSpan = Math.max(1, end - start);
      const elapsedSpan = Math.min(totalSpan, today - start);
      const fraction = elapsedSpan / totalSpan;
      const totalFdInterest = Math.max(0, fd.maturityAmount - fd.depositAmount);
      return sum + Math.round(totalFdInterest * fraction);
    }, 0);
  }, [activeFds]);

  return (
    <View style={s.container}>
      {/* Header */}
      <View style={[s.header, { paddingTop: Math.max(insets.top, 16) }]}>
        <Pressable
          style={s.backButton}
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/home"))}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <View style={s.headerTitleWrap}>
          <Text style={s.headerTitle}>Fixed Deposits (FDs)</Text>
          <Text style={s.headerSubtitle}>Guaranteed Term Wealth & Accruals</Text>
        </View>
        <Pressable
          style={s.addButton}
          onPress={openCreateModal}
          accessibilityRole="button"
          accessibilityLabel="Add Fixed Deposit"
        >
          <Ionicons name="add" size={22} color="#FFFFFF" />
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
              <Ionicons name="shield-checkmark" size={12} color={colors.gold} />
              <Text style={s.guaranteeBadgeText}>DICGC INSURED (UP TO ₹5L)</Text>
            </View>
          </View>

          <Text style={s.heroLabel}>TOTAL PRINCIPAL DEPOSITED</Text>
          <Text style={s.heroValue}>{formatINR(totalPrincipal)}</Text>

          {/* Metrics 3-Col Bar */}
          <View style={s.heroMetricsRow}>
            <View style={s.heroMetricItem}>
              <Text style={s.heroMetricLabel}>Maturity Value</Text>
              <Text style={[s.heroMetricVal, { color: colors.green }]}>
                {formatINR(totalMaturityValue)}
              </Text>
            </View>
            <View style={s.heroMetricDivider} />
            <View style={s.heroMetricItem}>
              <Text style={s.heroMetricLabel}>Accrued Interest</Text>
              <Text style={[s.heroMetricVal, { color: colors.primary }]}>
                +{formatINR(totalAccruedInterest)}
              </Text>
            </View>
            <View style={s.heroMetricDivider} />
            <View style={s.heroMetricItem}>
              <Text style={s.heroMetricLabel}>Active FDs</Text>
              <Text style={s.heroMetricVal}>{activeFds.length}</Text>
            </View>
          </View>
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
              <Ionicons name="add-circle" size={18} color="#FFFFFF" />
              <Text style={s.emptyAddButtonText}>Add Your First Fixed Deposit</Text>
            </Pressable>
          </View>
        ) : (
          activeFds.map((fd) => {
            const start = new Date(fd.startDate).getTime();
            const end = new Date(fd.maturityDate).getTime();
            const today = new Date().getTime();
            const totalSpan = Math.max(1, end - start);
            const elapsedSpan = Math.min(totalSpan, Math.max(0, today - start));
            const progressPercent = Math.min(100, Math.round((elapsedSpan / totalSpan) * 100));

            const daysLeft = Math.max(
              0,
              Math.ceil((end - today) / (1000 * 60 * 60 * 24))
            );
            const isMatured = today >= end;

            const totalFdInterest = Math.max(0, fd.maturityAmount - fd.depositAmount);
            const accrued = Math.round(totalFdInterest * (progressPercent / 100));

            return (
              <View key={fd.id} style={s.fdCard}>
                {/* FD Header */}
                <View style={s.fdHeaderRow}>
                  <View style={s.fdBankInfo}>
                    <View style={s.bankIconCircle}>
                      <Ionicons name="business" size={18} color={colors.primary} />
                    </View>
                    <View>
                      <Text style={s.fdBankName}>{fd.bankName}</Text>
                      <Text style={s.fdAccountNo}>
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
                    <Text style={s.fdAmountVal}>{formatINR(fd.depositAmount)}</Text>
                  </View>
                  <View style={s.fdAmountDivider} />
                  <View style={s.fdAmountBox}>
                    <Text style={s.fdAmountLabel}>Maturity Amount</Text>
                    <Text style={[s.fdAmountVal, { color: colors.green }]}>
                      {formatINR(fd.maturityAmount)}
                    </Text>
                  </View>
                  <View style={s.fdAmountDivider} />
                  <View style={s.fdAmountBox}>
                    <Text style={s.fdAmountLabel}>Accrued</Text>
                    <Text style={[s.fdAmountVal, { color: colors.primary }]}>
                      +{formatINR(accrued)}
                    </Text>
                  </View>
                </View>

                {/* Progress Bar & Tenure */}
                <View style={s.tenureProgressWrap}>
                  <View style={s.progressBarTrack}>
                    <View
                      style={[
                        s.progressBarFill,
                        {
                          width: `${progressPercent}%`,
                          backgroundColor: isMatured ? colors.green : colors.primary,
                        },
                      ]}
                    />
                  </View>
                  <View style={s.progressLabelsRow}>
                    <Text style={s.progressDateText}>
                      Start: {fd.startDate}
                    </Text>
                    <Text
                      style={[
                        s.progressRemainingText,
                        { color: isMatured ? colors.green : colors.gold },
                      ]}
                    >
                      {isMatured ? "Matured" : `${daysLeft} days left (${progressPercent}%)`}
                    </Text>
                    <Text style={s.progressDateText}>
                      Maturity: {fd.maturityDate}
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
                        Auto-Renewal ON
                      </Text>
                    </View>
                  )}
                </View>

                {/* Notes if any */}
                {fd.notes ? <Text style={s.fdNotesText}>Note: {fd.notes}</Text> : null}

                {/* Card Actions */}
                <View style={s.fdCardActionsRow}>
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
      <Modal visible={showModal} transparent animationType="slide">
        <View style={s.modalOverlay}>
          <View style={s.modalContainer}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>
                {editingFd ? "Edit Fixed Deposit" : "Add Fixed Deposit"}
              </Text>
              <Pressable onPress={() => setShowModal(false)} hitSlop={10}>
                <Ionicons name="close-circle" size={24} color={colors.secondary} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 520 }}>
              {/* Bank Name */}
              <Text style={s.inputLabel}>BANK / INSTITUTION *</Text>
              <TextInput
                style={s.textInput}
                placeholder="e.g. HDFC Bank, SBI, ICICI"
                placeholderTextColor={colors.muted}
                value={bankName}
                onChangeText={setBankName}
              />

              {/* Popular Banks Quick Select */}
              <View style={s.quickBankRow}>
                {POPULAR_BANKS.slice(0, 4).map((b) => (
                  <Pressable
                    key={b}
                    style={[
                      s.quickBankChip,
                      bankName === b && { borderColor: colors.primary, backgroundColor: colors.surfaceLight },
                    ]}
                    onPress={() => setBankName(b)}
                  >
                    <Text style={s.quickBankText}>{b.split(" ")[0]}</Text>
                  </Pressable>
                ))}
              </View>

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
                    onChangeText={(val) => {
                      setDepositAmount(val);
                      handleTenureOrRateChange(val, interestRate, tenureMonths, startDate);
                    }}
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
                    onChangeText={(val) => {
                      setInterestRate(val);
                      handleTenureOrRateChange(depositAmount, val, tenureMonths, startDate);
                    }}
                  />
                </View>
              </View>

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
                    onPress={() => {
                      setCompoundingFrequency(item.key);
                      handleTenureOrRateChange(
                        depositAmount,
                        interestRate,
                        tenureMonths,
                        startDate,
                        item.key
                      );
                    }}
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

              {/* Start Date & Tenure */}
              <View style={s.inputRow2}>
                <View style={{ flex: 1 }}>
                  <Text style={s.inputLabel}>START DATE (YYYY-MM-DD) *</Text>
                  <TextInput
                    style={s.textInput}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={colors.muted}
                    value={startDate}
                    onChangeText={(val) => {
                      setStartDate(val);
                      handleTenureOrRateChange(depositAmount, interestRate, tenureMonths, val);
                    }}
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={s.inputLabel}>TENURE (MONTHS) *</Text>
                  <TextInput
                    style={s.textInput}
                    keyboardType="numeric"
                    placeholder="e.g. 12"
                    placeholderTextColor={colors.muted}
                    value={tenureMonths}
                    onChangeText={(val) => {
                      setTenureMonths(val);
                      handleTenureOrRateChange(depositAmount, interestRate, val, startDate);
                    }}
                  />
                </View>
              </View>

              {/* Maturity Date & Maturity Amount */}
              <View style={s.inputRow2}>
                <View style={{ flex: 1 }}>
                  <Text style={s.inputLabel}>MATURITY DATE *</Text>
                  <TextInput
                    style={s.textInput}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={colors.muted}
                    value={maturityDate}
                    onChangeText={setMaturityDate}
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={s.inputLabel}>MATURITY AMOUNT (₹) *</Text>
                  <TextInput
                    style={s.textInput}
                    keyboardType="numeric"
                    placeholder="Auto-calculated"
                    placeholderTextColor={colors.muted}
                    value={maturityAmount}
                    onChangeText={setMaturityAmount}
                  />
                </View>
              </View>

              {/* Live Return Preview Card */}
              {parseFloat(maturityAmount) > parseFloat(depositAmount) && (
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
                  <Text style={s.toggleLabel}>Section 80C Tax-Saver FD</Text>
                  <Text style={s.toggleSub}>5-year lock-in with tax deductions</Text>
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
                  <Text style={s.toggleLabel}>Auto-Renewal on Maturity</Text>
                  <Text style={s.toggleSub}>Reinvest principal + interest</Text>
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
                placeholder="e.g. Nominee: Spouse, Goal: Car downpayment"
                placeholderTextColor={colors.muted}
                value={notes}
                onChangeText={setNotes}
              />
            </ScrollView>

            <View style={s.modalButtonsRow}>
              <Pressable
                style={[s.modalButton, { backgroundColor: colors.surface }]}
                onPress={() => setShowModal(false)}
              >
                <Text style={[s.modalButtonText, { color: colors.text }]}>Cancel</Text>
              </Pressable>

              <Pressable
                style={[s.modalButton, { backgroundColor: colors.primary }]}
                onPress={handleSave}
              >
                <Text style={[s.modalButtonText, { color: "#FFFFFF" }]}>
                  {editingFd ? "Save Changes" : "Create FD"}
                </Text>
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
      color: "#FFFFFF",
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
      marginTop: 2,
    },
    progressDateText: {
      fontSize: 10,
      color: colors.secondary,
    },
    progressRemainingText: {
      fontSize: 10,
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
    quickBankRow: {
      flexDirection: "row",
      gap: 6,
      marginTop: 6,
    },
    quickBankChip: {
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 8,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    quickBankText: {
      fontSize: 10,
      fontWeight: "700",
      color: colors.secondary,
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
  });

