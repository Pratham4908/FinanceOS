import React, { useMemo, useState } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { FinancialCopilotDrawer } from "./FinancialCopilotDrawer";
import { FinancialContext } from "../lib/copilotAssistant";
import { useFinanceStore } from "../lib/store";

interface FinancialCopilotFloatingPillProps {
  context?: Partial<FinancialContext>;
}

export const FinancialCopilotFloatingPill: React.FC<FinancialCopilotFloatingPillProps> = ({
  context,
}) => {
  const [drawerVisible, setDrawerVisible] = useState(false);
  const { accounts, transactions } = useFinanceStore();
  const fullContext = useMemo<FinancialContext>(() => {
    const now = new Date();
    const currentMonth = transactions.filter((transaction) => {
      const date = new Date(transaction.date);
      return Number.isFinite(date.getTime()) && date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
    });
    const incomeRows = currentMonth.filter((transaction) => transaction.type === "income" || transaction.type === "refund");
    const expenseRows = currentMonth.filter((transaction) => transaction.type === "expense" || transaction.type === "fee");
    const monthlyIncome = incomeRows.reduce((sum, transaction) => sum + transaction.amount, 0);
    const monthlyExpenses = expenseRows.reduce((sum, transaction) => sum + transaction.amount, 0);
    const foodSpend = expenseRows
      .filter((transaction) => /food|dining|grocery/i.test(transaction.category))
      .reduce((sum, transaction) => sum + transaction.amount, 0);
    const shoppingSpend = expenseRows
      .filter((transaction) => /shopping|retail/i.test(transaction.category))
      .reduce((sum, transaction) => sum + transaction.amount, 0);
    const largest = expenseRows.reduce<typeof expenseRows[number] | null>(
      (current, transaction) => !current || transaction.amount > current.amount ? transaction : current,
      null,
    );
    const cashBalance = accounts
      .filter((account) => account.type === "bank" || account.type === "cash" || account.type === "wallet")
      .reduce((sum, account) => sum + account.balance, 0);

    return {
      cashBalance: context?.cashBalance ?? cashBalance,
      monthlyIncome: context?.monthlyIncome ?? monthlyIncome,
      monthlyExpenses: context?.monthlyExpenses ?? monthlyExpenses,
      foodSpend,
      shoppingSpend,
      largestExpense: largest ? { merchant: largest.merchant || largest.category, amount: largest.amount } : { merchant: "", amount: 0 },
      savingsRate: context?.savingsRate ?? (monthlyIncome > 0 ? ((monthlyIncome - monthlyExpenses) / monthlyIncome) * 100 : 0),
      wellnessScore: context?.wellnessScore ?? 0,
      accountsCount: accounts.length,
      monthlyIncomeCount: incomeRows.length,
      monthlyExpenseCount: expenseRows.length,
    };
  }, [accounts, transactions, context]);

  const handleOpen = () => {
    try {
      if (Platform.OS !== "web") {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch {}
    setDrawerVisible(true);
  };

  return (
    <>
      <Pressable
        onPress={handleOpen}
        accessibilityRole="button"
        accessibilityLabel="Open Money Coach"
        accessibilityHint="Open guidance based on the financial records in this app."
        style={({ pressed }) => [
          styles.pillContainer,
          pressed && { opacity: 0.85, transform: [{ scale: 0.96 }] },
        ]}
      >
        <View style={styles.sparkleIconBox}>
          <Ionicons name="sparkles" size={13} color="#000000" />
        </View>
        <Text style={styles.pillText}>Money Coach</Text>
      </Pressable>

      <FinancialCopilotDrawer
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
        context={fullContext}
      />
    </>
  );
};

const styles = StyleSheet.create({
  pillContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(52, 211, 153, 0.15)",
    borderWidth: 1,
    borderColor: "rgba(52, 211, 153, 0.4)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 14,
  },
  sparkleIconBox: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#34D399",
    alignItems: "center",
    justifyContent: "center",
  },
  pillText: {
    fontSize: 11,
    fontWeight: "900",
    color: "#34D399",
    letterSpacing: 0.3,
  },
});

