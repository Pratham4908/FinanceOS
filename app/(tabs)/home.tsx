import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTheme, ThemeColors } from "@/constants/theme";
import {
  formatINR,
  formatCurrency,
  formatCompactINR,
  formatDateIndian,
  monthlyCashFlow,
  netWorth,
  totalAssets,
  totalLiabilities,
} from "@/lib/finance";
import { useFinanceStore } from "@/lib/store";
import { Transaction } from "@/lib/types";
import { BrandLogo } from "@/components/BrandLogo";
import { OnboardingModal } from "@/components/OnboardingModal";
import { AnimatedNumber } from "@/components/AnimatedNumber";
import { AppUpdateModal } from "@/components/AppUpdateModal";
import { checkForAppUpdate, AppUpdateManifest } from "@/lib/appUpdater";
import * as Haptics from "expo-haptics";

import {
  SUPPORTED_FIPS,
  initiateAAConsent,
  authorizeAndFetchAA,
  DiscoveredAccount,
} from "@/lib/accountAggregator";
import {
  parseBankStatement,
  importParsedStatement,
  ParsedStatementResult,
} from "@/lib/statementParser";
import {
  parseFinancialSMS,
  importParsedSMSAlert,
  checkClipboardForFinancialSMS,
  SAMPLE_INDIAN_SMS_ALERTS,
  ParsedSMSAlert,
} from "@/lib/smsTracker";

const EXPENSE_CATEGORIES = [
  "Food & Dining",
  "Groceries",
  "Shopping",
  "Bills & Utilities",
  "Transport",
  "Entertainment",
  "Health",
  "Rent",
  "Other",
];

const INCOME_CATEGORIES = [
  "Salary",
  "Freelance",
  "Investments",
  "Rental",
  "Gift",
  "Refund",
  "Other",
];

interface UndoState {
  message: string;
  txId?: string;
  snapshotTx?: Transaction;
  type: "add" | "delete";
}

