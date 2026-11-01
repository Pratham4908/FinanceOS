import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateBalanceTransferApr } from '@/lib/cardBalanceTransferApr';

export const CardBalanceTransferCard: React.FC = () => {
  const { colors } = useTheme();
  const [balance, setBalance] = useState('100000');
  const [tenor, setTenor] = useState('6');
  const [ratePerMonth, setRatePerMonth] = useState('1.10');
  const [processingFee, setProcessingFee] = useState('2.0');

  const report = calculateBalanceTransferApr({
    transferredBalanceInr: parseFloat(balance) || 100000,
    tenorMonths: parseInt(tenor, 10) || 6,
    monthlyInterestRatePct: parseFloat(ratePerMonth) || 1.10,
    upfrontProcessingFeePct: parseFloat(processingFee) || 2.0,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="swap-horizontal" size={20} color="#F59E0B" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Card Balance Transfer APR Sentinel</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>True IRR • 18% GST • Grace Period Revocation</Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.verdict === 'EXPENSIVE_TRAP' ? '#EF444420' : '#10B98120' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.verdict === 'EXPENSIVE_TRAP' ? '#EF4444' : '#10B981' },
            ]}
          >
            {report.verdict}
          </Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexQuarter}>
          <Text style={[styles.label, { color: colors.secondary }]}>Balance (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={balance}
            onChangeText={setBalance}
            keyboardType="numeric"
            placeholder="100000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexQuarter}>
          <Text style={[styles.label, { color: colors.secondary }]}>Tenor (M)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={tenor}
            onChangeText={setTenor}
            keyboardType="numeric"
            placeholder="6"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexQuarter}>
          <Text style={[styles.label, { color: colors.secondary }]}>Rate/mo %</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={ratePerMonth}
            onChangeText={setRatePerMonth}
            keyboardType="numeric"
            placeholder="1.10"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexQuarter}>
          <Text style={[styles.label, { color: colors.secondary }]}>Fee %</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={processingFee}
            onChangeText={setProcessingFee}
            keyboardType="numeric"
            placeholder="2.0"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Effective APR</Text>
          <Text style={[styles.statValue, { color: report.effectiveAnnualPercentageRateAprPct > 20 ? '#EF4444' : '#F59E0B' }]}>
            {report.effectiveAnnualPercentageRateAprPct}% APR
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Monthly EMI</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.monthlyEmiInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#F59E0B15', borderColor: '#F59E0B40' }]}>
        <Ionicons name="warning-outline" size={16} color="#F59E0B" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.criticalAdvisory} Upfront Fee + GST: ₹{report.upfrontFeeWithGstInr.toLocaleString('en-IN')}. Total interest: ₹{report.totalInterestPaidInr.toLocaleString('en-IN')}.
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
    backgroundColor: '#F59E0B20',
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
    fontSize: 11,
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  inputRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  flexQuarter: {
    flex: 1,
  },
  label: {
    fontSize: 10,
    marginBottom: 4,
    fontWeight: '500',
  },
  input: {
    height: 40,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 6,
    fontSize: 12,
    textAlign: 'center',
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  statBox: {
    flex: 1,
    padding: 10,
    borderRadius: 8,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '600',
  },
  statValue: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 4,
  },
  advisoryBox: {
    flexDirection: 'row',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    gap: 8,
    alignItems: 'flex-start',
  },
  advisoryText: {
    fontSize: 11,
    flex: 1,
    lineHeight: 16,
  },
});

