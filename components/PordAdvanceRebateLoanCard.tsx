import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluatePordRules } from '@/lib/pordAdvanceRebateLoanRules';

export const PordAdvanceRebateLoanCard: React.FC = () => {
  const { colors } = useTheme();
  const [denom, setDenom] = useState('5000');
  const [months, setMonths] = useState('18');
  const [balance, setBalance] = useState('95000');
  const [advMonths, setAdvMonths] = useState('12');
  const [loanReq, setLoanReq] = useState('40000');

  const report = evaluatePordRules({
    monthlyDenominationAmount: parseFloat(denom) || 0,
    monthsCompleted: parseInt(months, 10) || 18,
    currentStandingBalance: parseFloat(balance) || 0,
    advanceInstallmentsPaidTogether: parseInt(advMonths, 10) || 12,
    loanAmountRequested: parseFloat(loanReq) || 0,
    rdInterestRatePercent: 6.7,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="calendar" size={20} color="#8B5CF6" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Post Office RD Advance Rebate &amp; Loan</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Rule 8 (6/12 Month Rebates) &amp; Rule 10 (50% Balance Loan)
          </Text>
        </View>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Monthly Deposit (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={denom}
            onChangeText={setDenom}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Standing Balance (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={balance}
            onChangeText={setBalance}
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Advance Months Paid</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={advMonths}
            onChangeText={setAdvMonths}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Loan Requested (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={loanReq}
            onChangeText={setLoanReq}
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Advance Rebate</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.advanceRebateEarned.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Cash Discount</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Max Loan (50%)</Text>
          <Text style={[styles.statValue, { color: '#8B5CF6' }]}>
            ₹{report.maxPermissibleLoanAmount.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Rule 10 Facility</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Loan Rate</Text>
          <Text style={[styles.statValue, { color: '#3B82F6' }]}>
            {report.loanInterestRatePercent}%
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>RD Rate + 2%</Text>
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
    backgroundColor: '#8B5CF620',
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

