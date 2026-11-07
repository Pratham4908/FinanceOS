import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateInterestDeduction80ttbVs80tta } from '@/lib/seniorSection80ttbVs80tta';

export const SeniorSection80ttbCard: React.FC = () => {
  const { colors } = useTheme();
  const [age, setAge] = useState('65');
  const [savingsInterest, setSavingsInterest] = useState('15000');
  const [fdInterest, setFdInterest] = useState('45000');
  const [isOldRegime, setIsOldRegime] = useState(true);

  const report = evaluateInterestDeduction80ttbVs80tta({
    individualAgeYears: parseInt(age, 10) || 60,
    savingsBankAccountInterest: parseFloat(savingsInterest) || 0,
    fixedDepositInterest: parseFloat(fdInterest) || 0,
    recurringDepositInterest: 0,
    postOfficeSchemeInterest: 0,
    taxRegime: isOldRegime ? 'OLD_TAX_REGIME' : 'NEW_TAX_REGIME',
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="shield" size={20} color="#8B5CF6" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 80TTB ₹50k vs 80TTA Matrix</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Senior Citizen FD/RD Shield vs Non-Senior Savings Limit
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.isEligibleForDeduction ? '#8B5CF620' : '#64748B20' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.isEligibleForDeduction ? '#8B5CF6' : '#64748B' },
            ]}
          >
            {report.applicableSection}
          </Text>
        </View>
      </View>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[
            styles.toggleBtn,
            { borderColor: colors.border, backgroundColor: isOldRegime ? '#8B5CF620' : 'transparent' },
          ]}
          onPress={() => setIsOldRegime(!isOldRegime)}
        >
          <Ionicons
            name={isOldRegime ? 'checkbox' : 'square-outline'}
            size={16}
            color={isOldRegime ? '#8B5CF6' : colors.secondary}
          />
          <Text style={[styles.toggleBtnText, { color: colors.text }]}>
            {isOldRegime ? 'Old Tax Regime (Eligible)' : 'New Regime (Barred)'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.gridRow}>
        <View style={[styles.inputHalf, { marginRight: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Age (Years):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={age}
            onChangeText={setAge}
            keyboardType="numeric"
            placeholder="65"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={[styles.inputHalf, { marginLeft: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Savings Interest (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={savingsInterest}
            onChangeText={setSavingsInterest}
            keyboardType="numeric"
            placeholder="15000"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.inputWrap}>
        <Text style={[styles.label, { color: colors.secondary }]}>FD / RD Interest (₹):</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={fdInterest}
          onChangeText={setFdInterest}
          keyboardType="numeric"
          placeholder="45000"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <View style={[styles.resultBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Total Interest Income:</Text>
          <Text style={[styles.statValue, { color: colors.text, fontWeight: 'bold' }]}>
            ₹{report.totalGrossInterestIncome.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Approved Deduction:</Text>
          <Text style={[styles.statValue, { color: '#10B981', fontWeight: 'bold' }]}>
            ₹{report.approvedDeductionAmount.toLocaleString()} / ₹{report.statutoryMaxLimit.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Taxable Interest Remaining:</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.taxableInterestRemaining.toLocaleString()}
          </Text>
        </View>
        <Text style={[styles.advisoryText, { color: colors.secondary }]}>
          {report.regulatoryGuidance}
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
    backgroundColor: '#8B5CF615',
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
  toggleRow: {
    marginBottom: 10,
  },
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    gap: 6,
  },
  toggleBtnText: {
    fontSize: 11,
    fontWeight: '600',
  },
  gridRow: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  inputHalf: {
    flex: 1,
  },
  inputWrap: {
    marginBottom: 10,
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

