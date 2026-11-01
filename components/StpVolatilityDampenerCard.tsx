import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateStpVolatilityDampener } from '@/lib/stpVolatilityDampener';

export const StpVolatilityDampenerCard: React.FC = () => {
  const { colors } = useTheme();
  const [lumpSum, setLumpSum] = useState('1200000');
  const [monthlyTransfer, setMonthlyTransfer] = useState('100000');

  const report = calculateStpVolatilityDampener({
    initialLumpSumInr: parseFloat(lumpSum) || 1200000,
    monthlyTransferAmountInr: parseFloat(monthlyTransfer) || 100000,
    liquidFundAnnualYieldPct: 6.75,
    equityExpectedAnnualReturnPct: 12.0,
    investorTaxSlabPct: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="git-merge" size={20} color="#8B5CF6" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>STP Volatility Dampener & Yield Buffer</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>Liquid Fund Tranches + Rupee Cost Averaging</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#8B5CF620' }]}>
          <Text style={[styles.badgeText, { color: '#8B5CF6' }]}>{report.stpDurationMonths} Mo STP</Text>
        </View>
      </View>

      <View style={styles.inputWrap}>
        <Text style={[styles.label, { color: colors.secondary }]}>Initial Lump Sum (₹):</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={lumpSum}
          onChangeText={setLumpSum}
          keyboardType="numeric"
          placeholder="1200000"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <View style={styles.inputWrap}>
        <Text style={[styles.label, { color: colors.secondary }]}>Monthly Equity Transfer (₹):</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={monthlyTransfer}
          onChangeText={setMonthlyTransfer}
          keyboardType="numeric"
          placeholder="100000"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Liquid Yield Buffer</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            +₹{report.netLiquidYieldBufferInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Total Portfolio at End</Text>
          <Text style={[styles.statValue, { color: '#8B5CF6' }]}>
            ₹{report.totalPortfolioValueAtStpEndInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#8B5CF615', borderColor: '#8B5CF640' }]}>
        <Ionicons name="trending-up" size={16} color="#8B5CF6" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.volatilityDampeningBenefit}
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
    marginBottom: 10,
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
    marginBottom: 10,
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