export default function Home() {
  const { colors, isLight } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors, isLight]);
  const {
    accounts,
    transactions,
    assets,
    liabilities,
    budgets,
    holdings,
    recurring,
    alerts,
    fixedDeposits,
    refreshTransactions,
    refreshAccounts,
    isPremium,
    subscriptionTier,
    isAutoSyncing,
    triggerFullFinancialSync,
    hasCompletedOnboarding,
    completeOnboarding,
    hideBalances,
    toggleHideBalances,
    addTransaction,
    deleteTransaction,
    addTransfer,
  } = useFinanceStore();

  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [liveClipboardAlert, setLiveClipboardAlert] = useState<ParsedSMSAlert | null>(null);

  // Undo Toast state
  const [undoToast, setUndoToast] = useState<UndoState | null>(null);

  // Fast Add Transaction Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [txType, setTxType] = useState<"expense" | "income">("expense");
  const [txAmount, setTxAmount] = useState("");
  const [txCategory, setTxCategory] = useState("Food & Dining");
  const [txAccountId, setTxAccountId] = useState(accounts[0]?.id || "a1");
  const [txMerchant, setTxMerchant] = useState("");

  // Fast Transfer Modal State
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferFromId, setTransferFromId] = useState(accounts[0]?.id || "a1");
  const [transferToId, setTransferToId] = useState(accounts[1]?.id || accounts[0]?.id || "a1");
  const [transferAmount, setTransferAmount] = useState("");
  const [transferNote, setTransferNote] = useState("");

  // Introducing Reminders Modal State
  const [showRemindersModal, setShowRemindersModal] = useState(false);

  // Modal States for Indian FinTech Integrations
  const [showAAModal, setShowAAModal] = useState(false);
  const [aaStep, setAaStep] = useState<"select_bank" | "verify_code">("select_bank");
  const [selectedBank, setSelectedBank] = useState(SUPPORTED_FIPS[0]);
  const [mobileInput, setMobileInput] = useState("");
  const [securityCode, setSecurityCode] = useState("");
  const [aaLoading, setAaLoading] = useState(false);
  const [aaConsentHandle, setAaConsentHandle] = useState("");
  const [discoveredAccounts, setDiscoveredAccounts] = useState<DiscoveredAccount[]>([]);

  // Statement Parser Modal State
  const [showStatementModal, setShowStatementModal] = useState(false);
  const [statementText, setStatementText] = useState("");
  const [parsedStatement, setParsedStatement] = useState<ParsedStatementResult | null>(null);
  const [stmtLoading, setStmtLoading] = useState(false);

  // SMS Tracker Modal State
  const [showSmsModal, setShowSmsModal] = useState(false);
  const [smsInput, setSmsInput] = useState("");
  const [parsedSms, setParsedSms] = useState<ParsedSMSAlert | null>(null);

  // In-App APK Auto-Update State
  const [updateManifest, setUpdateManifest] = useState<AppUpdateManifest | null>(null);
  const [showUpdateModal, setShowUpdateModal] = useState(false);

  // Visual Mockup Interactive States
  const [weeklyTab, setWeeklyTab] = useState<"expense" | "income">("expense");
  const [selectedWeek, setSelectedWeek] = useState("W44");
  const [autoPlan, setAutoPlan] = useState({
    rent: 40,
    groceries: 20,
    leisure: 15,
    savings: 15,
    investments: 10,
  });
  const [dailyHabits, setDailyHabits] = useState({
    checkBalance: true,
    noZeroSpend: false,
  });

  const greeting = useMemo(() => {
    const hr = new Date().getHours();
    if (hr < 12) return "Good Morning";
    if (hr < 17) return "Good Afternoon";
    return "Good Evening";
  }, []);

  useEffect(() => {
    void checkClipboardForFinancialSMS().then(setLiveClipboardAlert);
    // Silent check for app update on startup
    void checkForAppUpdate().then((res) => {
      if (res.updateAvailable && res.manifest) {
        setUpdateManifest(res.manifest);
        setShowUpdateModal(true);
      }
    }).catch(() => {});
  }, []);

  // Update default account selection when accounts change
  useEffect(() => {
    if (accounts.length > 0) {
      if (!txAccountId || !accounts.some((a) => a.id === txAccountId)) {
        setTxAccountId(accounts[0].id);
      }
      if (!transferFromId || !accounts.some((a) => a.id === transferFromId)) {
        setTransferFromId(accounts[0].id);
      }
      if (!transferToId || transferToId === transferFromId) {
        const other = accounts.find((a) => a.id !== transferFromId);
        if (other) setTransferToId(other.id);
      }
    }
  }, [accounts, txAccountId, transferFromId, transferToId]);

  // Auto-dismiss undo toast after 5 seconds
  useEffect(() => {
    if (!undoToast) return;
    const timer = setTimeout(() => {
      setUndoToast(null);
    }, 5000);
    return () => clearTimeout(timer);
  }, [undoToast]);

  const refresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        refreshTransactions(),
        refreshAccounts(),
        triggerFullFinancialSync().catch(() => {}),
        checkClipboardForFinancialSMS().then(setLiveClipboardAlert).catch(() => {}),
        checkForAppUpdate().then((res) => {
          if (res.updateAvailable && res.manifest) {
            setUpdateManifest(res.manifest);
            setShowUpdateModal(true);
          }
        }).catch(() => {}),
      ]);
    } finally {
      setRefreshing(false);
    }
  };

  const metrics = useMemo(() => {
    const nw = netWorth(accounts, assets, liabilities);
    const assetsTotal = totalAssets(accounts, assets);
    const liabilitiesTotal = totalLiabilities(accounts, liabilities);
    const cf = monthlyCashFlow(transactions, new Date());
    const savings = cf.income - cf.expenses;
    const savingsRate = cf.income ? (savings / cf.income) * 100 : 0;

    const investmentValue = holdings.reduce(
      (sum, h) => sum + h.quantity * h.currentPrice,
      0
    );

    const fdValue = (fixedDeposits && fixedDeposits.length > 0)
      ? fixedDeposits.reduce((sum, fd) => sum + fd.depositAmount, 0)
      : assets
          .filter((a) => a.type === "financial" || a.name.toLowerCase().includes("deposit") || a.name.toLowerCase().includes("fd"))
          .reduce((sum, a) => sum + a.currentValue, 0);

    const savingsAccounts = accounts.filter(
      (a) => a.name.toLowerCase().includes("savings") || a.name.toLowerCase().includes("vault")
    );
    const savingsPool = savingsAccounts.reduce((sum, a) => sum + Math.max(0, a.balance), 0);

    const cash = accounts
      .filter((a) => a.type !== "credit_card")
      .reduce((sum, a) => sum + Math.max(a.balance, 0), 0);

    const creditDebt = accounts
      .filter((a) => a.type === "credit_card" && a.balance < 0)
      .reduce((sum, a) => sum + Math.abs(a.balance), 0);

    // Budget progress metrics
    const totalBudget = budgets.reduce((sum, b) => sum + (b.monthlyLimit || 0), 0);
    const budgetSpent = cf.expenses;
    const budgetPct = totalBudget > 0 ? Math.min(100, Math.round((budgetSpent / totalBudget) * 100)) : 0;
    const isOverBudget = totalBudget > 0 && budgetSpent > totalBudget;
    const isWatchBudget = totalBudget > 0 && !isOverBudget && budgetSpent / totalBudget >= 0.8;

    const now = new Date();
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const daysRemainingInMonth = Math.max(0, daysInMonth - now.getDate());

    const wellnessScore = Math.min(100, Math.max(54, Math.round(
      (cf.income > 0 ? Math.min(45, (savings / cf.income) * 100) : 25) +
      (totalBudget > 0 && !isOverBudget ? 30 : 15) +
      (creditDebt === 0 ? 25 : 12)
    )));

    return {
      nw,
      assetsTotal,
      liabilitiesTotal,
      income: cf.income,
      expenses: cf.expenses,
      savings,
      savingsRate,
      investmentValue,
      fdValue,
      savingsPool,
      cash,
      creditDebt,
      totalBudget,
      budgetSpent,
      budgetPct,
      isOverBudget,
      isWatchBudget,
      daysRemainingInMonth,
      wellnessScore,
    };
  }, [accounts, assets, liabilities, transactions, holdings, fixedDeposits, budgets]);

  const recent = useMemo(() => {
    return transactions
      .slice()
      .sort((a, b) => +new Date(b.date) - +new Date(a.date))
      .slice(0, 5);
  }, [transactions]);

  // Fast Transaction Submit Handler
  const handleSaveTransaction = async () => {
    const val = parseFloat(txAmount);
    if (isNaN(val) || val <= 0) {
      Alert.alert("Invalid Amount", "Please enter a valid positive amount.");
      return;
    }
    const targetAcc = accounts.find((a) => a.id === txAccountId) || accounts[0];
    if (!targetAcc) {
      Alert.alert("No Account", "Please add a bank account first.");
      return;
    }

    const newTx: Transaction = {
      id: "tx-" + Date.now(),
      accountId: targetAcc.id,
      amount: val,
      type: txType,
      category: txCategory,
      merchant: txMerchant.trim() || txCategory,
      paymentMethod: "UPI",
      date: new Date().toISOString(),
      source: "manual",
    };

    try {
      await addTransaction(newTx);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setShowAddModal(false);
      setTxAmount("");
      setTxMerchant("");

      // Trigger Undo Toast
      setUndoToast({
        message: `${txType === "expense" ? "Expense" : "Income"} of ${formatINR(val)} saved`,
        txId: newTx.id,
        snapshotTx: newTx,
        type: "add",
      });
    } catch (e: any) {
      Alert.alert("Error", e?.message || "Could not save transaction");
    }
  };

  // Fast Transfer Submit Handler
  const handleSaveTransfer = async () => {
    const val = parseFloat(transferAmount);
    if (isNaN(val) || val <= 0) {
      Alert.alert("Invalid Amount", "Please enter a valid transfer amount.");
      return;
    }
    if (transferFromId === transferToId) {
      Alert.alert("Same Account", "Source and destination accounts must be different.");
      return;
    }

    try {
      await addTransfer(
        transferFromId,
        transferToId,
        val,
        transferNote.trim() || "Transfer between accounts"
      );
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setShowTransferModal(false);
      setTransferAmount("");
      setTransferNote("");

      setUndoToast({
        message: `Transferred ${formatINR(val)} between accounts`,
        type: "add",
      });
    } catch (e: any) {
      Alert.alert("Transfer Error", e?.message || "Could not complete transfer");
    }
  };

  // Undo Handler
  const handleUndo = () => {
    if (!undoToast) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    if (undoToast.type === "add" && undoToast.txId) {
      deleteTransaction(undoToast.txId);
      setUndoToast(null);
      Alert.alert("Undone", "Transaction has been undone and balances restored.");
    } else if (undoToast.type === "delete" && undoToast.snapshotTx) {
      void addTransaction(undoToast.snapshotTx);
      setUndoToast(null);
      Alert.alert("Restored", "Deleted transaction has been restored.");
    }
  };

  // Account Aggregator Flow Handlers
  const handleStartAA = async () => {
    setAaLoading(true);
    try {
      const res = await initiateAAConsent(mobileInput, selectedBank.id);
      if (res.success) {
        setAaConsentHandle(res.consentHandle);
        setDiscoveredAccounts(res.discoveredAccounts);
        setAaStep("verify_code");
      }
    } catch (e: any) {
      Alert.alert("AA Handshake Error", e?.message || "Failed to initiate AA consent");
    } finally {
      setAaLoading(false);
    }
  };

  const handleVerifyAuthCode = async () => {
    if (!securityCode) {
      Alert.alert("Missing Code", "Please enter the verification code sent to your registered mobile.");
      return;
    }
    setAaLoading(true);
    try {
      const res = await authorizeAndFetchAA(aaConsentHandle, securityCode, discoveredAccounts);
      if (res.success) {
        Alert.alert("Bank Linked via AA", res.message);
        setShowAAModal(false);
        setAaStep("select_bank");
        setSecurityCode("");
        await refresh();
      }
    } catch (e: any) {
      Alert.alert("Verification Failed", e?.message || "Code verification failed");
    } finally {
      setAaLoading(false);
    }
  };

  // Statement Parser Handlers
  const handleParseStatement = () => {
    if (!statementText.trim()) {
      Alert.alert("Empty Statement", "Please paste statement text or CSV rows.");
      return;
    }
    const result = parseBankStatement(statementText);
    setParsedStatement(result);
  };

  const handleImportParsedStatement = async () => {
    if (!parsedStatement || parsedStatement.transactions.length === 0) return;
    setStmtLoading(true);
    try {
      const targetAcc = accounts[0]?.id || "a1";
      const { importedCount } = await importParsedStatement(targetAcc, parsedStatement.transactions);
      Alert.alert("Statement Imported", `Successfully synchronized ${importedCount} transactions to your ledger.`);
      setShowStatementModal(false);
      setStatementText("");
      setParsedStatement(null);
      await refresh();
    } catch (e: any) {
      Alert.alert("Import Failed", e?.message || "Could not save transactions");
    } finally {
      setStmtLoading(false);
    }
  };

  // SMS Parser Handlers
  const handleParseSMS = (textToParse?: string) => {
    const raw = textToParse || smsInput;
    if (!raw.trim()) {
      Alert.alert("Empty SMS", "Please paste an SMS alert.");
      return;
    }
    const alertData = parseFinancialSMS(raw);
    setParsedSms(alertData);
  };

  const handleImportSMSAlert = async () => {
    if (!parsedSms) return;
    try {
      const targetAcc = accounts[0]?.id || "a1";
      await importParsedSMSAlert(parsedSms, targetAcc);
      Alert.alert("SMS Synced", `Added ${parsedSms.merchant} transaction of ${formatINR(parsedSms.amount)} to your ledger.`);
      setShowSmsModal(false);
      setSmsInput("");
      setParsedSms(null);
      await refresh();
    } catch (e: any) {
      Alert.alert("Sync Error", e?.message || "Could not save SMS alert");
    }
  };

  const getMerchantIcon = (merchantName?: string, category?: string) => {
    const m = (merchantName || "").toLowerCase();
    if (m.includes("swiggy") || m.includes("zomato") || category === "Food & Dining") return "fast-food-outline";
    if (m.includes("amazon") || m.includes("flipkart") || category === "Shopping") return "bag-handle-outline";
    if (m.includes("uber") || m.includes("ola") || category === "Transport") return "car-outline";
    if (m.includes("netflix") || m.includes("spotify") || category === "Entertainment") return "film-outline";
    if (m.includes("electricity") || m.includes("power") || category === "Bills & Utilities") return "flash-outline";
    if (category === "Salary" || m.includes("salary")) return "cash-outline";
    if (category === "Investments" || m.includes("sip")) return "trending-up-outline";
    if (category === "Transfer") return "swap-horizontal-outline";
    return "receipt-outline";
  };

  const hasAssetsOrLiabilities = assets.length > 0 || liabilities.length > 0;

  return (
    <View style={s.screen}>
      <ScrollView
        contentContainerStyle={[
          s.content,
          {
            paddingTop: Math.max(insets.top, Platform.OS === "web" ? 24 : 16) + 8,
            paddingBottom: Math.max(insets.bottom, 20) + 90,
          },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* ============================================================ */}
        {/* SCREENSHOT 1: GREETING & FINANCIAL WELLNESS SCORE            */}
        {/* ============================================================ */}
        <View style={s.screenshotHeaderRow}>
          <View style={{ flex: 1 }}>
            <Text style={s.greetingText}>{greeting}, Alex</Text>
            <View style={s.wellnessPill}>
              <View style={s.wellnessDot} />
              <Text style={s.wellnessText}>
                Financial Wellness Score: <Text style={{ color: "#34D399", fontWeight: "900" }}>{metrics.wellnessScore}/100</Text>
              </Text>
            </View>
          </View>

          <View style={s.topRightActions}>
            {/* 1-Tap Privacy Control */}
            <Pressable
              style={s.privacyToggleBtn}
              onPress={toggleHideBalances}
              accessibilityRole="button"
              accessibilityLabel={hideBalances ? "Show balances" : "Hide balances"}
            >
              <Ionicons
                name={hideBalances ? "eye-off-outline" : "eye-outline"}
                size={18}
                color={hideBalances ? colors.gold : colors.text}
              />
            </Pressable>

            {/* Profile Avatar with PRO badge */}
            <Pressable
              style={s.avatarContainer}
              onPress={() => router.push("/settings" as any)}
              accessibilityRole="button"
              accessibilityLabel="User Profile & Settings"
            >
              <View style={s.avatarCircle}>
                <Ionicons name="person" size={17} color="#10B981" />
              </View>
              <View style={s.proTagBadge}>
                <Text style={s.proTagText}>PRO</Text>
              </View>
            </Pressable>
          </View>
        </View>

        {/* ============================================================ */}
        {/* TOTAL BALANCE DISPLAY                                       */}
        {/* ============================================================ */}
        <View style={s.totalBalanceSection}>
          <Text style={s.totalBalanceLabel}>Total Balance</Text>
          <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8 }}>
            <AnimatedNumber
              value={metrics.nw}
              hide={hideBalances}
              style={s.totalBalanceNumber}
            />
          </View>
        </View>

        {/* ============================================================ */}
        {/* SCREENSHOT 1: DEBIT/CREDIT CARD CAROUSEL                    */}
        {/* ============================================================ */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.cardCarouselContainer}
          snapToInterval={288}
          decelerationRate="fast"
        >
          {/* Card 1: Dutch Bangla Bank / VISA (from Screenshot 1) */}
          <View style={[s.luxuryCard, s.cardDutchBangla]}>
            <View style={s.cardTopRow}>
              <Text style={s.cardBankName}>Dutch Bangla Bank</Text>
              <Ionicons name="wifi" size={18} color="rgba(255, 255, 255, 0.7)" />
            </View>

            <View style={s.cardChipRow}>
              <Ionicons name="hardware-chip" size={26} color="#FBBF24" />
            </View>

            <View style={s.cardBalanceBox}>
              <Text style={s.cardBalanceLabel}>Current balance</Text>
              <Text style={s.cardBalanceValue}>
                {hideBalances ? "••••••" : formatCurrency(accounts[0]?.balance ?? 7625.52, false)}
              </Text>
            </View>

            <View style={s.cardBottomRow}>
              <Text style={s.cardNumber}>•••• •••• •••• 2025</Text>
              <Text style={s.cardVisaLogo}>VISA</Text>
            </View>
          </View>

          {/* Card 2: Axis Bank Ltd / Platinum (from Screenshot 6) */}
          <View style={[s.luxuryCard, s.cardAxisTitanium]}>
            <View style={s.cardTopRow}>
              <Text style={s.cardBankName}>Axis Bank Ltd</Text>
              <Ionicons name="wifi" size={18} color="rgba(255, 255, 255, 0.7)" />
            </View>

            <View style={s.cardChipRow}>
              <Ionicons name="hardware-chip" size={26} color="#E2E8F0" />
            </View>

            <View style={s.cardBalanceBox}>
              <Text style={s.cardBalanceLabel}>Current balance</Text>
              <Text style={s.cardBalanceValue}>
                {hideBalances ? "••••••" : formatCurrency(accounts[1]?.balance ?? 5340.00, false)}
              </Text>
            </View>

            <View style={s.cardBottomRow}>
              <Text style={s.cardNumber}>•••• •••• •••• 4264</Text>
              <Text style={[s.cardVisaLogo, { color: "#FBBF24" }]}>RuPay</Text>
            </View>
          </View>

          {/* Card 3: + Add Bank Account */}
          <Pressable
            style={[s.luxuryCard, s.cardAddDashed]}
            onPress={() => {
              setAaStep("select_bank");
              setShowAAModal(true);
            }}
          >
            <View style={s.cardAddCircle}>
              <Ionicons name="add" size={24} color={colors.primary} />
            </View>
            <Text style={s.cardAddTitle}>Link Bank Account</Text>
            <Text style={s.cardAddSub}>Account Aggregator • Multi-Bank</Text>
          </Pressable>
        </ScrollView>

        {/* ============================================================ */}
        {/* SCREENSHOT 1: MOOD & LEAK ALERT 2-TILE ROW                  */}
        {/* ============================================================ */}
        <View style={s.quickTilesRow}>
          {/* Tile 1: MOOD */}
          <View style={s.quickTile}>
            <View style={s.quickTileHeader}>
              <Text style={s.quickTileLabel}>MOOD ↗</Text>
              <View style={[s.quickTileIconCircle, { backgroundColor: "rgba(16, 185, 129, 0.2)" }]}>
                <Ionicons name="trending-up" size={14} color="#10B981" />
              </View>
            </View>
            <Text style={s.quickTileTitle}>Optimistic</Text>
            <Text style={s.quickTileSub}>Spending is controlled this week</Text>
          </View>

          {/* Tile 2: ALERT */}
          <Pressable
            style={s.quickTile}
            onPress={() => router.push("/(tabs)/analytics")}
          >
            <View style={s.quickTileHeader}>
              <Text style={[s.quickTileLabel, { color: "#FB923C" }]}>ALERT ↗</Text>
              <View style={[s.quickTileIconCircle, { backgroundColor: "rgba(249, 115, 22, 0.2)" }]}>
                <Ionicons name="warning-outline" size={14} color="#F97316" />
              </View>
            </View>
            <Text style={s.quickTileTitle}>Leaks Detected</Text>
            <Text style={s.quickTileSub}>See where money goes</Text>
          </Pressable>
        </View>

        {/* ============================================================ */}
        {/* SCREENSHOT 2: MONTHLY EXPENSE CIRCULAR ARC GAUGE             */}
        {/* ============================================================ */}
        <View style={s.monthlyArcCard}>
          <Text style={s.monthlyArcHeader}>Monthly Expense</Text>

          {/* Curved Arc Gauge */}
          <View style={s.arcGaugeContainer}>
            <View style={s.arcOuterTrack}>
              <View
                style={[
                  s.arcActiveFill,
                  { width: `${Math.min(100, Math.max(10, metrics.budgetPct || 55))}%` },
                ]}
              />
            </View>
            <View style={s.arcCenterContent}>
              <Text style={s.arcCashOutLabel}>Cash Out</Text>
              <Text style={s.arcCashOutPct}>{metrics.budgetPct || 55}%</Text>
              <Text style={s.arcCashOutSub}>
                Equal to {formatCurrency(metrics.expenses || 13500, hideBalances)}
              </Text>
            </View>
          </View>

          <View style={s.arcBudgetMetaRow}>
            <View>
              <Text style={s.arcBudgetMetaLabel}>Budget</Text>
              <Text style={s.arcBudgetMetaValue}>Sep, 2026</Text>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text style={s.arcBudgetMetaLabel}>Total Budget</Text>
              <Text style={s.arcBudgetMetaValue}>
                {formatCurrency(metrics.totalBudget || 30000, hideBalances)}
              </Text>
            </View>
          </View>

          {/* Add Spending & Top Up Buttons (Lime green + dark) */}
          <View style={s.arcActionsRow}>
            <Pressable
              style={s.arcAddSpendingBtn}
              onPress={() => {
                setTxType("expense");
                setShowAddModal(true);
              }}
            >
              <Ionicons name="add-circle" size={17} color="#052e16" />
              <Text style={s.arcAddSpendingBtnText}>Add Spending</Text>
            </Pressable>

            <Pressable
              style={s.arcTopUpBtn}
              onPress={() => setShowTransferModal(true)}
            >
              <Ionicons name="arrow-up-circle-outline" size={17} color="#E2E8F0" />
              <Text style={s.arcTopUpBtnText}>Top Up</Text>
            </Pressable>
          </View>
        </View>

        {/* ============================================================ */}
        {/* SCREENSHOT 3: WEEKLY EXPENSE BAR CHART (Moneyly Layout)      */}
        {/* ============================================================ */}
        <View style={s.weeklyChartCard}>
          {/* Segmented Income/Expense Toggle */}
          <View style={s.chartToggleRow}>
            <Pressable
              style={[s.chartToggleBtn, weeklyTab === "income" && s.chartToggleActive]}
              onPress={() => setWeeklyTab("income")}
            >
              <Text style={[s.chartToggleText, weeklyTab === "income" && s.chartToggleActiveText]}>
                Income
              </Text>
            </Pressable>
            <Pressable
              style={[s.chartToggleBtn, weeklyTab === "expense" && s.chartToggleActive]}
              onPress={() => setWeeklyTab("expense")}
            >
              <Text style={[s.chartToggleText, weeklyTab === "expense" && s.chartToggleActiveText]}>
                Expense
              </Text>
            </Pressable>
          </View>

          <View style={s.chartAmountHeaderRow}>
            <View>
              <Text style={s.chartLargeAmount}>
                {formatCurrency(weeklyTab === "income" ? metrics.income || 52000 : metrics.expenses || 1952.77, hideBalances)}
              </Text>
              <View style={s.chartTrendRow}>
                <Ionicons name="arrow-down" size={12} color="#10B981" />
                <Text style={s.chartTrendText}>-33% Total Expense</Text>
              </View>
            </View>

            <View style={s.chartPeriodDropdown}>
              <Text style={s.chartPeriodDropdownText}>Weekly</Text>
              <Ionicons name="chevron-down" size={13} color="#94A3B8" />
            </View>
          </View>

          {/* 8 Weekly Bars: W38 to W45 */}
          <View style={s.barsContainer}>
            {[
              { label: "W38", h: 35 },
              { label: "W39", h: 70 },
              { label: "W40", h: 65 },
              { label: "W41", h: 55 },
              { label: "W42", h: 72 },
              { label: "W43", h: 80 },
              { label: "W44", h: 90 },
              { label: "W45", h: 50 },
            ].map((bar) => {
              const isSelected = selectedWeek === bar.label;
              return (
                <Pressable
                  key={bar.label}
                  style={s.barColumn}
                  onPress={() => setSelectedWeek(bar.label)}
                >
                  <View style={s.barTrack}>
                    <View
                      style={[
                        s.barFill,
                        {
                          height: `${bar.h}%`,
                          backgroundColor: isSelected ? "#34D399" : "#10B981",
                          opacity: isSelected ? 1 : 0.75,
                        },
                      ]}
                    />
                  </View>
                  <Text style={[s.barLabel, isSelected && s.barLabelActive]}>
                    {bar.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* ============================================================ */}
        {/* SCREENSHOT 1: AUTO-PLAN BUILDER (50/30/20 DONUT & SLIDERS)  */}
        {/* ============================================================ */}
        <View style={s.autoPlanCard}>
          <Text style={s.autoPlanTitle}>Auto-Plan Builder</Text>
          <Text style={s.autoPlanSub}>Adjust your monthly flow. AI suggests 50/30/20.</Text>

          {/* Center Donut Allocation Summary */}
          <View style={s.donutCenterBox}>
            <View style={s.donutRingGraphic}>
              <View style={s.donutInnerCutout}>
                <Text style={s.donutTotalLabel}>TOTAL</Text>
                <Text style={s.donutTotalValue}>
                  {formatCurrency(metrics.income || 50000, hideBalances)}
                </Text>
              </View>
            </View>
          </View>

          {/* 5 Allocation Sliders */}
          <View style={s.slidersContainer}>
            {/* Rent & Bills */}
            <View style={s.sliderRow}>
              <View style={s.sliderHeader}>
                <Text style={s.sliderName}>Rent & Bills</Text>
                <Text style={s.sliderValue}>40% ({formatCurrency((metrics.income || 50000) * 0.4, hideBalances)})</Text>
              </View>
              <View style={s.sliderTrack}>
                <View style={[s.sliderFill, { width: "40%", backgroundColor: "#10B981" }]} />
                <View style={[s.sliderThumb, { left: "40%" }]} />
              </View>
            </View>

            {/* Groceries */}
            <View style={s.sliderRow}>
              <View style={s.sliderHeader}>
                <Text style={s.sliderName}>Groceries</Text>
                <Text style={s.sliderValue}>20% ({formatCurrency((metrics.income || 50000) * 0.2, hideBalances)})</Text>
              </View>
              <View style={s.sliderTrack}>
                <View style={[s.sliderFill, { width: "20%", backgroundColor: "#F59E0B" }]} />
                <View style={[s.sliderThumb, { left: "20%" }]} />
              </View>
            </View>

            {/* Leisure */}
            <View style={s.sliderRow}>
              <View style={s.sliderHeader}>
                <Text style={s.sliderName}>Leisure</Text>
                <Text style={s.sliderValue}>15% ({formatCurrency((metrics.income || 50000) * 0.15, hideBalances)})</Text>
              </View>
              <View style={s.sliderTrack}>
                <View style={[s.sliderFill, { width: "15%", backgroundColor: "#38BDF8" }]} />
                <View style={[s.sliderThumb, { left: "15%" }]} />
              </View>
            </View>

            {/* Savings */}
            <View style={s.sliderRow}>
              <View style={s.sliderHeader}>
                <Text style={s.sliderName}>Savings</Text>
                <Text style={s.sliderValue}>15% ({formatCurrency((metrics.income || 50000) * 0.15, hideBalances)})</Text>
              </View>
              <View style={s.sliderTrack}>
                <View style={[s.sliderFill, { width: "15%", backgroundColor: "#A855F7" }]} />
                <View style={[s.sliderThumb, { left: "15%" }]} />
              </View>
            </View>

            {/* Investments */}
            <View style={s.sliderRow}>
              <View style={s.sliderHeader}>
                <Text style={s.sliderName}>Investments</Text>
                <Text style={s.sliderValue}>10% ({formatCurrency((metrics.income || 50000) * 0.1, hideBalances)})</Text>
              </View>
              <View style={s.sliderTrack}>
                <View style={[s.sliderFill, { width: "10%", backgroundColor: "#EC4899" }]} />
                <View style={[s.sliderThumb, { left: "10%" }]} />
              </View>
            </View>
          </View>

          <View style={s.autoPlanFooter}>
            <View>
              <Text style={s.autoPlanAllocationLabel}>Total Allocation</Text>
              <Text style={s.autoPlanAllocationValue}>100%</Text>
            </View>

            <Pressable
              style={s.recalculateBtn}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                Alert.alert("Auto-Plan Balanced", "AI has recalculated your optimal 50/30/20 allocation for this month.");
              }}
            >
              <Ionicons name="refresh" size={14} color="#052e16" />
              <Text style={s.recalculateBtnText}>Recalculate</Text>
            </Pressable>
          </View>
        </View>

        {/* ============================================================ */}
        {/* SCREENSHOT 1: GAMIFICATION, STREAKS & DAILY HABITS          */}
        {/* ============================================================ */}
        <View style={s.gamificationCard}>
          <View style={s.gamificationHeaderRow}>
            <View style={s.saverLevelBadge}>
              <Ionicons name="shield-checkmark" size={14} color="#FBBF24" />
              <Text style={s.saverLevelText}>Alex Doe · Level 5 Saver</Text>
            </View>
          </View>

          {/* Stats: Streak & Discipline */}
          <View style={s.streakStatsRow}>
            <View style={s.streakBox}>
              <Ionicons name="flame" size={20} color="#F97316" />
              <Text style={s.streakNumber}>12</Text>
              <Text style={s.streakLabel}>Day Streak</Text>
            </View>

            <View style={s.streakBox}>
              <Ionicons name="shield" size={20} color="#38BDF8" />
              <Text style={s.streakNumber}>85</Text>
              <Text style={s.streakLabel}>Discipline</Text>
            </View>
          </View>

          {/* Badges Shelf */}
          <Text style={s.badgesTitle}>Badges</Text>
          <View style={s.badgesRow}>
            <View style={s.badgeCard}>
              <Ionicons name="ribbon" size={24} color="#FBBF24" />
              <Text style={s.badgeName}>Smart Saver</Text>
            </View>

            <View style={s.badgeCard}>
              <Ionicons name="star" size={24} color="#34D399" />
              <Text style={s.badgeName}>No Shopping</Text>
            </View>

            <View style={s.badgeCard}>
              <Ionicons name="trophy" size={24} color="#94A3B8" />
              <Text style={s.badgeName}>Goal Crusher</Text>
            </View>
          </View>

          {/* Daily Habits Checklist */}
          <Text style={s.habitsTitle}>Daily Habits</Text>
          <View style={s.habitsContainer}>
            <Pressable
              style={s.habitRow}
              onPress={() => {
                setDailyHabits((h) => ({ ...h, checkBalance: !h.checkBalance }));
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              }}
            >
              <View style={s.habitIconCircle}>
                <Ionicons name="checkmark-circle" size={18} color="#10B981" />
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={s.habitTitle}>Check Balance</Text>
                <Text style={s.habitSub}>Every morning</Text>
              </View>
              <View style={[s.habitCheckbox, dailyHabits.checkBalance && s.habitChecked]}>
                {dailyHabits.checkBalance && <Ionicons name="checkmark" size={13} color="#052e16" />}
              </View>
            </Pressable>

            <Pressable
              style={s.habitRow}
              onPress={() => {
                setDailyHabits((h) => ({ ...h, noZeroSpend: !h.noZeroSpend }));
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              }}
            >
              <View style={s.habitIconCircle}>
                <Ionicons name="stopwatch-outline" size={18} color="#38BDF8" />
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={s.habitTitle}>No $0 Days</Text>
                <Text style={s.habitSub}>Spend nothing today</Text>
              </View>
              <View style={[s.habitCheckbox, dailyHabits.noZeroSpend && s.habitChecked]}>
                {dailyHabits.noZeroSpend && <Ionicons name="checkmark" size={13} color="#052e16" />}
              </View>
            </Pressable>
          </View>
        </View>

        {/* ============================================================ */}
        {/* SCREENSHOT 1 & 6: UPCOMING BILLS (NEXT 7 DAYS)              */}
        {/* ============================================================ */}
        <View style={s.sectionHeader}>
          <View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Text style={s.sectionTitle}>Upcoming Bills</Text>
              <View style={s.next7DaysBadge}>
                <Text style={s.next7DaysText}>Next 7 days</Text>
              </View>
            </View>
          </View>
          <Pressable onPress={() => router.push("/upcoming-payments" as any)}>
            <Text style={s.sectionLink}>View All</Text>
          </Pressable>
        </View>

        <View style={s.upcomingContainer}>
          {/* Netflix (Tomorrow) $15.99 */}
          <View style={s.billRowCard}>
            <View style={[s.billIconCircle, { backgroundColor: "rgba(229, 9, 20, 0.15)" }]}>
              <Text style={s.billLogoLetter}>N</Text>
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={s.billItemTitle}>Netflix</Text>
              <Text style={s.billItemSub}>Tomorrow</Text>
            </View>
            <Text style={s.billItemAmount}>
              {hideBalances ? "••••••" : "$15.99"}
            </Text>
          </View>

          {/* Electricity $84.99 */}
          <View style={s.billRowCard}>
            <View style={[s.billIconCircle, { backgroundColor: "rgba(56, 189, 248, 0.15)" }]}>
              <Ionicons name="flash" size={16} color="#38BDF8" />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={s.billItemTitle}>Electricity</Text>
              <Text style={s.billItemSub}>Due in 3 days</Text>
            </View>
            <Text style={s.billItemAmount}>
              {hideBalances ? "••••••" : "$84.99"}
            </Text>
          </View>

          {/* Loan EMI Payment ₹14.24K */}
          <View style={s.billRowCard}>
            <View style={[s.billIconCircle, { backgroundColor: "rgba(244, 63, 94, 0.15)" }]}>
              <Ionicons name="alert-circle" size={16} color="#F43F5E" />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={s.billItemTitle}>Loan EMI Payment</Text>
              <Text style={s.billItemSub}>Due in 8 hr(s) · Axis Bank Ltd</Text>
            </View>
            <Text style={s.billItemAmount}>
              {hideBalances ? "••••••" : "₹14.24K"}
            </Text>
          </View>
        </View>

        {/* ============================================================ */}
        {/* FINANCIAL ASSETS BREAKDOWN PORTFOLIO                         */}
        {/* ============================================================ */}
        <View style={s.sectionHeader}>
          <View>
            <Text style={s.sectionTitle}>Financial Portfolio</Text>
            <Text style={s.sectionSub}>All connected asset classes</Text>
          </View>
        </View>

        <View style={s.assetStack}>
          {/* Liquid Cash */}
          <Pressable
            style={({ pressed }) => [s.assetRow, pressed && s.cardPressed]}
            onPress={() => router.push("/(tabs)/accounts")}
            accessibilityRole="button"
            accessibilityLabel="Liquid Accounts"
          >
            <View style={[s.assetIconBox, { backgroundColor: "rgba(56, 189, 248, 0.12)" }]}>
              <Ionicons name="wallet-outline" size={20} color={colors.primary} />
            </View>
            <View style={{ flex: 1, marginLeft: 12, marginRight: 8 }}>
              <Text style={s.assetName} numberOfLines={1}>Liquid Accounts</Text>
              <Text style={s.assetSub} numberOfLines={1}>
                {accounts.filter((a) => a.type !== "credit_card").length} linked bank accounts
              </Text>
            </View>
            <Text style={s.assetValue} numberOfLines={1}>
              {formatCurrency(metrics.cash, hideBalances)}
            </Text>
            <Ionicons name="chevron-forward" size={15} color={colors.secondary} style={{ marginLeft: 6 }} />
          </Pressable>

          {/* Investments / Demat */}
          <Pressable
            style={({ pressed }) => [s.assetRow, pressed && s.cardPressed]}
            onPress={() => router.push("/(tabs)/assets")}
            accessibilityRole="button"
            accessibilityLabel="Demat & Mutual Funds"
          >
            <View style={[s.assetIconBox, { backgroundColor: "rgba(16, 185, 129, 0.12)" }]}>
              <Ionicons name="trending-up-outline" size={20} color={colors.green} />
            </View>
            <View style={{ flex: 1, marginLeft: 12, marginRight: 8 }}>
              <Text style={s.assetName} numberOfLines={1}>Demat & Mutual Funds</Text>
              <Text style={s.assetSub} numberOfLines={1}>{holdings.length} stocks & direct folios</Text>
            </View>
            <Text style={s.assetValue} numberOfLines={1}>
              {formatCurrency(metrics.investmentValue, hideBalances)}
            </Text>
            <Ionicons name="chevron-forward" size={15} color={colors.secondary} style={{ marginLeft: 6 }} />
          </Pressable>

          {/* Savings Vault & Sweep */}
          <Pressable
            style={({ pressed }) => [s.assetRow, pressed && s.cardPressed]}
            onPress={() => router.push("/savings" as any)}
            accessibilityRole="button"
            accessibilityLabel="Savings Vault"
          >
            <View style={[s.assetIconBox, { backgroundColor: "rgba(16, 185, 129, 0.12)" }]}>
              <Ionicons name="shield-checkmark-outline" size={20} color={colors.green} />
            </View>
            <View style={{ flex: 1, marginLeft: 12, marginRight: 8 }}>
              <Text style={s.assetName} numberOfLines={1}>Savings & Surplus Vault</Text>
              <Text style={s.assetSub} numberOfLines={1}>Month-end automated rollover</Text>
            </View>
            <Text style={[s.assetValue, { color: colors.green }]} numberOfLines={1}>
              {formatCurrency(metrics.savingsPool, hideBalances)}
            </Text>
            <Ionicons name="chevron-forward" size={15} color={colors.secondary} style={{ marginLeft: 6 }} />
          </Pressable>

          {/* Fixed Deposits */}
          <Pressable
            style={({ pressed }) => [s.assetRow, pressed && s.cardPressed]}
            onPress={() => router.push("/fixed-deposits" as any)}
            accessibilityRole="button"
            accessibilityLabel="Fixed Deposits"
          >
            <View style={[s.assetIconBox, { backgroundColor: "rgba(245, 158, 11, 0.12)" }]}>
              <Ionicons name="lock-closed-outline" size={20} color={colors.gold} />
            </View>
            <View style={{ flex: 1, marginLeft: 12, marginRight: 8 }}>
              <Text style={s.assetName} numberOfLines={1}>Fixed Deposits (FDs)</Text>
              <Text style={s.assetSub} numberOfLines={1}>Term deposit guarantees</Text>
            </View>
            <Text style={s.assetValue} numberOfLines={1}>
              {formatCurrency(metrics.fdValue, hideBalances)}
            </Text>
            <Ionicons name="chevron-forward" size={15} color={colors.secondary} style={{ marginLeft: 6 }} />
          </Pressable>

          {/* Credit & Liabilities */}
          <Pressable
            style={({ pressed }) => [s.assetRow, pressed && s.cardPressed]}
            onPress={() => router.push("/liabilities" as any)}
            accessibilityRole="button"
            accessibilityLabel="Credit & Loans"
          >
            <View style={[s.assetIconBox, { backgroundColor: "rgba(244, 63, 94, 0.12)" }]}>
              <Ionicons name="card-outline" size={20} color={colors.rose} />
            </View>
            <View style={{ flex: 1, marginLeft: 12, marginRight: 8 }}>
              <Text style={s.assetName} numberOfLines={1}>Credit & Loans</Text>
              <Text style={s.assetSub} numberOfLines={1}>Outstanding balance & EMIs</Text>
            </View>
            <Text style={[s.assetValue, { color: colors.rose }]} numberOfLines={1}>
              -{formatCurrency(metrics.liabilitiesTotal, hideBalances)}
            </Text>
            <Ionicons name="chevron-forward" size={15} color={colors.secondary} style={{ marginLeft: 6 }} />
          </Pressable>
        </View>

        {/* ============================================================ */}
        {/* INDIAN FINTECH INTEGRATION POWER HUB                         */}
        {/* ============================================================ */}
        <View style={s.sectionHeader}>
          <View>
            <Text style={s.sectionTitle}>FinTech Integrations</Text>
            <Text style={s.sectionSub}>RBI AA, Bank Statements & Live SMS</Text>
          </View>
        </View>

        <View style={s.fintechContainer}>
          <View style={s.fintechRow}>
            {/* Account Aggregator */}
            <Pressable
              style={({ pressed }) => [s.fintechCard, pressed && s.cardPressed]}
              onPress={() => {
                setAaStep("select_bank");
                setShowAAModal(true);
              }}
            >
              <View style={[s.fintechIconBox, { backgroundColor: "rgba(56, 189, 248, 0.15)" }]}>
                <Ionicons name="flash" size={22} color={colors.primary} />
              </View>
              <Text style={s.fintechCardTitle}>Account Aggregator</Text>
              <Text style={s.fintechCardDesc}>Link HDFC, SBI, ICICI</Text>
              <View style={s.fintechActionPill}>
                <Text style={s.fintechActionText}>Link Banks</Text>
                <Ionicons name="arrow-forward" size={11} color={colors.primary} />
              </View>
            </Pressable>

            {/* Statement Parser */}
            <Pressable
              style={({ pressed }) => [s.fintechCard, pressed && s.cardPressed]}
              onPress={() => setShowStatementModal(true)}
            >
              <View style={[s.fintechIconBox, { backgroundColor: "rgba(16, 185, 129, 0.15)" }]}>
                <Ionicons name="document-text" size={22} color={colors.green} />
              </View>
              <Text style={s.fintechCardTitle}>Statement Parser</Text>
              <Text style={s.fintechCardDesc}>CSV & PDF auto-extractor</Text>
              <View style={[s.fintechActionPill, { borderColor: "rgba(16, 185, 129, 0.3)" }]}>
                <Text style={[s.fintechActionText, { color: colors.green }]}>Import</Text>
                <Ionicons name="arrow-forward" size={11} color={colors.green} />
              </View>
            </Pressable>
          </View>

          <View style={s.fintechRow}>
            {/* SMS Auto-Tracker */}
            <Pressable
              style={({ pressed }) => [s.fintechCard, pressed && s.cardPressed]}
              onPress={() => setShowSmsModal(true)}
            >
              <View style={[s.fintechIconBox, { backgroundColor: "rgba(245, 158, 11, 0.15)" }]}>
                <Ionicons name="chatbubble-ellipses" size={22} color={colors.gold} />
              </View>
              <Text style={s.fintechCardTitle}>SMS Auto-Sync</Text>
              <Text style={s.fintechCardDesc}>Live UPI & Card alerts</Text>
              <View style={[s.fintechActionPill, { borderColor: "rgba(245, 158, 11, 0.3)" }]}>
                <Text style={[s.fintechActionText, { color: colors.gold }]}>Track SMS</Text>
                <Ionicons name="arrow-forward" size={11} color={colors.gold} />
              </View>
            </Pressable>

            {/* Live SMS Tracker Hub */}
            <Pressable
              style={({ pressed }) => [s.fintechCard, pressed && s.cardPressed]}
              onPress={() => router.push("/sms-tracker" as any)}
            >
              <View style={[s.fintechIconBox, { backgroundColor: "rgba(56, 189, 248, 0.15)" }]}>
                <Ionicons name="chatbubbles" size={22} color={colors.primary} />
              </View>
              <Text style={s.fintechCardTitle}>Live SMS Hub</Text>
              <Text style={s.fintechCardDesc}>Auto-read & 1-tap extraction</Text>
              <View style={[s.fintechActionPill, { borderColor: "rgba(56, 189, 248, 0.3)" }]}>
                <Text style={[s.fintechActionText, { color: colors.primary }]}>Open Hub</Text>
                <Ionicons name="arrow-forward" size={11} color={colors.primary} />
              </View>
            </Pressable>
          </View>
        </View>

        {/* ============================================================ */}
        {/* RECENT ACTIVITY                                              */}
        {/* ============================================================ */}
        <View style={s.sectionHeader}>
          <Text style={s.sectionTitle}>Recent Activity</Text>
          <Pressable onPress={() => router.push("/transactions" as any)}>
            <Text style={s.sectionLink}>View All ({transactions.length})</Text>
          </Pressable>
        </View>

        <View style={s.activityStack}>
          {recent.length === 0 ? (
            <View style={s.emptyBox}>
              <Ionicons name="receipt-outline" size={32} color={colors.muted} />
              <Text style={s.emptyText}>No activity recorded yet</Text>
              <Text style={s.emptySub}>Add an expense or link your bank via Account Aggregator</Text>
            </View>
          ) : (
            recent.map((tx) => {
              const isIncome = tx.type === "income";
              const isTransfer = tx.type === "transfer";
              const iconName = getMerchantIcon(tx.merchant, tx.category);

              return (
                <View key={tx.id} style={s.txItem}>
                  <View
                    style={[
                      s.txIconBox,
                      {
                        backgroundColor: isIncome
                          ? "rgba(16, 185, 129, 0.12)"
                          : isTransfer
                          ? "rgba(56, 189, 248, 0.12)"
                          : "rgba(255, 255, 255, 0.05)",
                      },
                    ]}
                  >
                    <Ionicons
                      name={iconName as any}
                      size={20}
                      color={
                        isIncome
                          ? colors.green
                          : isTransfer
                          ? colors.primary
                          : colors.text
                      }
                    />
                  </View>

                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={s.txMerchant} numberOfLines={1}>
                      {tx.merchant || tx.category || "Transaction"}
                    </Text>
                    <View style={s.txMetaRow}>
                      <Text style={s.txCategory}>{tx.category}</Text>
                      <Text style={s.txDot}>•</Text>
                      <Text style={s.txMethod}>{formatDateIndian(tx.date)}</Text>
                    </View>
                  </View>

                  <Text
                    style={[
                      s.txAmount,
                      {
                        color: isIncome
                          ? colors.green
                          : isTransfer
                          ? colors.primary
                          : colors.text,
                      },
                    ]}
                  >
                    {isIncome ? "+" : isTransfer ? "⇄ " : "-"}
                    {formatCurrency(tx.amount, hideBalances)}
                  </Text>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>

      {/* ============================================================ */}
      {/* FLOATING UNDO AND RECOVERY TOAST                             */}
      {/* ============================================================ */}
      {undoToast && (
        <View style={s.undoToastWrap}>
          <View style={s.undoToast}>
            <Ionicons name="checkmark-circle" size={18} color={colors.green} />
            <Text style={s.undoToastMessage} numberOfLines={1}>
              {undoToast.message}
            </Text>
            <Pressable
              style={s.undoActionBtn}
              onPress={handleUndo}
              accessibilityRole="button"
              accessibilityLabel="Undo action"
            >
              <Text style={s.undoActionText}>UNDO</Text>
            </Pressable>
          </View>
        </View>
      )}

      {/* ============================================================ */}
      {/* FAST ADD TRANSACTION MODAL                                   */}
      {/* ============================================================ */}
      <Modal
        visible={showAddModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowAddModal(false)}
      >
        <View style={s.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setShowAddModal(false)} />
          <View style={s.modalSheet}>
            <View style={s.modalHandle} />
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Quick Transaction</Text>
              <Pressable
                onPress={() => setShowAddModal(false)}
                style={s.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color={colors.secondary} />
              </Pressable>
            </View>

            {/* Type Selector (Expense vs Income) */}
            <View style={s.segmentedRow}>
              <Pressable
                style={[s.segmentBtn, txType === "expense" && s.segmentBtnActive]}
                onPress={() => {
                  setTxType("expense");
                  setTxCategory("Food & Dining");
                }}
              >
                <Text
                  style={[
                    s.segmentBtnText,
                    txType === "expense" && s.segmentBtnTextActive,
                  ]}
                >
                  Expense
                </Text>
              </Pressable>
              <Pressable
                style={[s.segmentBtn, txType === "income" && s.segmentBtnActiveGreen]}
                onPress={() => {
                  setTxType("income");
                  setTxCategory("Salary");
                }}
              >
                <Text
                  style={[
                    s.segmentBtnText,
                    txType === "income" && s.segmentBtnTextActive,
                  ]}
                >
                  Income
                </Text>
              </Pressable>
            </View>

            {/* Big Amount Input */}
            <Text style={s.inputLabel}>AMOUNT (₹)</Text>
            <View style={s.amountInputRow}>
              <Text style={s.amountCurrencySymbol}>₹</Text>
              <TextInput
                style={s.amountInput}
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor={colors.muted}
                value={txAmount}
                onChangeText={setTxAmount}
                autoFocus
              />
            </View>

            {/* Quick Increment Chips */}
            <View style={s.quickChipsRow}>
              {[100, 500, 1000, 2000, 5000].map((val) => (
                <Pressable
                  key={val}
                  style={s.quickChip}
                  onPress={() => {
                    const current = parseFloat(txAmount) || 0;
                    setTxAmount(String(current + val));
                  }}
                >
                  <Text style={s.quickChipText}>+₹{val}</Text>
                </Pressable>
              ))}
            </View>

            {/* Category Selector Chips */}
            <Text style={[s.inputLabel, { marginTop: 14 }]}>CATEGORY</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
              {(txType === "expense" ? EXPENSE_CATEGORIES : INCOME_CATEGORIES).map((cat) => {
                const isSelected = txCategory === cat;
                return (
                  <Pressable
                    key={cat}
                    style={[s.catChip, isSelected && s.catChipSelected]}
                    onPress={() => setTxCategory(cat)}
                  >
                    <Text
                      style={[
                        s.catChipText,
                        isSelected && { color: "#000", fontWeight: "900" },
                      ]}
                    >
                      {cat}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Account Selector */}
            <Text style={s.inputLabel}>ACCOUNT</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
              {accounts.map((acc) => {
                const isSelected = txAccountId === acc.id;
                return (
                  <Pressable
                    key={acc.id}
                    style={[s.accountChip, isSelected && s.accountChipSelected]}
                    onPress={() => setTxAccountId(acc.id)}
                  >
                    <Ionicons
                      name="wallet-outline"
                      size={14}
                      color={isSelected ? colors.primary : colors.secondary}
                    />
                    <Text
                      style={[
                        s.accountChipText,
                        isSelected && { color: colors.text, fontWeight: "900" },
                      ]}
                    >
                      {acc.name} ({formatCompactINR(acc.balance)})
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Merchant / Note (Optional) */}
            <Text style={s.inputLabel}>MERCHANT / NOTE (OPTIONAL)</Text>
            <TextInput
              style={s.inputBox}
              placeholder="e.g. Swiggy, Netflix, Amazon"
              placeholderTextColor={colors.muted}
              value={txMerchant}
              onChangeText={setTxMerchant}
            />

            {/* Save Button */}
            <Pressable style={s.primaryModalBtn} onPress={handleSaveTransaction}>
              <Text style={s.primaryModalBtnText}>
                Save {txType === "expense" ? "Expense" : "Income"}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* ============================================================ */}
      {/* FAST TRANSFER MODAL (NEUTRAL BETWEEN ACCOUNTS)               */}
      {/* ============================================================ */}
      <Modal
        visible={showTransferModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowTransferModal(false)}
      >
        <View style={s.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setShowTransferModal(false)} />
          <View style={s.modalSheet}>
            <View style={s.modalHandle} />
            <View style={s.modalHeader}>
              <View>
                <Text style={s.modalTitle}>Transfer Between Accounts</Text>
                <Text style={s.modalSub}>Move funds without inflating income or expenses</Text>
              </View>
              <Pressable
                onPress={() => setShowTransferModal(false)}
                style={s.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color={colors.secondary} />
              </Pressable>
            </View>

            {/* Explanatory Banner */}
            <View style={s.neutralTransferBanner}>
              <Ionicons name="information-circle-outline" size={16} color={colors.primary} />
              <Text style={s.neutralTransferBannerText}>
                Transfers are neutral: source decreases and destination increases with zero effect on budget limits.
              </Text>
            </View>

            {/* From Account */}
            <Text style={s.inputLabel}>FROM ACCOUNT</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
              {accounts.map((acc) => {
                const isSelected = transferFromId === acc.id;
                return (
                  <Pressable
                    key={acc.id}
                    style={[s.accountChip, isSelected && s.accountChipSelected]}
                    onPress={() => setTransferFromId(acc.id)}
                  >
                    <Text
                      style={[
                        s.accountChipText,
                        isSelected && { color: colors.text, fontWeight: "900" },
                      ]}
                    >
                      {acc.name} ({formatCompactINR(acc.balance)})
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* To Account */}
            <Text style={s.inputLabel}>TO ACCOUNT</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
              {accounts.map((acc) => {
                const isSelected = transferToId === acc.id;
                const isSame = transferFromId === acc.id;
                return (
                  <Pressable
                    key={acc.id}
                    disabled={isSame}
                    style={[
                      s.accountChip,
                      isSelected && s.accountChipSelected,
                      isSame && { opacity: 0.35 },
                    ]}
                    onPress={() => setTransferToId(acc.id)}
                  >
                    <Text
                      style={[
                        s.accountChipText,
                        isSelected && { color: colors.text, fontWeight: "900" },
                      ]}
                    >
                      {acc.name} ({formatCompactINR(acc.balance)})
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Amount */}
            <Text style={s.inputLabel}>AMOUNT (₹)</Text>
            <TextInput
              style={s.inputBox}
              keyboardType="numeric"
              placeholder="e.g. 5000"
              placeholderTextColor={colors.muted}
              value={transferAmount}
              onChangeText={setTransferAmount}
            />

            {/* Note */}
            <Text style={s.inputLabel}>NOTE (OPTIONAL)</Text>
            <TextInput
              style={s.inputBox}
              placeholder="e.g. Sweep to emergency savings"
              placeholderTextColor={colors.muted}
              value={transferNote}
              onChangeText={setTransferNote}
            />

            <Pressable style={s.primaryModalBtn} onPress={handleSaveTransfer}>
              <Text style={s.primaryModalBtnText}>Complete Transfer</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* ============================================================ */}
      {/* INTRODUCING REMINDERS MODAL (Image 6 reference)              */}
      {/* ============================================================ */}
      <Modal
        visible={showRemindersModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowRemindersModal(false)}
      >
        <View style={s.modalOverlayCenter}>
          <View style={s.reminderModalCard}>
            <Pressable
              style={s.modalCloseBtnCorner}
              onPress={() => setShowRemindersModal(false)}
            >
              <Ionicons name="close" size={20} color={colors.text} />
            </Pressable>

            <View style={s.modalGraphicBox}>
              <View style={s.modalClockCircle}>
                <Ionicons name="alarm" size={54} color="#38BDF8" />
              </View>
            </View>

            <Text style={s.modalHeading}>Introducing Reminders</Text>

            <Text style={s.modalSubheading}>
              Get notified about upcoming payouts with Reminders
            </Text>

            <Text style={s.modalBody}>
              This helps you in automatically keeping track of upcoming SIP Payments, Loan EMI bills, Credit Card Payouts and much more.
            </Text>

            <Pressable
              style={s.modalContinueBtn}
              onPress={() => setShowRemindersModal(false)}
            >
              <Text style={s.modalContinueBtnText}>Continue</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* ============================================================ */}
      {/* ACCOUNT AGGREGATOR CONSENT MODAL                             */}
      {/* ============================================================ */}
      <Modal
        visible={showAAModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowAAModal(false)}
      >
        <View style={s.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setShowAAModal(false)} />
          <View style={s.modalSheet}>
            <View style={s.modalHandle} />
            <View style={s.modalHeader}>
              <View>
                <Text style={s.modalTitle}>RBI Account Aggregator</Text>
                <Text style={s.modalSub}>Consent-based direct bank integration</Text>
              </View>
              <Pressable
                onPress={() => setShowAAModal(false)}
                style={s.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color={colors.secondary} />
              </Pressable>
            </View>

            {aaStep === "select_bank" ? (
              <ScrollView style={{ maxHeight: 420 }}>
                <Text style={s.inputLabel}>1. Select Your Bank (FIP)</Text>
                <View style={s.bankList}>
                  {SUPPORTED_FIPS.map((bank) => {
                    const isSelected = selectedBank.id === bank.id;
                    return (
                      <Pressable
                        key={bank.id}
                        style={[s.bankOption, isSelected && s.bankOptionSelected]}
                        onPress={() => setSelectedBank(bank)}
                      >
                        <Ionicons
                          name={bank.logo as any}
                          size={22}
                          color={isSelected ? colors.primary : colors.secondary}
                        />
                        <Text
                          style={[
                            s.bankOptionText,
                            isSelected && { color: colors.text, fontWeight: "900" },
                          ]}
                        >
                          {bank.name}
                        </Text>
                        {isSelected && (
                          <Ionicons
                            name="checkmark-circle"
                            size={18}
                            color={colors.primary}
                            style={{ marginLeft: "auto" }}
                          />
                        )}
                      </Pressable>
                    );
                  })}
                </View>

                <Text style={[s.inputLabel, { marginTop: 16 }]}>
                  2. Registered Mobile Number
                </Text>
                <TextInput
                  style={s.inputBox}
                  keyboardType="phone-pad"
                  value={mobileInput}
                  onChangeText={setMobileInput}
                  placeholder="Enter 10-digit mobile number"
                  placeholderTextColor={colors.muted}
                />

                <Pressable
                  style={[s.primaryModalBtn, aaLoading && { opacity: 0.6 }]}
                  onPress={handleStartAA}
                  disabled={aaLoading}
                >
                  <Text style={s.primaryModalBtnText}>
                    {aaLoading ? "Connecting with FIP..." : "Send Consent Code"}
                  </Text>
                  <Ionicons name="arrow-forward" size={16} color="#000" />
                </Pressable>
              </ScrollView>
            ) : (
              <View>
                <View style={s.otpNoticeBox}>
                  <Ionicons name="shield-checkmark" size={20} color={colors.green} />
                  <Text style={s.otpNoticeText}>
                    Enter verification OTP sent to +91 ******{mobileInput.slice(-4) || "XXXX"}
                  </Text>
                </View>

                <Text style={s.inputLabel}>Enter Verification Code</Text>
                <TextInput
                  style={[s.inputBox, { fontSize: 24, textAlign: "center", letterSpacing: 8 }]}
                  keyboardType="number-pad"
                  maxLength={6}
                  value={securityCode}
                  onChangeText={setSecurityCode}
                  placeholder="••••"
                  placeholderTextColor={colors.muted}
                  autoFocus
                />

                <Text style={[s.inputLabel, { marginTop: 12 }]}>
                  Discovered Accounts ({discoveredAccounts.length})
                </Text>
                {discoveredAccounts.map((acc) => (
                  <View key={acc.accRefNumber} style={s.discoveredAccItem}>
                    <Ionicons name="business" size={18} color={colors.primary} />
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text style={s.discoveredAccName}>{acc.bankName} ({acc.maskedAccNumber})</Text>
                      <Text style={s.discoveredAccSub}>{acc.subType.toUpperCase()}</Text>
                    </View>
                    <Text style={s.discoveredAccBalance}>{formatINR(acc.balance)}</Text>
                  </View>
                ))}

                <Pressable
                  style={[s.primaryModalBtn, { marginTop: 18 }, aaLoading && { opacity: 0.6 }]}
                  onPress={handleVerifyAuthCode}
                  disabled={aaLoading}
                >
                  <Text style={s.primaryModalBtnText}>
                    {aaLoading ? "Synchronizing Records..." : "Authorize & Fetch Ledger"}
                  </Text>
                </Pressable>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* ============================================================ */}
      {/* STATEMENT PARSER MODAL                                       */}
      {/* ============================================================ */}
      <Modal
        visible={showStatementModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowStatementModal(false)}
      >
        <View style={s.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setShowStatementModal(false)} />
          <View style={s.modalSheet}>
            <View style={s.modalHandle} />
            <View style={s.modalHeader}>
              <View>
                <Text style={s.modalTitle}>Bank Statement Parser</Text>
                <Text style={s.modalSub}>Auto-detects HDFC, SBI, ICICI & Axis</Text>
              </View>
              <Pressable
                onPress={() => setShowStatementModal(false)}
                style={s.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color={colors.secondary} />
              </Pressable>
            </View>

            <ScrollView style={{ maxHeight: 420 }}>
              <Text style={s.inputLabel}>Paste CSV rows or statement extract</Text>
              <TextInput
                style={[s.inputBox, { height: 110, textAlignVertical: "top" }]}
                multiline
                value={statementText}
                onChangeText={setStatementText}
                placeholder="Paste CSV lines e.g.:&#10;15/10/2026, Swiggy Food, 450.00, 0.00&#10;16/10/2026, Salary Credit, 0.00, 145000.00"
                placeholderTextColor={colors.muted}
              />

              <Pressable
                style={s.quickFillBtn}
                onPress={() => {
                  setStatementText(
                    `15/10/2026, UPI/429102/swiggy@icici, 450.00, 0.00, 184550.00\n16/10/2026, Salary Credit NEFT ACME, 0.00, 145000.00, 329550.00\n18/10/2026, Amazon India POS 4012, 2499.00, 0.00, 327051.00\n19/10/2026, Tata Power Electricity, 2400.00, 0.00, 324651.00`
                  );
                }}
              >
                <Ionicons name="sparkles" size={14} color={colors.primary} />
                <Text style={s.quickFillText}>Load Sample Indian Statement</Text>
              </Pressable>

              <Pressable style={s.secondaryModalBtn} onPress={handleParseStatement}>
                <Ionicons name="analytics" size={16} color={colors.text} />
                <Text style={s.secondaryModalBtnText}>Parse & Preview Transactions</Text>
              </Pressable>

              {parsedStatement && (
                <View style={s.previewCard}>
                  <View style={s.previewHeader}>
                    <Text style={s.previewBankText}>{parsedStatement.detectedBank}</Text>
                    <Text style={s.previewCountText}>
                      {parsedStatement.totalTransactions} transactions found
                    </Text>
                  </View>

                  <View style={s.previewTotals}>
                    <Text style={{ color: colors.green, fontWeight: "800", fontSize: 13 }}>
                      Credits: +{formatINR(parsedStatement.totalCredits)}
                    </Text>
                    <Text style={{ color: colors.rose, fontWeight: "800", fontSize: 13 }}>
                      Debits: -{formatINR(parsedStatement.totalDebits)}
                    </Text>
                  </View>

                  <Pressable
                    style={[s.primaryModalBtn, { marginTop: 14 }]}
                    onPress={handleImportParsedStatement}
                    disabled={stmtLoading}
                  >
                    <Text style={s.primaryModalBtnText}>
                      {stmtLoading ? "Importing to Ledger..." : "Confirm & Sync into Cloud"}
                    </Text>
                  </Pressable>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ============================================================ */}
      {/* SMS AUTO-TRACKER MODAL                                       */}
      {/* ============================================================ */}
      <Modal
        visible={showSmsModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowSmsModal(false)}
      >
        <View style={s.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setShowSmsModal(false)} />
          <View style={s.modalSheet}>
            <View style={s.modalHandle} />
            <View style={s.modalHeader}>
              <View>
                <Text style={s.modalTitle}>SMS Transaction Auto-Tracker</Text>
                <Text style={s.modalSub}>Instant NLP extraction for Indian Bank SMS</Text>
              </View>
              <Pressable
                onPress={() => setShowSmsModal(false)}
                style={s.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color={colors.secondary} />
              </Pressable>
            </View>

            <ScrollView style={{ maxHeight: 420 }}>
              <Text style={s.inputLabel}>Quick Test with Sample Bank SMS</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 8 }}>
                {SAMPLE_INDIAN_SMS_ALERTS.map((sample, idx) => (
                  <Pressable
                    key={idx}
                    style={s.sampleSmsChip}
                    onPress={() => {
                      setSmsInput(sample);
                      handleParseSMS(sample);
                    }}
                  >
                    <Ionicons name="chatbubble-outline" size={12} color={colors.primary} />
                    <Text style={s.sampleSmsText} numberOfLines={1}>
                      {sample.substring(0, 32)}...
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>

              <Text style={[s.inputLabel, { marginTop: 10 }]}>Paste SMS message</Text>
              <TextInput
                style={[s.inputBox, { height: 80, textAlignVertical: "top" }]}
                multiline
                value={smsInput}
                onChangeText={(txt) => {
                  setSmsInput(txt);
                  if (txt.length > 20) handleParseSMS(txt);
                }}
                placeholder="e.g. Dear Customer, Rs. 650.00 debited from A/C **4821 to SWIGGY via UPI..."
                placeholderTextColor={colors.muted}
              />

              {parsedSms && (
                <View style={s.previewCard}>
                  <Text style={s.previewBankText}>Extracted Transaction</Text>
                  <View style={s.smsExtractedRow}>
                    <Text style={s.smsExtractedMerchant}>{parsedSms.merchant}</Text>
                    <Text
                      style={[
                        s.smsExtractedAmount,
                        { color: parsedSms.type === "income" ? colors.green : colors.rose },
                      ]}
                    >
                      {parsedSms.type === "income" ? "+" : "-"}
                      {formatINR(parsedSms.amount)}
                    </Text>
                  </View>
                  <View style={s.smsMetaRow}>
                    <Text style={s.smsTag}>{parsedSms.category}</Text>
                    <Text style={s.smsTag}>{parsedSms.paymentMethod}</Text>
                    {parsedSms.accountTail && <Text style={s.smsTag}>A/c {parsedSms.accountTail}</Text>}
                  </View>

                  <Pressable
                    style={[s.primaryModalBtn, { marginTop: 14 }]}
                    onPress={handleImportSMSAlert}
                  >
                    <Text style={s.primaryModalBtnText}>Save Transaction to Ledger</Text>
                  </Pressable>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <OnboardingModal
        visible={!hasCompletedOnboarding}
        onClose={() => void completeOnboarding()}
      />

      <AppUpdateModal
        visible={showUpdateModal}
        manifest={updateManifest}
        onClose={() => setShowUpdateModal(false)}
      />
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    // Screenshot 1 Header & Wellness Score
    screenshotHeaderRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 16,
    },
    greetingText: {
      fontSize: 22,
      fontWeight: "900",
      color: colors.text,
      letterSpacing: -0.3,
    },
    wellnessPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: "rgba(16, 185, 129, 0.12)",
      borderColor: "rgba(16, 185, 129, 0.3)",
      borderWidth: 1,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 12,
      marginTop: 4,
      alignSelf: "flex-start",
    },
    wellnessDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: "#10B981",
    },
    wellnessText: {
      fontSize: 11,
      fontWeight: "700",
      color: colors.secondary,
    },
    avatarContainer: {
      position: "relative",
    },
    avatarCircle: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: "rgba(16, 185, 129, 0.15)",
      borderWidth: 1.5,
      borderColor: "rgba(16, 185, 129, 0.4)",
      alignItems: "center",
      justifyContent: "center",
    },
    proTagBadge: {
      position: "absolute",
      bottom: -3,
      right: -3,
      backgroundColor: "#047857",
      paddingHorizontal: 4,
      paddingVertical: 1,
      borderRadius: 5,
      borderWidth: 1,
      borderColor: "#10B981",
    },
    proTagText: {
      fontSize: 7.5,
      fontWeight: "900",
      color: "#ECFDF5",
    },
    totalBalanceSection: {
      marginBottom: 16,
    },
    totalBalanceLabel: {
      fontSize: 11.5,
      fontWeight: "800",
      color: colors.secondary,
      textTransform: "uppercase",
      letterSpacing: 0.5,
      marginBottom: 2,
    },
    totalBalanceNumber: {
      fontSize: 32,
      fontWeight: "900",
      color: colors.text,
      letterSpacing: -0.5,
    },

    // Card Carousel
    cardCarouselContainer: {
      paddingRight: 16,
      gap: 14,
      marginBottom: 20,
    },
    luxuryCard: {
      width: 270,
      height: 160,
      borderRadius: 20,
      padding: 16,
      justifyContent: "space-between",
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.3,
      shadowRadius: 10,
      elevation: 6,
    },
    cardDutchBangla: {
      backgroundColor: "#062314",
      borderWidth: 1,
      borderColor: "rgba(16, 185, 129, 0.35)",
    },
    cardAxisTitanium: {
      backgroundColor: "#18181B",
      borderWidth: 1,
      borderColor: "rgba(217, 119, 6, 0.35)",
    },
    cardAddDashed: {
      backgroundColor: "rgba(255, 255, 255, 0.03)",
      borderWidth: 1.5,
      borderColor: "rgba(255, 255, 255, 0.15)",
      borderStyle: "dashed",
      alignItems: "center",
      justifyContent: "center",
    },
    cardTopRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    cardBankName: {
      fontSize: 13,
      fontWeight: "800",
      color: "#F1F5F9",
      letterSpacing: 0.3,
    },
    cardChipRow: {
      marginVertical: 2,
    },
    cardBalanceBox: {},
    cardBalanceLabel: {
      fontSize: 9.5,
      color: "rgba(255, 255, 255, 0.6)",
      textTransform: "uppercase",
      letterSpacing: 0.4,
    },
    cardBalanceValue: {
      fontSize: 19,
      fontWeight: "900",
      color: "#FFFFFF",
      marginTop: 1,
    },
    cardBottomRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    cardNumber: {
      fontSize: 11.5,
      fontWeight: "700",
      color: "rgba(255, 255, 255, 0.7)",
      letterSpacing: 1.5,
    },
    cardVisaLogo: {
      fontSize: 15,
      fontWeight: "900",
      color: "#FFFFFF",
      fontStyle: "italic",
      letterSpacing: 0.5,
    },
    cardAddCircle: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: "rgba(16, 185, 129, 0.15)",
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 8,
    },
    cardAddTitle: {
      fontSize: 13,
      fontWeight: "800",
      color: colors.text,
    },
    cardAddSub: {
      fontSize: 10.5,
      color: colors.secondary,
      marginTop: 2,
    },

    // 2 Quick Tiles (Mood & Alert)
    quickTilesRow: {
      flexDirection: "row",
      gap: 12,
      marginBottom: 20,
    },
    quickTile: {
      flex: 1,
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 18,
      padding: 14,
    },
    quickTileHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 8,
    },
    quickTileLabel: {
      fontSize: 10,
      fontWeight: "900",
      color: "#10B981",
      letterSpacing: 0.5,
    },
    quickTileIconCircle: {
      width: 24,
      height: 24,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
    },
    quickTileTitle: {
      fontSize: 14,
      fontWeight: "900",
      color: colors.text,
      marginBottom: 2,
    },
    quickTileSub: {
      fontSize: 10.5,
      color: colors.secondary,
      lineHeight: 14,
    },

    // Monthly Arc Gauge
    monthlyArcCard: {
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 22,
      padding: 18,
      marginBottom: 20,
    },
    monthlyArcHeader: {
      fontSize: 15,
      fontWeight: "900",
      color: colors.text,
      marginBottom: 12,
    },
    arcGaugeContainer: {
      alignItems: "center",
      justifyContent: "center",
      marginVertical: 6,
    },
    arcOuterTrack: {
      width: "100%",
      height: 8,
      backgroundColor: "rgba(255, 255, 255, 0.08)",
      borderRadius: 4,
      overflow: "hidden",
      marginBottom: 10,
    },
    arcActiveFill: {
      height: "100%",
      backgroundColor: "#10B981",
      borderRadius: 4,
    },
    arcCenterContent: {
      alignItems: "center",
    },
    arcCashOutLabel: {
      fontSize: 11,
      fontWeight: "800",
      color: colors.secondary,
      textTransform: "uppercase",
      letterSpacing: 0.5,
    },
    arcCashOutPct: {
      fontSize: 28,
      fontWeight: "900",
      color: colors.text,
      marginVertical: 2,
    },
    arcCashOutSub: {
      fontSize: 11,
      fontWeight: "700",
      color: "#10B981",
    },
    arcBudgetMetaRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginTop: 12,
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    arcBudgetMetaLabel: {
      fontSize: 10.5,
      color: colors.secondary,
    },
    arcBudgetMetaValue: {
      fontSize: 12.5,
      fontWeight: "800",
      color: colors.text,
      marginTop: 2,
    },
    arcActionsRow: {
      flexDirection: "row",
      gap: 10,
      marginTop: 14,
    },
    arcAddSpendingBtn: {
      flex: 1,
      height: 42,
      borderRadius: 12,
      backgroundColor: "#10B981",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
    },
    arcAddSpendingBtnText: {
      fontSize: 12.5,
      fontWeight: "900",
      color: "#052e16",
    },
    arcTopUpBtn: {
      flex: 1,
      height: 42,
      borderRadius: 12,
      backgroundColor: "rgba(255, 255, 255, 0.08)",
      borderColor: colors.border,
      borderWidth: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
    },
    arcTopUpBtnText: {
      fontSize: 12.5,
      fontWeight: "800",
      color: colors.text,
    },

    // Weekly Chart
    weeklyChartCard: {
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 22,
      padding: 18,
      marginBottom: 20,
    },
    chartToggleRow: {
      flexDirection: "row",
      backgroundColor: "rgba(255, 255, 255, 0.06)",
      borderRadius: 12,
      padding: 3,
      marginBottom: 14,
      width: 160,
    },
    chartToggleBtn: {
      flex: 1,
      paddingVertical: 5,
      alignItems: "center",
      borderRadius: 9,
    },
    chartToggleActive: {
      backgroundColor: "#10B981",
    },
    chartToggleText: {
      fontSize: 11,
      fontWeight: "700",
      color: colors.secondary,
    },
    chartToggleActiveText: {
      color: "#052e16",
      fontWeight: "900",
    },
    chartAmountHeaderRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-start",
      marginBottom: 14,
    },
    chartLargeAmount: {
      fontSize: 22,
      fontWeight: "900",
      color: colors.text,
    },
    chartTrendRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      marginTop: 2,
    },
    chartTrendText: {
      fontSize: 10.5,
      fontWeight: "700",
      color: "#10B981",
    },
    chartPeriodDropdown: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      backgroundColor: "rgba(255, 255, 255, 0.06)",
      paddingHorizontal: 9,
      paddingVertical: 5,
      borderRadius: 9,
    },
    chartPeriodDropdownText: {
      fontSize: 10.5,
      fontWeight: "700",
      color: colors.text,
    },
    barsContainer: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-end",
      height: 110,
      paddingTop: 8,
    },
    barColumn: {
      flex: 1,
      alignItems: "center",
      height: "100%",
      justifyContent: "flex-end",
    },
    barTrack: {
      width: 16,
      height: 85,
      backgroundColor: "rgba(255, 255, 255, 0.04)",
      borderRadius: 5,
      justifyContent: "flex-end",
      overflow: "hidden",
    },
    barFill: {
      width: "100%",
      borderRadius: 5,
    },
    barLabel: {
      fontSize: 9.5,
      fontWeight: "700",
      color: colors.secondary,
      marginTop: 5,
    },
    barLabelActive: {
      color: "#34D399",
      fontWeight: "900",
    },

    // Auto-Plan Builder
    autoPlanCard: {
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 22,
      padding: 18,
      marginBottom: 20,
    },
    autoPlanTitle: {
      fontSize: 15,
      fontWeight: "900",
      color: colors.text,
    },
    autoPlanSub: {
      fontSize: 11,
      color: colors.secondary,
      marginTop: 2,
      marginBottom: 12,
    },
    donutCenterBox: {
      alignItems: "center",
      justifyContent: "center",
      marginVertical: 10,
    },
    donutRingGraphic: {
      width: 120,
      height: 120,
      borderRadius: 60,
      borderWidth: 12,
      borderColor: "#10B981",
      alignItems: "center",
      justifyContent: "center",
      borderTopColor: "#F59E0B",
      borderRightColor: "#38BDF8",
      borderBottomColor: "#A855F7",
    },
    donutInnerCutout: {
      width: 96,
      height: 96,
      borderRadius: 48,
      backgroundColor: colors.card,
      alignItems: "center",
      justifyContent: "center",
    },
    donutTotalLabel: {
      fontSize: 9.5,
      fontWeight: "800",
      color: colors.secondary,
      letterSpacing: 0.5,
    },
    donutTotalValue: {
      fontSize: 13,
      fontWeight: "900",
      color: colors.text,
      marginTop: 2,
    },
    slidersContainer: {
      gap: 10,
      marginVertical: 10,
    },
    sliderRow: {},
    sliderHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: 4,
    },
    sliderName: {
      fontSize: 11.5,
      fontWeight: "800",
      color: colors.text,
    },
    sliderValue: {
      fontSize: 10.5,
      fontWeight: "700",
      color: colors.secondary,
    },
    sliderTrack: {
      height: 6,
      backgroundColor: "rgba(255, 255, 255, 0.08)",
      borderRadius: 3,
      position: "relative",
    },
    sliderFill: {
      height: "100%",
      borderRadius: 3,
    },
    sliderThumb: {
      width: 14,
      height: 14,
      borderRadius: 7,
      backgroundColor: "#FFFFFF",
      position: "absolute",
      top: -4,
      marginLeft: -7,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.4,
      shadowRadius: 3,
      elevation: 3,
    },
    autoPlanFooter: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginTop: 12,
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    autoPlanAllocationLabel: {
      fontSize: 10.5,
      color: colors.secondary,
    },
    autoPlanAllocationValue: {
      fontSize: 13,
      fontWeight: "900",
      color: "#10B981",
    },
    recalculateBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      backgroundColor: "#10B981",
      paddingHorizontal: 11,
      paddingVertical: 6,
      borderRadius: 9,
    },
    recalculateBtnText: {
      fontSize: 11.5,
      fontWeight: "900",
      color: "#052e16",
    },

    // Gamification
    gamificationCard: {
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 22,
      padding: 18,
      marginBottom: 20,
    },
    gamificationHeaderRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 10,
    },
    saverLevelBadge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: "rgba(251, 191, 36, 0.12)",
      borderColor: "rgba(251, 191, 36, 0.3)",
      borderWidth: 1,
      paddingHorizontal: 9,
      paddingVertical: 4,
      borderRadius: 9,
    },
    saverLevelText: {
      fontSize: 11.5,
      fontWeight: "800",
      color: "#FBBF24",
    },
    streakStatsRow: {
      flexDirection: "row",
      gap: 10,
      marginBottom: 14,
    },
    streakBox: {
      flex: 1,
      backgroundColor: "rgba(255, 255, 255, 0.04)",
      borderRadius: 14,
      padding: 12,
      alignItems: "center",
    },
    streakNumber: {
      fontSize: 22,
      fontWeight: "900",
      color: colors.text,
      marginVertical: 2,
    },
    streakLabel: {
      fontSize: 10,
      fontWeight: "700",
      color: colors.secondary,
    },
    badgesTitle: {
      fontSize: 11,
      fontWeight: "800",
      color: colors.secondary,
      textTransform: "uppercase",
      letterSpacing: 0.5,
      marginBottom: 8,
    },
    badgesRow: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 14,
    },
    badgeCard: {
      flex: 1,
      backgroundColor: "rgba(255, 255, 255, 0.03)",
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 12,
      padding: 10,
      alignItems: "center",
    },
    badgeName: {
      fontSize: 9.5,
      fontWeight: "800",
      color: colors.text,
      marginTop: 4,
      textAlign: "center",
    },
    habitsTitle: {
      fontSize: 11,
      fontWeight: "800",
      color: colors.secondary,
      textTransform: "uppercase",
      letterSpacing: 0.5,
      marginBottom: 8,
    },
    habitsContainer: {
      gap: 8,
    },
    habitRow: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: "rgba(255, 255, 255, 0.03)",
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 12,
      padding: 10,
    },
    habitIconCircle: {
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: "rgba(16, 185, 129, 0.12)",
      alignItems: "center",
      justifyContent: "center",
    },
    habitTitle: {
      fontSize: 12,
      fontWeight: "800",
      color: colors.text,
    },
    habitSub: {
      fontSize: 10,
      color: colors.secondary,
      marginTop: 1,
    },
    habitCheckbox: {
      width: 20,
      height: 20,
      borderRadius: 10,
      borderWidth: 1.5,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },
    habitChecked: {
      backgroundColor: "#10B981",
      borderColor: "#10B981",
    },

    next7DaysBadge: {
      backgroundColor: "rgba(16, 185, 129, 0.12)",
      paddingHorizontal: 7,
      paddingVertical: 2,
      borderRadius: 5,
    },
    next7DaysText: {
      fontSize: 9.5,
      fontWeight: "800",
      color: "#10B981",
    },
    billRowCard: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 14,
      padding: 12,
      marginBottom: 8,
    },
    billIconCircle: {
      width: 32,
      height: 32,
      borderRadius: 16,
      alignItems: "center",
      justifyContent: "center",
    },
    billLogoLetter: {
      fontSize: 16,
      fontWeight: "900",
      color: "#E50914",
    },
    billItemTitle: {
      fontSize: 13,
      fontWeight: "800",
      color: colors.text,
    },
    billItemSub: {
      fontSize: 10.5,
      color: colors.secondary,
      marginTop: 1,
    },
    billItemAmount: {
      fontSize: 13.5,
      fontWeight: "900",
      color: colors.text,
    },
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      padding: 16,
      maxWidth: 800,
      width: "100%",
      alignSelf: "center",
    },
    topBar: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 16,
      gap: 8,
    },
    brandRow: {
      flexDirection: "row",
      alignItems: "center",
      flex: 1,
      minWidth: 0,
    },
    brandTitle: {
      fontSize: 18,
      fontWeight: "900",
      color: colors.text,
      letterSpacing: -0.2,
    },
    brandSub: {
      fontSize: 8.5,
      fontWeight: "800",
      color: colors.primary,
      letterSpacing: 1.2,
      marginTop: 1,
    },
    topRightActions: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      flexShrink: 0,
    },
    privacyToggleBtn: {
      width: 34,
      height: 34,
      borderRadius: 10,
      backgroundColor: colors.card,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: colors.border,
    },
    panBadgeHeader: {
      flexDirection: "row",
      alignItems: "center",
      gap: 3,
      backgroundColor: "rgba(16, 185, 129, 0.12)",
      paddingHorizontal: 5,
      paddingVertical: 2,
      borderRadius: 6,
      borderWidth: 1,
      borderColor: "rgba(16, 185, 129, 0.25)",
    },
    panBadgeHeaderText: {
      fontSize: 8.5,
      fontWeight: "900",
      color: colors.green,
      letterSpacing: 0.5,
    },
    proBadgeHeader: {
      flexDirection: "row",
      alignItems: "center",
      gap: 3,
      backgroundColor: "rgba(245, 158, 11, 0.15)",
      paddingHorizontal: 6,
      paddingVertical: 4,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: "rgba(245, 158, 11, 0.35)",
    },
    proBadgeHeaderText: {
      fontSize: 9.5,
      fontWeight: "900",
      letterSpacing: 0.5,
      color: "#FBBF24",
    },
    liveSyncPill: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: "rgba(16, 185, 129, 0.12)",
      paddingHorizontal: 6,
      paddingVertical: 4,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: "rgba(16, 185, 129, 0.25)",
    },
    liveDot: {
      width: 5,
      height: 5,
      borderRadius: 2.5,
      backgroundColor: colors.green,
      marginRight: 4,
    },
    liveSyncText: {
      fontSize: 8.5,
      fontWeight: "800",
      color: colors.green,
      letterSpacing: 0.5,
    },
    notifBtn: {
      width: 34,
      height: 34,
      borderRadius: 10,
      backgroundColor: colors.card,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: colors.border,
      position: "relative",
    },
    notifBadge: {
      width: 7,
      height: 7,
      borderRadius: 3.5,
      backgroundColor: colors.rose,
      position: "absolute",
      top: 6,
      right: 6,
    },

    // Hero Total Net Worth Card
    heroCard: {
      backgroundColor: colors.card,
      borderRadius: 20,
      padding: 18,
      borderWidth: 1,
      borderColor: "rgba(56, 189, 248, 0.22)",
      marginBottom: 14,
      position: "relative",
      overflow: "hidden",
      shadowColor: colors.primary,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.15,
      shadowRadius: 14,
      elevation: 6,
    },
    heroGlowCorner: {
      position: "absolute",
      top: -30,
      right: -30,
      width: 120,
      height: 120,
      borderRadius: 60,
      backgroundColor: "rgba(56, 189, 248, 0.1)",
    },
    heroHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 6,
    },
    heroLabel: {
      fontSize: 10.5,
      fontWeight: "900",
      color: colors.secondary,
      letterSpacing: 1.5,
    },
    savingsBadge: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: "rgba(16, 185, 129, 0.12)",
      paddingHorizontal: 7,
      paddingVertical: 3,
      borderRadius: 10,
      gap: 4,
    },
    savingsRateText: {
      fontSize: 10.5,
      fontWeight: "800",
      color: colors.green,
    },
    heroNetWorth: {
      fontSize: 32,
      fontWeight: "900",
      color: colors.text,
      letterSpacing: -0.5,
      marginBottom: 4,
    },
    heroDataSub: {
      fontSize: 11.5,
      color: colors.secondary,
      marginBottom: 12,
    },
    netWorthOptionalBox: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: "rgba(56, 189, 248, 0.08)",
      paddingHorizontal: 10,
      paddingVertical: 8,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: "rgba(56, 189, 248, 0.2)",
      marginBottom: 10,
    },
    netWorthOptionalText: {
      fontSize: 11,
      color: colors.primary,
      flex: 1,
      lineHeight: 16,
    },
    heroBreakdownRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginBottom: 12,
    },
    heroTagAssets: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: "rgba(16, 185, 129, 0.08)",
      paddingHorizontal: 8,
      paddingVertical: 6,
      borderRadius: 10,
      gap: 5,
      borderWidth: 1,
      borderColor: "rgba(16, 185, 129, 0.2)",
    },
    heroTagAssetsText: {
      fontSize: 11,
      fontWeight: "800",
      color: colors.green,
    },
    heroTagDebt: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: "rgba(244, 63, 94, 0.08)",
      paddingHorizontal: 8,
      paddingVertical: 6,
      borderRadius: 10,
      gap: 5,
      borderWidth: 1,
      borderColor: "rgba(244, 63, 94, 0.2)",
    },
    heroTagDebtText: {
      fontSize: 11,
      fontWeight: "800",
      color: colors.rose,
    },
    freshnessRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingTop: 8,
      borderTopWidth: 1,
      borderTopColor: "rgba(255, 255, 255, 0.06)",
    },
    freshnessText: {
      fontSize: 10,
      color: colors.muted,
      fontWeight: "600",
    },

    // Monthly Inflow & Outflow Side-by-Side
    monthlyFlowRow: {
      flexDirection: "row",
      gap: 12,
      marginBottom: 14,
    },
    flowCard: {
      flex: 1,
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 14,
      borderWidth: 1,
      borderColor: colors.border,
    },
    flowCardHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 6,
    },
    flowCardLabel: {
      fontSize: 9.5,
      fontWeight: "800",
      color: colors.muted,
      letterSpacing: 0.5,
    },
    flowIconCircle: {
      width: 22,
      height: 22,
      borderRadius: 11,
      alignItems: "center",
      justifyContent: "center",
    },
    flowCardValue: {
      fontSize: 19,
      fontWeight: "900",
      letterSpacing: -0.3,
      marginBottom: 4,
    },
    flowAccessibleSub: {
      flexDirection: "row",
      alignItems: "center",
      gap: 3,
    },
    flowSubText: {
      fontSize: 10,
      fontWeight: "700",
    },

    // Budget Hero Card
    budgetHeroCard: {
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 16,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 14,
    },
    budgetHeroTop: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 10,
    },
    budgetHeroTitle: {
      fontSize: 14,
      fontWeight: "900",
      color: colors.text,
    },
    budgetHeroSub: {
      fontSize: 11,
      color: colors.secondary,
      marginTop: 2,
    },
    budgetStatusBadge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 7,
      paddingVertical: 3,
      borderRadius: 8,
    },
    statusBadgeSafe: {
      backgroundColor: "rgba(16, 185, 129, 0.12)",
    },
    statusBadgeWatch: {
      backgroundColor: "rgba(245, 158, 11, 0.12)",
    },
    statusBadgeOver: {
      backgroundColor: "rgba(244, 63, 94, 0.12)",
    },
    budgetStatusBadgeText: {
      fontSize: 10,
      fontWeight: "800",
    },
    budgetProgressBarTrack: {
      height: 7,
      borderRadius: 3.5,
      backgroundColor: "rgba(255, 255, 255, 0.06)",
      overflow: "hidden",
      marginBottom: 8,
    },
    budgetProgressBarFill: {
      height: "100%",
      borderRadius: 3.5,
    },
    budgetMetaRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    budgetMetaLeft: {
      fontSize: 11,
      fontWeight: "700",
      color: colors.secondary,
    },
    budgetMetaRight: {
      fontSize: 11,
      fontWeight: "600",
      color: colors.muted,
    },
    emptyBudgetRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingVertical: 4,
    },
    emptyBudgetTitle: {
      fontSize: 13,
      fontWeight: "800",
      color: colors.text,
    },
    emptyBudgetDesc: {
      fontSize: 11,
      color: colors.muted,
      marginTop: 2,
    },
    createBudgetBtn: {
      backgroundColor: "rgba(56, 189, 248, 0.12)",
      borderColor: colors.primary,
      borderWidth: 1,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 8,
    },
    createBudgetBtnText: {
      fontSize: 11,
      fontWeight: "800",
      color: colors.primary,
    },

    // Prominent Primary Action Buttons
    primaryActionRow: {
      flexDirection: "row",
      gap: 10,
      marginBottom: 14,
    },
    primaryActionBtn: {
      flex: 1.2,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      backgroundColor: colors.primary,
      paddingVertical: 13,
      borderRadius: 14,
      shadowColor: colors.primary,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.25,
      shadowRadius: 8,
      elevation: 4,
    },
    primaryActionBtnText: {
      fontSize: 13.5,
      fontWeight: "900",
      color: "#000",
      letterSpacing: 0.2,
    },
    secondaryActionBtn: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      backgroundColor: colors.card,
      paddingVertical: 13,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
    },
    secondaryActionBtnText: {
      fontSize: 13.5,
      fontWeight: "800",
      color: colors.text,
      letterSpacing: 0.2,
    },

    // Copilot Quick Launcher
    copilotHeroBar: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.surface,
      borderRadius: 16,
      padding: 12,
      borderWidth: 1,
      borderColor: "rgba(16, 185, 129, 0.3)",
      marginBottom: 20,
      position: "relative",
      overflow: "hidden",
      shadowColor: colors.green,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.12,
      shadowRadius: 10,
      elevation: 3,
    },
    copilotHeroGlow: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      height: 2,
      backgroundColor: colors.green,
      opacity: 0.8,
    },
    copilotHeroIconWrap: {
      width: 34,
      height: 34,
      borderRadius: 10,
      backgroundColor: "rgba(16, 185, 129, 0.15)",
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: "rgba(16, 185, 129, 0.35)",
    },
    copilotHeroTitle: {
      fontSize: 12.5,
      fontWeight: "800",
      color: colors.text,
      letterSpacing: 0.3,
    },
    copilotHeroDot: {
      width: 5,
      height: 5,
      borderRadius: 2.5,
      backgroundColor: colors.green,
    },
    copilotHeroSub: {
      fontSize: 10.5,
      color: colors.secondary,
      fontWeight: "600",
      marginTop: 2,
    },
    copilotHeroActionBtn: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.green,
      paddingHorizontal: 9,
      paddingVertical: 5,
      borderRadius: 8,
      gap: 4,
    },
    copilotHeroActionText: {
      fontSize: 10.5,
      fontWeight: "800",
      color: "#000",
    },

    // Upcoming Payments Section
    infoCircleBtn: {
      padding: 4,
    },
    upcomingContainer: {
      gap: 10,
      marginBottom: 22,
    },
    upcomingMiniCard: {
      backgroundColor: colors.card,
      borderRadius: 14,
      padding: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },
    upcomingTopRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 6,
    },
    urgencyPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 3,
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 5,
    },
    urgencyRose: {
      backgroundColor: "rgba(244, 63, 94, 0.15)",
    },
    urgencyText: {
      fontSize: 9.5,
      fontWeight: "800",
    },
    upcomingDueDate: {
      fontSize: 10,
      color: colors.muted,
      fontWeight: "600",
    },
    upcomingBodyRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    upcomingItemTitle: {
      fontSize: 13.5,
      fontWeight: "800",
      color: colors.text,
      marginBottom: 2,
    },
    upcomingTagsText: {
      fontSize: 10.5,
      color: colors.secondary,
    },
    upcomingItemAmount: {
      fontSize: 16,
      fontWeight: "900",
      color: colors.rose,
    },

    // Financial Portfolio Stack
    sectionHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-end",
      marginBottom: 12,
    },
    sectionTitle: {
      fontSize: 16,
      fontWeight: "900",
      color: colors.text,
      letterSpacing: -0.2,
    },
    sectionSub: {
      fontSize: 10.5,
      fontWeight: "600",
      color: colors.secondary,
      marginTop: 2,
    },
    sectionLink: {
      fontSize: 11.5,
      fontWeight: "800",
      color: colors.primary,
    },
    assetStack: {
      gap: 10,
      marginBottom: 24,
    },
    assetRow: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 14,
      borderWidth: 1,
      borderColor: colors.border,
    },
    assetIconBox: {
      width: 40,
      height: 40,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
    },
    assetName: {
      fontSize: 13.5,
      fontWeight: "800",
      color: colors.text,
    },
    assetSub: {
      fontSize: 10.5,
      fontWeight: "600",
      color: colors.secondary,
      marginTop: 2,
    },
    assetValue: {
      fontSize: 14,
      fontWeight: "900",
      color: colors.text,
    },

    // FinTech Grid
    fintechContainer: {
      marginBottom: 24,
    },
    fintechRow: {
      flexDirection: "row",
      gap: 10,
      marginBottom: 10,
    },
    fintechCard: {
      flex: 1,
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 12,
      borderWidth: 1,
      borderColor: colors.border,
      minHeight: 136,
      justifyContent: "space-between",
    },
    cardPressed: {
      opacity: 0.8,
      transform: [{ scale: 0.98 }],
    },
    fintechIconBox: {
      width: 38,
      height: 38,
      borderRadius: 10,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 8,
    },
    fintechCardTitle: {
      fontSize: 12.5,
      fontWeight: "900",
      color: colors.text,
    },
    fintechCardDesc: {
      fontSize: 10,
      color: colors.secondary,
      marginTop: 2,
      lineHeight: 14,
    },
    fintechActionPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      alignSelf: "flex-start",
      backgroundColor: "rgba(255, 255, 255, 0.04)",
      borderWidth: 1,
      borderColor: "rgba(56, 189, 248, 0.3)",
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 6,
      marginTop: 8,
    },
    fintechActionText: {
      fontSize: 9.5,
      fontWeight: "800",
      color: colors.primary,
    },

    // Activity List
    activityStack: {
      gap: 8,
      marginBottom: 20,
    },
    emptyBox: {
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 24,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: colors.border,
    },
    emptyText: {
      fontSize: 13,
      fontWeight: "800",
      color: colors.text,
      marginTop: 8,
    },
    emptySub: {
      fontSize: 11,
      color: colors.muted,
      marginTop: 4,
      textAlign: "center",
    },
    txItem: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.card,
      borderRadius: 14,
      padding: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },
    txIconBox: {
      width: 36,
      height: 36,
      borderRadius: 10,
      alignItems: "center",
      justifyContent: "center",
    },
    txMerchant: {
      fontSize: 13,
      fontWeight: "800",
      color: colors.text,
    },
    txMetaRow: {
      flexDirection: "row",
      alignItems: "center",
      marginTop: 2,
    },
    txCategory: {
      fontSize: 10,
      fontWeight: "700",
      color: colors.secondary,
    },
    txDot: {
      marginHorizontal: 4,
      fontSize: 9,
      color: colors.muted,
    },
    txMethod: {
      fontSize: 10,
      color: colors.muted,
    },
    txAmount: {
      fontSize: 13.5,
      fontWeight: "900",
      letterSpacing: -0.2,
    },

    // Floating Undo Toast
    undoToastWrap: {
      position: "absolute",
      bottom: 24,
      left: 16,
      right: 16,
      alignItems: "center",
      zIndex: 9999,
    },
    undoToast: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: "#182234",
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: "rgba(56, 189, 248, 0.4)",
      maxWidth: 500,
      width: "100%",
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.35,
      shadowRadius: 10,
      elevation: 8,
      gap: 10,
    },
    undoToastMessage: {
      flex: 1,
      fontSize: 12.5,
      fontWeight: "700",
      color: "#FFFFFF",
    },
    undoActionBtn: {
      backgroundColor: colors.primary,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 6,
    },
    undoActionText: {
      fontSize: 11,
      fontWeight: "900",
      color: "#000",
    },

    // Fast Transaction Modal
    modalOverlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.7)",
      justifyContent: "flex-end",
    },
    modalSheet: {
      backgroundColor: colors.card,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      padding: 20,
      maxHeight: "88%",
      borderWidth: 1,
      borderColor: colors.border,
    },
    modalHandle: {
      width: 40,
      height: 4,
      borderRadius: 2,
      backgroundColor: "rgba(255, 255, 255, 0.2)",
      alignSelf: "center",
      marginBottom: 14,
    },
    modalHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 16,
    },
    modalTitle: {
      fontSize: 17,
      fontWeight: "900",
      color: colors.text,
    },
    modalSub: {
      fontSize: 11,
      color: colors.secondary,
      marginTop: 2,
    },
    modalCloseBtn: {
      width: 32,
      height: 32,
      borderRadius: 16,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.background,
    },
    segmentedRow: {
      flexDirection: "row",
      backgroundColor: colors.background,
      borderRadius: 10,
      padding: 3,
      marginBottom: 14,
      borderWidth: 1,
      borderColor: colors.border,
    },
    segmentBtn: {
      flex: 1,
      paddingVertical: 8,
      alignItems: "center",
      borderRadius: 8,
    },
    segmentBtnActive: {
      backgroundColor: colors.rose,
    },
    segmentBtnActiveGreen: {
      backgroundColor: colors.green,
    },
    segmentBtnText: {
      fontSize: 12,
      fontWeight: "800",
      color: colors.muted,
    },
    segmentBtnTextActive: {
      color: "#FFFFFF",
    },
    amountInputRow: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.background,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 14,
      marginBottom: 10,
    },
    amountCurrencySymbol: {
      fontSize: 26,
      fontWeight: "900",
      color: colors.text,
      marginRight: 6,
    },
    amountInput: {
      flex: 1,
      fontSize: 26,
      fontWeight: "900",
      color: colors.text,
      paddingVertical: 10,
    },
    quickChipsRow: {
      flexDirection: "row",
      gap: 6,
      marginBottom: 12,
    },
    quickChip: {
      flex: 1,
      backgroundColor: "rgba(255, 255, 255, 0.05)",
      paddingVertical: 6,
      borderRadius: 8,
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
    },
    quickChipText: {
      fontSize: 11,
      fontWeight: "800",
      color: colors.primary,
    },
    catChip: {
      backgroundColor: colors.background,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 10,
      marginRight: 8,
      borderWidth: 1,
      borderColor: colors.border,
    },
    catChipSelected: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    catChipText: {
      fontSize: 11.5,
      fontWeight: "700",
      color: colors.secondary,
    },
    accountChip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: colors.background,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 10,
      marginRight: 8,
      borderWidth: 1,
      borderColor: colors.border,
    },
    accountChipSelected: {
      borderColor: colors.primary,
      backgroundColor: "rgba(56, 189, 248, 0.08)",
    },
    accountChipText: {
      fontSize: 11.5,
      fontWeight: "700",
      color: colors.secondary,
    },
    inputLabel: {
      fontSize: 10,
      fontWeight: "800",
      color: colors.muted,
      letterSpacing: 0.5,
      marginBottom: 6,
    },
    inputBox: {
      backgroundColor: colors.background,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 12,
      paddingVertical: 10,
      color: colors.text,
      fontSize: 13,
      marginBottom: 12,
    },
    primaryModalBtn: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.primary,
      height: 48,
      borderRadius: 12,
      marginTop: 4,
      gap: 8,
    },
    primaryModalBtnText: {
      fontSize: 13.5,
      fontWeight: "900",
      color: "#000",
    },
    secondaryModalBtn: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: "rgba(255, 255, 255, 0.08)",
      height: 44,
      borderRadius: 12,
      marginVertical: 8,
      gap: 8,
      borderWidth: 1,
      borderColor: colors.border,
    },
    secondaryModalBtnText: {
      fontSize: 12.5,
      fontWeight: "800",
      color: colors.text,
    },
    quickFillBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      alignSelf: "flex-start",
      marginBottom: 10,
    },
    quickFillText: {
      fontSize: 11.5,
      fontWeight: "800",
      color: colors.primary,
    },
    previewCard: {
      backgroundColor: colors.background,
      borderRadius: 14,
      padding: 12,
      borderWidth: 1,
      borderColor: colors.border,
      marginTop: 8,
    },
    previewHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 6,
    },
    previewBankText: {
      fontSize: 12.5,
      fontWeight: "900",
      color: colors.text,
    },
    previewCountText: {
      fontSize: 10.5,
      fontWeight: "700",
      color: colors.primary,
    },
    previewTotals: {
      flexDirection: "row",
      justifyContent: "space-between",
      paddingTop: 6,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    neutralTransferBanner: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      backgroundColor: "rgba(56, 189, 248, 0.08)",
      padding: 10,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: "rgba(56, 189, 248, 0.2)",
      marginBottom: 12,
    },
    neutralTransferBannerText: {
      fontSize: 11,
      color: colors.primary,
      flex: 1,
      lineHeight: 15,
    },

    // Center Reminders Modal (Image 6 reference)
    modalOverlayCenter: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.75)",
      justifyContent: "center",
      alignItems: "center",
      padding: 20,
    },
    reminderModalCard: {
      width: "100%",
      maxWidth: 380,
      backgroundColor: colors.card,
      borderRadius: 22,
      padding: 24,
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
    },
    modalCloseBtnCorner: {
      position: "absolute",
      top: 16,
      right: 16,
      width: 32,
      height: 32,
      borderRadius: 16,
      alignItems: "center",
      justifyContent: "center",
    },
    modalGraphicBox: {
      marginVertical: 18,
      alignItems: "center",
      justifyContent: "center",
    },
    modalClockCircle: {
      width: 96,
      height: 96,
      borderRadius: 48,
      backgroundColor: "rgba(56, 189, 248, 0.12)",
      borderWidth: 2,
      borderColor: "#38BDF8",
      alignItems: "center",
      justifyContent: "center",
    },
    modalHeading: {
      fontSize: 20,
      fontWeight: "900",
      color: colors.text,
      textAlign: "center",
      marginBottom: 8,
    },
    modalSubheading: {
      fontSize: 14.5,
      fontWeight: "700",
      color: colors.secondary,
      textAlign: "center",
      marginBottom: 10,
    },
    modalBody: {
      fontSize: 12.5,
      color: colors.muted,
      textAlign: "center",
      lineHeight: 18,
      marginBottom: 20,
    },
    modalContinueBtn: {
      width: "100%",
      backgroundColor: "#0D9488",
      paddingVertical: 14,
      borderRadius: 14,
      alignItems: "center",
    },
    modalContinueBtnText: {
      fontSize: 14.5,
      fontWeight: "800",
      color: "#FFFFFF",
    },

    // AA Modal specific
    bankList: {
      gap: 8,
    },
    bankOption: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.background,
      padding: 12,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 12,
    },
    bankOptionSelected: {
      borderColor: colors.primary,
      backgroundColor: "rgba(56, 189, 248, 0.08)",
    },
    bankOptionText: {
      fontSize: 12.5,
      color: colors.secondary,
      fontWeight: "700",
    },
    otpNoticeBox: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: "rgba(16, 185, 129, 0.1)",
      padding: 12,
      borderRadius: 12,
      gap: 10,
      marginBottom: 14,
    },
    otpNoticeText: {
      fontSize: 11,
      fontWeight: "700",
      color: colors.green,
      flex: 1,
    },
    discoveredAccItem: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.background,
      padding: 10,
      borderRadius: 10,
      marginBottom: 6,
      borderWidth: 1,
      borderColor: colors.border,
    },
    discoveredAccName: {
      fontSize: 12,
      fontWeight: "800",
      color: colors.text,
    },
    discoveredAccSub: {
      fontSize: 9,
      fontWeight: "800",
      color: colors.secondary,
      marginTop: 2,
    },
    discoveredAccBalance: {
      fontSize: 12.5,
      fontWeight: "900",
      color: colors.text,
    },
    sampleSmsChip: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.background,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 8,
      gap: 6,
      marginRight: 8,
      borderWidth: 1,
      borderColor: colors.border,
    },
    sampleSmsText: {
      fontSize: 10.5,
      fontWeight: "700",
      color: colors.text,
    },
    smsExtractedRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginVertical: 8,
    },
    smsExtractedMerchant: {
      fontSize: 14,
      fontWeight: "900",
      color: colors.text,
    },
    smsExtractedAmount: {
      fontSize: 15,
      fontWeight: "900",
    },
    smsMetaRow: {
      flexDirection: "row",
      gap: 6,
      marginBottom: 6,
    },
    smsTag: {
      fontSize: 9.5,
      fontWeight: "800",
      color: colors.secondary,
      backgroundColor: "rgba(255, 255, 255, 0.06)",
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 5,
    },
  });
