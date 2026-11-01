import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSovereignStrips } from '@/lib/sovereignStripsCalculator';

export const SovereignStripsCard: React.FC = () => {
  const { colors } = useTheme();
  const [faceValue, setFaceValue] = useState('500000');
  const [tenor, setTenor] = useState('10');

  const report = calculateSovereignStrips({
    targetFaceValueInr: parseFloat(faceValue) || 500000,
    tenorYears: parseFloat(tenor) || 10,
    ytmAnnualPct: 7.15,
    taxSlabRatePct: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="pie-chart" size={20} color="#14B8A6" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sovereign STRIPS Zero-Coupon</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>RBI Retail Direct • Zero Reinvestment Risk</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#14B8A620' }]}>
          <Text style={[styles.badgeText, { color: '#14B8A6' }]}>SOVEREIGN</Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Maturity Face Value (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={faceValue}
            onChangeText={setFaceValue}
            keyboardType="numeric"
            placeholder="500000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Tenor (Years)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={tenor}
            onChangeText={setTenor}
            keyboardType="numeric"
            placeholder="10"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Purchase Discount Price</Text>
          <Text style={[styles.statValue, { color: '#14B8A6' }]}>
            ₹{report.discountedPurchasePriceInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Compounded Yield</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            {report.effectiveAnnualizedYieldPct}% YTM
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#14B8A615', borderColor: '#14B8A640' }]}>
        <Ionicons name="information-circle-outline" size={16} color="#14B8A6" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          Zero Reinvestment Risk: Gain ₹{report.totalDiscountGainInr.toLocaleString('en-IN')} locked-in until redemption without coupons to re-invest. {report.sovereignSecurity}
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
    backgroundColor: '#14B8A620',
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

