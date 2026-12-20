import React, { useEffect, useMemo, useState } from "react";
import {
  Keyboard,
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
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme, ThemeColors } from "@/constants/theme";
import { formatINR } from "@/lib/finance";
import { createId } from "@/lib/id";
import { useFinanceStore } from "@/lib/store";
import * as Clipboard from "expo-clipboard";
import { triggerHaptic } from "@/lib/haptics";
import { showAlert, confirmAction } from "@/lib/dialog";
import { transactionsToCSV } from "@/lib/io";
import { shareTextFile } from "@/lib/fileTransfer";
import { BatchActionToolbar } from "@/components/BatchActionToolbar";
import { SwipeableTransactionItem } from "@/components/SwipeableTransactionItem";
import { SmartBillSplitterModal } from "@/components/SmartBillSplitterModal";
import { CategorySplitItem, buildCategorySplitTransactions } from "@/lib/billSplitter";
import { ReceiptAttachmentModal } from "@/components/ReceiptAttachmentModal";
import { EditTransactionModal } from "@/components/EditTransactionModal";
import { TimelineHeatmapView, TimelineResolution } from "@/components/TimelineHeatmapView";
import { Transaction } from "@/lib/types";
import {
  isPaymentMethodCompatibleWithAccount,
  suggestAccountForPaymentMethod,
} from "@/lib/paymentAccounts";
import { router, useLocalSearchParams } from "expo-router";
import { useBackHandler } from "@/lib/navigationBack";
import {
  filterTransactions,
  getTransactionDisplaySign,
  transactionCashFlowDirection,
  TransactionDateRange,
} from "@/lib/transactionFilters";
import { isTransactionEditable } from "@/lib/transactionEditing";
import {
  parseFinancialSMS,
  parseMultipleSMS,
  importParsedSMSAlert,
  importBatchSMSAlerts,
  checkClipboardForFinancialSMS,
  resetClipboardCache,
} from "@/lib/smsTracker";

const expenseCategories = [
  "Food",
  "Shopping",
  "Transport",
  "Bills",
  "Investments",
  "Fixed Deposit",
  "Loans & EMI",
  "Entertainment",
  "Healthcare",
  "Rent",
  "Subscriptions",
  "Travel",
  "Other",
];

const incomeCategories = [
  "Salary",
  "Freelance",
  "Business",
  "Interest",
  "Dividend",
  "Refund",
  "Gift",
  "Other",
];

const paymentMethods = [
  "UPI",
  "Debit Card",
  "Credit Card",
  "Cash",
  "NEFT / NetBanking",
  "IMPS",
  "Auto-Debit / NACH",
  "Other",
];

type FilterType = "all" | "income" | "expense" | "upi" | "card";

