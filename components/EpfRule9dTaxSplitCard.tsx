import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateEpfRule9dTaxSplit } from '@/lib/epfTaxableInterestRule9d';

export const EpfRule9dTaxSplitCard: React.FC = () => {
  const { colors } = useTheme();
  const [contribution, setContribution] = useState('420000');
  const [hasEmployerShare, setHasEmployerShare] = useState(true);

  const report = calculateEpfRule9dTaxSplit({
    financialYear: '2024-25',
    annualEmployeeContributionInFy: parseFloat(contribution) || 420000,
    hasEmployerContribution: hasEmployerShare,
    epfInterestRatePercent: 8.25,
    employeeTaxSlabRatePercent: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="layers" size={20} color="#0D9488" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>EPF Rule 9D Taxable Interest Split</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            ₹2.5L / ₹5.0L Employee Contribution Dual Ledger
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.taxableContributionExcessPortion > 0 ? '#EF444420' : '#0D948820' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.taxableContributionExcessPortion > 0 ? '#EF4444' : '#0D9488' },
            ]}
          >
            {report.taxableContributionExcessPortion > 0 ? 'TAXABLE SPLIT' : '100% EXEMPT'}
          </Text>
        </View>
      </View>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[
            styles.toggleBtn,
            { borderColor: colors.border, backgroundColor: hasEmployerShare ? '#0D948820' : 'transparent' },
          ]}
          onPress={() => setHasEmployerShare(!hasEmployerShare)}
        >
          <Ionicons
            name={hasEmployerShare ? 'business' : 'person'}
            size={16}
            color={hasEmployerShare ? '#0D9488' : colors.secondary}
          />
          <Text style={[styles.toggleBtnText, { color: colors.text }]}>
            {hasEmployerShare ? 'Has Employer Contribution (₹2.5L Cap)' : 'No Employer Contribution (₹5.0L Cap)'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputWrap}>
        <Text style={[styles.label, { color: colors.secondary }]}>Annual Employee Contribution (EPF + VPF) (₹):</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={contribution}
          onChangeText={setContribution}
          keyboardType="numeric"
          placeholder="420000"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <View style={[styles.resultBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Non-Taxable Pocket (100% Exempt):</Text>
          <Text style={[styles.statValue, { color: '#0D9488', fontWeight: 'bold' }]}>
            ₹{report.nonTaxableContributionPortion.toLocaleString()} (Interest: ₹{report.interestOnNonTaxablePortion.toLocaleString()})
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Taxable Excess Pocket:</Text>
          <Text style={[styles.statValue, { color: report.taxableContributionExcessPortion > 0 ? '#EF4444' : colors.text, fontWeight: 'bold' }]}>
            ₹{report.taxableContributionExcessPortion.toLocaleString()} (Interest: ₹{report.interestOnTaxableExcessPortion.toLocaleString()})
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Tax Payable on Interest:</Text>
          <Text style={[styles.statValue, { color: '#EF4444', fontWeight: 'bold' }]}>
            ₹{report.taxPayableOnInterest.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Effective Blended Post-Tax Yield:</Text>
          <Text style={[styles.statValue, { color: '#0D9488', fontWeight: 'bold' }]}>
            {report.effectivePostTaxYieldPercent}% p.a.
          </Text>
        </View>
        <Text style={[styles.advisoryText, { color: colors.secondary }]}>
          {report.complianceSummary}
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
    backgroundColor: '#0D948815',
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

