import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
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
import { router, useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTheme, ThemeColors } from "@/constants/theme";
import { formatINR } from "@/lib/finance";
import { spendingByCategory, spendingForBudgetCategory } from "@/lib/budget";
import { useFinanceStore } from "@/lib/store";
import { Account, MonthlySavingsSweep } from "@/lib/types";
import { getSavingsAccounts, getSavingsFundingAccounts } from "@/lib/savings";
import { createId } from "@/lib/id";

export default function SavingsScreen() {
  const { colors, isLight } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors, isLight]);
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();

  const {
    accounts,
    transactions,
    budgets,
    savingsSweeps,
    savingsSweepSourceAccountId,
    savingsSweepDestinationAccountId,
    savingsSweepEnabledFromMonth,
    sweepBudgetToSavings,
    setSavingsSweepAccounts,
    setSavingsSweepEnabled,
    addAccount,
    addTransfer,
  } = useFinanceStore();

  const [sweeping, setSweeping] = useState(false);
  const [showManualModal, setShowManualModal] = useState(false);
  const [transferType, setTransferType] = useState<"deposit" | "withdraw">("deposit");
  const [transferAmount, setTransferAmount] = useState("");
  const [transferNote, setTransferNote] = useState("");
  const [selectedSourceId, setSelectedSourceId] = useState<string>("");
  const [manualVaultId, setManualVaultId] = useState<string>("");
  const [savingSweepSetup, setSavingSweepSetup] = useState(false);
  const [savingTransfer, setSavingTransfer] = useState(false);
  const [creatingVault, setCreatingVault] = useState(false);
  const [setupSourceAccountId, setSetupSourceAccountId] = useState("");
  const [setupDestinationAccountId, setSetupDestinationAccountId] = useState("");

  const [now, setNow] = useState(() => new Date());
  useFocusEffect(
    useCallback(() => {
      setNow(new Date());
    }, [])
  );
  const currentMonthKey = useMemo(
    () => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`,
    [now]
  );

  // Month date computations
  const lastDayOfMonth = useMemo(
    () => new Date(now.getFullYear(), now.getMonth() + 1, 0),
    [now]
  );
  const daysInMonth = lastDayOfMonth.getDate();
  const todayDate = now.getDate();
  const daysRemaining = Math.max(0, daysInMonth - todayDate);
  const isLastDay = todayDate === daysInMonth;

  // Unspent budget surplus calculations for current month
  const categorySpending = useMemo(
    () => spendingByCategory(transactions, now),
    [transactions, now]
  );

  const budgetBreakdown = useMemo(() => {
    return budgets.map((b) => {
      const spent = spendingForBudgetCategory(categorySpending, b.category);
      const unspent = Math.max(0, b.monthlyLimit - spent);
      const action: "carry_over" | "transfer_to_savings" =
        b.unusedAction || (b.rollover ? "carry_over" : "transfer_to_savings");
      return {
        id: b.id,
        category: b.category,
        limit: b.monthlyLimit,
        spent,
        unspent,
        unusedAction: action,
        percent: b.monthlyLimit > 0 ? Math.min(100, Math.round((spent / b.monthlyLimit) * 100)) : 0,
      };
    });
  }, [budgets, categorySpending]);

  const totalMonthlyBudget = useMemo(
    () => budgets.reduce((sum, b) => sum + b.monthlyLimit, 0),
    [budgets]
  );
  const totalSpentInBudgeted = useMemo(
    () => budgetBreakdown.reduce((sum, item) => sum + item.spent, 0),
    [budgetBreakdown]
  );
  const totalSavingsSweepSurplus = useMemo(
    () =>
      budgetBreakdown
        .filter((item) => item.unusedAction === "transfer_to_savings")
        .reduce((sum, item) => sum + item.unspent, 0),
    [budgetBreakdown]
  );
  const totalCarryOverSurplus = useMemo(
    () =>
      budgetBreakdown
        .filter((item) => item.unusedAction === "carry_over")
        .reduce((sum, item) => sum + item.unspent, 0),
    [budgetBreakdown]
  );

  const isAlreadySwept = useMemo(
    () => (savingsSweeps || []).some((s) => s.month === currentMonthKey),
    [savingsSweeps, currentMonthKey]
  );

  // Savings accounts identification
  const savingsAccounts = useMemo(() => getSavingsAccounts(accounts), [accounts]);

  const primaryVaultAccount = useMemo(() => {
    return savingsAccounts.find((account) => account.id === savingsSweepDestinationAccountId) || savingsAccounts[0] || null;
  }, [savingsAccounts, savingsSweepDestinationAccountId]);
  const sourceAccounts = useMemo(
    () => getSavingsFundingAccounts(accounts, savingsAccounts),
    [accounts, savingsAccounts]
  );
  const configuredSourceAccount = sourceAccounts.find((account) => account.id === savingsSweepSourceAccountId) || null;
  const configuredDestinationAccount = savingsAccounts.find((account) => account.id === savingsSweepDestinationAccountId) || null;
  const isSweepConfigured = Boolean(
    configuredSourceAccount && configuredDestinationAccount && configuredSourceAccount.id !== configuredDestinationAccount.id
  );
  const isAutoSweepEnabled = Boolean(savingsSweepEnabledFromMonth && isSweepConfigured);
  const isSetupPairSaved =
    setupSourceAccountId === savingsSweepSourceAccountId &&
    setupDestinationAccountId === savingsSweepDestinationAccountId;

  useEffect(() => {
    setSetupSourceAccountId((prev) =>
      prev && sourceAccounts.some((account) => account.id === prev)
        ? prev
        : (savingsSweepSourceAccountId || sourceAccounts[0]?.id || "")
    );
    setSetupDestinationAccountId((prev) =>
      prev && savingsAccounts.some((account) => account.id === prev)
        ? prev
        : (savingsSweepDestinationAccountId || savingsAccounts[0]?.id || "")
    );
  }, [savingsSweepSourceAccountId, savingsSweepDestinationAccountId, sourceAccounts, savingsAccounts]);

  const createSavingsVault = () => {
    if (creatingVault) return;
    setCreatingVault(true);
    const account: Account = {
      id: createId(),
      name: "Savings Vault",
      institution: "Personal savings",
      type: "bank",
      balance: 0,
      connected: false,
    };
    try {
      addAccount(account);
      setSetupDestinationAccountId(account.id);
      setManualVaultId(account.id);
    } catch {
      Alert.alert("Could Not Create Savings", "The Savings account could not be created.");
    } finally {
      setCreatingVault(false);
    }
  };

  const saveSweepSetup = async () => {
    if (!setupSourceAccountId || !setupDestinationAccountId || setupSourceAccountId === setupDestinationAccountId) {
      Alert.alert("Choose Two Accounts", "Select different funding and Savings accounts.");
      return;
    }
    setSavingSweepSetup(true);
    try {
      await setSavingsSweepAccounts(setupSourceAccountId, setupDestinationAccountId);
      Alert.alert(
        "Accounts saved",
        isAutoSweepEnabled
          ? "Automatic month-end transfers remain on for these accounts."
          : "Automatic transfers are off. Turn them on below whenever you want."
      );
    } catch {
      Alert.alert("Could Not Save", "The Savings account setup could not be saved. Please try again.");
    } finally {
      setSavingSweepSetup(false);
    }
  };

  const handleAutomaticSweepChange = async (enabled: boolean) => {
    if (savingSweepSetup) return;
    setSavingSweepSetup(true);
    try {
      const saved = await setSavingsSweepEnabled(enabled);
      if (!saved) {
        Alert.alert("Save accounts first", "Choose and save different funding and Savings accounts before turning on automatic transfers.");
      }
    } catch {
      Alert.alert("Could Not Update", "The automatic transfer setting could not be saved. Please try again.");
    } finally {
      setSavingSweepSetup(false);
    }
  };

  const totalSavingsPool = useMemo(() => {
    return savingsAccounts.reduce((sum, a) => sum + Math.max(0, a.balance), 0);
  }, [savingsAccounts]);
  const selectedManualVault = savingsAccounts.find((account) => account.id === manualVaultId) || primaryVaultAccount;

  // Handle Manual Sweep
  const handleExecuteSweep = async () => {
    const sweepableAmount = totalSavingsSweepSurplus;
    if (sweepableAmount <= 0) {
      Alert.alert("No Savings Surplus", "No unspent budget is currently assigned to transfer to Savings. Carry-forward categories are excluded.");
      return;
    }
    if (!isSweepConfigured) {
      Alert.alert("Set Up Savings Accounts", "Choose and save a funding account and a Savings account first.");
      return;
    }

    const confirmMsg = `Transfer remaining unspent budget of ${formatINR(
      sweepableAmount
    )} from your categories directly to your Savings Vault?`;

    const proceed = () => {
      setSweeping(true);
      void sweepBudgetToSavings(now, configuredDestinationAccount?.id, configuredSourceAccount?.id)
        .then((res) => {
          if (res.success) {
            Alert.alert("Savings Sweep Complete", res.message);
          } else {
            Alert.alert("Sweep Notice", res.message);
          }
        })
        .catch((err) => {
          Alert.alert("Sweep Failed", err?.message || "Could not complete rollover.");
        })
        .finally(() => {
          setSweeping(false);
        });
    };

    if (Platform.OS === "web") {
      if (window.confirm(confirmMsg)) {
        proceed();
      }
    } else {
      Alert.alert("Confirm Budget Sweep", confirmMsg, [
        { text: "Cancel", style: "cancel" },
        { text: "Sweep to Savings", onPress: proceed },
      ]);
    }
  };

  // Handle Manual Deposit / Withdrawal
  const handleManualTransfer = async () => {
    if (savingTransfer) return;
    const amt = Number(transferAmount);
    if (isNaN(amt) || amt <= 0) {
      Alert.alert("Invalid Amount", "Please enter a valid transfer amount.");
      return;
    }

    let vault = selectedManualVault;
    const sourceId = selectedSourceId || savingsSweepSourceAccountId || sourceAccounts.find((a) => a.id !== vault?.id)?.id;
    if (!sourceId || !sourceAccounts.some((account) => account.id === sourceId)) {
      Alert.alert("Account Required", "Please select a funding account.");
      return;
    }
    const sourceAccount = accounts.find((account) => account.id === sourceId);
    if (transferType === "deposit" && sourceAccount && amt > sourceAccount.balance) {
      Alert.alert("Insufficient Balance", `The selected account has ${formatINR(Math.max(0, sourceAccount.balance))} available.`);
      return;
    }
    if (!vault && transferType === "deposit") {
      vault = {
        id: createId(),
        name: "Savings Vault",
        institution: "Personal savings",
        type: "bank",
        balance: 0,
        connected: false,
      };
      addAccount(vault);
    }
    if (!vault) {
      Alert.alert("Savings Account Required", "Create a Savings account before making a withdrawal.");
      return;
    }

    setSavingTransfer(true);
    try {
      if (transferType === "deposit") {
        await addTransfer(sourceId, vault.id, amt, transferNote || "Manual deposit to Savings Vault");
        Alert.alert("Deposit Recorded", `${formatINR(amt)} transferred from ${sourceAccount?.name || "your account"} to ${vault.name} in this ledger.`);
      } else {
        if (amt > vault.balance) {
          Alert.alert("Insufficient Savings", `This Savings account has ${formatINR(Math.max(0, vault.balance))} available.`);
          return;
        }
        await addTransfer(vault.id, sourceId, amt, transferNote || "Withdrawal from Savings Vault");
        Alert.alert("Withdrawal Recorded", `${formatINR(amt)} transferred from ${vault.name} to ${sourceAccount?.name || "your account"} in this ledger.`);
      }
      setShowManualModal(false);
      setTransferAmount("");
      setTransferNote("");
    } catch (error: any) {
      Alert.alert("Transfer Failed", error?.message || "The transfer could not be recorded.");
    } finally {
      setSavingTransfer(false);
    }
  };

  return (
    <View style={s.container}>
      {/* Header */}
      <View style={[s.header, { paddingTop: Math.max(insets.top, 16) }]}>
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
          <Text style={s.headerTitle}>Savings</Text>
          <Text style={s.headerSubtitle}>Move unused budget into savings</Text>
        </View>
        <Pressable
          style={s.infoButton}
          onPress={() =>
            Alert.alert(
              "Month-End Savings Transfer",
              "FinanceOS transfers only budgets marked Transfer to Savings. It uses the funding account you select and records a transfer to your Savings account. Android may delay background work, so it runs when the system next allows it. Carry-forward budgets are excluded."
            )
          }
          accessibilityRole="button"
          accessibilityLabel="About automated savings"
        >
          <Ionicons name="information-circle-outline" size={22} color={colors.primary} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[s.scrollContent, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Card: Total Accumulated Savings */}
        <View style={s.heroCard}>
          <View style={s.heroTopRow}>
            <View style={s.heroIconWrap}>
              <Ionicons name="shield-checkmark" size={24} color={colors.green} />
            </View>
            <View style={s.liveBadge}>
              <View style={s.liveDot} />
              <Text style={s.liveBadgeText}>SAVINGS</Text>
            </View>
          </View>

          <Text style={s.heroLabel}>TOTAL SAVINGS POOL</Text>
          <Text style={s.heroValue}>{formatINR(totalSavingsPool)}</Text>

          <View style={s.heroMetricsRow}>
            <View style={s.heroMetricItem}>
              <Text style={s.heroMetricLabel}>Savings accounts</Text>
              <Text style={s.heroMetricVal}>{savingsAccounts.length}</Text>
            </View>
            <View style={s.heroMetricDivider} />
            <View style={s.heroMetricItem}>
              <Text style={s.heroMetricLabel}>Total Rollovers</Text>
              <Text style={s.heroMetricVal}>{(savingsSweeps || []).length}</Text>
            </View>
            <View style={s.heroMetricDivider} />
            <View style={s.heroMetricItem}>
              <Text style={s.heroMetricLabel}>Month-end</Text>
              <Text style={[s.heroMetricVal, { color: colors.primary }]}>
                {!isSweepConfigured ? "Set up" : !isAutoSweepEnabled ? "Off" : isLastDay ? "Today" : `${daysRemaining}d left`}
              </Text>
            </View>
          </View>

          <View style={s.heroActionsRow}>
            <Pressable
              style={[s.heroActionButton, { backgroundColor: colors.surfaceLight }]}
              onPress={() => {
                setTransferType("deposit");
                setSelectedSourceId(savingsSweepSourceAccountId || sourceAccounts[0]?.id || "");
                setManualVaultId(savingsSweepDestinationAccountId || primaryVaultAccount?.id || "");
                setShowManualModal(true);
              }}
              accessibilityRole="button"
              accessibilityLabel="Deposit into Savings"
            >
              <Ionicons name="add-circle" size={16} color={colors.green} />
              <Text style={s.heroActionText}>Deposit</Text>
            </Pressable>

            <Pressable
              style={[s.heroActionButton, { backgroundColor: colors.surfaceLight }]}
              onPress={() => {
                setTransferType("withdraw");
                setSelectedSourceId(savingsSweepSourceAccountId || sourceAccounts[0]?.id || "");
                setManualVaultId(savingsSweepDestinationAccountId || primaryVaultAccount?.id || "");
                setShowManualModal(true);
              }}
              accessibilityRole="button"
              accessibilityLabel="Withdraw from Savings"
            >
              <Ionicons name="arrow-up-circle" size={16} color={colors.primary} />
              <Text style={s.heroActionText}>Withdraw</Text>
            </Pressable>
          </View>
        </View>

        <View style={s.card}>
          <View style={s.cardTitleWithIcon}>
            <Ionicons name="swap-horizontal" size={20} color={colors.primary} />
            <Text style={s.cardTitle}>Automatic transfer setup</Text>
          </View>
          <Text style={s.cardDescription}>
            Choose the funding and Savings accounts, then switch automatic month-end transfers on or off. Transfers are recorded between these accounts; they do not connect to your bank.
          </Text>

          <Text style={s.inputLabel}>FUNDING ACCOUNT</Text>
          {sourceAccounts.length === 0 ? (
            <Text style={s.emptySubText}>Add a separate bank, cash, or wallet account to fund transfers.</Text>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.accountPickerRow}>
              {sourceAccounts.filter((account) => account.id !== setupDestinationAccountId).map((account) => (
                <Pressable
                  key={account.id}
                  onPress={() => setSetupSourceAccountId(account.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Use ${account.name} as the funding account`}
                  accessibilityState={{ selected: setupSourceAccountId === account.id }}
                  style={[s.accountChoice, setupSourceAccountId === account.id && s.accountChoiceSelected]}
                >
                  <Text style={[s.accountChoiceText, setupSourceAccountId === account.id && { color: colors.primary }]}>{account.name}</Text>
                  <Text style={s.accountChoiceBalance}>{formatINR(account.balance)}</Text>
                </Pressable>
              ))}
            </ScrollView>
          )}

          <Text style={s.inputLabel}>SAVINGS ACCOUNT</Text>
          {savingsAccounts.length === 0 ? (
            <Pressable style={[s.createSavingsButton, creatingVault && { opacity: 0.6 }]} onPress={createSavingsVault} disabled={creatingVault} accessibilityRole="button" accessibilityLabel="Create a Savings Vault">
              <Ionicons name="add-circle-outline" size={18} color={colors.green} />
              <Text style={[s.accountChoiceText, { color: colors.green }]}>{creatingVault ? "Creating…" : "Create Savings Vault"}</Text>
            </Pressable>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.accountPickerRow}>
              {savingsAccounts.filter((account) => account.id !== setupSourceAccountId).map((account) => (
                <Pressable
                  key={account.id}
                  onPress={() => setSetupDestinationAccountId(account.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Use ${account.name} as the Savings account`}
                  accessibilityState={{ selected: setupDestinationAccountId === account.id }}
                  style={[s.accountChoice, setupDestinationAccountId === account.id && s.accountChoiceSelected]}
                >
                  <Text style={[s.accountChoiceText, setupDestinationAccountId === account.id && { color: colors.primary }]}>{account.name}</Text>
                  <Text style={s.accountChoiceBalance}>{formatINR(account.balance)}</Text>
                </Pressable>
              ))}
            </ScrollView>
          )}
          <Pressable
            style={[s.setupSaveButton, (savingSweepSetup || sourceAccounts.length === 0 || savingsAccounts.length === 0) && { opacity: 0.55 }]}
            onPress={() => void saveSweepSetup()}
            disabled={savingSweepSetup || sourceAccounts.length === 0 || savingsAccounts.length === 0}
            accessibilityRole="button"
            accessibilityLabel="Save automatic Savings transfer accounts"
          >
            <Text style={s.sweepButtonText}>{savingSweepSetup ? "Saving…" : "Save accounts"}</Text>
          </Pressable>
          <View style={s.autoTransferToggleRow}>
            <View style={s.autoTransferTextCol}>
              <Text style={s.autoTransferTitle}>Automatic month-end transfers</Text>
              <Text style={s.autoTransferStatus}>
                {isSweepConfigured
                  ? isAutoSweepEnabled
                    ? "On · You can switch this off any time."
                    : isSetupPairSaved
                    ? "Off · No automatic savings transfer will run."
                    : "Save the selected accounts before turning this on."
                  : "Save two different accounts before turning this on."}
              </Text>
            </View>
            <Switch
              value={isAutoSweepEnabled}
              onValueChange={(enabled) => void handleAutomaticSweepChange(enabled)}
              disabled={savingSweepSetup || (!isAutoSweepEnabled && (!isSweepConfigured || !isSetupPairSaved))}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={isAutoSweepEnabled ? colors.background : colors.secondary}
              accessibilityLabel="Automatic month-end Savings transfers"
              accessibilityHint="Turn scheduled Savings transfers on or off. Manual transfers remain available when this is off."
              accessibilityState={{ checked: isAutoSweepEnabled, disabled: savingSweepSetup || (!isAutoSweepEnabled && (!isSweepConfigured || !isSetupPairSaved)) }}
            />
          </View>
          <Text style={s.emptySubText}>
            {isAutoSweepEnabled
              ? "Android controls when background work can run and may delay a month-end transfer."
              : "With this switch off, scheduled transfers stop. Manual deposits, withdrawals, and budget sweeps remain available."}
          </Text>
        </View>

        {/* Month-End Budget Rollover Engine Card */}
        <View style={s.card}>
          <View style={s.cardHeaderRow}>
            <View style={s.cardTitleWithIcon}>
              <Ionicons name="sync-circle" size={22} color={colors.primary} />
              <Text style={s.cardTitle} numberOfLines={2}>
                Month-End Budget Rollover
              </Text>
            </View>
            <View
              style={[
                s.statusPill,
                {
                  backgroundColor: isAlreadySwept
                    ? "rgba(16, 185, 129, 0.15)"
                    : !isAutoSweepEnabled
                    ? colors.surfaceLight
                    : isLastDay
                    ? "rgba(245, 158, 11, 0.15)"
                    : "rgba(56, 189, 248, 0.15)",
                },
              ]}
            >
              <Text
                style={[
                  s.statusPillText,
                  {
                    color: isAlreadySwept
                      ? colors.green
                      : !isAutoSweepEnabled
                      ? colors.secondary
                      : isLastDay
                      ? colors.gold
                      : colors.primary,
                  },
                ]}
              >
                {!isSweepConfigured
                  ? "SET UP ACCOUNTS"
                  : isAlreadySwept
                  ? "SWEPT"
                : !isAutoSweepEnabled
                ? "AUTO OFF"
                  : isLastDay
                  ? "DUE TODAY"
                  : `IN ${daysRemaining} DAYS`}
              </Text>
            </View>
          </View>

          <Text style={s.cardDescription}>
            {isAutoSweepEnabled
              ? `On the last day of the month (${lastDayOfMonth.toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" })}), FinanceOS attempts an internal transfer for budgets set to Transfer to Savings. Android may delay background execution. The transfer is capped at the funding account’s available balance; carry-forward budgets are not included.`
              : "Automatic transfers are off. Switch them on above to schedule this month-end transfer. Carry-forward budgets are never included."}
          </Text>

          {/* Surplus Financial Summary Grid */}
          <View style={s.surplusGrid}>
            <View style={s.surplusBox}>
              <Text style={s.surplusBoxLabel}>Budget</Text>
              <Text style={s.surplusBoxVal} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                {formatINR(totalMonthlyBudget)}
              </Text>
            </View>
            <View style={s.surplusBox}>
              <Text style={s.surplusBoxLabel}>Spent</Text>
              <Text style={[s.surplusBoxVal, { color: colors.red }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                {formatINR(totalSpentInBudgeted)}
              </Text>
            </View>
            <View style={[s.surplusBox, s.surplusHighlightBox]}>
              <Text style={s.surplusBoxLabel}>To Savings</Text>
              <Text style={[s.surplusBoxVal, { color: colors.green, fontWeight: "900" }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                {formatINR(totalSavingsSweepSurplus)}
              </Text>
            </View>
          </View>
          {totalCarryOverSurplus > 0 && (
            <Text style={[s.emptySubText, { marginTop: 8 }]}>
              {formatINR(totalCarryOverSurplus)} stays in budgets set to Carry Forward.
            </Text>
          )}

          {/* Action Trigger Button */}
          <Pressable
            style={({ pressed }) => [
              s.sweepButton,
              (isAlreadySwept || !isSweepConfigured || totalSavingsSweepSurplus <= 0) && s.sweepButtonDisabled,
              pressed && !isAlreadySwept && isSweepConfigured && totalSavingsSweepSurplus > 0 && s.cardPressed,
            ]}
            onPress={handleExecuteSweep}
            disabled={isAlreadySwept || sweeping || !isSweepConfigured || totalSavingsSweepSurplus <= 0}
            accessibilityRole="button"
            accessibilityLabel="Sweep remaining budget now"
          >
            <Ionicons
              name={isAlreadySwept ? "checkmark-done-circle" : "flash"}
              size={18}
              color={colors.onPrimary}
            />
            <Text style={s.sweepButtonText}>
              {sweeping
                ? "Processing Sweep..."
                : isAlreadySwept
                ? "Already Transferred This Month"
                : !isSweepConfigured
                ? "Set Up Accounts Above"
                : totalSavingsSweepSurplus <= 0
                ? "No Savings-Directed Surplus"
                : `Transfer ${formatINR(totalSavingsSweepSurplus)} to Savings`}
            </Text>
          </Pressable>
        </View>

        {/* Live Category Surplus Breakdown */}
        <View style={s.card}>
          <Text style={s.cardTitle}>Current Month Category Surplus</Text>
          <Text style={s.cardDescription}>
            Live surplus accumulation across your active budget categories:
          </Text>

          {budgetBreakdown.length === 0 ? (
            <View style={s.emptyCategoryBox}>
              <Ionicons name="pie-chart-outline" size={32} color={colors.secondary} />
              <Text style={s.emptyCategoryText}>No active budgets configured yet.</Text>
              <Pressable
                style={s.linkButton}
                onPress={() => router.push("/budgets")}
                accessibilityRole="button"
                accessibilityLabel="Create Budget"
              >
                <Text style={s.linkButtonText}>Set Up Monthly Budgets</Text>
              </Pressable>
            </View>
          ) : (
            budgetBreakdown.map((item) => (
              <Pressable
                key={item.id}
                style={({ pressed }) => [s.categoryRow, pressed && { opacity: 0.78 }]}
                onPress={() => router.push("/budgets" as any)}
                accessibilityRole="button"
                accessibilityLabel={`${item.category}, ${item.unusedAction === "carry_over" ? "Carries over to next month" : "Auto-transfers to Savings"}. Tap to edit budget rule.`}
              >
                <View style={s.categoryInfoCol}>
                  <View style={s.categoryHeaderRow}>
                    <Text style={s.categoryName}>{item.category}</Text>
                    <Text style={s.categorySurplusTag}>
                      +{formatINR(item.unspent)} surplus
                    </Text>
                  </View>
                  {/* Progress track */}
                  <View style={s.progressBarTrack}>
                    <View
                      style={[
                        s.progressBarFill,
                        {
                          width: `${item.percent}%`,
                          backgroundColor:
                            item.percent > 90
                              ? colors.red
                              : item.percent > 70
                              ? colors.gold
                              : colors.green,
                        },
                      ]}
                    />
                  </View>
                  <View style={s.categoryMetaRow}>
                    <Text style={s.categoryMetaText}>
                      Spent: {formatINR(item.spent)} of {formatINR(item.limit)}
                    </Text>
                    <Text style={s.categoryMetaText}>{item.percent}% used</Text>
                  </View>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6 }}>
                    <View
                      style={{
                        paddingHorizontal: 8,
                        paddingVertical: 3,
                        borderRadius: 6,
                        backgroundColor:
                          item.unusedAction === "carry_over"
                            ? colors.lightBlue
                            : "rgba(16, 185, 129, 0.12)",
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: "700",
                          color: item.unusedAction === "carry_over" ? colors.primary : colors.green,
                        }}
                      >
                        {item.unusedAction === "carry_over"
                          ? "Option A: Carries Over to Next Month"
                          : "Option B: Auto-Transfers to Savings"}
                      </Text>
                    </View>
                  </View>
                </View>
              </Pressable>
            ))
          )}
        </View>

        {/* Rollover History & Ledger */}
        <View style={s.card}>
          <View style={s.cardHeaderRow}>
            <View style={s.cardTitleWithIcon}>
              <Ionicons name="time" size={20} color={colors.gold} />
              <Text style={s.cardTitle}>Rollover Audit Ledger</Text>
            </View>
            <Text style={s.ledgerCountText}>{(savingsSweeps || []).length} recorded</Text>
          </View>

          {(savingsSweeps || []).length === 0 ? (
            <View style={s.emptyCategoryBox}>
              <Ionicons name="receipt-outline" size={32} color={colors.secondary} />
              <Text style={s.emptyCategoryText}>No month-end sweeps recorded yet.</Text>
              <Text style={s.emptySubText}>
                When the month ends or when you trigger a manual sweep, each automated rollover is
                permanently recorded here.
              </Text>
            </View>
          ) : (
            (savingsSweeps || []).map((sweep) => (
              <View key={sweep.id} style={s.sweepItem}>
                <View style={s.sweepItemHeader}>
                  <View>
                    <Text style={s.sweepMonth}>{sweep.month} Budget Rollover</Text>
                    <Text style={s.sweepDate}>
                      Swept on {new Date(sweep.sweptAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </Text>
                  </View>
                  <Text style={s.sweepAmount}>+{formatINR(sweep.totalSwept)}</Text>
                </View>

                {/* Chips breakdown */}
                {sweep.breakdown && sweep.breakdown.length > 0 && (
                  <View style={s.chipRow}>
                    {sweep.breakdown.map((b, idx) => (
                      <View key={idx} style={s.breakdownChip}>
                        <Text style={s.breakdownChipText}>
                          {b.category}: {formatINR(b.unspentAmount)}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* Manual Deposit / Withdraw Modal */}
      <Modal visible={showManualModal} transparent animationType="slide" statusBarTranslucent onRequestClose={() => setShowManualModal(false)}>
        <KeyboardAvoidingView
          style={s.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setShowManualModal(false)} />
          <View style={[s.modalContainer, { paddingBottom: Math.max(insets.bottom, 16) + 12 }]}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>
                {transferType === "deposit" ? "Deposit to Savings Vault" : "Withdraw from Vault"}
              </Text>
              <Pressable onPress={() => setShowManualModal(false)} hitSlop={10}>
                <Ionicons name="close-circle" size={24} color={colors.secondary} />
              </Pressable>
            </View>

            <ScrollView style={{ maxHeight: Math.min(480, height * 0.65) }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <Text style={s.inputLabel}>AMOUNT (₹)</Text>
            <TextInput
              style={s.textInput}
              keyboardType="numeric"
              placeholder="e.g. 5000"
              placeholderTextColor={colors.muted}
              value={transferAmount}
              onChangeText={setTransferAmount}
            />

            <Text style={s.inputLabel}>
              {transferType === "deposit" ? "FROM ACCOUNT" : "TO ACCOUNT"}
            </Text>
            {sourceAccounts.length > 0 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.accountPickerRow}>
                {sourceAccounts.filter((account) => account.id !== selectedManualVault?.id).map((account) => {
                  const activeSourceId = selectedSourceId || savingsSweepSourceAccountId || sourceAccounts[0]?.id;
                  const isSelected = activeSourceId === account.id;
                  return (
                    <Pressable
                      key={account.id}
                      onPress={() => setSelectedSourceId(account.id)}
                      accessibilityRole="button"
                      accessibilityLabel={`Choose ${account.name}`}
                      accessibilityState={{ selected: isSelected }}
                      style={[s.accountChoice, isSelected && s.accountChoiceSelected]}
                    >
                      <Text style={[s.accountChoiceText, isSelected && { color: colors.primary }]}>{account.name}</Text>
                      <Text style={s.accountChoiceBalance}>{formatINR(account.balance)}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            ) : (
              <Text style={s.emptySubText}>Add a separate bank, cash, or wallet account to fund transfers.</Text>
            )}

            <Text style={s.inputLabel}>SAVINGS ACCOUNT</Text>
            {savingsAccounts.length === 0 ? (
              <Pressable style={[s.createSavingsButton, creatingVault && { opacity: 0.6 }]} onPress={createSavingsVault} disabled={creatingVault} accessibilityRole="button" accessibilityLabel="Create a Savings Vault">
                <Ionicons name="add-circle-outline" size={18} color={colors.green} />
                <Text style={[s.accountChoiceText, { color: colors.green }]}>{creatingVault ? "Creating…" : "Create Savings Vault"}</Text>
              </Pressable>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.accountPickerRow}>
                {savingsAccounts.map((account) => {
                  const isSelected = selectedManualVault?.id === account.id;
                  return (
                    <Pressable
                      key={account.id}
                      onPress={() => setManualVaultId(account.id)}
                      accessibilityRole="button"
                      accessibilityLabel={`Use ${account.name} for this transfer`}
                      accessibilityState={{ selected: isSelected }}
                      style={[s.accountChoice, isSelected && s.accountChoiceSelected]}
                    >
                      <Text style={[s.accountChoiceText, isSelected && { color: colors.primary }]}>{account.name}</Text>
                      <Text style={s.accountChoiceBalance}>{formatINR(account.balance)}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}

            {transferType === "withdraw" && selectedManualVault ? (
              <Text style={s.emptySubText}>Available in {selectedManualVault.name}: {formatINR(selectedManualVault.balance)}</Text>
            ) : null}

            <Text style={s.inputLabel}>NOTE (OPTIONAL)</Text>
            <TextInput
              style={s.textInput}
              placeholder="e.g. Emergency fund allocation"
              placeholderTextColor={colors.muted}
              value={transferNote}
              onChangeText={setTransferNote}
            />
            </ScrollView>

            <View style={s.modalButtonsRow}>
              <Pressable
                style={[s.modalButton, { backgroundColor: colors.surface }]}
                onPress={() => setShowManualModal(false)}
              >
                <Text style={[s.modalButtonText, { color: colors.text }]}>Cancel</Text>
              </Pressable>

              <Pressable
                style={[
                  s.modalButton,
                  { backgroundColor: transferType === "deposit" ? colors.green : colors.primary },
                  (savingTransfer || sourceAccounts.length === 0) && { opacity: 0.55 },
                ]}
                onPress={() => void handleManualTransfer()}
                disabled={savingTransfer || sourceAccounts.length === 0}
              >
                <Text style={[s.modalButtonText, { color: transferType === "deposit" ? "#FFFFFF" : colors.onPrimary }]}>
                  {savingTransfer ? "Saving…" : transferType === "deposit" ? "Record Deposit" : "Record Withdrawal"}
                </Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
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
    infoButton: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: colors.surface,
      alignItems: "center",
      justifyContent: "center",
      marginLeft: 8,
    },
    scrollContent: {
      padding: 16,
      gap: 16,
    },
    accountPickerRow: {
      gap: 8,
      paddingBottom: 4,
    },
    accountChoice: {
      minWidth: 128,
      paddingHorizontal: 12,
      paddingVertical: 9,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      borderRadius: 12,
    },
    accountChoiceSelected: {
      borderColor: colors.primary,
      backgroundColor: colors.lightBlue,
    },
    accountChoiceText: {
      color: colors.text,
      fontSize: 12,
      fontWeight: "700",
    },
    accountChoiceBalance: {
      color: colors.secondary,
      fontSize: 11,
      marginTop: 3,
    },
    createSavingsButton: {
      minHeight: 44,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingHorizontal: 12,
    },
    setupSaveButton: {
      minHeight: 46,
      marginTop: 14,
      borderRadius: 12,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 14,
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
      backgroundColor: "rgba(16, 185, 129, 0.15)",
      alignItems: "center",
      justifyContent: "center",
    },
    liveBadge: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: "rgba(16, 185, 129, 0.15)",
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 20,
      gap: 6,
    },
    liveDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: colors.green,
    },
    liveBadgeText: {
      fontSize: 10,
      fontWeight: "800",
      color: colors.green,
      letterSpacing: 0.5,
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
    heroActionsRow: {
      flexDirection: "row",
      gap: 10,
      marginTop: 16,
    },
    heroActionButton: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      height: 40,
      borderRadius: 12,
      gap: 6,
      borderWidth: 1,
      borderColor: colors.border,
    },
    heroActionText: {
      fontSize: 13,
      fontWeight: "700",
      color: colors.text,
    },
    card: {
      backgroundColor: colors.card,
      borderRadius: 18,
      padding: 18,
      borderWidth: 1,
      borderColor: colors.border,
    },
    cardHeaderRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 8,
    },
    cardTitleWithIcon: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      flex: 1,
      minWidth: 0,
    },
    cardTitle: {
      fontSize: 16,
      fontWeight: "800",
      color: colors.text,
      letterSpacing: -0.2,
      flexShrink: 1,
    },
    cardDescription: {
      fontSize: 13,
      color: colors.secondary,
      lineHeight: 18,
      marginBottom: 14,
    },
    autoTransferToggleRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
      marginTop: 12,
      marginBottom: 10,
      padding: 12,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    autoTransferTextCol: {
      flex: 1,
      minWidth: 0,
    },
    autoTransferTitle: {
      color: colors.text,
      fontSize: 13,
      fontWeight: "800",
    },
    autoTransferStatus: {
      color: colors.secondary,
      fontSize: 11,
      lineHeight: 16,
      marginTop: 3,
    },
    statusPill: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 12,
      marginLeft: 8,
      flexShrink: 0,
    },
    statusPillText: {
      fontSize: 10,
      fontWeight: "800",
      letterSpacing: 0.3,
    },
    surplusGrid: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 16,
    },
    surplusBox: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },
    surplusHighlightBox: {
      borderColor: "rgba(16, 185, 129, 0.3)",
      backgroundColor: "rgba(16, 185, 129, 0.08)",
    },
    surplusBoxLabel: {
      fontSize: 10,
      fontWeight: "700",
      color: colors.secondary,
      textTransform: "uppercase",
    },
    surplusBoxVal: {
      fontSize: 14,
      fontWeight: "800",
      color: colors.text,
      marginTop: 4,
    },
    sweepButton: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      height: 48,
      borderRadius: 14,
      backgroundColor: colors.primary,
      gap: 8,
    },
    sweepButtonDisabled: {
      backgroundColor: colors.surfaceLight,
      opacity: 0.6,
    },
    sweepButtonText: {
      fontSize: 14,
      fontWeight: "800",
      color: colors.onPrimary,
      letterSpacing: -0.2,
    },
    cardPressed: {
      opacity: 0.85,
      transform: [{ scale: 0.99 }],
    },
    emptyCategoryBox: {
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 24,
      gap: 6,
    },
    emptyCategoryText: {
      fontSize: 13,
      fontWeight: "700",
      color: colors.secondary,
      marginTop: 4,
    },
    emptySubText: {
      fontSize: 12,
      color: colors.muted,
      textAlign: "center",
      lineHeight: 16,
      maxWidth: 280,
    },
    linkButton: {
      marginTop: 8,
      paddingHorizontal: 14,
      paddingVertical: 8,
      backgroundColor: "rgba(56, 189, 248, 0.15)",
      borderRadius: 10,
    },
    linkButtonText: {
      fontSize: 12,
      fontWeight: "800",
      color: colors.primary,
    },
    categoryRow: {
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    categoryInfoCol: {
      flex: 1,
    },
    categoryHeaderRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 6,
    },
    categoryName: {
      fontSize: 14,
      fontWeight: "700",
      color: colors.text,
    },
    categorySurplusTag: {
      fontSize: 12,
      fontWeight: "800",
      color: colors.green,
    },
    progressBarTrack: {
      height: 6,
      backgroundColor: colors.surface,
      borderRadius: 3,
      overflow: "hidden",
      marginVertical: 4,
    },
    progressBarFill: {
      height: "100%",
      borderRadius: 3,
    },
    categoryMetaRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginTop: 2,
    },
    categoryMetaText: {
      fontSize: 11,
      color: colors.secondary,
    },
    ledgerCountText: {
      fontSize: 12,
      color: colors.muted,
      fontWeight: "600",
    },
    sweepItem: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: 12,
      marginTop: 10,
      borderWidth: 1,
      borderColor: colors.border,
    },
    sweepItemHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    sweepMonth: {
      fontSize: 14,
      fontWeight: "800",
      color: colors.text,
    },
    sweepDate: {
      fontSize: 11,
      color: colors.secondary,
      marginTop: 2,
    },
    sweepAmount: {
      fontSize: 16,
      fontWeight: "900",
      color: colors.green,
    },
    chipRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 6,
      marginTop: 8,
    },
    breakdownChip: {
      backgroundColor: colors.surfaceLight,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 8,
    },
    breakdownChipText: {
      fontSize: 10,
      fontWeight: "600",
      color: colors.secondary,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: "rgba(0, 0, 0, 0.65)",
      justifyContent: "center",
      alignItems: "center",
      padding: 20,
    },
    modalContainer: {
      width: "100%",
      maxWidth: 440,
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
      marginBottom: 16,
    },
    modalTitle: {
      fontSize: 18,
      fontWeight: "800",
      color: colors.text,
    },
    inputLabel: {
      fontSize: 11,
      fontWeight: "800",
      color: colors.secondary,
      marginBottom: 6,
      marginTop: 10,
      letterSpacing: 0.5,
    },
    textInput: {
      height: 48,
      backgroundColor: colors.surface,
      borderRadius: 12,
      paddingHorizontal: 14,
      fontSize: 14,
      color: colors.text,
      borderWidth: 1,
      borderColor: colors.border,
    },
    modalButtonsRow: {
      flexDirection: "row",
      gap: 10,
      marginTop: 20,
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

