import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSeniorMedicalExpenseDeduction } from '@/lib/section80dSeniorMedicalExpense';

export const Section80dSeniorMedicalExpenseCard: React.FC = () => {
  const { colors } = useTheme();
  const [selfMedical, setSelfMedical] = useState('50000');
  const [parentsMedical, setParentsMedical] = useState('45000');
  const [hasSelfInsurance, setHasSelfInsurance] = useState(false);
  const [hasParentsInsurance, setHasParentsInsurance] = useState(false);

  const report = calculateSeniorMedicalExpenseDeduction({
    isSelfOrSpouseSeniorCitizen: true,
    hasHealthInsuranceForSelfOrSpouse: hasSelfInsurance,
    medicalExpensesSelfOrSpouseNonCash: parseFloat(selfMedical) || 50000,
    areParentsSeniorCitizens: true,
    hasHealthInsuranceForParents: hasParentsInsurance,
    medicalExpensesParentsNonCash: parseFloat(parentsMedical) || 45000,
    taxRegime: 'OLD_TAX_REGIME',
    taxpayerSlabRatePercent: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="fitness" size={20} color="#10B981" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 80D Senior Medical Expense</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            ₹1 Lakh Shield for Non-Insured Senior Citizens & Parents
          </Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#10B98120' }]}>
          <Text style={[styles.badgeText, { color: '#10B981' }]}>
            UP TO ₹1L DEDUCTION
          </Text>
        </View>
      </View>

      <View style={styles.gridRow}>
        <View style={[styles.inputHalf, { marginRight: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Self/Spouse Bills (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={selfMedical}
            onChangeText={setSelfMedical}
            keyboardType="numeric"
            placeholder="50000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={[styles.inputHalf, { marginLeft: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Parents Bills (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={parentsMedical}
            onChangeText={setParentsMedical}
            keyboardType="numeric"
            placeholder="45000"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={[styles.resultBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Self/Spouse Deduction:</Text>
          <Text style={[styles.statValue, { color: '#10B981', fontWeight: 'bold' }]}>
            ₹{report.selfSpouseApprovedDeduction.toLocaleString()} / ₹{report.selfSpouseMaxCap.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Parents Medical Deduction:</Text>
          <Text style={[styles.statValue, { color: '#10B981', fontWeight: 'bold' }]}>
            ₹{report.parentsApprovedDeduction.toLocaleString()} / ₹{report.parentsMaxCap.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Total Combined 80D Shield:</Text>
          <Text style={[styles.statValue, { color: '#10B981', fontWeight: 'bold' }]}>
            ₹{report.totalSection80dMedicalDeduction.toLocaleString()} (Tax Saved: ₹{report.taxSavedEstimate.toLocaleString()})
          </Text>
        </View>
        <Text style={[styles.advisoryText, { color: colors.secondary }]}>
          {report.complianceGuidance}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginVertical: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#10B98115',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  headerTextWrap: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  gridRow: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  inputHalf: {
    flex: 1,
  },
  label: {
    fontSize: 12,
    marginBottom: 4,
  },
  input: {
    height: 38,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    fontSize: 13,
  },
  resultBox: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 6,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  statLabel: {
    fontSize: 12,
  },
  statValue: {
    fontSize: 12,
  },
  advisoryText: {
    fontSize: 11,
    fontStyle: 'italic',
    marginTop: 4,
    lineHeight: 16,
  },
});

