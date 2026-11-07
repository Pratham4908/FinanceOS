import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateCorporateNpsSection80ccd2 } from '@/lib/section80ccd2CorporateNps';

export const CorporateNpsSection80ccd2Card: React.FC = () => {
  const { colors } = useTheme();
  const [basicSalary, setBasicSalary] = useState('2000000');
  const [npsContribution, setNpsContribution] = useState('280000');
  const [epfContribution, setEpfContribution] = useState('240000');
  const [superannuation, setSuperannuation] = useState('50000');
  const [isGovt, setIsGovt] = useState(false);
  const [isNewRegime, setIsNewRegime] = useState(true);

  const report = calculateCorporateNpsSection80ccd2({
    annualBasicSalaryPlusDa: parseFloat(basicSalary) || 0,
    employerNpsContributionAmount: parseFloat(npsContribution) || 0,
    employerEpfContributionAmount: parseFloat(epfContribution) || 0,
    employerSuperannuationContributionAmount: parseFloat(superannuation) || 0,
    isGovernmentEmployee: isGovt,
    taxRegime: isNewRegime ? 'NEW_TAX_REGIME' : 'OLD_TAX_REGIME',
    employeeTaxSlabPercent: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="shield-checkmark" size={20} color="#10B981" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Corporate NPS Sec 80CCD(2) Shield</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Budget 2024 14% Private Limit &amp; Sec 17(2)(vii) ₹7.5L Cap
          </Text>
        </View>
      </View>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[styles.toggleBtn, isGovt && { backgroundColor: '#10B981' }]}
          onPress={() => setIsGovt(!isGovt)}
        >
          <Text style={[styles.toggleText, isGovt && styles.toggleTextActive]}>
            {isGovt ? '✓ Govt Employee (14%)' : 'Private Sector Employee'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.toggleBtn, isNewRegime && { backgroundColor: '#3B82F6' }]}
          onPress={() => setIsNewRegime(!isNewRegime)}
        >
          <Text style={[styles.toggleText, isNewRegime && styles.toggleTextActive]}>
            {isNewRegime ? 'New Regime (14%)' : 'Old Regime (10%)'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Basic Salary + DA (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={basicSalary}
            onChangeText={setBasicSalary}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Employer NPS (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={npsContribution}
            onChangeText={setNpsContribution}
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Employer EPF (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={epfContribution}
            onChangeText={setEpfContribution}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Superannuation (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={superannuation}
            onChangeText={setSuperannuation}
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Approved 80CCD(2)</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.approvedSection80ccd2Deduction.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>
            Max {report.statutoryPercentageLimit}% Cap: ₹{report.maxDeductibleNpsAmount.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Est. Tax Saved (30%)</Text>
          <Text style={[styles.statValue, { color: '#3B82F6' }]}>
            ₹{report.taxSavedEstimate.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Direct Salary Exemption</Text>
        </View>
      </View>

      <View style={[styles.combinedBox, { backgroundColor: colors.border + '22' }]}>
        <View style={styles.combinedRow}>
          <Text style={[styles.combinedText, { color: colors.text }]}>
            Combined Retirement (NPS+EPF+SAF): ₹{report.totalCombinedEmployerRetirementContributions.toLocaleString()}
          </Text>
          <Text
            style={[
              styles.combinedStatus,
              { color: report.taxablePerquisiteUnderSec17_2_vii > 0 ? '#EF4444' : '#10B981' },
            ]}
          >
            {report.taxablePerquisiteUnderSec17_2_vii > 0
              ? `₹${report.taxablePerquisiteUnderSec17_2_vii.toLocaleString()} Taxable Perquisite`
              : 'Within ₹7.5L Cap'}
          </Text>
        </View>
      </View>

      <Text style={[styles.guidance, { color: colors.secondary }]}>{report.complianceGuidance}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 8,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#10B98120',
    justifyContent: 'center',
    alignItems: 'center',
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
  toggleRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: '#88888820',
    alignItems: 'center',
  },
  toggleText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
  },
  toggleTextActive: {
    color: '#fff',
  },
  inputGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  inputItem: {
    flex: 1,
  },
  label: {
    fontSize: 11,
    fontWeight: '500',
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 13,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
    marginBottom: 10,
  },
  statBox: {
    flex: 1,
    padding: 10,
    borderRadius: 10,
    backgroundColor: '#88888810',
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  statValue: {
    fontSize: 16,
    fontWeight: '700',
    marginVertical: 2,
  },
  statSub: {
    fontSize: 10,
  },
  combinedBox: {
    padding: 10,
    borderRadius: 8,
    marginBottom: 8,
  },
  combinedRow: {
    flexDirection: 'column',
    gap: 4,
  },
  combinedText: {
    fontSize: 11,
    fontWeight: '600',
  },
  combinedStatus: {
    fontSize: 11,
    fontWeight: '700',
  },
  guidance: {
    fontSize: 11,
    lineHeight: 16,
    fontStyle: 'italic',
  },
});

