import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSgbAccruedInterest } from '@/lib/sgbAccruedInterest';

export const SgbAccruedInterestCard: React.FC = () => {
  const { colors } = useTheme();
  const [units, setUnits] = useState('50');
  const [cleanPrice, setCleanPrice] = useState('7250');
  const [issuePrice, setIssuePrice] = useState('5000');
  const [daysElapsed, setDaysElapsed] = useState('90');

  const report = calculateSgbAccruedInterest({
    numberOfUnitsGrams: parseInt(units, 10) || 50,
    cleanQuotedPricePerGramInr: parseFloat(cleanPrice) || 7250,
    originalIssuePricePerGramInr: parseFloat(issuePrice) || 5000,
    daysElapsedSinceLastCoupon: parseInt(daysElapsed, 10) || 90,
    annualCouponRatePct: 2.50,
    investorTaxSlabPct: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="cash" size={20} color="#EAB308" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>SGB Dirty Price & Accrued Coupon</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>NSE/BSE Secondary Market Settlement Engine</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#EAB30820' }]}>
          <Text style={[styles.badgeText, { color: '#EAB308' }]}>T+1 SETTLEMENT</Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexQuarter}>
          <Text style={[styles.label, { color: colors.secondary }]}>Grams</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={units}
            onChangeText={setUnits}
            keyboardType="numeric"
            placeholder="50"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexQuarter}>
          <Text style={[styles.label, { color: colors.secondary }]}>Clean (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={cleanPrice}
            onChangeText={setCleanPrice}
            keyboardType="numeric"
            placeholder="7250"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexQuarter}>
          <Text style={[styles.label, { color: colors.secondary }]}>Issue (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={issuePrice}
            onChangeText={setIssuePrice}
            keyboardType="numeric"
            placeholder="5000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexQuarter}>
          <Text style={[styles.label, { color: colors.secondary }]}>Days</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={daysElapsed}
            onChangeText={setDaysElapsed}
            keyboardType="numeric"
            placeholder="90"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Total Dirty Price</Text>
          <Text style={[styles.statValue, { color: '#EAB308' }]}>
            ₹{report.dirtyTotalPriceInr.toLocaleString('en-IN')}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Clean: ₹{report.cleanTotalPriceInr.toLocaleString('en-IN')}</Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Accrued Coupon (2.5%)</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            +₹{report.totalAccruedInterestInr.toLocaleString('en-IN')}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>₹{report.accruedInterestPerGramInr}/gram</Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#EAB30815', borderColor: '#EAB30840' }]}>
        <Ionicons name="information-circle-outline" size={16} color="#EAB308" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.taxTreatmentAdvisory} Estimated tax on accrued interest: ₹{report.couponTaxPayableInr.toLocaleString('en-IN')}.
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
    backgroundColor: '#EAB30820',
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

