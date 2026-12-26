import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AppState,
  KeyboardAvoidingView,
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
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTheme, ThemeColors } from "@/constants/theme";
import {
  consolidatedNetWorth,
  formatINR,
  formatCurrency,
  formatCompactINR,
  formatDateIndian,
  hasNonInrRecords,
  monthlyCashFlow,
  parseLedgerDate,
} from "@/lib/finance";
import { useFinanceStore } from "@/lib/store";
import { Transaction } from "@/lib/types";
import { getTransactionDisplaySign } from "@/lib/transactionFilters";
import { getMerchantIcon } from "@/lib/merchantIcons";
import { budgetStatus, spendingWithinBudgets } from "@/lib/budget";
import {
  isPaymentMethodCompatibleWithAccount,
  suggestAccountForPaymentMethod,
} from "@/lib/paymentAccounts";
import { MessageCaptureSetupModal } from "@/components/MessageCaptureSetupModal";
import { CurrencyNotice } from "@/components/CurrencyNotice";
import {
  getStartupPermissionPromptState,
  markPermissionPromptHandled,
  StartupPermissionPromptState,
} from "@/lib/firstRunSetup";
import { AnimatedNumber } from "@/components/AnimatedNumber";
import { MagneticPullRefresh } from "@/components/MagneticPullRefresh";
import { AppUpdateModal } from "@/components/AppUpdateModal";
import { EditTransactionModal } from "@/components/EditTransactionModal";
import { ReceiptAttachmentModal } from "@/components/ReceiptAttachmentModal";
import { SmartBillSplitterModal } from "@/components/SmartBillSplitterModal";
import { CategorySplitItem, buildCategorySplitTransactions } from "@/lib/billSplitter";
import { createId } from "@/lib/id";
import { isTransactionEditable } from "@/lib/transactionEditing";
import { checkForAppUpdate, AppUpdateManifest } from "@/lib/appUpdater";
import { useAmbientMood } from "@/constants/ambientTheme";
import { showAlert, confirmAction } from "@/lib/dialog";
import { triggerHaptic } from "@/lib/haptics";

