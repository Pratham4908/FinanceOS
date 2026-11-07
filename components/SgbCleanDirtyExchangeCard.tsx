import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSgbCleanDirtyPrice } from '@/lib/sgbCleanDirtyExchangeYield';

export const SgbCleanDirtyExchangeCard: React.FC = () => {
  const { colors } = useTheme();
  const [units, setUnits] = useState('50');
  const [issuePrice, setIssuePrice] = useState('4777');
  const [cleanPrice, setCleanPrice] = useState('7450');
  const [daysSinceCoupon, setDaysSinceCoupon] = useState('60');
  const [spotPrice, setSpotPrice] = useState('7650');

  const report = calculateSgbCleanDirtyPrice({
    unitsGrams: parseFloat(units) || 50,
    issuePricePerGram: parseFloat(issuePrice) || 4777,
    exchangeCleanPricePerGram: parseFloat(cleanPrice) || 7450,
    daysSinceLastSemiAnnualCoupon: parseInt(daysSinceCoupon, 10) || 60,
    prevailingIbjaSpotGoldPrice: parseFloat(spotPrice) || 7650,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="swap-horizontal" size={20} color="#F59E0B" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>SGB Clean vs Dirty Price Arbitrage</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Accrued Coupon Calculation & Spot Gold Discount Radar
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.discountOrPremiumToIbjaSpotPercent < 0 ? '#10B98120' : '#F59E0B20' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.discountOrPremiumToIbjaSpotPercent < 0 ? '#10B981' : '#F59E0B' },
            ]}
          >
            {report.discountOrPremiumToIbjaSpotPercent < 0 ? `${Math.abs(report.discountOrPremiumToIbjaSpotPercent)}% DISCOUNT` : `+${report.discountOrPremiumToIbjaSpotPercent}% PREMIUM`}
          </Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>Grams:</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={units}
            onChangeText={setUnits}
            keyboardType="numeric"
            placeholder="50"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>Clean (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={cleanPrice}
            onChangeText={setCleanPrice}
            keyboardType="numeric"
            placeholder="7450"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>Days Since Int:</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={daysSinceCoupon}
            onChangeText={setDaysSinceCoupon}
            keyboardType="numeric"
            placeholder="60"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Accrued Coupon</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            +₹{report.accruedInterestPerGram}/g
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Dirty Price (Payable)</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.dirtyPricePerGram}/g
          </Text>
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Total Settlement</Text>
          <Text style={[styles.statValue, { color: '#F59E0B' }]}>
            ₹{report.totalDirtySettlementAmount.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Next Full Coupon Payout</Text>
          <Text style={[styles.statValue, { color: '#3B82F6' }]}>
            ₹{report.nextCouponFullPayoutToBuyer.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#F59E0B15', borderColor: '#F59E0B40' }]}>
        <Ionicons name="information-circle" size={16} color="#F59E0B" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.arbitrageAdvisory}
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
    fontSize: 11,
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  inputRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  flexThird: {
    flex: 1,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    fontSize: 12.5,
    fontWeight: '600',
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  statBox: {
    flex: 1,
    padding: 10,
    borderRadius: 10,
  },
  statLabel: {
    fontSize: 10.5,
    fontWeight: '600',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 13,
    fontWeight: '700',
  },
  advisoryBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    gap: 8,
    marginTop: 4,
  },
  advisoryText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 16,
  },
});

