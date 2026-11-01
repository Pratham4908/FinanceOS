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
import { calculateLeaveEncashment, STATUTORY_LEAVE_ENCASHMENT_CAP } from "@/lib/leaveEncashmentCalculator";

interface LeaveEncashmentModalProps {
  visible: boolean;
  onClose: () => void;
}

export const LeaveEncashmentModal: React.FC<LeaveEncashmentModalProps> = ({ visible, onClose }) => {
  const { colors } = useTheme();

  const [basicSalary, setBasicSalary] = useState("85000");
  const [tenureYears, setTenureYears] = useState("12");
  const [leaveDays, setLeaveDays] = useState("150");
  const [receivedAmount, setReceivedAmount] = useState("500000");
  const [isGovt, setIsGovt] = useState(false);

  const report = calculateLeaveEncashment({
    monthlyBasicPlusDa: Number(basicSalary) || 0,
    completedYearsOfService: Number(tenureYears) || 0,
    accumulatedLeaveDaysBalance: Number(leaveDays) || 0,
    totalEncashmentReceivedInr: Number(receivedAmount) || 0,
    isGovernmentEmployee: isGovt,
  });

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <View style={[styles.iconBadge, { backgroundColor: "#10B98122" }]}>
                <Ionicons name="calendar-outline" size={20} color="#10B981" />
              </View>
              <View>
                <Text style={[styles.title, { color: colors.text }]}>Leave Encashment Exemption</Text>
                <Text style={[styles.subtitle, { color: colors.secondary }]}>
                  Section 10(10AA) • ₹25 Lakhs Statutory Cap
                </Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={colors.secondary} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Govt Toggle */}
            <View style={[styles.switchCard, { backgroundColor: colors.background, borderColor: colors.border }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.switchTitle, { color: colors.text }]}>Central / State Govt Employee</Text>
                <Text style={[styles.switchSubtitle, { color: colors.secondary }]}>
                  Govt employees get 100% tax-free encashment
                </Text>
              </View>
              <Switch value={isGovt} onValueChange={setIsGovt} trackColor={{ false: "#767577", true: "#10B981" }} />
            </View>

            {/* Inputs */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.secondary }]}>Monthly Basic + DA (₹)</Text>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                value={basicSalary}
                onChangeText={setBasicSalary}
                keyboardType="numeric"
              />
            </View>

            <View style={styles.twoCol}>
              <View style={styles.inputGroupCol}>
                <Text style={[styles.label, { color: colors.secondary }]}>Years of Service</Text>
                <TextInput
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                  value={tenureYears}
                  onChangeText={setTenureYears}
                  keyboardType="numeric"
                />
              </View>
              <View style={styles.inputGroupCol}>
                <Text style={[styles.label, { color: colors.secondary }]}>Leave Balance (Days)</Text>
                <TextInput
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                  value={leaveDays}
                  onChangeText={setLeaveDays}
                  keyboardType="numeric"
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.secondary }]}>Total Leave Encashment Received (₹)</Text>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                value={receivedAmount}
                onChangeText={setReceivedAmount}
                keyboardType="numeric"
              />
            </View>

            {/* Tax Exemption Result Card */}
            <View style={[styles.resultCard, { backgroundColor: colors.background, borderColor: colors.border }]}>
              <Text style={[styles.resultHeader, { color: colors.secondary }]}>TAX EXEMPTION SUMMARY</Text>

              <View style={styles.resultRow}>
                <Text style={[styles.resultKey, { color: colors.secondary }]}>Total Encashment</Text>
                <Text style={[styles.resultVal, { color: colors.text }]}>
                  ₹{report.totalEncashmentReceivedInr.toLocaleString("en-IN")}
                </Text>
              </View>

              <View style={styles.resultRow}>
                <Text style={[styles.resultKey, { color: "#10B981" }]}>Tax-Free Exempt (Sec 10(10AA))</Text>
                <Text style={[styles.resultVal, { color: "#10B981", fontWeight: "700" }]}>
                  ₹{report.exemptLeaveEncashmentInr.toLocaleString("en-IN")}
                </Text>
              </View>

              <View style={styles.resultRow}>
                <Text style={[styles.resultKey, { color: report.taxableLeaveEncashmentInr > 0 ? "#EF4444" : colors.secondary }]}>
                  Taxable Amount
                </Text>
                <Text
                  style={[
                    styles.resultVal,
                    { color: report.taxableLeaveEncashmentInr > 0 ? "#EF4444" : colors.text },
                  ]}
                >
                  ₹{report.taxableLeaveEncashmentInr.toLocaleString("en-IN")}
                </Text>
              </View>

              <View style={styles.resultRow}>
                <Text style={[styles.resultKey, { color: "#3B82F6" }]}>Direct Tax Saved (~31.2% slab)</Text>
                <Text style={[styles.resultVal, { color: "#3B82F6", fontWeight: "700" }]}>
                  ₹{report.taxSavedInr.toLocaleString("en-IN")}
                </Text>
              </View>
            </View>

            <View style={[styles.statutoryBanner, { backgroundColor: "#10B98115" }]}>
              <Ionicons name="information-circle" size={16} color="#10B981" />
              <Text style={[styles.statutoryText, { color: colors.text }]}>
                Under Budget 2023 amendment, statutory exemption was raised from ₹3L to ₹25 Lakhs for non-government employees.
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
    maxHeight: "88%",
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
  resultCard: {
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    marginTop: 6,
    marginBottom: 12,
  },
  resultHeader: {
    fontSize: 11,
    fontWeight: "700",
    marginBottom: 10,
    letterSpacing: 0.5,
  },
  resultRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 5,
  },
  resultKey: {
    fontSize: 13,
  },
  resultVal: {
    fontSize: 13,
  },
  statutoryBanner: {
    flexDirection: "row",
    gap: 8,
    padding: 10,
    borderRadius: 10,
    alignItems: "center",
    marginBottom: 20,
  },
  statutoryText: {
    fontSize: 11,
    flex: 1,
  },
});
export default LeaveEncashmentModal;