const EXPENSE_CATEGORIES = [
  "Food",
  "Shopping",
  "Transport",
  "Bills",
  "Education",
  "Entertainment",
  "Healthcare",
  "Rent",
  "Subscriptions",
  "Travel",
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
  const { quickAction } = useLocalSearchParams<{ quickAction?: string | string[] }>();
  const { colors, isLight } = useTheme();
  const { activeConfig: ambientConfig } = useAmbientMood();
  const s = useMemo(() => createStyles(colors), [colors, isLight]);
  const {
    accounts,
    transactions,
    assets,
    liabilities,
    holdings,
    fixedDeposits,
    budgets,
    recurring,
    savingsSweeps,
    refreshTransactions,
    triggerFullFinancialSync,
    hasCompletedOnboarding,
    hideBalances,
    hiddenAccountBalanceIds,
    toggleHideBalances,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    addTransfer,
  } = useFinanceStore();

  const insets = useSafeAreaInsets();
  const [permissionSetupChecked, setPermissionSetupChecked] = useState(false);
  const [permissionSetupComplete, setPermissionSetupComplete] = useState(false);
  const [permissionPromptState, setPermissionPromptState] = useState<StartupPermissionPromptState | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  // Undo Toast state
  const [undoToast, setUndoToast] = useState<UndoState | null>(null);

  // Fast Add Transaction Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [txType, setTxType] = useState<"expense" | "income">("expense");
  const [txAmount, setTxAmount] = useState("");
  const [txCategory, setTxCategory] = useState("Food");
  const [txAccountId, setTxAccountId] = useState(
    () => suggestAccountForPaymentMethod(accounts, "UPI") || accounts[0]?.id || "",
  );
  const [txMerchant, setTxMerchant] = useState("");

  // Fast Transfer Modal State
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferFromId, setTransferFromId] = useState(accounts[0]?.id || "a1");
  const [transferToId, setTransferToId] = useState(accounts[1]?.id || accounts[0]?.id || "a1");
  const [transferAmount, setTransferAmount] = useState("");
  const [transferNote, setTransferNote] = useState("");
  const [savingTransfer, setSavingTransfer] = useState(false);

  // Recent Transaction Detail / Split / Edit / Receipt State
  const [selectedHomeTx, setSelectedHomeTx] = useState<Transaction | null>(null);
  const [editingHomeTx, setEditingHomeTx] = useState<Transaction | null>(null);
  const [splitHomeTx, setSplitHomeTx] = useState<Transaction | null>(null);
  const [receiptHomeTx, setReceiptHomeTx] = useState<Transaction | null>(null);

  useEffect(() => {
    let mounted = true;
    void getStartupPermissionPromptState().then((state) => {
      if (mounted) {
        setPermissionPromptState(state);
        setPermissionSetupComplete(!state.shouldShow);
        setPermissionSetupChecked(true);
      }
    });
    return () => { mounted = false; };
  }, []);

  const completePermissionSetup = async () => {
    await markPermissionPromptHandled();
    setPermissionSetupComplete(true);
  };

  useEffect(() => {
    const action = Array.isArray(quickAction) ? quickAction[0] : quickAction;
    if (action !== "transfer") return;

    setTransferAmount("");
    setTransferNote("");
    setShowTransferModal(true);
    router.setParams({ quickAction: undefined });
  }, [quickAction]);

  // Introducing Reminders Modal State

  // In-App APK Auto-Update State
  const [updateManifest, setUpdateManifest] = useState<AppUpdateManifest | null>(null);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const lastUpdateCheckRef = useRef(0);

  const greeting = useMemo(() => {
    const hr = new Date().getHours();
    if (hr < 12) return "Good Morning";
    if (hr < 17) return "Good Afternoon";
    return "Good Evening";
  }, []);

  useEffect(() => {
    let active = true;
    const checkUpdatesNow = (force = false) => {
      const now = Date.now();
      if (!force && now - lastUpdateCheckRef.current < 5 * 60_000) return;
      lastUpdateCheckRef.current = now;
      void checkForAppUpdate()
        .then((res) => {
          if (active && res.updateAvailable && res.manifest) {
            setUpdateManifest(res.manifest);
            setShowUpdateModal(true);
          }
        })
        .catch(() => {});
    };

    checkUpdatesNow(true);
    const sub = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        checkUpdatesNow(false);
      }
    });
    return () => {
      active = false;
      sub.remove();
    };
  }, []);

  // Update default account selection when accounts change
  useEffect(() => {
    if (accounts.length > 0) {
      if (!txAccountId || !accounts.some((a) => a.id === txAccountId)) {
        setTxAccountId(suggestAccountForPaymentMethod(accounts, "UPI") || accounts[0]?.id || "");
      }
      if (!transferFromId || !accounts.some((a) => a.id === transferFromId)) {
        setTransferFromId(accounts[0]?.id || "");
      }
      if (!transferToId || transferToId === transferFromId) {
        const other = accounts.find((a) => a.id !== transferFromId);
        if (other) setTransferToId(other.id);
      }
    } else {
      setSelectedHomeTx(null);
      setEditingHomeTx(null);
      setSplitHomeTx(null);
      setReceiptHomeTx(null);
      setUndoToast(null);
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
      const syncRes = await triggerFullFinancialSync().catch(() => null);
      if (!syncRes?.success) {
        await refreshTransactions().catch(() => {});
      }
      await checkForAppUpdate()
        .then((res) => {
          if (res.updateAvailable && res.manifest) {
            setUpdateManifest(res.manifest);
            setShowUpdateModal(true);
          }
        })
        .catch(() => {});
    } finally {
      setRefreshing(false);
    }
  };

  const metrics = useMemo(() => {
    const now = new Date();
    const nw = consolidatedNetWorth({
      accounts,
      assets,
      liabilities,
      holdings,
      fixedDeposits,
    });
    const cf = monthlyCashFlow(transactions, now);
    const totalBudget = budgets.reduce(
      (sum, b) => sum + (budgetStatus(b, transactions, now, savingsSweeps).effectiveLimit ?? b.monthlyLimit),
      0
    );
    const budgetSpent = spendingWithinBudgets(budgets, transactions, now);
    const budgetPct = totalBudget > 0 ? Math.min(100, Math.round((budgetSpent / totalBudget) * 100)) : 0;
    const isOverBudget = totalBudget > 0 && budgetSpent > totalBudget;
    const isWatchBudget = totalBudget > 0 && !isOverBudget && budgetSpent / totalBudget >= 0.8;

    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const daysRemainingInMonth = Math.max(0, daysInMonth - now.getDate());

    return {
      nw,
      expenses: cf.expenses,
      totalBudget,
      budgetSpent,
      budgetPct,
      isOverBudget,
      isWatchBudget,
      daysRemainingInMonth,
    };
  }, [accounts, assets, liabilities, holdings, fixedDeposits, transactions, budgets, savingsSweeps]);

  const recent = useMemo(() => {
    return transactions
      .slice()
      .sort((a, b) => +new Date(b.date) - +new Date(a.date))
      .slice(0, 3);
  }, [transactions]);

  const upcomingRecurring = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const end = new Date(today);
    end.setDate(end.getDate() + 7);
    end.setHours(23, 59, 59, 999);
    return recurring
      .filter((rule) => {
        if (!rule.active || rule.type !== "expense") return false;
        const due = parseLedgerDate(rule.nextRun);
        return due !== null && due >= today && due <= end;
      })
      .sort((a, b) => +(parseLedgerDate(a.nextRun) ?? 0) - +(parseLedgerDate(b.nextRun) ?? 0))
      .slice(0, 3);
  }, [recurring]);

  // Fast Transaction Submit Handler
  const handleSaveTransaction = async () => {
    const val = parseFloat(txAmount);
    if (!Number.isFinite(val) || val <= 0) {
      showAlert("Invalid Amount", "Please enter a valid positive amount.");
      return;
    }
    const targetAcc = accounts.find((a) => a.id === txAccountId) || accounts[0];
    if (!targetAcc) {
      showAlert("No Account", "Please add a bank account first.");
      return;
    }
    if (txType === "expense" && !isPaymentMethodCompatibleWithAccount("UPI", targetAcc)) {
      showAlert(
        "Choose a bank or wallet account",
        "Quick expenses are recorded as UPI payments. Select a bank or wallet account so the correct balance changes.",
      );
      return;
    }

    const newTx: Transaction = {
      id: createId(),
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
      const saved = await addTransaction(newTx);
      if (!saved) {
        showAlert("Not Saved", "This transaction may already be recorded. Check your ledger before trying again.");
        return;
      }
      triggerHaptic("success");
      setShowAddModal(false);
      setTxAmount("");
      setTxMerchant("");

      // Trigger Undo Toast
      setUndoToast({
        message: `${txType === "expense" ? "Expense" : "Income"} of ${hideBalances ? "••••••" : formatINR(val)} saved`,
        txId: newTx.id,
        snapshotTx: newTx,
        type: "add",
      });
    } catch (e: any) {
      showAlert("Error", e?.message || "Could not save transaction");
    }
  };

  // Fast Transfer Submit Handler
  const handleSaveTransfer = async () => {
    if (savingTransfer) return;
    const val = Number(transferAmount);
    if (!Number.isFinite(val) || val <= 0) {
      showAlert("Invalid Amount", "Please enter a valid transfer amount.");
      return;
    }
    if (transferFromId === transferToId) {
      showAlert("Same Account", "Source and destination accounts must be different.");
      return;
    }

    setSavingTransfer(true);
    try {
      await addTransfer(
        transferFromId,
        transferToId,
        val,
        transferNote.trim() || "Transfer between accounts"
      );
      triggerHaptic("success");
      setShowTransferModal(false);
      setTransferAmount("");
      setTransferNote("");

      setUndoToast({
        message: `Transferred ${hideBalances ? "••••••" : formatINR(val)} between accounts`,
        type: "add",
      });
    } catch (e: any) {
      showAlert("Transfer Error", e?.message || "Could not complete transfer");
    } finally {
      setSavingTransfer(false);
    }
  };

  // Undo Handler
  const handleUndo = () => {
    if (!undoToast) return;
    triggerHaptic("medium");
    if (undoToast.type === "add" && undoToast.txId) {
      deleteTransaction(undoToast.txId);
      setUndoToast(null);
      showAlert("Undone", "Transaction has been undone and balances restored.");
    } else if (undoToast.type === "delete" && undoToast.snapshotTx) {
      const snap = undoToast.snapshotTx;
      setUndoToast(null);
      void addTransaction(snap).then((ok) => {
        if (ok) {
          showAlert("Restored", "Deleted transaction has been restored.");
        }
      });
    }
  };

  const handleApplyHomeSplitShare = (newShare: number) => {
    if (!splitHomeTx) return;
    updateTransaction(splitHomeTx.id, {
      amount: newShare,
      note:
        (splitHomeTx.note ? splitHomeTx.note + " • " : "") +
        `Split share (Original: ₹${splitHomeTx.amount})`,
    });
    setUndoToast({
      message: `Updated to your share: ${formatINR(newShare)}`,
      type: "add",
    });
  };

  const handleSplitHomeCategories = async (tx: Transaction, items: CategorySplitItem[]) => {
    const plan = buildCategorySplitTransactions(tx, items, createId);
    updateTransaction(tx.id, plan.updatedParentPatch);
    for (const child of plan.childTransactions) {
      await addTransaction(child);
    }
    setUndoToast({
      message: `Split into ${items.length} categories (${formatINR(tx.amount)})`,
      type: "add",
    });
  };

  const handleDeleteHomeTx = (tx: Transaction) => {
    void confirmAction({
      title: "Delete transaction?",
      message: `Remove "${tx.merchant || tx.category || "Transaction"}" (${formatINR(tx.amount)})?`,
      confirmLabel: "Delete",
      destructive: true,
    }).then((confirmed) => {
      if (!confirmed) return;
      deleteTransaction(tx.id);
      setSelectedHomeTx(null);
      setUndoToast({
        message: `Deleted ${tx.merchant || tx.category || "Transaction"}`,
        snapshotTx: tx,
        type: "delete",
      });
    });
  };

  return (
    <View style={s.screen}>
      <MagneticPullRefresh onRefresh={refresh} refreshing={refreshing}>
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
        {hasNonInrRecords(accounts, holdings, transactions) && <CurrencyNotice />}
        <View style={s.screenshotHeaderRow}>
          <View style={s.headerGreeting}>
            <Text style={s.greetingText} numberOfLines={1}>{greeting}</Text>
            <Text style={[s.greetingSub, { color: ambientConfig.primaryAccent }]} numberOfLines={1}>
              Your money, clearly organized
            </Text>
          </View>

          <View style={s.topRightActions}>
            <Pressable
              style={({ pressed }) => [s.moreToggleBtn, pressed && s.headerActionPressed]}
              onPress={() => {
                triggerHaptic("selection");
                router.push("/voice" as any);
              }}
              accessibilityRole="button"
              accessibilityLabel="Voice Transaction Entry"
              accessibilityHint="Speak expenses in English, Hindi, Hinglish, or Marathi."
            >
              <Ionicons name="mic-outline" size={18} color="#8B5CF6" />
            </Pressable>
            <Pressable
              style={({ pressed }) => [s.moreToggleBtn, pressed && s.headerActionPressed]}
              onPress={() => {
                triggerHaptic("selection");
                router.push("/finance-more");
              }}
              accessibilityRole="button"
              accessibilityLabel="Open More"
              accessibilityHint="Opens account management, planning, reports, and settings."
            >
              <Ionicons name="grid-outline" size={18} color={colors.primary} />
            </Pressable>
            <Pressable
              style={s.privacyToggleBtn}
              onPress={toggleHideBalances}
              accessibilityRole="button"
              accessibilityLabel={hideBalances ? "Show balances" : "Hide balances"}
            >
              <Ionicons name={hideBalances ? "eye-off-outline" : "eye-outline"} size={18} color={hideBalances ? colors.gold : colors.text} />
            </Pressable>
            <Pressable
              style={s.avatarContainer}
              onPress={() => router.push("/settings")}
              accessibilityRole="button"
              accessibilityLabel="Open settings"
            >
              <View style={s.avatarCircle}><Ionicons name="person" size={17} color="#10B981" /></View>
            </Pressable>
          </View>
        </View>

        <View style={s.totalBalanceSection}>
          <Text style={s.totalBalanceLabel}>Total Net Worth</Text>
          <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8 }}>
            <AnimatedNumber
              value={metrics.nw}
              hide={hideBalances}
              style={s.totalBalanceNumber}
            />
          </View>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.cardCarouselContainer}
        >
          {accounts.length === 0 ? (
            <Pressable
              style={[s.accountOverviewCard, s.accountOverviewEmpty]}
              onPress={() => router.push("/(tabs)/accounts")}
              accessibilityRole="button"
              accessibilityLabel="Add your first account"
            >
              <Ionicons name="add-circle-outline" size={26} color={colors.primary} />
              <Text style={s.accountOverviewName}>Add an account</Text>
              <Text style={s.accountOverviewMeta}>Balances appear here after you add them.</Text>
            </Pressable>
          ) : accounts.map((account) => (
            <Pressable
              key={account.id}
              style={s.accountOverviewCard}
              onPress={() => router.push("/(tabs)/accounts")}
              accessibilityRole="button"
              accessibilityLabel={`View ${account.name} account`}
            >
              <View style={s.accountOverviewTop}>
                <Ionicons name="wallet-outline" size={18} color={colors.primary} />
                <Text style={s.accountOverviewInstitution} numberOfLines={1}>{account.institution || "Personal"}</Text>
                <Ionicons name="chevron-forward" size={16} color={colors.secondary} />
              </View>
              <View>
                <Text style={s.accountOverviewName} numberOfLines={1}>{account.name}</Text>
                <Text style={s.accountOverviewMeta}>{account.type.replace("_", " ")}</Text>
              </View>
              <Text style={s.accountOverviewBalance}>{formatCurrency(account.balance, hideBalances || hiddenAccountBalanceIds.includes(account.id))}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={{ marginTop: 2, padding: 14, borderRadius: 16, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, gap: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
            <View>
              <Text style={s.sectionTitle}>Budget progress</Text>
              <Text style={s.sectionSub}>Only categories with a budget are counted</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Manage budgets" onPress={() => router.push("/budgets")}>
              <Text style={s.sectionLink}>Manage</Text>
            </Pressable>
          </View>
          {metrics.totalBudget > 0 ? (
            <>
              <Text style={{ color: colors.text, fontSize: 13, fontWeight: "700" }}>
                {formatCurrency(metrics.budgetSpent, hideBalances)} of {formatCurrency(metrics.totalBudget, hideBalances)}
              </Text>
              <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: metrics.budgetPct }} style={{ height: 9, borderRadius: 5, backgroundColor: colors.border, overflow: "hidden" }}>
                <View style={{ width: `${metrics.budgetPct}%`, height: "100%", backgroundColor: metrics.isOverBudget ? colors.rose : metrics.isWatchBudget ? colors.gold : colors.green }} />
              </View>
              <Text style={{ color: colors.secondary, fontSize: 11 }}>
                {metrics.isOverBudget ? "Recorded spending is over your combined limits." : metrics.isWatchBudget ? "You have used at least 80% of your combined limits." : `${metrics.daysRemainingInMonth} days left in this month.`}
              </Text>
            </>
          ) : (
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
              <Text style={{ flex: 1, color: colors.secondary, fontSize: 12, lineHeight: 18 }}>Add a budget to compare it with recorded expenses.</Text>
              <Pressable accessibilityRole="button" onPress={() => router.push("/budgets")} style={{ minHeight: 38, justifyContent: "center", paddingHorizontal: 12, borderRadius: 10, backgroundColor: colors.primary }}>
                <Text style={{ color: colors.onPrimary, fontSize: 11, fontWeight: "800" }}>Add budget</Text>
              </Pressable>
            </View>
          )}
        </View>
        <View style={s.sectionHeader}>
          <View>
            <Text style={s.sectionTitle}>Upcoming payments</Text>
            <Text style={s.sectionSub}>Recurring · next 7 days</Text>
          </View>
          <Pressable
            onPress={() => router.push("/upcoming-payments" as any)}
            accessibilityRole="button"
            accessibilityLabel="View all upcoming payments"
          >
            <Text style={s.sectionLink}>View All</Text>
          </Pressable>
        </View>

        <View style={s.upcomingContainer}>
          {upcomingRecurring.length === 0 ? (
            <View style={s.emptyBox}>
              <Ionicons name="calendar-outline" size={28} color={colors.muted} />
              <Text style={s.emptyText}>No recurring payments due this week</Text>
              <Text style={s.emptySub}>Add a recurring rule to see its next due date here.</Text>
            </View>
          ) : upcomingRecurring.map((payment) => (
            <View key={payment.id} style={s.billRowCard}>
              <View style={[s.billIconCircle, { backgroundColor: "rgba(56, 189, 248, 0.15)" }]}>
                <Ionicons name="repeat-outline" size={16} color={colors.primary} />
              </View>
              <View style={{ flex: 1, minWidth: 0, marginLeft: 12, marginRight: 8 }}>
                <Text style={s.billItemTitle} numberOfLines={1}>{payment.name}</Text>
                <Text style={s.billItemSub} numberOfLines={1}>
                  {new Date(payment.nextRun).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })} · {payment.frequency}
                </Text>
              </View>
              <Text style={[s.billItemAmount, { flexShrink: 0 }]}>{formatCurrency(payment.amount, hideBalances)}</Text>
            </View>
          ))}
        </View>

        {/* ============================================================ */}
        {/* RECENT ACTIVITY                                              */}
        {/* ============================================================ */}
        <View style={s.sectionHeader}>
          <Text style={s.sectionTitle}>Recent Activity</Text>
          <Pressable
            onPress={() => router.push("/transactions" as any)}
            accessibilityRole="button"
            accessibilityLabel={`View all ${transactions.length} recent transactions`}
          >
            <Text style={s.sectionLink}>View All ({transactions.length})</Text>
          </Pressable>
        </View>

        <View style={s.activityStack}>
          {recent.length === 0 ? (
            <View style={s.emptyBox}>
              <Ionicons name="receipt-outline" size={32} color={colors.muted} />
              <Text style={s.emptyText}>No activity recorded yet</Text>
              <Text style={s.emptySub}>Add an income or expense to start your ledger.</Text>
            </View>
          ) : (
            recent.map((tx) => {
              const txSign = getTransactionDisplaySign(tx);
              const isIncome = txSign.kind === "income";
              const isTransfer = txSign.kind === "transfer";
              const iconName = getMerchantIcon(tx.merchant, tx.category);

              return (
                <Pressable
                  key={tx.id}
                  style={({ pressed }) => [s.txItem, pressed && { opacity: 0.78 }]}
                  onPress={() => setSelectedHomeTx(tx)}
                  accessibilityRole="button"
                  accessibilityLabel={`Inspect or split ${tx.merchant || tx.category || "transaction"}`}
                >
                  <View
                    style={[
                      s.txIconBox,
                      {
                        backgroundColor: isIncome
                          ? "rgba(16, 185, 129, 0.12)"
                          : isTransfer
                          ? "rgba(56, 189, 248, 0.12)"
                          : colors.surface,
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

                  <View style={{ flex: 1, minWidth: 0, marginLeft: 12, marginRight: 8 }}>
                    <Text style={s.txMerchant} numberOfLines={1}>
                      {tx.merchant || tx.category || "Transaction"}
                    </Text>
                    <View style={s.txMetaRow}>
                      <Text style={s.txCategory} numberOfLines={1}>{tx.category}</Text>
                      <Text style={s.txDot}>•</Text>
                      <Text style={s.txMethod} numberOfLines={1}>{formatDateIndian(tx.date)}</Text>
                    </View>
                  </View>

                  <Text
                    style={[
                      s.txAmount,
                      {
                        flexShrink: 0,
                        color: isIncome
                          ? colors.green
                          : isTransfer
                          ? colors.primary
                          : colors.text,
                      },
                    ]}
                  >
                    {txSign.prefix}
                    {formatCurrency(tx.amount, hideBalances)}
                  </Text>
                  <Ionicons name="chevron-forward" size={14} color={colors.muted} style={{ marginLeft: 6 }} />
                </Pressable>
              );
            })
          )}
        </View>
      </ScrollView>
      </MagneticPullRefresh>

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
        statusBarTranslucent
        onRequestClose={() => setShowAddModal(false)}
      >
        <KeyboardAvoidingView
          style={s.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setShowAddModal(false)} />
          <View style={[s.modalSheet, { paddingBottom: Math.max(insets.bottom, 16) + 12 }]}>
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
                  setTxCategory("Food");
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
                        isSelected && { color: colors.onPrimary, fontWeight: "900" },
                      ]}
                    >
                      {cat}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            {txType === "expense" && !accounts.some((account) => isPaymentMethodCompatibleWithAccount("UPI", account)) && (
              <Text style={[s.inputLabel, { color: colors.rose, marginTop: -6 }]}>
                Add a bank or wallet account to record a UPI expense.
              </Text>
            )}

            {/* Account Selector */}
            <Text style={s.inputLabel}>
              {txType === "expense" ? "PAID FROM · UPI" : "INCOME ADDED TO"}
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
              {accounts
                .filter((account) => txType === "income" || isPaymentMethodCompatibleWithAccount("UPI", account))
                .map((acc) => {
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
                      {acc.name} ({hideBalances || hiddenAccountBalanceIds.includes(acc.id) ? "₹ ••••••" : formatCompactINR(acc.balance)})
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
        </KeyboardAvoidingView>
      </Modal>

      {/* ============================================================ */}
      {/* FAST TRANSFER MODAL (NEUTRAL BETWEEN ACCOUNTS)               */}
      {/* ============================================================ */}
      <Modal
        visible={showTransferModal}
        animationType="slide"
        transparent
        statusBarTranslucent
        onRequestClose={() => setShowTransferModal(false)}
      >
        <KeyboardAvoidingView
          style={s.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setShowTransferModal(false)} />
          <View style={[s.modalSheet, { paddingBottom: Math.max(insets.bottom, 16) + 12 }]}>
            <View style={s.modalHandle} />
            <View style={s.modalHeader}>
              <View style={{ flex: 1, minWidth: 0, marginRight: 8 }}>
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

            <Pressable style={[s.primaryModalBtn, savingTransfer && { opacity: 0.6 }]} onPress={() => void handleSaveTransfer()} disabled={savingTransfer}>
              <Text style={s.primaryModalBtnText}>{savingTransfer ? "Recording…" : "Complete Transfer"}</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* RECENT ACTIVITY TRANSACTION DETAIL & SPLIT MODAL */}
      <Modal
        visible={Boolean(selectedHomeTx)}
        animationType="slide"
        transparent
        onRequestClose={() => setSelectedHomeTx(null)}
      >
        <View style={s.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setSelectedHomeTx(null)} />
          {selectedHomeTx && (
            <View style={s.modalSheet}>
              <View style={s.modalHandle} />
              <View style={s.detailHeader}>
                <Text style={s.detailMerchant} numberOfLines={2}>
                  {selectedHomeTx.merchant || selectedHomeTx.category || "Transaction"}
                </Text>
                {(() => {
                  const detailSign = getTransactionDisplaySign(selectedHomeTx);
                  return (
                    <Text
                      style={[
                        s.detailAmount,
                        {
                          color:
                            detailSign.kind === "income"
                              ? colors.green
                              : detailSign.kind === "transfer"
                              ? colors.primary
                              : colors.red,
                        },
                      ]}
                    >
                      {detailSign.prefix}
                      {formatCurrency(selectedHomeTx.amount, hideBalances)}
                    </Text>
                  );
                })()}
              </View>

              <View style={s.detailRows}>
                <View style={s.detailRow}>
                  <Text style={s.detailLabel}>Category</Text>
                  <Text style={s.detailVal}>{selectedHomeTx.category}</Text>
                </View>
                <View style={s.detailRow}>
                  <Text style={s.detailLabel}>Account</Text>
                  <Text style={s.detailVal} numberOfLines={1}>
                    {accounts.find((a) => a.id === selectedHomeTx.accountId)?.name || "Primary Account"}
                  </Text>
                </View>
                <View style={s.detailRow}>
                  <Text style={s.detailLabel}>Date</Text>
                  <Text style={s.detailVal}>{formatDateIndian(selectedHomeTx.date)}</Text>
                </View>
                {selectedHomeTx.note ? (
                  <View style={s.detailRow}>
                    <Text style={s.detailLabel}>Note</Text>
                    <Text style={s.detailVal} numberOfLines={2}>
                      {selectedHomeTx.note}
                    </Text>
                  </View>
                ) : null}
              </View>

              {selectedHomeTx.type === "expense" && (
                <Pressable
                  style={s.splitDetailBtn}
                  onPress={() => {
                    const current = selectedHomeTx;
                    setSelectedHomeTx(null);
                    setSplitHomeTx(current);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Split transaction by people or categories"
                >
                  <Ionicons name="git-branch-outline" size={17} color={colors.primary} />
                  <Text style={s.splitDetailBtnText}>Split Transaction (People / Categories)</Text>
                </Pressable>
              )}

              <Pressable
                style={s.secondaryDetailBtn}
                onPress={() => {
                  const current = selectedHomeTx;
                  setSelectedHomeTx(null);
                  setReceiptHomeTx(current);
                }}
                accessibilityRole="button"
                accessibilityLabel="Receipt & Notes"
              >
                <Ionicons name="receipt-outline" size={17} color={colors.green} />
                <Text style={[s.secondaryDetailBtnText, { color: colors.green }]}>
                  {selectedHomeTx.receiptUri ? "View Reference & Notes" : "Attach Receipt & Notes"}
                </Text>
              </Pressable>

              {isTransactionEditable(selectedHomeTx) && (
                <Pressable
                  style={s.secondaryDetailBtn}
                  onPress={() => {
                    const current = selectedHomeTx;
                    setSelectedHomeTx(null);
                    setEditingHomeTx(current);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Edit Transaction"
                >
                  <Ionicons name="create-outline" size={17} color={colors.primary} />
                  <Text style={s.secondaryDetailBtnText}>Edit Transaction</Text>
                </Pressable>
              )}

              <Pressable
                style={s.deleteDetailBtn}
                onPress={() => handleDeleteHomeTx(selectedHomeTx)}
                accessibilityRole="button"
                accessibilityLabel="Delete Transaction"
              >
                <Ionicons name="trash-outline" size={17} color={colors.red} />
                <Text style={s.deleteDetailBtnText}>Delete Transaction</Text>
              </Pressable>

              <Pressable style={s.closeDetailBtn} onPress={() => setSelectedHomeTx(null)}>
                <Text style={s.closeDetailText}>Done</Text>
              </Pressable>
            </View>
          )}
        </View>
      </Modal>

      <EditTransactionModal
        transaction={editingHomeTx}
        accounts={accounts}
        onClose={() => setEditingHomeTx(null)}
        onSave={async (id, patch) => {
          updateTransaction(id, patch);
          setEditingHomeTx(null);
          setUndoToast({ message: "Transaction updated", type: "add" });
        }}
      />

      <SmartBillSplitterModal
        visible={Boolean(splitHomeTx)}
        transaction={splitHomeTx}
        initialAmount={splitHomeTx?.amount || 0}
        initialTitle={splitHomeTx?.merchant || splitHomeTx?.category || "Split Expense"}
        onClose={() => setSplitHomeTx(null)}
        onUpdateShare={handleApplyHomeSplitShare}
        onSplitCategories={handleSplitHomeCategories}
      />

      <ReceiptAttachmentModal
        visible={Boolean(receiptHomeTx)}
        transaction={receiptHomeTx}
        onClose={() => setReceiptHomeTx(null)}
      />

      <MessageCaptureSetupModal
        visible={permissionSetupChecked && !permissionSetupComplete}
        isUpdatePrompt={Boolean(permissionPromptState?.isUpdatePrompt)}
        missingKeys={permissionPromptState?.missingKeys}
        onComplete={completePermissionSetup}
      />

      <AppUpdateModal
        visible={permissionSetupComplete && hasCompletedOnboarding && showUpdateModal}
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
      gap: 8,
      marginBottom: 14,
    },
    headerGreeting: {
      flex: 1,
      minWidth: 0,
    },
    greetingText: {
      fontSize: 20,
      fontWeight: "900",
      color: colors.text,
      letterSpacing: -0.3,
    },
    greetingSub: {
      color: colors.secondary,
      fontSize: 11,
      marginTop: 2,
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
    totalBalanceSection: {
      marginBottom: 12,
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
      gap: 10,
      marginBottom: 12,
    },
    accountOverviewCard: {
      width: 244,
      height: 136,
      borderRadius: 16,
      padding: 14,
      justifyContent: "space-between",
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
    },
    accountOverviewEmpty: {
      borderStyle: "dashed",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
    },
    accountOverviewTop: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    accountOverviewInstitution: {
      flex: 1,
      color: colors.secondary,
      fontSize: 11,
      fontWeight: "700",
      textTransform: "uppercase",
      letterSpacing: 0.4,
    },
    accountOverviewName: {
      color: colors.text,
      fontSize: 14,
      fontWeight: "800",
      textAlign: "left",
    },
    accountOverviewMeta: {
      color: colors.secondary,
      fontSize: 11,
      textAlign: "left",
      textTransform: "capitalize",
    },
    accountOverviewBalance: {
      color: colors.text,
      fontSize: 20,
      fontWeight: "900",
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
    topRightActions: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "flex-end",
      gap: 5,
      flexWrap: "nowrap",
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
    moreToggleBtn: {
      width: 38,
      height: 38,
      borderRadius: 12,
      backgroundColor: "rgba(16, 185, 129, 0.1)",
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: "rgba(16, 185, 129, 0.28)",
    },
    headerActionPressed: {
      opacity: 0.78,
      transform: [{ scale: 0.94 }],
    },
    upcomingContainer: {
      gap: 8,
      marginBottom: 16,
    },

    sectionHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-end",
      marginBottom: 8,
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

    // Activity List
    activityStack: {
      gap: 8,
      marginBottom: 16,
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
      padding: 10,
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
      flexShrink: 1,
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
      flexShrink: 0,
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
      color: colors.onPrimary,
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
      backgroundColor: colors.borderStrong,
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
      backgroundColor: colors.cardElevated,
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
      color: colors.onPrimary,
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
    detailHeader: {
      alignItems: "center",
      paddingVertical: 6,
    },
    detailMerchant: {
      fontSize: 18,
      fontWeight: "900",
      color: colors.text,
      textAlign: "center",
    },
    detailAmount: {
      fontSize: 26,
      fontWeight: "900",
      marginTop: 4,
    },
    detailRows: {
      backgroundColor: colors.background,
      borderRadius: 16,
      padding: 14,
      borderWidth: 1,
      borderColor: colors.border,
      marginVertical: 14,
      gap: 10,
    },
    detailRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 12,
    },
    detailLabel: {
      fontSize: 12,
      color: colors.secondary,
      fontWeight: "700",
      flexShrink: 0,
    },
    detailVal: {
      flex: 1,
      textAlign: "right",
      fontSize: 13,
      fontWeight: "800",
      color: colors.text,
    },
    splitDetailBtn: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      paddingVertical: 13,
      paddingHorizontal: 16,
      borderRadius: 14,
      backgroundColor: colors.lightBlue,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      marginBottom: 10,
    },
    splitDetailBtnText: {
      fontSize: 13.5,
      fontWeight: "800",
      color: colors.primary,
    },
    secondaryDetailBtn: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      minHeight: 46,
      borderRadius: 14,
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 10,
    },
    secondaryDetailBtnText: {
      fontSize: 13,
      fontWeight: "800",
      color: colors.text,
    },
    deleteDetailBtn: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      height: 46,
      borderRadius: 14,
      backgroundColor: colors.lightRed,
      borderWidth: 1,
      borderColor: colors.borderRed,
      marginBottom: 6,
    },
    deleteDetailBtnText: {
      fontSize: 13,
      fontWeight: "900",
      color: colors.red,
    },
    closeDetailBtn: {
      height: 40,
      alignItems: "center",
      justifyContent: "center",
    },
    closeDetailText: {
      fontSize: 13,
      fontWeight: "800",
      color: colors.secondary,
    },
  });
