import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { calculateCryptoTax } from "@/lib/cryptoSection194s";

export const CryptoTaxSentinelCard: React.FC = () => {
  const { colors } = useTheme();

  const [btcProfit, setBtcProfit] = useState("50000");
  const [ethLoss, setEthLoss] = useState("30000");
  const [totalSales, setTotalSales] = useState("120000");

  const report = calculateCryptoTax({
    trades: [
      {
        id: "1",
        coinName: "BTC",
        saleProceedsInr: Number(totalSales) || 120000,
        costOfAcquisitionInr: Math.max(0, (Number(totalSales) || 120000) - (Number(btcProfit) || 50000)),
      },
      {
        id: "2",
        coinName: "ETH",
        saleProceedsInr: 30000,
        costOfAcquisitionInr: 30000 + (Number(ethLoss) || 30000), // loss
      },
    ],
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: "#EF4444" }]}>
      <View style={styles.headerRow}>
        <View style={styles.titleWithIcon}>
          <View style={[styles.iconBadge, { backgroundColor: "#EF444422" }]}>
            <Ionicons name="logo-bitcoin" size={18} color="#EF4444" />
          </View>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>Crypto 31.2% Tax & Sec 194S TDS</Text>
            <Text style={[styles.subtitle, { color: colors.secondary }]}>
              Sec 115BBH • ZERO Loss Set-Off • 1% TDS
            </Text>
          </View>
        </View>
        <View style={[styles.badge, { backgroundColor: "#EF444422" }]}>
          <Text style={[styles.badgeText, { color: "#EF4444" }]}>
            31.2% FLAT TAX
          </Text>
        </View>
      </View>

      {/* Inputs */}
      <View style={styles.inputsRow}>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>BTC Gain (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={btcProfit}
            onChangeText={setBtcProfit}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>ETH Loss (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={ethLoss}
            onChangeText={setEthLoss}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Total Sales (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={totalSales}
            onChangeText={setTotalSales}
            keyboardType="numeric"
          />
        </View>
      </View>

      {/* Metrics Row */}
      <View style={[styles.metricsContainer, { backgroundColor: colors.background }]}>
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Taxable Gains</Text>
          <Text style={[styles.metricValue, { color: "#EF4444" }]}>
            ₹{report.taxableGainsUnderSection115bbhInr.toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>31.2% Tax Due</Text>
          <Text style={[styles.metricValue, { color: "#EF4444", fontWeight: "800" }]}>
            ₹{report.totalTaxPayableAt31_2PctInr.toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>1% TDS Deducted</Text>
          <Text style={[styles.metricValue, { color: "#F59E0B" }]}>
            ₹{report.total1PctTdsDeductedInr.toLocaleString("en-IN")}
          </Text>
        </View>
      </View>

      {/* Harsh Rule Warning */}
      <View style={[styles.noteBox, { backgroundColor: "#EF444415" }]}>
        <Ionicons name="alert-circle" size={14} color="#EF4444" />
        <Text style={[styles.noteText, { color: colors.text }]}>
          {report.harshTaxRuleWarning}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1.5,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  titleWithIcon: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 15,
    fontWeight: "700",
  },
  subtitle: {
    fontSize: 11,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "700",
  },
  inputsRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 12,
  },
  inputCol: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: "600",
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 12,
    fontWeight: "600",
  },
  metricsContainer: {
    flexDirection: "row",
    borderRadius: 12,
    padding: 12,
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  metricItem: {
    flex: 1,
    alignItems: "center",
  },
  metricLabel: {
    fontSize: 10,
    fontWeight: "600",
    marginBottom: 2,
  },
  metricValue: {
    fontSize: 13,
    fontWeight: "700",
  },
  metricDivider: {
    width: 1,
    height: 24,
    backgroundColor: "#e2e8f022",
  },
  noteBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    padding: 8,
    borderRadius: 8,
  },
  noteText: {
    fontSize: 11,
    flex: 1,
  },
});
export default CryptoTaxSentinelCard;

