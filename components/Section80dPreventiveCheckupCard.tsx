import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSection80dPreventiveCheckup } from '@/lib/section80dPreventiveCheckup';

export const Section80dPreventiveCheckupCard: React.FC = () => {
  const { colors } = useTheme();
  const [selfPremium, setSelfPremium] = useState('22000');
  const [preventiveSelf, setPreventiveSelf] = useState('4000');
  const [preventiveParents, setPreventiveParents] = useState('3000');
  const [isOldRegime, setIsOldRegime] = useState(true);

  const report = calculateSection80dPreventiveCheckup({
    selfFamilyInsurancePremiumNonCash: parseFloat(selfPremium) || 22000,
    parentsInsurancePremiumNonCash: 30000,
    preventiveCheckupSelfFamilyAmount: parseFloat(preventiveSelf) || 4000,
    preventiveCheckupParentsAmount: parseFloat(preventiveParents) || 3000,
    isSelfSeniorCitizen: false,
    areParentsSeniorCitizens: true,
    taxRegime: isOldRegime ? 'OLD_TAX_REGIME' : 'NEW_TAX_REGIME',
    taxpayerSlabRatePercent: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="medkit" size={20} color="#14B8A6" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 80D Preventive Check-Up</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            ₹5,000 Cash Exception Sub-Limit & Family Stacking
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.isEligibleUnderRegime ? '#14B8A620' : '#64748B20' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.isEligibleUnderRegime ? '#14B8A6' : '#64748B' },
            ]}
          >
            {report.isEligibleUnderRegime ? '₹5K CASH EXCEPTION' : 'INELIGIBLE'}
          </Text>
        </View>
      </View>

      <View style={styles.gridRow}>
        <View style={[styles.inputHalf, { marginRight: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Self Checkup (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={preventiveSelf}
            onChangeText={setPreventiveSelf}
            keyboardType="numeric"
            placeholder="4000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={[styles.inputHalf, { marginLeft: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Parents Checkup (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={preventiveParents}
            onChangeText={setPreventiveParents}
            keyboardType="numeric"
            placeholder="3000"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={[styles.resultBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Approved Preventive Total:</Text>
          <Text style={[styles.statValue, { color: '#10B981', fontWeight: 'bold' }]}>
            ₹{report.approvedPreventiveDeduction.toLocaleString()} / ₹{report.statutoryPreventiveMaxCap.toLocaleString()} (Cash Valid)
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Total Sec 80D Deduction:</Text>
          <Text style={[styles.statValue, { color: '#14B8A6', fontWeight: 'bold' }]}>
            ₹{report.combinedTotalSection80dDeduction.toLocaleString()} / ₹{report.overallSection80dLimitPossible.toLocaleString()}
          </Text>
        </View>
        <Text style={[styles.advisoryText, { color: colors.secondary }]}>
          {report.cashPaymentNotice}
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
    backgroundColor: '#14B8A615',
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

