import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluatePotdRules } from '@/lib/potdTimeDepositRules';

export const PotdTimeDepositCard: React.FC = () => {
  const { colors } = useTheme();
  const [deposit, setDeposit] = useState('150000');
  const [months, setMonths] = useState('36');
  const [is80c, setIs80c] = useState(true);
  const [tenureYears, setTenureYears] = useState<1 | 2 | 3 | 5>(5);

  const report = evaluatePotdRules({
    depositAmount: parseFloat(deposit) || 0,
    tenureYears,
    tdInterestRatePercent: 7.5,
    monthsActiveBeforeClosure: parseInt(months, 10) || 36,
    isSection80cClaimed: is80c,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="time" size={20} color="#6366F1" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Post Office Time Deposit (TD) 80C</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            5-Year Sec 80C Lock-in &amp; Premature Penalty Engine
          </Text>
        </View>
      </View>

      <View style={styles.toggleRow}>
        {([1, 2, 3, 5] as const).map((yr) => (
          <TouchableOpacity
            key={yr}
            style={[styles.tenureBtn, tenureYears === yr && { backgroundColor: '#6366F1' }]}
            onPress={() => setTenureYears(yr)}
          >
            <Text style={[styles.tenureText, tenureYears === yr && styles.toggleTextActive]}>
              {yr}Y TD
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Deposit (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={deposit}
            onChangeText={setDeposit}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Holding Months</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={months}
            onChangeText={setMonths}
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Effective Rate</Text>
          <Text style={[styles.statValue, { color: '#6366F1' }]}>
            {report.effectiveInterestRatePercent}%
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>
            {report.effectiveInterestRatePercent < 7.5 ? 'Penal Rate Applied' : 'Full Rate'}
          </Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Total Payout</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.totalPayoutAmount.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>
            Int: ₹{report.totalInterestEarned.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Penalty Slashed</Text>
          <Text style={[styles.statValue, { color: '#EF4444' }]}>
            ₹{report.interestPenaltyAmountDeducted.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Rule 8 Penalty</Text>
        </View>
      </View>

      {report.section80cReversalWarning && (
        <View style={[styles.warningBox, { backgroundColor: '#EF444415' }]}>
          <Text style={[styles.warningText, { color: '#EF4444' }]}>
            {report.section80cReversalWarning}
          </Text>
        </View>
      )}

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
    backgroundColor: '#6366F120',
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
    gap: 6,
    marginBottom: 10,
  },
  tenureBtn: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#88888820',
    alignItems: 'center',
  },
  tenureText: {
    fontSize: 11,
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
  warningBox: {
    padding: 8,
    borderRadius: 8,
    marginBottom: 8,
  },
  warningText: {
    fontSize: 11,
    fontWeight: '600',
    lineHeight: 15,
  },
  guidance: {
    fontSize: 11,
    lineHeight: 16,
    fontStyle: 'italic',
  },
});

