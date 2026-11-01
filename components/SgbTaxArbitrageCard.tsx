import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { calculateSgbTaxArbitrage } from "@/lib/sgbTaxArbitrage";

export const SgbTaxArbitrageCard: React.FC = () => {
  const { colors } = useTheme();

  const [method, setMethod] = useState<
    "rbi_primary_or_premature_redemption" | "secondary_exchange_sale_over_12m" | "secondary_exchange_sale_under_12m"
  >("rbi_primary_or_premature_redemption");
  const [purchase, setPurchase] = useState("4500");
  const [sale, setSale] = useState("7800");
  const [grams, setGrams] = useState("50");

  const report = calculateSgbTaxArbitrage({
    holdingMethod: method,
    purchasePricePerGramInr: Number(purchase) || 4500,
    salePricePerGramInr: Number(sale) || 7800,
    quantityGrams: Number(grams) || 50,
    investorTaxSlabRatePct: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.titleWithIcon}>
          <View style={[styles.iconBadge, { backgroundColor: "#F59E0B22" }]}>
            <Ionicons name="sparkles" size={18} color="#F59E0B" />
          </View>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>SGB Tax: RBI vs Secondary Market</Text>
            <Text style={[styles.subtitle, { color: colors.secondary }]}>
              Section 47(viic) 100% Tax-Free vs 12.5% LTCG
            </Text>
          </View>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.isCompletelyTaxFree ? "#10B98122" : "#EF444422" },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.isCompletelyTaxFree ? "#10B981" : "#EF4444" },
            ]}
          >
            {report.isCompletelyTaxFree ? "0% TAX FREE" : `${report.applicableTaxRatePct}% TAX`}
          </Text>
        </View>
      </View>

      {/* Method Buttons */}
      <View style={styles.methodRow}>
        <TouchableOpacity
          style={[
            styles.methodBtn,
            {
              backgroundColor:
                method === "rbi_primary_or_premature_redemption" ? "#10B981" : colors.background,
              borderColor: colors.border,
            },
          ]}
          onPress={() => setMethod("rbi_primary_or_premature_redemption")}
        >
          <Text
            style={[
              styles.methodText,
              {
                color:
                  method === "rbi_primary_or_premature_redemption" ? "#fff" : colors.text,
              },
            ]}
          >
            RBI Window (0% Tax)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.methodBtn,
            {
              backgroundColor:
                method === "secondary_exchange_sale_over_12m" ? "#F59E0B" : colors.background,
              borderColor: colors.border,
            },
          ]}
          onPress={() => setMethod("secondary_exchange_sale_over_12m")}
        >
          <Text
            style={[
              styles.methodText,
              {
                color: method === "secondary_exchange_sale_over_12m" ? "#fff" : colors.text,
              },
            ]}
          >
            NSE Sale &gt;12m (12.5%)
          </Text>
        </TouchableOpacity>
      </View>

      {/* Inputs */}
      <View style={styles.inputsRow}>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Buy (₹/g)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={purchase}
            onChangeText={setPurchase}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Sale (₹/g)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={sale}
            onChangeText={setSale}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Grams</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={grams}
            onChangeText={setGrams}
            keyboardType="numeric"
          />
        </View>
      </View>

      {/* Metrics Row */}
      <View style={[styles.metricsContainer, { backgroundColor: colors.background }]}>
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Gross Gain</Text>
          <Text style={[styles.metricValue, { color: "#10B981" }]}>
            +₹{report.grossCapitalGainsInr.toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Tax Liability</Text>
          <Text
            style={[
              styles.metricValue,
              { color: report.taxPayableInr > 0 ? "#EF4444" : "#10B981", fontWeight: "800" },
            ]}
          >
            ₹{report.taxPayableInr.toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Net Proceeds</Text>
          <Text style={[styles.metricValue, { color: colors.text }]}>
            ₹{report.netPostTaxProceedsInr.toLocaleString("en-IN")}
          </Text>
        </View>
      </View>

      {/* Provision */}
      <View style={[styles.noteBox, { backgroundColor: "#F59E0B15" }]}>
        <Ionicons name="information-circle" size={14} color="#F59E0B" />
        <Text style={[styles.noteText, { color: colors.text }]}>
          {report.legalProvision}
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
    borderWidth: 1,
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
  methodRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  methodBtn: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
  },
  methodText: {
    fontSize: 11,
    fontWeight: "600",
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
export default SgbTaxArbitrageCard;

