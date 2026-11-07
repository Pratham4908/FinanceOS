import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluatePpfLoanRules } from '@/lib/ppfLoanFacilityRules';

export const PpfLoanFacilityCard: React.FC = () => {
  const { colors } = useTheme();
  const [openYear, setOpenYear] = useState('2021');
  const [currYear, setCurrYear] = useState('2024');
  const [balanceSecondPreceding, setBalanceSecondPreceding] = useState('400000');
  const [requestedLoan, setRequestedLoan] = useState('100000');
  const [repaymentMonths, setRepaymentMonths] = useState('36');
  const [isPriorRepaid, setIsPriorRepaid] = useState(true);

  const report = evaluatePpfLoanRules({
    financialYearOfAccountOpening: parseInt(openYear, 10) || 2021,
    currentFinancialYear: parseInt(currYear, 10) || 2024,
    balanceAtEndOfSecondPrecedingFy: parseFloat(balanceSecondPreceding) || 0,
    loanAmountRequested: parseFloat(requestedLoan) || 0,
    monthsPlannedForRepayment: parseInt(repaymentMonths, 10) || 36,
    isPriorLoanFullyRepaid: isPriorRepaid,
    ppfBaseInterestRatePercent: 7.1,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="cash" size={20} color="#06B6D4" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>PPF Loan Facility &amp; Interest Engine</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Rule 10 (3rd-6th FY 25% Cap &amp; +1% Concessional Rate)
          </Text>
        </View>
      </View>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[styles.toggleBtn, isPriorRepaid && { backgroundColor: '#06B6D4' }]}
          onPress={() => setIsPriorRepaid(!isPriorRepaid)}
        >
          <Text style={[styles.toggleText, isPriorRepaid && styles.toggleTextActive]}>
            {isPriorRepaid ? '✓ Prior Loan Fully Repaid' : 'Prior Loan Outstanding (Blocked)'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Opening FY / Current FY</Text>
          <View style={styles.doubleInput}>
            <TextInput
              style={[styles.smallInput, { color: colors.text, borderColor: colors.border }]}
              value={openYear}
              onChangeText={setOpenYear}
              keyboardType="numeric"
            />
            <Text style={{ color: colors.secondary }}>/</Text>
            <TextInput
              style={[styles.smallInput, { color: colors.text, borderColor: colors.border }]}
              value={currYear}
              onChangeText={setCurrYear}
              keyboardType="numeric"
            />
          </View>
        </View>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Repayment Months</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={repaymentMonths}
            onChangeText={setRepaymentMonths}
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>2nd Preceding FY Balance (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={balanceSecondPreceding}
            onChangeText={setBalanceSecondPreceding}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Loan Requested (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={requestedLoan}
            onChangeText={setRequestedLoan}
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Max Loan (25%)</Text>
          <Text style={[styles.statValue, { color: '#06B6D4' }]}>
            ₹{report.maximumPermissibleLoanAmount.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>
            {report.statutoryLifecyclePhase.replace(/_/g, ' ')}
          </Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Interest Rate</Text>
          <Text
            style={[
              styles.statValue,
              { color: report.isPenalDefaultTriggered ? '#EF4444' : '#10B981' },
            ]}
          >
            {report.isPenalDefaultTriggered
              ? `${report.applicablePenalInterestRatePercent}%`
              : `${report.applicableConcessionalInterestRatePercent}%`}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>
            {report.isPenalDefaultTriggered ? '+6% Penal Default' : '+1% over PPF Base'}
          </Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Monthly Principal</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.monthlyPrincipalInstallmentEstimate.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>
            Tot Int: ₹{report.totalInterestPayableEstimated.toLocaleString()}
          </Text>
        </View>
      </View>

      <Text style={[styles.guidance, { color: colors.secondary }]}>{report.statutoryGuidance}</Text>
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
    backgroundColor: '#06B6D420',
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
    marginBottom: 10,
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
  doubleInput: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  smallInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    fontSize: 12,
    textAlign: 'center',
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
    gap: 8,
    marginBottom: 10,
  },
  statBox: {
    flex: 1,
    padding: 8,
    borderRadius: 10,
    backgroundColor: '#88888810',
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '500',
  },
  statValue: {
    fontSize: 14,
    fontWeight: '700',
    marginVertical: 2,
  },
  statSub: {
    fontSize: 9,
    textAlign: 'center',
  },
  guidance: {
    fontSize: 11,
    lineHeight: 16,
    fontStyle: 'italic',
  },
});

