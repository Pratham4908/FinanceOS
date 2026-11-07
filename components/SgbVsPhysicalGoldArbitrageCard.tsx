import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSgbVsPhysicalGoldArbitrage } from '@/lib/sgbVsPhysicalGoldArbitrage';

export const SgbVsPhysicalGoldArbitrageCard: React.FC = () => {
  const { colors } = useTheme();
  const [amount, setAmount] = useState('500000');
  const [months, setMonths] = useState('24');

  const report = calculateSgbVsPhysicalGoldArbitrage({
    goldInvestmentAmount: parseFloat(amount) || 500000,
    holdingPeriodMonths: parseInt(months, 10) || 24,
    expectedGoldAnnualAppreciationPercent: 10,
    physicalGoldMakingChargesPercent: 4,
    investorIncomeTaxSlabPercent: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="scale" size={20} color="#F59E0B" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>SGB vs Physical Gold Tax Arbitrage</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            0% GST, 12M Holding Alpha & +2.5% p.a. Coupons
          </Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#F59E0B20' }]}>
          <Text style={[styles.badgeText, { color: '#F59E0B' }]}>
            +{report.sgbAlphaReturnPercent}% ALPHA
          </Text>
        </View>
      </View>

      <View style={styles.gridRow}>
        <View style={[styles.inputHalf, { marginRight: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Investment (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={amount}
            onChangeText={setAmount}
            keyboardType="numeric"
            placeholder="500000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={[styles.inputHalf, { marginLeft: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Holding (Months):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={months}
            onChangeText={setMonths}
            keyboardType="numeric"
            placeholder="24"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={[styles.resultBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>SGB Net Wealth:</Text>
          <Text style={[styles.statValue, { color: '#10B981', fontWeight: 'bold' }]}>
            ₹{report.sgbNetFinalWealth.toLocaleString()} (0% GST, {report.sgbTaxRatePercent}% Tax)
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Physical Gold Net Wealth:</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.physicalNetFinalWealth.toLocaleString()} (3% GST + {report.physicalTaxRatePercent}% Tax)
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: '#F59E0B' }]}>SGB Net Financial Surplus:</Text>
          <Text style={[styles.statValue, { color: '#F59E0B', fontWeight: 'bold' }]}>
            +₹{report.netSgbWealthSurplusAmount.toLocaleString()} in your pocket
          </Text>
        </View>
        <Text style={[styles.advisoryText, { color: colors.secondary }]}>
          {report.arbitrageRecommendation}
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
    backgroundColor: '#F59E0B15',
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

