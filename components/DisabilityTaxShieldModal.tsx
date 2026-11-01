import React, { useState } from "react";
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Switch,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { calculateDisabilityTaxShield } from "@/lib/disability80uTaxShield";

interface DisabilityTaxShieldModalProps {
  visible: boolean;
  onClose: () => void;
}

export const DisabilityTaxShieldModal: React.FC<DisabilityTaxShieldModalProps> = ({
  visible,
  onClose,
}) => {
  const { colors } = useTheme();

  const [isSelf, setIsSelf] = useState(true);
  const [isSevere, setIsSevere] = useState(false);

  const report = calculateDisabilityTaxShield({
    claimedUnder: isSelf ? "80U_Self" : "80DD_Dependent",
    disabilityLevel: isSevere ? "severe_80_pct_or_more" : "normal_40_to_79_pct",
    taxSlabRatePct: 30,
  });

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <View style={[styles.iconBadge, { backgroundColor: "#3B82F622" }]}>
                <Ionicons name="accessibility" size={20} color="#3B82F6" />
              </View>
              <View>
                <Text style={[styles.title, { color: colors.text }]}>Sec 80U / 80DD Disability Shield</Text>
                <Text style={[styles.subtitle, { color: colors.secondary }]}>
                  Flat Fixed Deduction • No Expense Receipts Needed
                </Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={colors.secondary} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Beneficiary Switch */}
            <View style={[styles.switchCard, { backgroundColor: colors.background, borderColor: colors.border }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.switchTitle, { color: colors.text }]}>Claimant</Text>
                <Text style={[styles.switchSubtitle, { color: colors.secondary }]}>
                  {isSelf ? "Section 80U: Self Disability" : "Section 80DD: Dependent Disability (Spouse/Child/Parent)"}
                </Text>
              </View>
              <Switch
                value={isSelf}
                onValueChange={setIsSelf}
                trackColor={{ false: "#767577", true: "#3B82F6" }}
              />
            </View>

            {/* Severity Switch */}
            <View style={[styles.switchCard, { backgroundColor: colors.background, borderColor: colors.border }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.switchTitle, { color: colors.text }]}>Disability Level</Text>
                <Text style={[styles.switchSubtitle, { color: colors.secondary }]}>
                  {report.disabilityPercentageRange}
                </Text>
              </View>
              <Switch
                value={isSevere}
                onValueChange={setIsSevere}
                trackColor={{ false: "#767577", true: "#10B981" }}
              />
            </View>

            {/* Benefit Card */}
            <View style={[styles.benefitCard, { backgroundColor: "#10B98115", borderColor: "#10B981" }]}>
              <View style={styles.benefitHeader}>
                <Ionicons name="shield-checkmark" size={18} color="#10B981" />
                <Text style={[styles.benefitTitle, { color: "#10B981" }]}>
                  Save ₹{report.annualDirectTaxSavedInr.toLocaleString("en-IN")} Direct Tax
                </Text>
              </View>
              <Text style={[styles.benefitDesc, { color: colors.text }]}>
                {report.advisoryText}
              </Text>
            </View>

            {/* Details */}
            <View style={[styles.detailsCard, { backgroundColor: colors.background, borderColor: colors.border }]}>
              <View style={styles.detailRow}>
                <Text style={[styles.detailKey, { color: colors.secondary }]}>Flat Statutory Deduction</Text>
                <Text style={[styles.detailVal, { color: colors.text, fontWeight: "800" }]}>
                  ₹{report.flatStatutoryDeductionInr.toLocaleString("en-IN")}
                </Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={[styles.detailKey, { color: colors.secondary }]}>Receipts / Bills Required?</Text>
                <Text style={[styles.detailVal, { color: "#10B981", fontWeight: "700" }]}>
                  NO (Fixed Flat Deduction)
                </Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={[styles.detailKey, { color: colors.secondary }]}>Required Certificate</Text>
                <Text style={[styles.detailVal, { color: "#3B82F6", fontWeight: "600" }]}>
                  Form 10-IA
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
    marginBottom: 12,
  },
  switchTitle: {
    fontSize: 13,
    fontWeight: "600",
  },
  switchSubtitle: {
    fontSize: 11,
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
export default DisabilityTaxShieldModal;