export default function Transactions() {
  const { quickAction } = useLocalSearchParams<{ quickAction?: string | string[] }>();
  const { colors, isLight } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors, isLight]);
  const insets = useSafeAreaInsets();
  const {
    transactions,
    accounts,
    hideBalances,
    addTransaction,
    addIncome,
    addExpense,
    updateTransaction,
    deleteTransaction,
    refreshTransactions,
  } = useFinanceStore();

  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<FilterType>("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [dateRange, setDateRange] = useState<TransactionDateRange>("all");
  const [showFilters, setShowFilters] = useState(false);

  // Modals
  const [showForm, setShowForm] = useState(false);
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [showSmsModal, setShowSmsModal] = useState(false);
  const [smsText, setSmsText] = useState("");
  const [splitTx, setSplitTx] = useState<Transaction | null>(null);
  const [receiptTx, setReceiptTx] = useState<Transaction | null>(null);
  const [actionToast, setActionToast] = useState<{ message: string; type: "success" | "info" } | null>(null);
  const [timelineResolution, setTimelineResolution] = useState<TimelineResolution>("daily");
  const [showTimeline, setShowTimeline] = useState(false);
  const [selectedHeatmapDate, setSelectedHeatmapDate] = useState<string | null>(null);
  const [selectedHeatmapWeek, setSelectedHeatmapWeek] = useState<string | null>(null);

  // Feature 12: Quick Multi-Select Batch Actions
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [selectionMode, setSelectionMode] = useState(false);
  const [showBulkCategoryModal, setShowBulkCategoryModal] = useState(false);

  useEffect(() => {
    const action = Array.isArray(quickAction) ? quickAction[0] : quickAction;
    if (action !== "expense" && action !== "income") return;

    setType(action);
    setCategory(action === "income" ? "Salary" : "Food");
    setAmount("");
    setMerchant("");
    setShowForm(true);
    router.setParams({ quickAction: undefined });
  }, [quickAction]);

  const isSelectionMode = selectionMode;
  const anyModalOpen = showForm || Boolean(selectedTx) || Boolean(editingTx) || showSmsModal || Boolean(splitTx) || Boolean(receiptTx) || showBulkCategoryModal;
  useBackHandler(isSelectionMode && !anyModalOpen, () => {
    clearSelection();
    return true;
  });

  const clearSelection = () => {
    setSelectedIds(new Set());
    setSelectionMode(false);
  };

  const handleToggleSelect = (tx: Transaction) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(tx.id)) {
        next.delete(tx.id);
      } else {
        next.add(tx.id);
      }
      return next;
    });
  };

  const handleLongPress = (tx: Transaction) => {
    setSelectionMode(true);
    setSelectedIds(new Set([tx.id]));
  };

  const handleToggleSelectAll = () => {
    if (filtered.length === 0) return;
    const visibleIds = filtered.map((transaction) => transaction.id);
    const allVisibleSelected = visibleIds.every((id) => selectedIds.has(id));
    setSelectedIds((previous) => {
      const next = new Set(previous);
      visibleIds.forEach((id) => {
        if (allVisibleSelected) next.delete(id);
        else next.add(id);
      });
      return next;
    });
  };

  const handleCancelSelection = () => {
    clearSelection();
  };

  const selectedTransactions = useMemo(() => {
    return transactions.filter((t) => selectedIds.has(t.id));
  }, [transactions, selectedIds]);

  const selectedTotalAmount = useMemo(() => {
    return selectedTransactions.reduce((acc, t) => acc + t.amount, 0);
  }, [selectedTransactions]);

  const handleBulkDuplicate = async () => {
    if (selectedTransactions.length === 0) return;
    try {
      for (const tx of selectedTransactions) {
        const newTx: Transaction = {
          ...tx,
          id: createId(),
          merchant: tx.merchant ? `${tx.merchant} (Copy)` : undefined,
          date: new Date().toISOString(),
          source: "manual",
        };
        await addTransaction(newTx);
      }
      triggerHaptic("success");
      setActionToast({
        message: `Duplicated ${selectedTransactions.length} transactions`,
        type: "success",
      });
      clearSelection();
      setTimeout(() => setActionToast(null), 3500);
    } catch {
      showAlert("Error", "Could not duplicate selected transactions.");
    }
  };

  const handleBulkExport = async () => {
    if (selectedTransactions.length === 0) return;
    try {
      const csvText = transactionsToCSV(selectedTransactions);
      if (Platform.OS === "web") {
        await shareTextFile(`financeos-transactions-${new Date().toISOString().slice(0, 10)}.csv`, csvText, "text/csv");
      } else {
        await Clipboard.setStringAsync(csvText);
      }
      triggerHaptic("success");
      setActionToast({
        message:
          Platform.OS === "web"
            ? `Downloaded ${selectedTransactions.length} transactions as CSV`
            : `Copied ${selectedTransactions.length} transactions to Clipboard`,
        type: "success",
      });
      clearSelection();
      setTimeout(() => setActionToast(null), 3500);
    } catch {
      showAlert("Error", "Could not export selected transactions.");
    }
  };

  const handleBulkDelete = () => {
    if (selectedTransactions.length === 0) return;
    void confirmAction({
      title: "Delete Selected Transactions?",
      message: `Are you sure you want to permanently delete ${selectedTransactions.length} transaction(s) totaling ${hideBalances ? "••••••" : formatINR(selectedTotalAmount)}?`,
      confirmLabel: "Delete",
      destructive: true,
    }).then(async (confirmed) => {
      if (!confirmed) return;
      try {
        for (const tx of selectedTransactions) {
          await deleteTransaction(tx.id);
        }
        triggerHaptic("success");
        setActionToast({
          message: `Deleted ${selectedTransactions.length} transactions`,
          type: "info",
        });
        clearSelection();
        setTimeout(() => setActionToast(null), 3500);
      } catch {
        showAlert("Error", "Could not delete selected transactions.");
      }
    });
  };

  const handleBulkCategorizeApply = async (newCategory: string) => {
    setShowBulkCategoryModal(false);
    if (selectedTransactions.length === 0) return;
    try {
      for (const tx of selectedTransactions) {
        await updateTransaction(tx.id, { category: newCategory });
      }
      triggerHaptic("success");
      setActionToast({
        message: `Updated ${selectedTransactions.length} transactions to ${newCategory}`,
        type: "success",
      });
      clearSelection();
      setTimeout(() => setActionToast(null), 3500);
    } catch {
      showAlert("Error", "Could not update transaction categories.");
    }
  };

  const handleDuplicate = async (tx: Transaction) => {
    try {
      const newTx: Transaction = {
        ...tx,
        id: createId(),
        merchant: tx.merchant ? `${tx.merchant} (Copy)` : undefined,
        date: new Date().toISOString(),
        source: "manual",
      };
      await addTransaction(newTx);
      setActionToast({
        message: `Duplicated ${hideBalances ? "transaction" : `₹${tx.amount}`} (${tx.merchant || tx.category})`,
        type: "success",
      });
      setTimeout(() => setActionToast(null), 3500);
    } catch {
      showAlert("Error", "Could not duplicate transaction.");
    }
  };

  const handleSplit = (tx: Transaction) => {
    setSplitTx(tx);
  };

  const handleApplySplitShare = async (newShare: number) => {
    if (!splitTx) return;
    try {
      await updateTransaction(splitTx.id, {
        amount: newShare,
        note: (splitTx.note ? splitTx.note + " • " : "") + `Split share (Original: ₹${splitTx.amount})`,
      });
      setActionToast({
        message: `Adjusted to your share: ${hideBalances ? "••••" : `₹${newShare}`}`,
        type: "success",
      });
      setTimeout(() => setActionToast(null), 3500);
    } catch {
      showAlert("Error", "Could not update transaction share.");
    }
  };

  const handleSplitCategories = async (tx: Transaction, items: CategorySplitItem[]) => {
    const plan = buildCategorySplitTransactions(tx, items, createId);
    updateTransaction(tx.id, plan.updatedParentPatch);
    for (const child of plan.childTransactions) {
      await addTransaction(child);
    }
    setActionToast({
      message: `Split into ${items.length} categories (${hideBalances ? "••••" : formatINR(tx.amount)})`,
      type: "success",
    });
    setTimeout(() => setActionToast(null), 3500);
  };

  const handleDeleteSwipe = async (tx: Transaction) => {
    try {
      await deleteTransaction(tx.id);
      setActionToast({
        message: `Deleted ${tx.merchant || tx.category || "Transaction"}`,
        type: "info",
      });
      setTimeout(() => setActionToast(null), 3500);
    } catch {
      showAlert("Error", "Could not delete transaction.");
    }
  };

  // Form State
  const [type, setType] = useState<"expense" | "income">("expense");
  const [amount, setAmount] = useState("");
  const [merchant, setMerchant] = useState("");
  const [category, setCategory] = useState("Food");
  const [paymentMethod, setPaymentMethod] = useState("UPI");
  const [selectedAccountId, setSelectedAccountId] = useState(
    () => suggestAccountForPaymentMethod(accounts, "UPI") || accounts[0]?.id || "",
  );
  const [saving, setSaving] = useState(false);
  const selectedAccount = accounts.find((account) => account.id === selectedAccountId);
  const availableAccounts = type === "expense"
    ? accounts.filter((account) => isPaymentMethodCompatibleWithAccount(paymentMethod, account))
    : accounts;

  useEffect(() => {
    if (availableAccounts.some((account) => account.id === selectedAccountId)) return;
    const suggestion = type === "expense"
      ? suggestAccountForPaymentMethod(accounts, paymentMethod)
      : accounts[0]?.id;
    setSelectedAccountId(suggestion || "");
  }, [accounts, availableAccounts, paymentMethod, selectedAccountId, type]);

  const refresh = async () => {
    setRefreshing(true);
    try {
      await refreshTransactions();
    } finally {
      setRefreshing(false);
    }
  };

  const transactionCategories = useMemo(
    () => Array.from(new Set(transactions.map((transaction) => (transaction.category || "").trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b)),
    [transactions],
  );

  const filtered = useMemo(
    () => filterTransactions(transactions, {
      query: search,
      type: filterType,
      category: categoryFilter,
      dateRange,
      selectedDate: selectedHeatmapDate,
      selectedWeek: selectedHeatmapWeek,
    }, new Date(), accounts),
    [transactions, accounts, search, filterType, categoryFilter, dateRange, selectedHeatmapDate, selectedHeatmapWeek],
  );

  const activeFilterCount = [
    Boolean(search.trim()),
    filterType !== "all",
    categoryFilter !== "all",
    dateRange !== "all",
    Boolean(selectedHeatmapDate || selectedHeatmapWeek),
  ].filter(Boolean).length;

  const clearFilters = () => {
    setSearch("");
    setFilterType("all");
    setCategoryFilter("all");
    setDateRange("all");
    setSelectedHeatmapDate(null);
    setSelectedHeatmapWeek(null);
  };

  const summary = useMemo(() => {
    const expenses = filtered
      .filter((t) => transactionCashFlowDirection(t) === "expense")
      .reduce((sum, t) => sum + t.amount, 0);

    const income = filtered
      .filter((t) => transactionCashFlowDirection(t) === "income")
      .reduce((sum, t) => sum + t.amount, 0);

    return { expenses, income, count: filtered.length };
  }, [filtered]);

  const handleSaveTx = async () => {
    const parsedAmount = parseFloat(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      showAlert("Invalid Amount", "Please enter a valid monetary amount.");
      return;
    }
    if (!selectedAccount || !availableAccounts.some((account) => account.id === selectedAccount.id)) {
      showAlert(
        "Choose an account",
        type === "expense"
          ? `Add or select an account that can fund ${paymentMethod} payments.`
          : "Add an account before recording income.",
      );
      return;
    }

    setSaving(true);
    try {
      if (type === "income") {
        await addIncome(
          selectedAccountId,
          parsedAmount,
          category,
          merchant.trim() || undefined,
          paymentMethod
        );
      } else {
        await addExpense(
          selectedAccountId,
          parsedAmount,
          category,
          merchant.trim() || undefined,
          paymentMethod
        );
      }
      setShowForm(false);
      setAmount("");
      setMerchant("");
      Keyboard.dismiss();
    } catch (e: any) {
      showAlert("Save Error", e?.message || "Failed to record transaction");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSelected = () => {
    if (!selectedTx) return;
    void confirmAction({
      title: "Delete Transaction",
      message: `Are you sure you want to remove this record (${hideBalances ? "••••••" : formatINR(selectedTx.amount)})? Account balance will be restored.`,
      confirmLabel: "Delete",
      destructive: true,
    }).then((confirmed) => {
      if (!confirmed || !selectedTx) return;
      deleteTransaction(selectedTx.id);
      setSelectedTx(null);
    });
  };

  const handleEditSelected = () => {
    if (!selectedTx || !isTransactionEditable(selectedTx)) return;
    const transaction = selectedTx;
    setSelectedTx(null);
    setEditingTx(transaction);
  };

  const getMerchantIcon = (merchant?: string, cat?: string) => {
    const m = (merchant || "").toLowerCase();
    if (m.includes("swiggy") || m.includes("zomato") || cat === "Food") return "restaurant-outline";
    if (m.includes("amazon") || m.includes("flipkart") || cat === "Shopping") return "bag-handle-outline";
    if (m.includes("uber") || m.includes("ola") || cat === "Transport") return "car-outline";
    if (m.includes("salary") || cat === "Salary") return "cash-outline";
    if (m.includes("netflix") || m.includes("spotify")) return "play-circle-outline";
    if (m.includes("electricity") || m.includes("power") || cat === "Bills") return "flash-outline";
    if (cat === "Investments" || m.includes("sip")) return "trending-up-outline";
    return "receipt-outline";
  };

  const formatDateHeader = (iso: string) => {
    const d = new Date(iso);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    if (d.toDateString() === today.toDateString()) return "Today";
    if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
    return d.toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" });
  };

  return (
    <View style={s.screen}>
      <View
        style={[
          s.headerContainer,
          {
            paddingTop: Math.max(insets.top, Platform.OS === "web" ? 24 : 16) + 8,
          },
        ]}
      >
        <View style={s.headerTop}>
          <View style={{ flex: 1, minWidth: 0, marginRight: 8 }}>
            <Text style={s.pageTitle} numberOfLines={1}>Activity</Text>
            <Text style={s.pageSub} numberOfLines={1}>Your transactions</Text>
          </View>

          <View style={s.topActions}>
            <Pressable
              style={s.iconActionBtn}
              onPress={() => router.push("/voice" as any)}
              accessibilityRole="button"
              accessibilityLabel="Record voice transaction"
            >
              <Ionicons name="mic-outline" size={18} color="#8B5CF6" />
            </Pressable>
            <Pressable
              style={s.iconActionBtn}
              onPress={async () => {
                try {
                  resetClipboardCache();
                  const clip = await checkClipboardForFinancialSMS();
                  if (!clip) {
                    showAlert("Clipboard Scan", "No unrecorded bank SMS detected on clipboard.");
                    return;
                  }
                  const fallbackId = accounts.length === 1 ? accounts[0].id : undefined;
                  const res = await importParsedSMSAlert(clip, fallbackId);
                  if (res.isDuplicate) {
                    showAlert("Duplicate Skipped", "This transaction has already been recorded in your ledger.");
                  } else {
                    showAlert("SMS Synced", "Logged " + clip.merchant + " (" + formatINR(clip.amount) + ") from clipboard!");
                  }
                  await refresh();
                } catch (error) {
                  const msg = error instanceof Error ? error.message : "Could not import clipboard SMS.";
                  const openTracker = await confirmAction({
                    title: "Account Selection Needed",
                    message: msg,
                    confirmLabel: "Open SMS Tracker",
                  });
                  if (openTracker) {
                    router.push("/sms-tracker" as any);
                  }
                }
              }}
            >
              <Ionicons name="clipboard-outline" size={18} color={colors.primary} />
            </Pressable>
            <Pressable
              style={s.iconActionBtn}
              onPress={() => setShowSmsModal(true)}
            >
              <Ionicons name="chatbubble-outline" size={18} color={colors.gold} />
            </Pressable>
            <Pressable
              style={[
                s.iconActionBtn,
                showTimeline && { backgroundColor: "rgba(56, 189, 248, 0.2)", borderColor: colors.primary },
              ]}
              onPress={() => setShowTimeline((prev) => !prev)}
              accessibilityRole="button"
              accessibilityLabel={showTimeline ? "Hide activity heatmap" : "Show activity heatmap"}
            >
              <Ionicons name="calendar-outline" size={18} color={colors.primary} />
            </Pressable>
            {/* Multi-Select Toggle Button */}
            <Pressable
              style={[
                s.iconActionBtn,
                isSelectionMode && { backgroundColor: "rgba(16, 185, 129, 0.2)", borderColor: colors.primary },
              ]}
              disabled={!isSelectionMode && filtered.length === 0}
              accessibilityRole="button"
              accessibilityLabel={isSelectionMode ? "Cancel transaction selection" : "Select transactions"}
              accessibilityHint={isSelectionMode ? "Closes selection mode" : "Choose transactions for a bulk action"}
              accessibilityState={{ selected: isSelectionMode, disabled: !isSelectionMode && filtered.length === 0 }}
              onPress={() => {
                if (isSelectionMode) {
                  clearSelection();
                } else {
                  setSelectionMode(true);
                }
              }}
            >
              <Ionicons
                name={isSelectionMode ? "checkmark-done" : "checkbox-outline"}
                size={18}
                color={colors.primary}
              />
            </Pressable>

            <Pressable
              style={s.primaryAddBtn}
              onPress={() => {
                setType("expense");
                setCategory("Food");
                setShowForm(true);
              }}
            >
              <Ionicons name="add" size={20} color={colors.onPrimary} />
            </Pressable>
          </View>
        </View>

        {/* Search Bar */}
        <View style={s.searchBar}>
          <Ionicons name="search" size={18} color={colors.secondary} />
          <TextInput
            style={s.searchInput}
            placeholder="Search transactions"
            placeholderTextColor={colors.muted}
            value={search}
            onChangeText={setSearch}
            accessibilityLabel="Search transactions"
            returnKeyType="search"
          />
          {search ? (
            <Pressable
              onPress={() => setSearch("")}
              accessibilityRole="button"
              accessibilityLabel="Clear transaction search"
              hitSlop={8}
            >
              <Ionicons name="close-circle" size={16} color={colors.muted} />
            </Pressable>
          ) : null}
          <Pressable
            style={[s.filterToggle, activeFilterCount > 0 && s.filterToggleActive]}
            onPress={() => setShowFilters((isVisible) => !isVisible)}
            accessibilityRole="button"
            accessibilityLabel={`Transaction filters${activeFilterCount ? `, ${activeFilterCount} active` : ""}`}
            accessibilityHint="Show date range and category filters"
            accessibilityState={{ expanded: showFilters }}
          >
            <Ionicons name="options-outline" size={17} color={activeFilterCount ? colors.primary : colors.secondary} />
            <Text style={[s.filterToggleText, activeFilterCount > 0 && s.filterToggleTextActive]}>Filter</Text>
            {activeFilterCount > 0 && <Text style={s.filterCount}>{activeFilterCount}</Text>}
          </Pressable>
        </View>

        {/* Filter Chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.chipRow}>
          {[
            { id: "all", label: "All Activity" },
            { id: "expense", label: "Debits" },
            { id: "income", label: "Credits" },
            { id: "upi", label: "UPI" },
            { id: "card", label: "Cards" },
          ].map((chip) => {
            const isSelected = filterType === chip.id;
            return (
              <Pressable
                key={chip.id}
                style={[s.chip, isSelected && s.chipSelected]}
                onPress={() => setFilterType(chip.id as FilterType)}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
              >
                <Text style={[s.chipText, isSelected && s.chipTextSelected]}>
                  {chip.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {showFilters && (
          <View style={s.filterPanel}>
            <View style={s.filterPanelHeading}>
              <Text style={s.filterPanelTitle}>Date range</Text>
              {activeFilterCount > 0 && (
                <Pressable
                  onPress={clearFilters}
                  accessibilityRole="button"
                  accessibilityLabel="Clear all transaction filters and search"
                  hitSlop={8}
                >
                  <Text style={s.clearFiltersText}>Clear all</Text>
                </Pressable>
              )}
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filterOptionsRow}>
              {([
                { id: "all", label: "Any time" },
                { id: "7days", label: "Last 7 days" },
                { id: "30days", label: "Last 30 days" },
                { id: "month", label: "This month" },
              ] as { id: TransactionDateRange; label: string }[]).map((option) => {
                const isSelected = dateRange === option.id;
                return (
                  <Pressable
                    key={option.id}
                    style={[s.chip, s.filterOptionChip, isSelected && s.chipSelected]}
                    onPress={() => setDateRange(option.id)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                  >
                    <Text style={[s.chipText, isSelected && s.chipTextSelected]}>{option.label}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Text style={s.filterPanelTitle}>Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filterOptionsRow}>
              {["all", ...transactionCategories].map((option) => {
                const isSelected = categoryFilter.toLocaleLowerCase() === option.toLocaleLowerCase();
                return (
                  <Pressable
                    key={option}
                    style={[s.chip, s.filterOptionChip, isSelected && s.chipSelected]}
                    onPress={() => setCategoryFilter(option)}
                    accessibilityRole="button"
                    accessibilityLabel={option === "all" ? "All categories" : option}
                    accessibilityState={{ selected: isSelected }}
                  >
                    <Text style={[s.chipText, isSelected && s.chipTextSelected]}>
                      {option === "all" ? "All categories" : option}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* Swipe Interaction Helper */}
        <View style={s.swipeHintBanner}>
          <Ionicons name="swap-horizontal" size={13} color="#10B981" />
          <Text style={s.swipeHintText}>
            Swipe right to duplicate • Swipe left for transaction actions
          </Text>
        </View>

        {showTimeline && (
          <View style={{ marginBottom: 10 }}>
            <TimelineHeatmapView
              transactions={transactions}
              currentResolution={timelineResolution}
              onResolutionChange={setTimelineResolution}
              selectedDate={selectedHeatmapDate}
              onSelectDate={(dateKey) => setSelectedHeatmapDate((prev) => (prev === dateKey ? null : dateKey))}
              selectedWeek={selectedHeatmapWeek}
              onSelectWeek={(weekKey) => setSelectedHeatmapWeek((prev) => (prev === weekKey ? null : weekKey))}
            />
          </View>
        )}

        {/* Summary Ribbon */}
        <View style={s.summaryRibbon}>
          <Text style={s.summaryItem}>
            Total In: <Text style={{ color: colors.green, fontWeight: "900" }}>{hideBalances ? "••••••" : `+${formatINR(summary.income)}`}</Text>
          </Text>
          <Text style={s.summaryItem}>
            Total Out: <Text style={{ color: colors.rose, fontWeight: "900" }}>{hideBalances ? "••••••" : `-${formatINR(summary.expenses)}`}</Text>
          </Text>
          <Text style={s.summaryCountText}>{summary.count} txns</Text>
        </View>
      </View>

      {/* Transaction List */}
      <ScrollView
        contentContainerStyle={[
          s.listContent,
          { paddingBottom: Math.max(insets.bottom, 20) + (isSelectionMode ? (selectedIds.size > 0 ? 190 : 120) : 80) },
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
        {filtered.length === 0 ? (
          <View style={s.emptyBox}>
            <Ionicons name="receipt-outline" size={44} color={colors.muted} />
            <Text style={s.emptyTitle}>No matching transactions</Text>
            <Text style={s.emptySub}>
              {activeFilterCount > 0
                ? "Adjust or clear your search and filters"
                : "Sync bank SMS alerts or add transactions"}
            </Text>
          </View>
        ) : (
          filtered.map((t, idx) => {
            const isIncome = transactionCashFlowDirection(t) === "income";
            const prevT = filtered[idx - 1];
            const showDateHeader =
              !prevT ||
              new Date(t.date).toDateString() !== new Date(prevT.date).toDateString();

            return (
              <View key={t.id}>
                {showDateHeader && (
                  <Text style={s.dateDivider}>{formatDateHeader(t.date)}</Text>
                )}

                <SwipeableTransactionItem
                  transaction={t}
                  onPress={(tx) => setSelectedTx(tx)}
                  onDuplicate={handleDuplicate}
                  onSplit={handleSplit}
                  onDelete={handleDeleteSwipe}
                  selectionMode={isSelectionMode}
                  isSelected={selectedIds.has(t.id)}
                  onLongPress={handleLongPress}
                  onToggleSelect={handleToggleSelect}
                />
              </View>
            );
          })
        )}
      </ScrollView>

      {/* RECORD TRANSACTION MODAL */}
      <Modal
        visible={showForm}
        animationType="slide"
        transparent
        statusBarTranslucent
        onRequestClose={() => setShowForm(false)}
      >
        <KeyboardAvoidingView
          style={s.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setShowForm(false)} />
          <View style={[s.modalSheet, { paddingBottom: Math.max(insets.bottom, 16) + 12 }]}>
            <View style={s.modalHandle} />
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Record Transaction</Text>
              <Pressable
                onPress={() => setShowForm(false)}
                style={s.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color={colors.secondary} />
              </Pressable>
            </View>

            {/* Type Toggle */}
            <View style={s.typeToggleRow}>
              <Pressable
                style={[s.typeTab, type === "expense" && s.typeTabActiveExpense]}
                onPress={() => {
                  setType("expense");
                  setCategory("Food");
                }}
              >
                <Ionicons
                  name="arrow-down-circle"
                  size={16}
                  color={type === "expense" ? "#fff" : colors.muted}
                />
                <Text
                  style={[
                    s.typeTabText,
                    type === "expense" && { color: "#fff", fontWeight: "900" },
                  ]}
                >
                  Expense / Debit
                </Text>
              </Pressable>

              <Pressable
                style={[s.typeTab, type === "income" && s.typeTabActiveIncome]}
                onPress={() => {
                  setType("income");
                  setCategory("Salary");
                }}
              >
                <Ionicons
                  name="arrow-up-circle"
                  size={16}
                  color={type === "income" ? "#fff" : colors.muted}
                />
                <Text
                  style={[
                    s.typeTabText,
                    type === "income" && { color: "#fff", fontWeight: "900" },
                  ]}
                >
                  Income / Credit
                </Text>
              </Pressable>
            </View>

            <ScrollView style={{ maxHeight: 380 }}>
              <Text style={s.inputLabel}>Amount (₹)</Text>
              <TextInput
                style={[s.inputBox, { fontSize: 24, fontWeight: "900", color: colors.text }]}
                keyboardType="numeric"
                placeholder="0.00"
                placeholderTextColor={colors.muted}
                value={amount}
                onChangeText={setAmount}
                autoFocus
              />

              <Text style={s.inputLabel}>Merchant / Description</Text>
              <TextInput
                style={s.inputBox}
                placeholder="e.g. Swiggy, Amazon, Monthly Salary..."
                placeholderTextColor={colors.muted}
                value={merchant}
                onChangeText={setMerchant}
              />

              <Text style={s.inputLabel}>Category</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
                {(type === "expense" ? expenseCategories : incomeCategories).map((c) => (
                  <Pressable
                    key={c}
                    style={[s.catChip, category === c && s.catChipSelected]}
                    onPress={() => setCategory(c)}
                  >
                    <Text
                      style={[
                        s.catChipText,
                        category === c && { color: colors.text, fontWeight: "900" },
                      ]}
                    >
                      {c}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>

              <Text style={s.inputLabel}>Payment Method</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
                {paymentMethods.map((m) => (
                  <Pressable
                    key={m}
                    style={[s.catChip, paymentMethod === m && s.catChipSelected]}
                    onPress={() => {
                      setPaymentMethod(m);
                      const suggestion = suggestAccountForPaymentMethod(accounts, m);
                      if (suggestion) setSelectedAccountId(suggestion);
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected: paymentMethod === m }}
                    accessibilityLabel={`Payment method ${m}`}
                  >
                    <Text
                      style={[
                        s.catChipText,
                        paymentMethod === m && { color: colors.text, fontWeight: "900" },
                      ]}
                    >
                      {m}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>

              <Text style={s.inputLabel}>
                {type === "expense" ? "Paid from account" : "Income added to account"}
              </Text>
              <Text style={s.accountHelpText}>
                {type === "expense"
                  ? "This account balance changes when you save the transaction."
                  : "This account balance increases when you save the transaction."}
              </Text>
              {availableAccounts.length > 0 ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
                  {availableAccounts.map((account) => {
                    const isSelected = account.id === selectedAccountId;
                    return (
                      <Pressable
                        key={account.id}
                        style={[s.catChip, isSelected && s.catChipSelected]}
                        onPress={() => setSelectedAccountId(account.id)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: isSelected }}
                        accessibilityLabel={`${account.name}, ${account.type} account${isSelected ? ", selected" : ""}`}
                      >
                        <Ionicons
                          name={account.type === "cash" ? "cash-outline" : account.type === "wallet" ? "wallet-outline" : account.type === "credit_card" ? "card-outline" : "business-outline"}
                          size={14}
                          color={isSelected ? colors.primary : colors.secondary}
                        />
                        <Text style={[s.catChipText, isSelected && { color: colors.text, fontWeight: "900" }]}>
                          {account.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              ) : (
                <Text style={s.accountHelpText}>
                  No matching account is saved. Add a bank or wallet account before recording this payment method.
                </Text>
              )}

              <Pressable
                style={[s.primaryModalBtn, saving && { opacity: 0.6 }]}
                onPress={handleSaveTx}
                disabled={saving}
              >
                <Text style={s.primaryModalBtnText}>
                  {saving ? "Saving to Cloud..." : "Record Transaction"}
                </Text>
              </Pressable>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* TRANSACTION DETAILS MODAL */}
      <Modal
        visible={!!selectedTx}
        animationType="fade"
        transparent
        onRequestClose={() => setSelectedTx(null)}
      >
        <View style={s.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setSelectedTx(null)} />
          <View style={[s.modalSheet, { paddingBottom: 32 }]}>
            <View style={s.modalHandle} />
            {selectedTx && (
              <View>
                <View style={s.detailHeader}>
                  <Text style={s.detailMerchant}>{selectedTx.merchant || selectedTx.category}</Text>
                  {(() => {
                    const sign = getTransactionDisplaySign(selectedTx);
                    return (
                      <Text
                        style={[
                          s.detailAmount,
                          {
                            color:
                              sign.kind === "income"
                                ? colors.green
                                : sign.kind === "transfer"
                                ? colors.primary
                                : colors.text,
                          },
                        ]}
                      >
                        {sign.prefix}
                        {formatINR(selectedTx.amount)}
                      </Text>
                    );
                  })()}
                </View>

                <View style={s.detailRows}>
                  <View style={s.detailRow}>
                    <Text style={s.detailLabel}>Category</Text>
                    <Text style={s.detailVal}>{selectedTx.category}</Text>
                  </View>
                  <View style={s.detailRow}>
                    <Text style={s.detailLabel}>Method</Text>
                    <Text style={s.detailVal}>{selectedTx.paymentMethod || "UPI"}</Text>
                  </View>
                  <View style={s.detailRow}>
                    <Text style={s.detailLabel}>Date</Text>
                    <Text style={s.detailVal}>
                      {new Date(selectedTx.date).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </Text>
                  </View>
                  <View style={s.detailRow}>
                    <Text style={s.detailLabel}>Reference</Text>
                    <Text style={s.detailVal} numberOfLines={1} ellipsizeMode="middle">
                      {selectedTx.externalId || selectedTx.id}
                    </Text>
                  </View>
                </View>

                {selectedTx.type === "expense" && (
                  <Pressable
                    style={s.splitDetailBtn}
                    onPress={() => {
                      const current = selectedTx;
                      setSelectedTx(null);
                      setSplitTx(current);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel="Split transaction by people or categories"
                  >
                    <Ionicons name="git-branch-outline" size={17} color={colors.primary} />
                    <Text style={s.splitDetailBtnText}>
                      Split Transaction (People / Categories)
                    </Text>
                  </Pressable>
                )}

                {/* Receipt & Notes Attachment Button (Feature 15) */}
                <Pressable
                  style={s.receiptAttachmentBtn}
                  onPress={() => {
                    const current = selectedTx;
                    setSelectedTx(null);
                    setReceiptTx(current);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Attach Receipt or Notes"
                >
                  <Ionicons
                    name={selectedTx.receiptUri ? "receipt" : "receipt-outline"}
                    size={17}
                    color="#10B981"
                  />
                  <Text style={s.receiptAttachmentBtnText}>
                    {selectedTx.receiptUri
                      ? "View Attached Receipt / Invoice"
                      : "Attach Receipt & Notes"}
                  </Text>
                  {selectedTx.tags && selectedTx.tags.length > 0 && (
                    <View style={s.receiptTagBadge}>
                      <Text style={s.receiptTagBadgeText}>{selectedTx.tags.length} tags</Text>
                    </View>
                  )}
                </Pressable>

                {isTransactionEditable(selectedTx) ? (
                  <Pressable
                    style={s.editTransactionBtn}
                    onPress={handleEditSelected}
                    accessibilityRole="button"
                    accessibilityLabel="Edit transaction details"
                  >
                    <Ionicons name="create-outline" size={17} color={colors.primary} />
                    <Text style={s.editTransactionBtnText}>Edit Transaction</Text>
                  </Pressable>
                ) : null}

                <Pressable style={s.deleteBtn} onPress={handleDeleteSelected}>
                  <Ionicons name="trash-outline" size={17} color={colors.rose} />
                  <Text style={s.deleteBtnText}>Delete Transaction</Text>
                </Pressable>

                <Pressable
                  style={s.closeSecondaryBtn}
                  onPress={() => setSelectedTx(null)}
                >
                  <Text style={s.closeSecondaryText}>Done</Text>
                </Pressable>
              </View>
            )}
          </View>
        </View>
      </Modal>

      <EditTransactionModal
        transaction={editingTx}
        accounts={accounts}
        onClose={() => setEditingTx(null)}
        onSave={async (id, patch) => {
          updateTransaction(id, patch);
          const saved = useFinanceStore.getState().transactions.some((transaction) => transaction.id === id);
          if (!saved) throw new Error("Transaction could not be found. Refresh and try again.");
          setEditingTx(null);
          setActionToast({ message: "Transaction updated", type: "success" });
          setTimeout(() => setActionToast(null), 3500);
        }}
      />

      

      {/* SPLIT EXPENSE MODAL */}
      <SmartBillSplitterModal
        visible={!!splitTx}
        transaction={splitTx}
        initialAmount={splitTx?.amount || 0}
        initialTitle={splitTx?.merchant || splitTx?.category || "Split Expense"}
        onClose={() => setSplitTx(null)}
        onUpdateShare={handleApplySplitShare}
        onSplitCategories={handleSplitCategories}
      />

      {/* RECEIPT ATTACHMENT MODAL (Feature 15) */}
      <ReceiptAttachmentModal
        visible={!!receiptTx}
        transaction={receiptTx}
        onClose={() => setReceiptTx(null)}
      />

      {/* FEATURE 12: BATCH ACTION TOOLBAR */}
      {isSelectionMode && (
        <BatchActionToolbar
          selectedCount={selectedIds.size}
          totalAmount={selectedTotalAmount}
          isAllSelected={filtered.length > 0 && filtered.every((transaction) => selectedIds.has(transaction.id))}
          onToggleSelectAll={handleToggleSelectAll}
          onBulkCategorize={() => setShowBulkCategoryModal(true)}
          onBulkDuplicate={handleBulkDuplicate}
          onBulkExport={handleBulkExport}
          onBulkDelete={handleBulkDelete}
          onCancel={handleCancelSelection}
        />
      )}

      {/* BULK CATEGORIZE MODAL */}
      <Modal
        visible={showBulkCategoryModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowBulkCategoryModal(false)}
      >
        <View style={s.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setShowBulkCategoryModal(false)}
          />
          <View style={s.modalSheet}>
            <View style={s.modalHandle} />
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Bulk Re-Categorize</Text>
              <Pressable
                onPress={() => setShowBulkCategoryModal(false)}
                style={s.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color={colors.text} />
              </Pressable>
            </View>
            <Text style={[s.inputLabel, { marginBottom: 12 }]}>
              Choose category for {selectedTransactions.length} selected transactions:
            </Text>
            <ScrollView style={{ maxHeight: 280 }} showsVerticalScrollIndicator={false}>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, paddingBottom: 24 }}>
                {Array.from(new Set([...expenseCategories, ...incomeCategories])).map((cat) => (
                  <Pressable
                    key={cat}
                    style={s.catChip}
                    onPress={() => handleBulkCategorizeApply(cat)}
                  >
                    <Text style={s.catChipText}>{cat}</Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* FLOATING ACTION TOAST */}
      {actionToast && (
        <View style={s.actionToast}>
          <Ionicons
            name={actionToast.type === "success" ? "checkmark-circle" : "information-circle"}
            size={16}
            color={actionToast.type === "success" ? "#10B981" : "#38BDF8"}
          />
          <Text style={s.actionToastText}>{actionToast.message}</Text>
        </View>
      )}

      {/* SMS AUTO-TRACKER QUICK MODAL */}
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
              <Text style={s.modalTitle}>Parse Bank SMS Alert</Text>
              <Pressable onPress={() => setShowSmsModal(false)} style={s.modalCloseBtn}>
                <Ionicons name="close" size={20} color={colors.secondary} />
              </Pressable>
            </View>

            <TextInput
              style={[s.inputBox, { height: 90, textAlignVertical: "top" }]}
              multiline
              value={smsText}
              onChangeText={setSmsText}
              placeholder="Paste SMS: e.g. Rs 650 debited from A/C **4821 to SWIGGY on 21-Oct..."
              placeholderTextColor={colors.muted}
            />

            <Pressable
              style={s.primaryModalBtn}
              onPress={async () => {
                if (!smsText.trim()) return;
                const fallbackId = accounts.length === 1 ? accounts[0].id : undefined;
                try {
                  const batch = parseMultipleSMS(smsText);
                  if (batch.length > 1) {
                    const { importedCount, duplicateCount, failedCount } = await importBatchSMSAlerts(batch, fallbackId);
                    const summary =
                      "Synced " +
                      importedCount +
                      " SMS transactions into your ledger" +
                      (duplicateCount > 0 ? " (" + duplicateCount + " duplicates skipped)" : "") +
                      (failedCount > 0 ? ". " + failedCount + " need manual account selection in SMS Tracker." : ".");
                    if (failedCount > 0) {
                      const openTracker = await confirmAction({
                        title: "Batch Partial Sync",
                        message: summary,
                        confirmLabel: "Open SMS Tracker",
                        cancelLabel: "Close",
                      });
                      if (openTracker) {
                        setShowSmsModal(false);
                        router.push("/sms-tracker" as any);
                      }
                    } else {
                      showAlert("Batch Complete", summary);
                      setShowSmsModal(false);
                      setSmsText("");
                    }
                    await refresh();
                    return;
                  }
                  const alertData = parseFinancialSMS(smsText);
                  if (!alertData) {
                    showAlert("Parsing Error", "Could not detect a transactional bank SMS.");
                    return;
                  }
                  const res = await importParsedSMSAlert(alertData, fallbackId);
                  if (res.isDuplicate) {
                    showAlert("Duplicate Skipped", "This transaction has already been recorded in your ledger.");
                  } else {
                    showAlert("Imported", "Recorded " + alertData.merchant + " of " + formatINR(alertData.amount) + ".");
                  }
                  setShowSmsModal(false);
                  setSmsText("");
                  await refresh();
                } catch (error) {
                  const msg = error instanceof Error ? error.message : "Could not import SMS alert.";
                  const openTracker = await confirmAction({
                    title: "Account Selection Needed",
                    message: msg,
                    confirmLabel: "Open SMS Tracker",
                  });
                  if (openTracker) {
                    setShowSmsModal(false);
                    router.push("/sms-tracker" as any);
                  }
                }
              }}
            >
              <Text style={s.primaryModalBtnText}>Extract & Record</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  headerContainer: {
    paddingHorizontal: 18,
    maxWidth: 800,
    width: "100%",
    alignSelf: "center",
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  swipeHintBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "rgba(16, 185, 129, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.18)",
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 10,
    marginBottom: 8,
  },
  swipeHintText: {
    fontSize: 10.5,
    fontWeight: "700",
    color: "#34D399",
  },
  actionToast: {
    position: "absolute",
    bottom: 24,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#1E293B",
    borderWidth: 1,
    borderColor: "#10B981",
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 9,
    zIndex: 999,
  },
  actionToastText: {
    fontSize: 12.5,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  pageTitle: {
    fontSize: 20,
    fontWeight: "900",
    color: colors.text,
    letterSpacing: -0.3,
  },
  pageSub: {
    fontSize: 10,
    fontWeight: "600",
    color: colors.secondary,
    marginTop: 2,
  },
  topActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  iconActionBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryAddBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 44,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    color: colors.text,
    fontSize: 13,
  },
  filterToggle: {
    minHeight: 34,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingHorizontal: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  filterToggleActive: {
    borderColor: colors.primary,
    backgroundColor: `${colors.primary}14`,
  },
  filterToggleText: {
    color: colors.secondary,
    fontSize: 11,
    fontWeight: "800",
  },
  filterToggleTextActive: {
    color: colors.primary,
  },
  filterCount: {
    minWidth: 17,
    textAlign: "center",
    paddingHorizontal: 4,
    overflow: "hidden",
    borderRadius: 8,
    backgroundColor: colors.primary,
    color: colors.onPrimary,
    fontSize: 10,
    lineHeight: 17,
    fontWeight: "900",
  },
  chipRow: {
    marginBottom: 12,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 12,
    backgroundColor: colors.card,
    marginRight: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.secondary,
  },
  chipTextSelected: {
    color: colors.onPrimary,
    fontWeight: "900",
  },
  filterPanel: {
    padding: 12,
    marginBottom: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  filterPanelHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  filterPanelTitle: {
    marginBottom: 8,
    color: colors.text,
    fontSize: 12,
    fontWeight: "900",
  },
  clearFiltersText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: "800",
  },
  filterOptionsRow: {
    paddingBottom: 10,
    flexDirection: "row",
    alignItems: "center",
  },
  filterOptionChip: {
    marginRight: 7,
  },
  summaryRibbon: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  summaryItem: {
    fontSize: 11,
    color: colors.secondary,
    fontWeight: "700",
  },
  summaryCountText: {
    fontSize: 11,
    color: colors.muted,
    fontWeight: "800",
  },
  listContent: {
    padding: 18,
    paddingBottom: 40,
    maxWidth: 800,
    width: "100%",
    alignSelf: "center",
  },
  dateDivider: {
    fontSize: 12,
    fontWeight: "900",
    color: colors.secondary,
    letterSpacing: 0.8,
    marginTop: 14,
    marginBottom: 8,
    textTransform: "uppercase",
  },
  txCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.99 }],
  },
  txIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  txMerchant: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.text,
  },
  txMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 3,
  },
  txCatBadge: {
    fontSize: 11,
    color: colors.secondary,
    fontWeight: "600",
  },
  txMethodBadge: {
    fontSize: 10,
    color: colors.muted,
    backgroundColor: colors.track,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  txAmount: {
    fontSize: 15,
    fontWeight: "900",
    textAlign: "right",
    flexShrink: 0,
  },
  emptyBox: {
    alignItems: "center",
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.text,
    marginTop: 12,
  },
  emptySub: {
    fontSize: 12,
    color: colors.secondary,
    marginTop: 4,
  },

  // Modal Sheet
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.75)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: colors.cardElevated,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 22,
    paddingBottom: Platform.OS === "ios" ? 40 : 24,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.muted,
    alignSelf: "center",
    marginBottom: 16,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 18,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: colors.text,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.track,
    alignItems: "center",
    justifyContent: "center",
  },
  typeToggleRow: {
    flexDirection: "row",
    backgroundColor: colors.background,
    borderRadius: 14,
    padding: 4,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  typeTab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
  },
  typeTabActiveExpense: {
    backgroundColor: colors.rose,
  },
  typeTabActiveIncome: {
    backgroundColor: colors.green,
  },
  typeTabText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.secondary,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: "800",
    color: colors.secondary,
    marginBottom: 6,
  },
  accountHelpText: {
    color: colors.secondary,
    fontSize: 11,
    lineHeight: 16,
    marginTop: -7,
    marginBottom: 10,
  },
  inputBox: {
    backgroundColor: colors.background,
    borderRadius: 14,
    padding: 14,
    color: colors.text,
    fontSize: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
  },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: 8,
  },
  catChipSelected: {
    backgroundColor: "rgba(56, 189, 248, 0.15)",
    borderColor: colors.primary,
  },
  catChipText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.secondary,
  },
  primaryModalBtn: {
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  primaryModalBtnText: {
    fontSize: 14,
    fontWeight: "900",
    color: colors.onPrimary,
  },

  // Detail Modal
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
  editTransactionBtn: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    marginBottom: 10,
  },
  editTransactionBtnText: {
    fontSize: 13,
    color: colors.text,
    fontWeight: "800",
  },
  detailHeader: {
    alignItems: "center",
    paddingVertical: 12,
  },
  detailMerchant: {
    fontSize: 18,
    fontWeight: "900",
    color: colors.text,
  },
  detailAmount: {
    fontSize: 28,
    fontWeight: "900",
    marginTop: 4,
  },
  detailRows: {
    backgroundColor: colors.background,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginVertical: 16,
    gap: 12,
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
  receiptAttachmentBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: "rgba(16, 185, 129, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.3)",
    marginBottom: 10,
  },
  receiptAttachmentBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#10B981",
  },
  receiptTagBadge: {
    backgroundColor: "rgba(16, 185, 129, 0.25)",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    marginLeft: 4,
  },
  receiptTagBadgeText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#10B981",
  },
  deleteBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(244, 63, 94, 0.12)",
    height: 48,
    borderRadius: 14,
    gap: 8,
    borderWidth: 1,
    borderColor: "rgba(244, 63, 94, 0.25)",
    marginBottom: 8,
  },
  deleteBtnText: {
    fontSize: 13,
    fontWeight: "900",
    color: colors.rose,
  },
  closeSecondaryBtn: {
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  closeSecondaryText: {
    fontSize: 13,
    fontWeight: "800",
    color: colors.secondary,
  },
});
