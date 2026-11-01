import React, { useState } from "react";
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Switch,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { calculateSection80gga } from "@/lib/section80ggaDeduction";

interface Section80ggaModalProps {
  visible: boolean;
  onClose: () => void;
}

export const Section80ggaModal: React.FC<Section80ggaModalProps> = ({ visible, onClose }) => {
  const { colors } = useTheme();

  const [donationAmount, setDonationAmount] = useState("50000");
  const [hasBusinessIncome, setHasBusinessIncome] = useState(false);

  const report = calculateSection80gga({
    hasIncomeFromBusinessOrProfession: hasBusinessIncome,
    donationAmountInr: Number(donationAmount) || 0,
    approvedResearchInstitutionName: "National Scientific Research Council",
    taxSlabRatePct: 30,
  });

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <View style={[styles.iconBadge, { backgroundColor: "#10B98122" }]}>
                <Ionicons name="flask" size={20} color="#10B981" />
              </View>
              <View>
                <Text style={[styles.title, { color: colors.text }]}>Sec 80GGA Scientific Research</Text>
                <Text style={[styles.subtitle, { color: colors.secondary }]}>
                  100% Deduction for Non-Business Taxpayers
                </Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={colors.secondary} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Business Income Switch */}
            <View style={[styles.switchCard, { backgroundColor: colors.background, borderColor: colors.border }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.switchTitle, { color: colors.text }]}>Income from Business or Profession</Text>
                <Text style={[styles.switchSubtitle, { color: colors.secondary }]}>
                  Must be NO to claim under Section 80GGA
                </Text>
              </View>
              <Switch
                value={hasBusinessIncome}
                onValueChange={setHasBusinessIncome}
                trackColor={{ false: "#10B981", true: "#EF4444" }}
              />
            </View>

            {/* Inputs */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.secondary }]}>Research Donation Amount (₹)</Text>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                value={donationAmount}
                onChangeText={setDonationAmount}
                keyboardType="numeric"
              />
            </View>

            {/* Benefit Card */}
            <View
              style={[
                styles.benefitCard,
                {
                  backgroundColor: report.isEligibleForDeduction ? "#10B98115" : "#EF444415",
                  borderColor: report.isEligibleForDeduction ? "#10B981" : "#EF4444",
                },
              ]}
            >
              <View style={styles.benefitHeader}>
                <Ionicons
                  name={report.isEligibleForDeduction ? "checkmark-circle" : "alert-circle"}
                  size={18}
                  color={report.isEligibleForDeduction ? "#10B981" : "#EF4444"}
                />
                <Text
                  style={[
                    styles.benefitTitle,
                    { color: report.isEligibleForDeduction ? "#10B981" : "#EF4444" },
                  ]}
                >
                  {report.isEligibleForDeduction
                    ? `Save ₹${report.annualDirectTaxSavedInr.toLocaleString("en-IN")} Direct Tax`
                    : "Not Eligible for Section 80GGA"}
                </Text>
              </View>
              <Text style={[styles.benefitDesc, { color: colors.text }]}>
                {report.ineligibilityReason ||
                  `100% deduction of ₹${report.eligibleDeductionInr.toLocaleString("en-IN")} allowed from taxable income.`}
              </Text>
            </View>

            {/* Details */}
            <View style={[styles.detailsCard, { backgroundColor: colors.background, borderColor: colors.border }]}>
              <View style={styles.detailRow}>
                <Text style={[styles.detailKey, { color: colors.secondary }]}>Deduction Percentage</Text>
                <Text style={[styles.detailVal, { color: "#10B981", fontWeight: "700" }]}>
                  100% of Sum Paid
                </Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={[styles.detailKey, { color: colors.secondary }]}>Cash Limit</Text>
                <Text style={[styles.detailVal, { color: colors.text }]}>
                  Max ₹2,000 (Use Banking Channels)
                </Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={[styles.detailKey, { color: colors.secondary }]}>Eligible Bodies</Text>
                <Text style={[styles.detailVal, { color: "#3B82F6", fontWeight: "600" }]}>
                  IITs, IISc, ICAR, Approved Universities
                </Text>
              </View>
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
  switchCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 14,
  },
  switchTitle: {
    fontSize: 13,
    fontWeight: "600",
  },
  switchSubtitle: {
    fontSize: 11,
  },
  inputGroup: {
    marginBottom: 14,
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
  detailsCard: {
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    marginBottom: 20,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
  },
  detailKey: {
    fontSize: 12,
  },
  detailVal: {
    fontSize: 12,
  },
});
export default Section80ggaModal;

