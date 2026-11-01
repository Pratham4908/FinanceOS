import React, { useState } from "react";
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { calculateTaxGainHarvesting, SECTION_112A_LTCG_EXEMPTION } from "@/lib/taxGainHarvesting";

interface TaxGainHarvestingModalProps {
  visible: boolean;
  onClose: () => void;
}

export const TaxGainHarvestingModal: React.FC<TaxGainHarvestingModalProps> = ({
  visible,
  onClose,
}) => {
  const { colors } = useTheme();

  const [alreadyRealized, setAlreadyRealized] = useState("20000");
  const [unrealizedLtcg, setUnrealizedLtcg] = useState("140000");
  const [portfolioValue, setPortfolioValue] = useState("650000");

  const report = calculateTaxGainHarvesting({
    alreadyRealizedLtcgThisFinancialYearInr: Number(alreadyRealized) || 0,
    holdings: [
      {
        id: "1",
        name: "Nifty 50 Index Fund",
        unrealizedLtcgInr: Number(unrealizedLtcg) || 0,
        currentValueInr: Number(portfolioValue) || 0,
        isEligibleLtcg: true,
      },
    ],
  });

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <View style={[styles.iconBadge, { backgroundColor: "#10B98122" }]}>
                <Ionicons name="leaf" size={20} color="#10B981" />
              </View>
              <View>
                <Text style={[styles.title, { color: colors.text }]}>LTCG Tax Gain Harvesting</Text>
                <Text style={[styles.subtitle, { color: colors.secondary }]}>
                  Section 112A • ₹1.25L Annual Tax-Free Exemption
                </Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={colors.secondary} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Inputs */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.secondary }]}>
                LTCG Already Realized This FY (₹)
              </Text>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                value={alreadyRealized}
                onChangeText={setAlreadyRealized}
                keyboardType="numeric"
              />
            </View>

            <View style={styles.twoCol}>
              <View style={styles.inputGroupCol}>
                <Text style={[styles.label, { color: colors.secondary }]}>Unrealized LTCG (&gt;1 Yr) (₹)</Text>
                <TextInput
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                  value={unrealizedLtcg}
                  onChangeText={setUnrealizedLtcg}
                  keyboardType="numeric"
                />
              </View>
              <View style={styles.inputGroupCol}>
                <Text style={[styles.label, { color: colors.secondary }]}>Holding Market Value (₹)</Text>
                <TextInput
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                  value={portfolioValue}
                  onChangeText={setPortfolioValue}
                  keyboardType="numeric"
                />
              </View>
            </View>

            {/* Benefit Card */}
            <View style={[styles.benefitCard, { backgroundColor: "#10B98115", borderColor: "#10B981" }]}>
              <View style={styles.benefitHeader}>
                <Ionicons name="sparkles" size={18} color="#10B981" />
                <Text style={[styles.benefitTitle, { color: "#10B981" }]}>
                  Save ₹{report.directTaxSavedAt12_5PctInr.toLocaleString("en-IN")} Direct Tax
                </Text>
              </View>
              <Text style={[styles.benefitDesc, { color: colors.text }]}>
                Sell & immediately rebuy ₹{report.recommendedHarvestAmountInr.toLocaleString("en-IN")} worth of holdings to step up your acquisition cost basis with ZERO tax!
              </Text>
            </View>

            {/* Metrics Breakdown */}
            <View style={[styles.metricsCard, { backgroundColor: colors.background, borderColor: colors.border }]}>
              <View style={styles.metricRow}>
                <Text style={[styles.metricKey, { color: colors.secondary }]}>Annual 112A Tax-Free Cap</Text>
                <Text style={[styles.metricVal, { color: colors.text }]}>
                  ₹{report.statutoryExemptionLimitInr.toLocaleString("en-IN")}
                </Text>
              </View>
              <View style={styles.metricRow}>
                <Text style={[styles.metricKey, { color: colors.secondary }]}>Remaining Exemption Window</Text>
                <Text style={[styles.metricVal, { color: "#3B82F6", fontWeight: "700" }]}>
                  ₹{report.remainingTaxFreeExemptionInr.toLocaleString("en-IN")}
                </Text>
              </View>
              <View style={styles.metricRow}>
                <Text style={[styles.metricKey, { color: colors.secondary }]}>Harvestable Gains Today</Text>
                <Text style={[styles.metricVal, { color: "#10B981", fontWeight: "700" }]}>
                  ₹{report.harvestableLtcgInr.toLocaleString("en-IN")}
                </Text>
              </View>
              <View style={styles.metricRow}>
                <Text style={[styles.metricKey, { color: colors.secondary }]}>Deadline Before Lapse</Text>
                <Text style={[styles.metricVal, { color: "#F59E0B", fontWeight: "700" }]}>
                  {report.financialYearDeadline}
                </Text>
              </View>
            </View>

            <View style={[styles.infoBanner, { backgroundColor: colors.background }]}>
              <Ionicons name="shield-checkmark" size={16} color="#6366F1" />
              <Text style={[styles.infoText, { color: colors.secondary }]}>
                Indian tax law has no wash-sale rule. You can sell and immediately rebuy the same mutual fund units or shares to lock in higher cost basis.
              </Text>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: "85%",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
  },
  subtitle: {
    fontSize: 11,
  },
  closeBtn: {
    padding: 6,
  },
  inputGroup: {
    marginBottom: 12,
  },
  twoCol: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 12,
  },
  inputGroupCol: {
    flex: 1,
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    fontWeight: "600",
  },
  benefitCard: {
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    marginBottom: 12,
  },
  benefitHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
  },
  benefitTitle: {
    fontSize: 15,
    fontWeight: "700",
  },
  benefitDesc: {
    fontSize: 12,
    lineHeight: 18,
  },
  metricsCard: {
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    marginBottom: 12,
  },
  metricRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
  },
  metricKey: {
    fontSize: 12,
  },
  metricVal: {
    fontSize: 12,
  },
  infoBanner: {
    flexDirection: "row",
    gap: 8,
    padding: 10,
    borderRadius: 10,
    alignItems: "center",
    marginBottom: 20,
  },
  infoText: {
    fontSize: 11,
    flex: 1,
    lineHeight: 16,
  },
});
export default TaxGainHarvestingModal;

