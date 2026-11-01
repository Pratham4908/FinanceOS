import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { calculateSection54CapitalGains } from "@/lib/section54CapitalGains";

export const Section54CapitalGainsCard: React.FC = () => {
  const { colors } = useTheme();

  const [assetType, setAssetType] = useState<"residential_house" | "other_asset_land_gold_equity">("residential_house");
  const [salePrice, setSalePrice] = useState("12000000");
  const [ltcg, setLtcg] = useState("5000000");
  const [reinvested, setReinvested] = useState("5000000");

  const report = calculateSection54CapitalGains({
    assetTypeSold: assetType,
    netSaleConsiderationInr: Number(salePrice) || 12000000,
    longTermCapitalGainsInr: Number(ltcg) || 5000000,
    reinvestmentAmountInNewHouseInr: Number(reinvested) || 5000000,
    reinvestmentTimelineMonths: 24,
    ownsMoreThanOneHouseAtSale: false,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.titleWithIcon}>
          <View style={[styles.iconBadge, { backgroundColor: "#10B98122" }]}>
            <Ionicons name="business" size={18} color="#10B981" />
          </View>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>Section 54 / 54F Capital Gains</Text>
            <Text style={[styles.subtitle, { color: colors.secondary }]}>
              {report.applicableSection} • CGAS Reinvestment
            </Text>
          </View>
        </View>
        <View style={[styles.badge, { backgroundColor: "#10B98122" }]}>
          <Text style={[styles.badgeText, { color: "#10B981" }]}>
            100% EXEMPT
          </Text>
        </View>
      </View>

      {/* Asset Type Selector */}
      <View style={styles.selectorRow}>
        <TouchableOpacity
          style={[
            styles.selectorBtn,
            {
              backgroundColor: assetType === "residential_house" ? "#10B981" : colors.background,
              borderColor: colors.border,
            },
          ]}
          onPress={() => setAssetType("residential_house")}
        >
          <Text
            style={[
              styles.selectorText,
              { color: assetType === "residential_house" ? "#fff" : colors.text },
            ]}
          >
            Residential Flat (Sec 54)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.selectorBtn,
            {
              backgroundColor:
                assetType === "other_asset_land_gold_equity" ? "#10B981" : colors.background,
              borderColor: colors.border,
            },
          ]}
          onPress={() => setAssetType("other_asset_land_gold_equity")}
        >
          <Text
            style={[
              styles.selectorText,
              { color: assetType === "other_asset_land_gold_equity" ? "#fff" : colors.text },
            ]}
          >
            Plot / Gold / Shares (54F)
          </Text>
        </TouchableOpacity>
      </View>

      {/* Inputs */}
      <View style={styles.inputsRow}>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Sale Value (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={salePrice}
            onChangeText={setSalePrice}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>LTCG Gain (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={ltcg}
            onChangeText={setLtcg}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Reinvested (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={reinvested}
            onChangeText={setReinvested}
            keyboardType="numeric"
          />
        </View>
      </View>

      {/* Metrics Row */}
      <View style={[styles.metricsContainer, { backgroundColor: colors.background }]}>
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Exempt LTCG</Text>
          <Text style={[styles.metricValue, { color: "#10B981" }]}>
            ₹{(report.exemptCapitalGainsInr / 100000).toFixed(1)}L
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Taxable LTCG</Text>
          <Text style={[styles.metricValue, { color: report.taxableCapitalGainsInr > 0 ? "#EF4444" : colors.text }]}>
            ₹{(report.taxableCapitalGainsInr / 100000).toFixed(1)}L
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Tax Saved</Text>
          <Text style={[styles.metricValue, { color: "#3B82F6" }]}>
            ₹{(report.taxSavedAt12_5PctInr / 100000).toFixed(2)}L
          </Text>
        </View>
      </View>

      {/* Timeline Advice */}
      <View style={[styles.adviceBox, { backgroundColor: "#10B98115" }]}>
        <Ionicons name="time" size={14} color="#10B981" />
        <Text style={[styles.adviceText, { color: colors.text }]}>
          {report.reinvestmentDeadlineText} Deposit unspent funds into CGAS bank account before July 31!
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
  selectorRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  selectorBtn: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
  },
  selectorText: {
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
    fontSize: 14,
    fontWeight: "700",
  },
  metricDivider: {
    width: 1,
    height: 24,
    backgroundColor: "#e2e8f022",
  },
  adviceBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    padding: 8,
    borderRadius: 8,
  },
  adviceText: {
    fontSize: 11,
    flex: 1,
  },
});
export default Section54CapitalGainsCard;

