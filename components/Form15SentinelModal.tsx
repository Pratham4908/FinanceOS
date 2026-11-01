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
import { evaluateForm15Eligibility } from "@/lib/form15Sentinel";

interface Form15SentinelModalProps {
  visible: boolean;
  onClose: () => void;
}

export const Form15SentinelModal: React.FC<Form15SentinelModalProps> = ({ visible, onClose }) => {
  const { colors } = useTheme();

  const [age, setAge] = useState("62");
  const [fdInterest, setFdInterest] = useState("65000");
  const [otherIncome, setOtherIncome] = useState("350000");

  const report = evaluateForm15Eligibility({
    age: Number(age) || 0,
    totalAnnualFixedDepositInterestInr: Number(fdInterest) || 0,
    totalOtherIncomeInr: Number(otherIncome) || 0,
  });

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <View style={[styles.iconBadge, { backgroundColor: "#3B82F622" }]}>
                <Ionicons name="document-text" size={20} color="#3B82F6" />
              </View>
              <View>
                <Text style={[styles.title, { color: colors.text }]}>Form 15G / 15H Sentinel</Text>
                <Text style={[styles.subtitle, { color: colors.secondary }]}>
                  Avoid 10% TDS Deduction on Bank FDs
                </Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={colors.secondary} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Inputs */}
            <View style={styles.twoCol}>
              <View style={styles.inputGroupCol}>
                <Text style={[styles.label, { color: colors.secondary }]}>Taxpayer Age</Text>
                <TextInput
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                  value={age}
                  onChangeText={setAge}
                  keyboardType="numeric"
                />
              </View>
              <View style={styles.inputGroupCol}>
                <Text style={[styles.label, { color: colors.secondary }]}>Annual FD Interest (₹)</Text>
                <TextInput
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                  value={fdInterest}
                  onChangeText={setFdInterest}
                  keyboardType="numeric"
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.secondary }]}>Other Annual Income (Pension, Salary, etc.) (₹)</Text>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                value={otherIncome}
                onChangeText={setOtherIncome}
                keyboardType="numeric"
              />
            </View>

            {/* Verdict Card */}
            <View
              style={[
                styles.verdictCard,
                {
                  backgroundColor: report.isEligibleForZeroTds ? "#10B98115" : "#EF444415",
                  borderColor: report.isEligibleForZeroTds ? "#10B981" : "#EF4444",
                },
              ]}
            >
              <View style={styles.verdictHeader}>
                <Ionicons
                  name={report.isEligibleForZeroTds ? "checkmark-circle" : "alert-circle"}
                  size={20}
                  color={report.isEligibleForZeroTds ? "#10B981" : "#EF4444"}
                />
                <Text
                  style={[
                    styles.verdictTitle,
                    { color: report.isEligibleForZeroTds ? "#10B981" : "#EF4444" },
                  ]}
                >
                  {report.applicableForm}
                </Text>
              </View>
              <Text style={[styles.verdictDesc, { color: colors.text }]}>
                {report.recommendation}
              </Text>
            </View>

            {/* Detail Rows */}
            <View style={[styles.detailsCard, { backgroundColor: colors.background, borderColor: colors.border }]}>
              <View style={styles.detailRow}>
                <Text style={[styles.detailKey, { color: colors.secondary }]}>TDS Threshold for Age</Text>
                <Text style={[styles.detailVal, { color: colors.text }]}>
                  ₹{report.tdsThresholdForCategoryInr.toLocaleString("en-IN")}/yr
                </Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={[styles.detailKey, { color: colors.secondary }]}>Potential TDS Bank Will Deduct</Text>
                <Text style={[styles.detailVal, { color: report.potentialTdsDeductedByBanksInr > 0 ? "#EF4444" : "#10B981", fontWeight: "700" }]}>
                  ₹{report.potentialTdsDeductedByBanksInr.toLocaleString("en-IN")}
                </Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={[styles.detailKey, { color: colors.secondary }]}>Annual Submission Deadline</Text>
                <Text style={[styles.detailVal, { color: "#F59E0B", fontWeight: "600" }]}>
                  {report.submissionDeadline}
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
  twoCol: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 12,
  },
  inputGroupCol: {
    flex: 1,
  },
  inputGroup: {
    marginBottom: 12,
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
  verdictCard: {
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    marginTop: 6,
    marginBottom: 12,
  },
  verdictHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 6,
  },
  verdictTitle: {
    fontSize: 15,
    fontWeight: "700",
  },
  verdictDesc: {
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
export default Form15SentinelModal;

