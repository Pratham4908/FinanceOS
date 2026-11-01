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
import { calculateSection80eeaDeduction } from "@/lib/section80eeaDeduction";

interface Section80eeaModalProps {
  visible: boolean;
  onClose: () => void;
}

export const Section80eeaModal: React.FC<Section80eeaModalProps> = ({ visible, onClose }) => {
  const { colors } = useTheme();

  const [interestPaid, setInterestPaid] = useState("320000");
  const [propertyValue, setPropertyValue] = useState("4200000");
  const [sanctionYear, setSanctionYear] = useState("2021");
  const [isFirstBuyer, setIsFirstBuyer] = useState(true);

  const report = calculateSection80eeaDeduction({
    annualInterestPaidInr: Number(interestPaid) || 0,
    propertyStampDutyValueInr: Number(propertyValue) || 0,
    isFirstTimeHomeBuyer: isFirstBuyer,
    loanSanctionYear: Number(sanctionYear) || 2021,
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
                <Ionicons name="home" size={20} color="#10B981" />
              </View>
              <View>
                <Text style={[styles.title, { color: colors.text }]}>Section 80EEA Extra ₹1.5L Shield</Text>
                <Text style={[styles.subtitle, { color: colors.secondary }]}>
                  First-Time Affordable Housing Interest Deduction
                </Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={colors.secondary} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* First Time Buyer Switch */}
            <View style={[styles.switchCard, { backgroundColor: colors.background, borderColor: colors.border }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.switchTitle, { color: colors.text }]}>First-Time Home Buyer</Text>
                <Text style={[styles.switchSubtitle, { color: colors.secondary }]}>
                  Own no other residential property on sanction date
                </Text>
              </View>
              <Switch
                value={isFirstBuyer}
                onValueChange={setIsFirstBuyer}
                trackColor={{ false: "#767577", true: "#10B981" }}
              />
            </View>

            {/* Inputs */}
            <View style={styles.twoCol}>
              <View style={styles.inputGroupCol}>
                <Text style={[styles.label, { color: colors.secondary }]}>Annual Interest (₹)</Text>
                <TextInput
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                  value={interestPaid}
                  onChangeText={setInterestPaid}
                  keyboardType="numeric"
                />
              </View>
              <View style={styles.inputGroupCol}>
                <Text style={[styles.label, { color: colors.secondary }]}>Property Stamp Value (₹)</Text>
                <TextInput
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                  value={propertyValue}
                  onChangeText={setPropertyValue}
                  keyboardType="numeric"
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.secondary }]}>Loan Sanction Year (2019 - 2022)</Text>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                value={sanctionYear}
                onChangeText={setSanctionYear}
                keyboardType="numeric"
              />
            </View>

            {/* Benefit Card */}
            <View
              style={[
                styles.benefitCard,
                {
                  backgroundColor: report.isEligible80eea ? "#10B98115" : "#EF444415",
                  borderColor: report.isEligible80eea ? "#10B981" : "#EF4444",
                },
              ]}
            >
              <View style={styles.benefitHeader}>
                <Ionicons
                  name={report.isEligible80eea ? "checkmark-circle" : "alert-circle"}
                  size={18}
                  color={report.isEligible80eea ? "#10B981" : "#EF4444"}
                />
                <Text
                  style={[
                    styles.benefitTitle,
                    { color: report.isEligible80eea ? "#10B981" : "#EF4444" },
                  ]}
                >
                  {report.isEligible80eea
                    ? `Save ₹${report.annualTaxSavedInr.toLocaleString("en-IN")}/yr Direct Tax`
                    : "Not Eligible for 80EEA Extra Deduction"}
                </Text>
              </View>
              <Text style={[styles.benefitDesc, { color: colors.text }]}>
                {report.ineligibleReason ||
                  `Total interest deduction unlocked: ₹${report.totalHomeLoanInterestDeductionInr.toLocaleString("en-IN")} (Sec 24(b) ₹${report.section24bInterestDeductionInr.toLocaleString("en-IN")} + Sec 80EEA ₹${report.section80eeaInterestDeductionInr.toLocaleString("en-IN")}).`}
              </Text>
            </View>

            {/* Deductions Breakdown */}
            <View style={[styles.detailsCard, { backgroundColor: colors.background, borderColor: colors.border }]}>
              <View style={styles.detailRow}>
                <Text style={[styles.detailKey, { color: colors.secondary }]}>Sec 24(b) Base Deduction</Text>
                <Text style={[styles.detailVal, { color: colors.text }]}>
                  ₹{report.section24bInterestDeductionInr.toLocaleString("en-IN")} / ₹2.0L
                </Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={[styles.detailKey, { color: colors.secondary }]}>Sec 80EEA Additional Shield</Text>
                <Text style={[styles.detailVal, { color: "#10B981", fontWeight: "700" }]}>
                  ₹{report.section80eeaInterestDeductionInr.toLocaleString("en-IN")} / ₹1.5L
                </Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={[styles.detailKey, { color: colors.secondary }]}>Total Combined Exemption</Text>
                <Text style={[styles.detailVal, { color: "#3B82F6", fontWeight: "700" }]}>
                  ₹{report.totalHomeLoanInterestDeductionInr.toLocaleString("en-IN")} / ₹3.5L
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
export default Section80eeaModal;

