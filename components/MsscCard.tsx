import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateMsscInvestment } from '@/lib/msscCalculator';

export const MsscCard: React.FC = () => {
  const { colors } = useTheme();
  const [depositAmount, setDepositAmount] = useState('200000');

  const report = calculateMsscInvestment({
    depositAmountInr: parseFloat(depositAmount) || 200000,
    annualInterestRatePct: 7.5,
    taxSlabRatePct: 20,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="flower" size={20} color="#EC4899" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Mahila Samman Certificate (MSSC)</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>2-Year Sovereign Deposit • 7.5% Quarterly Compounded</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#EC489920' }]}>
          <Text style={[styles.badgeText, { color: '#EC4899' }]}>WOMEN & GIRLS</Text>
        </View>
      </View>

      <View style={styles.inputWrap}>
        <Text style={[styles.label, { color: colors.secondary }]}>Deposit Amount (Max ₹2,00,000)</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={depositAmount}
          onChangeText={setDepositAmount}
          keyboardType="numeric"
          placeholder="200000"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>2-Year Maturity</Text>
          <Text style={[styles.statValue, { color: '#EC4899' }]}>
            ₹{report.maturityAmountInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Interest Earned</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            +₹{report.totalInterestEarnedInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>1-Year Partial Withdrawal (40%)</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.partialWithdrawalAllowedInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Net Post-Tax Gain (20%)</Text>
          <Text style={[styles.statValue, { color: '#3B82F6' }]}>
            ₹{report.netPostTaxGainInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#EC489915', borderColor: '#EC489940' }]}>
        <Ionicons name="information-circle-outline" size={16} color="#EC4899" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.notes} No TDS deduction at Post Office counter if Form 15G/H is furnished.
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
    backgroundColor: '#EC489920',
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
  inputWrap: {
    marginBottom: 12,
  },
  label: {
    fontSize: 11,
    marginBottom: 4,
    fontWeight: '500',
  },
  input: {
    height: 40,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    fontSize: 14,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 8,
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
    marginTop: 4,
  },
  advisoryText: {
    fontSize: 11,
    flex: 1,
    lineHeight: 16,
  },
});

