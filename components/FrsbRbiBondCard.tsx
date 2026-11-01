import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateFrsbBond } from '@/lib/frsbRbiBondTracker';

export const FrsbRbiBondCard: React.FC = () => {
  const { colors } = useTheme();
  const [investmentAmount, setInvestmentAmount] = useState('500000');
  const [investorAge, setInvestorAge] = useState('65');

  const report = calculateFrsbBond({
    investmentAmountInr: parseFloat(investmentAmount) || 500000,
    baseNscRatePct: 7.7,
    spreadPct: 0.35,
    investorAgeYears: parseInt(investorAge, 10) || 65,
    taxSlabRatePct: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="card" size={20} color="#6366F1" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>RBI Floating Rate Bonds (FRSB)</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>Current Coupon: {report.currentCouponRatePct}% (NSC + 35 bps)</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#6366F120' }]}>
          <Text style={[styles.badgeText, { color: '#6366F1' }]}>NO LIMIT</Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Investment (₹ No Cap)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={investmentAmount}
            onChangeText={setInvestmentAmount}
            keyboardType="numeric"
            placeholder="500000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Investor Age (Years)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={investorAge}
            onChangeText={setInvestorAge}
            keyboardType="numeric"
            placeholder="65"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Semi-Annual Payout</Text>
          <Text style={[styles.statValue, { color: '#6366F1' }]}>
            ₹{report.semiAnnualInterestInr.toLocaleString('en-IN')}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Jan 1st & Jul 1st</Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Annual Gross Income</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.annualGrossInterestInr.toLocaleString('en-IN')}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Net: ₹{report.annualNetPostTaxInr.toLocaleString('en-IN')}</Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#6366F115', borderColor: '#6366F140' }]}>
        <Ionicons name="information-circle-outline" size={16} color="#6366F1" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.safetyRating} Premature exit allowed after {report.prematureRedemptionEligibleAfterYears} years based on age {investorAge}.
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
    gap: 12,
    marginBottom: 12,
  },
  flexHalf: {
    flex: 1,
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
  statSub: {
    fontSize: 10,
    marginTop: 2,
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

