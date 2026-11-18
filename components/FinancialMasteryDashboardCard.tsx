import React, { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { formatCurrency, monthlyCashFlow } from "@/lib/finance";
import { useFinanceStore } from "@/lib/store";

export const FinancialMasteryDashboardCard: React.FC = () => {
  const { accounts, liabilities, transactions } = useFinanceStore((state) => ({
    accounts: state.accounts,
    liabilities: state.liabilities,
    transactions: state.transactions,
  }));
  const data = useMemo(() => {
    const cash = accounts
      .filter((account) => account.type === "bank" || account.type === "cash" || account.type === "wallet")
      .reduce((sum, account) => sum + Math.max(0, account.balance), 0);
    const creditCardDebt = accounts.filter((account) => account.type === "credit_card").reduce((sum, account) => sum + Math.abs(account.balance), 0);
    const totalDebt = liabilities.reduce((sum, liability) => sum + Math.max(0, liability.outstandingAmount), creditCardDebt);
    const flow = monthlyCashFlow(transactions, new Date());
    const savingsRate = flow.income > 0 ? Math.round(((flow.income - flow.expenses) / flow.income) * 100) : null;
    const runway = flow.expenses > 0 ? Math.round((cash / flow.expenses) * 10) / 10 : null;
    return { cash, totalDebt, income: flow.income, expenses: flow.expenses, savingsRate, runway };
  }, [accounts, liabilities, transactions]);

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.iconBox}><Ionicons name="analytics-outline" size={19} color="#34D399" /></View>
        <View style={styles.headerText}>
          <Text style={styles.title}>FINANCIAL OVERVIEW</Text>
          <Text style={styles.subtitle}>Partial estimate from records saved in this app</Text>
        </View>
      </View>
      <View style={styles.grid}>
        <Metric label="Cash runway" value={data.runway === null ? "—" : `${data.runway} mo`} detail={data.runway === null ? "Add monthly expenses" : `From ${formatCurrency(data.cash)} liquid balances`} />
        <Metric label="Savings rate" value={data.savingsRate === null ? "—" : `${data.savingsRate}%`} detail={data.savingsRate === null ? "Add income records" : `${formatCurrency(data.income - data.expenses)} net this month`} />
        <Metric label="Monthly expenses" value={formatCurrency(data.expenses)} detail="Current month ledger" />
        <Metric label="Recorded debt" value={formatCurrency(data.totalDebt)} detail="Liabilities and card balances" />
      </View>
      <View style={styles.noteBox}>
        <Ionicons name="information-circle-outline" size={15} color="#94A3B8" />
        <Text style={styles.note}>Insurance, tax, retirement, and external account data are not included. This is not a complete financial health score.</Text>
      </View>
    </View>
  );
};

function Metric({ label, value, detail }: { label: string; value: string; detail: string }) {
  return <View style={styles.metric}>
    <Text style={styles.metricLabel}>{label}</Text>
    <Text style={styles.metricValue}>{value}</Text>
    <Text style={styles.metricDetail}>{detail}</Text>
  </View>;
}

const styles = StyleSheet.create({
  card: { backgroundColor: "#111827", borderRadius: 20, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: "rgba(52,211,153,0.25)", gap: 12 },
  header: { flexDirection: "row", alignItems: "center", gap: 10 },
  iconBox: { width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(52,211,153,0.13)" },
  headerText: { flex: 1 },
  title: { color: "#F8FAFC", fontSize: 14, fontWeight: "900" },
  subtitle: { color: "#94A3B8", fontSize: 11, marginTop: 2 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  metric: { width: "48%", minHeight: 85, flexGrow: 1, borderRadius: 12, padding: 10, backgroundColor: "#0D131F", justifyContent: "center" },
  metricLabel: { color: "#94A3B8", fontSize: 10, fontWeight: "700" },
  metricValue: { color: "#F8FAFC", fontSize: 16, fontWeight: "900", marginTop: 4 },
  metricDetail: { color: "#64748B", fontSize: 9, lineHeight: 13, marginTop: 3 },
  noteBox: { flexDirection: "row", alignItems: "flex-start", gap: 7 },
  note: { flex: 1, color: "#94A3B8", fontSize: 10, lineHeight: 15 },
});
export default FinancialMasteryDashboardCard;
