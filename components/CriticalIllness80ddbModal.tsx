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
import { calculateSection80ddb } from "@/lib/criticalIllness80ddb";

interface CriticalIllness80ddbModalProps {
  visible: boolean;
  onClose: () => void;
}

export const CriticalIllness80ddbModal: React.FC<CriticalIllness80ddbModalProps> = ({
  visible,
  onClose,
}) => {
  const { colors } = useTheme();

  const [expense, setExpense] = useState("120000");
  const [reimbursement, setReimbursement] = useState("20000");
  const [isSenior, setIsSenior] = useState(true);

  const report = calculateSection80ddb({
    patientAge: isSenior ? 65 : 45,
    actualMedicalExpenditureInr: Number(expense) || 0,
    insuranceReimbursementReceivedInr: Number(reimbursement) || 0,
    taxSlabRatePct: 30,
  });

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <View style={[styles.iconBadge, { backgroundColor: "#EF444422" }]}>
                <Ionicons name="medkit" size={20} color="#EF4444" />
              </View>
              <View>
                <Text style={[styles.title, { color: colors.text }]}>Sec 80DDB Critical Illness</Text>
                <Text style={[styles.subtitle, { color: colors.secondary }]}>
                  Medical Treatment Deduction up to ₹1,00,000
                </Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={colors.secondary} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Senior Citizen Toggle */}
            <View style={[styles.switchCard, { backgroundColor: colors.background, borderColor: colors.border }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.switchTitle, { color: colors.text }]}>Senior Citizen (Age 60+)</Text>
                <Text style={[styles.switchSubtitle, { color: colors.secondary }]}>
                  ₹1,00,000 cap for seniors vs ₹40,000 for non-seniors
                </Text>
              </View>
              <Switch
                value={isSenior}
                onValueChange={setIsSenior}
                trackColor={{ false: "#767577", true: "#EF4444" }}
              />
            </View>

            {/* Inputs */}
            <View style={styles.twoCol}>
              <View style={styles.inputGroupCol}>
                <Text style={[styles.label, { color: colors.secondary }]}>Actual Medical Spend (₹)</Text>
                <TextInput
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                  value={expense}
                  onChangeText={setExpense}
                  keyboardType="numeric"
                />
              </View>
              <View style={styles.inputGroupCol}>
                <Text style={[styles.label, { color: colors.secondary }]}>Insurance Claim Received (₹)</Text>
                <TextInput
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                  value={reimbursement}
                  onChangeText={setReimbursement}
                  keyboardType="numeric"
                />
              </View>
            </View>

            {/* Benefit Card */}
            <View style={[styles.benefitCard, { backgroundColor: "#EF444415", borderColor: "#EF4444" }]}>
              <View style={styles.benefitHeader}>
                <Ionicons name="shield-checkmark" size={18} color="#EF4444" />
                <Text style={[styles.benefitTitle, { color: "#EF4444" }]}>
                  Save ₹{report.taxSavedInr.toLocaleString("en-IN")} Direct Tax
                </Text>
              </View>
              <Text style={[styles.benefitDesc, { color: colors.text }]}>
                Eligible Section 80DDB deduction: ₹{report.netEligibleDeductionInr.toLocaleString("en-IN")} (capped at ₹{(report.statutoryMaxCapInr / 1000).toFixed(0)}k).
              </Text>
            </View>

            {/* Details Card */}
            <View style={[styles.detailsCard, { backgroundColor: colors.background, borderColor: colors.border }]}>
              <View style={styles.detailRow}>
                <Text style={[styles.detailKey, { color: colors.secondary }]}>Statutory Cap for Age</Text>
                <Text style={[styles.detailVal, { color: colors.text }]}>
                  ₹{report.statutoryMaxCapInr.toLocaleString("en-IN")}
                </Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={[styles.detailKey, { color: colors.secondary }]}>Net Out-of-Pocket Expense</Text>
                <Text style={[styles.detailVal, { color: colors.text }]}>
                  ₹{(report.actualExpenditureInr - report.insuranceReimbursementInr).toLocaleString("en-IN")}
                </Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={[styles.detailKey, { color: colors.secondary }]}>Tax Relief (~31.2% slab)</Text>
                <Text style={[styles.detailVal, { color: "#10B981", fontWeight: "700" }]}>
                  ₹{report.taxSavedInr.toLocaleString("en-IN")}
                </Text>
              </View>
            </View>

            <View style={[styles.docBox, { backgroundColor: colors.background }]}>
              <Ionicons name="document-attach" size={16} color="#6366F1" />
              <Text style={[styles.docText, { color: colors.secondary }]}>
                {report.complianceDocRequired}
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
    marginBottom: 12,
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
  docBox: {
    flexDirection: "row",
    gap: 8,
    padding: 10,
    borderRadius: 10,
    alignItems: "center",
    marginBottom: 20,
  },
  docText: {
    fontSize: 11,
    flex: 1,
    lineHeight: 16,
  },
});
export default CriticalIllness80ddbModal;

