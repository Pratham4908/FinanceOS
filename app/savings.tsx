import React, { useMemo, useState } from "react";
import {
  Alert,
  Modal,
  Platform,
  Pressable,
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
import { formatINR } from "@/lib/finance";
import { spendingByCategory } from "@/lib/budget";
import { useFinanceStore } from "@/lib/store";
import { Account, MonthlySavingsSweep } from "@/lib/types";

export default function SavingsScreen() {
  const { colors, isLight } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors, isLight]);
  const insets = useSafeAreaInsets();

  const {
    accounts,
    transactions,
    budgets,
    savingsSweeps,
    sweepBudgetToSavings,
    addAccount,
    addTransfer,
  } = useFinanceStore();

  const [sweeping, setSweeping] = useState(false);
  const [selectedDestId, setSelectedDestId] = useState<string>("");
  const [showManualModal, setShowManualModal] = useState(false);
  const [transferType, setTransferType] = useState<"deposit" | "withdraw">("deposit");
  const [transferAmount, setTransferAmount] = useState("");
  const [transferNote, setTransferNote] = useState("");
  const [selectedSourceId, setSelectedSourceId] = useState<string>("");

  const now = useMemo(() => new Date(), []);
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
      const spent = categorySpending[b.category] || 0;
      const unspent = Math.max(0, b.monthlyLimit - spent);
      return {
        id: b.id,
        category: b.category,
        limit: b.monthlyLimit,
        spent,
        unspent,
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
  const totalUnspentSurplus = useMemo(
    () => budgetBreakdown.reduce((sum, item) => sum + item.unspent, 0),
    [budgetBreakdown]
  );

  const isAlreadySwept = useMemo(
    () => (savingsSweeps || []).some((s) => s.month === currentMonthKey),
    [savingsSweeps, currentMonthKey]
  );

  // Savings accounts identification
  const savingsAccounts = useMemo(() => {
    return accounts.filter(
      (a) =>
        a.name.toLowerCase().includes("savings") ||
        a.name.toLowerCase().includes("vault") ||
        a.institution.toLowerCase().includes("savings")
    );
  }, [accounts]);

  const primaryVaultAccount = useMemo(() => {
    return (
      savingsAccounts[0] ||
      accounts.find((a) => a.type === "bank") ||
      null
    );
  }, [savingsAccounts, accounts]);

  const totalSavingsPool = useMemo(() => {
    if (savingsAccounts.length > 0) {
      return savingsAccounts.reduce((sum, a) => sum + Math.max(0, a.balance), 0);
    }
    return primaryVaultAccount ? Math.max(0, primaryVaultAccount.balance) : 0;
  }, [savingsAccounts, primaryVaultAccount]);

  // Handle Manual Sweep
  const handleExecuteSweep = async () => {
    if (totalUnspentSurplus <= 0) {
      Alert.alert("No Surplus", "There is currently no unspent budget to transfer.");
      return;
    }

    const confirmMsg = `Transfer remaining unspent budget of ${formatINR(
      totalUnspentSurplus
    )} from ${budgetBreakdown.filter((b) => b.unspent > 0).length} categories to your Savings Vault?`;

    const proceed = () => {
      setSweeping(true);
      void sweepBudgetToSavings(now, selectedDestId || primaryVaultAccount?.id)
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
    const amt = parseFloat(transferAmount);
    if (isNaN(amt) || amt <= 0) {
      Alert.alert("Invalid Amount", "Please enter a valid transfer amount.");
      return;
    }

    if (!primaryVaultAccount) {
      // Create vault account if none exists
      const newAcc: Account = {
        id: `vault_${Date.now()}`,
        name: "Savings Vault",
        institution: "FinanceOS Automated Reserve",
        type: "bank",
        balance: 0,
        connected: false,
      };
      addAccount(newAcc);
    }

    const vaultId = primaryVaultAccount?.id || `vault_${Date.now()}`;
    const sourceId = selectedSourceId || accounts.find((a) => a.id !== vaultId)?.id;

    if (!sourceId && transferType === "deposit") {
      Alert.alert("Account Required", "Please select a funding account.");
      return;
    }

    if (transferType === "deposit" && sourceId) {
      await addTransfer(sourceId, vaultId, amt, transferNote || "Manual deposit to Savings Vault");
      Alert.alert("Deposit Successful", `${formatINR(amt)} deposited into Savings Vault.`);
    } else if (transferType === "withdraw" && sourceId) {
      await addTransfer(vaultId, sourceId, amt, transferNote || "Withdrawal from Savings Vault");
      Alert.alert("Withdrawal Complete", `${formatINR(amt)} transferred from Savings Vault.`);
    }

    setShowManualModal(false);
    setTransferAmount("");
    setTransferNote("");
  };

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
          <Text style={s.headerTitle}>Savings & Wealth Vault</Text>
          <Text style={s.headerSubtitle}>Month-End Budget Rollover System</Text>
        </View>
        <Pressable
          style={s.infoButton}
          onPress={() =>
            Alert.alert(
              "Automated Savings Sweep",
              "On the last day of each calendar month, FinanceOS automatically calculates surplus budget remaining in each category and sweeps it directly into your Savings Vault. This turns unused budget limits into compounding wealth automatically."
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
              <Text style={s.liveBadgeText}>SOVEREIGN VAULT</Text>
            </View>
          </View>

          <Text style={s.heroLabel}>TOTAL SAVINGS POOL</Text>
          <Text style={s.heroValue}>{formatINR(totalSavingsPool)}</Text>

          <View style={s.heroMetricsRow}>
            <View style={s.heroMetricItem}>
              <Text style={s.heroMetricLabel}>Active Vaults</Text>
              <Text style={s.heroMetricVal}>{Math.max(1, savingsAccounts.length)}</Text>
            </View>
            <View style={s.heroMetricDivider} />
            <View style={s.heroMetricItem}>
              <Text style={s.heroMetricLabel}>Total Rollovers</Text>
              <Text style={s.heroMetricVal}>{(savingsSweeps || []).length}</Text>
            </View>
            <View style={s.heroMetricDivider} />
            <View style={s.heroMetricItem}>
              <Text style={s.heroMetricLabel}>Next Auto-Sweep</Text>
              <Text style={[s.heroMetricVal, { color: colors.primary }]}>
                {isLastDay ? "Today!" : `${daysRemaining}d left`}
              </Text>
            </View>
          </View>

          <View style={s.heroActionsRow}>
            <Pressable
              style={[s.heroActionButton, { backgroundColor: colors.surfaceLight }]}
              onPress={() => {
                setTransferType("deposit");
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

        {/* Month-End Budget Rollover Engine Card */}
        <View style={s.card}>
          <View style={s.cardHeaderRow}>
            <View style={s.cardTitleWithIcon}>
              <Ionicons name="sync-circle" size={22} color={colors.primary} />
              <Text style={s.cardTitle}>Month-End Budget Rollover</Text>
            </View>
            <View
              style={[
                s.statusPill,
                {
                  backgroundColor: isAlreadySwept
                    ? "rgba(16, 185, 129, 0.15)"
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
                      : isLastDay
                      ? colors.gold
                      : colors.primary,
                  },
                ]}
              >
                {isAlreadySwept
                  ? "SWEPT FOR THIS MONTH"
                  : isLastDay
                  ? "DUE TODAY"
                  : `SWEEPS IN ${daysRemaining} DAYS`}
              </Text>
            </View>
          </View>

          <Text style={s.cardDescription}>
            Unspent budget limits from your active categories will automatically transfer to your
            Savings Vault at 11:59 PM on the last day of the month ({lastDayOfMonth.toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" })}).
          </Text>

          {/* Surplus Financial Summary Grid */}
          <View style={s.surplusGrid}>
            <View style={s.surplusBox}>
              <Text style={s.surplusBoxLabel}>Monthly Budget</Text>
              <Text style={s.surplusBoxVal}>{formatINR(totalMonthlyBudget)}</Text>
            </View>
            <View style={s.surplusBox}>
              <Text style={s.surplusBoxLabel}>Budget Spent</Text>
              <Text style={[s.surplusBoxVal, { color: colors.red }]}>
                {formatINR(totalSpentInBudgeted)}
              </Text>
            </View>
            <View style={[s.surplusBox, s.surplusHighlightBox]}>
              <Text style={s.surplusBoxLabel}>Pending Surplus</Text>
              <Text style={[s.surplusBoxVal, { color: colors.green, fontWeight: "900" }]}>
                {formatINR(totalUnspentSurplus)}
              </Text>
            </View>
          </View>

          {/* Action Trigger Button */}
          <Pressable
            style={({ pressed }) => [
              s.sweepButton,
              isAlreadySwept && s.sweepButtonDisabled,
              pressed && !isAlreadySwept && s.cardPressed,
            ]}
            onPress={handleExecuteSweep}
            disabled={isAlreadySwept || sweeping}
            accessibilityRole="button"
            accessibilityLabel="Sweep remaining budget now"
          >
            <Ionicons
              name={isAlreadySwept ? "checkmark-done-circle" : "flash"}
              size={18}
              color="#FFFFFF"
            />
            <Text style={s.sweepButtonText}>
              {sweeping
                ? "Processing Sweep..."
                : isAlreadySwept
                ? "Surplus Already Transferred This Month"
                : `Sweep ${formatINR(totalUnspentSurplus)} to Savings Now`}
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
              <View key={item.id} style={s.categoryRow}>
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
                </View>
              </View>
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
      <Modal visible={showManualModal} transparent animationType="slide">
        <View style={s.modalOverlay}>
          <View style={s.modalContainer}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>
                {transferType === "deposit" ? "Deposit to Savings Vault" : "Withdraw from Vault"}
              </Text>
              <Pressable onPress={() => setShowManualModal(false)} hitSlop={10}>
                <Ionicons name="close-circle" size={24} color={colors.secondary} />
              </Pressable>
            </View>

            <Text style={s.inputLabel}>AMOUNT (₹)</Text>
            <TextInput
              style={s.textInput}
              keyboardType="numeric"
              placeholder="e.g. 5000"
              placeholderTextColor={colors.muted}
              value={transferAmount}
              onChangeText={setTransferAmount}
            />

            <Text style={s.inputLabel}>NOTE (OPTIONAL)</Text>
            <TextInput
              style={s.textInput}
              placeholder="e.g. Emergency fund allocation"
              placeholderTextColor={colors.muted}
              value={transferNote}
              onChangeText={setTransferNote}
            />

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
                ]}
                onPress={handleManualTransfer}
              >
                <Text style={[s.modalButtonText, { color: "#FFFFFF" }]}>
                  {transferType === "deposit" ? "Confirm Deposit" : "Confirm Withdrawal"}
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
    },
    cardTitle: {
      fontSize: 16,
      fontWeight: "800",
      color: colors.text,
      letterSpacing: -0.2,
    },
    cardDescription: {
      fontSize: 13,
      color: colors.secondary,
      lineHeight: 18,
      marginBottom: 14,
    },
    statusPill: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 12,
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
      color: "#FFFFFF",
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

