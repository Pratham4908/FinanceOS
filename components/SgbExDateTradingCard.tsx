import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSgbExDateTrading } from '@/lib/sgbExDateTrading';

export const SgbExDateTradingCard: React.FC = () => {
  const { colors } = useTheme();
  const [faceValue, setFaceValue] = useState('5000');
  const [cleanPrice, setCleanPrice] = useState('7150');
  const [days, setDays] = useState('90');
  const [isCum, setIsCum] = useState(true);

  const report = calculateSgbExDateTrading({
    trancheIssueFaceValueInr: parseFloat(faceValue) || 5000,
    marketCleanPriceInr: parseFloat(cleanPrice) || 7150,
    daysElapsedSinceLastCoupon: parseInt(days, 10) || 90,
    numberOfGrams: 50,
    isPurchasedCumInterest: isCum,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="swap-horizontal" size={20} color="#F59E0B" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>SGB Accrued Coupon &amp; Ex-Date Radar</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>Clean vs Dirty Price Settlement &amp; Coupon Entitlement</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: isCum ? '#10B98120' : '#6B728020' }]}>
          <Text style={[styles.badgeText, { color: isCum ? '#10B981' : '#6B7280' }]}>
            {isCum ? 'Cum-Interest' : 'Ex-Interest'}
          </Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Clean Price (₹/g):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={cleanPrice}
            onChangeText={setCleanPrice}
            keyboardType="numeric"
            placeholder="7150"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Days Since Coupon:</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={days}
            onChangeText={setDays}
            keyboardType="numeric"
            placeholder="90"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.catRow}>
        <TouchableOpacity
          style={[
            styles.catBtn,
            { borderColor: isCum ? '#F59E0B' : colors.border },
            isCum && { backgroundColor: '#F59E0B20' },
          ]}
          onPress={() => setIsCum(true)}
        >
          <Text style={[styles.catText, { color: isCum ? '#F59E0B' : colors.secondary }]}>
            Cum-Interest (Before Ex-Date)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.catBtn,
            { borderColor: !isCum ? '#F59E0B' : colors.border },
            !isCum && { backgroundColor: '#F59E0B20' },
          ]}
          onPress={() => setIsCum(false)}
        >
          <Text style={[styles.catText, { color: !isCum ? '#F59E0B' : colors.secondary }]}>
            Ex-Interest (After Ex-Date)
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Accrued Interest</Text>
          <Text style={[styles.statValue, { color: '#F59E0B' }]}>
            +₹{report.accruedInterestPerGramInr}/g
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Dirty Price</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.dirtyPricePerGramInr}/g
          </Text>
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>50g Dirty Settlement</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.totalSettlementDirtyValueInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Next Coupon (50g)</Text>
          <Text style={[styles.statValue, { color: report.eligibleForUpcomingCouponPayout ? '#10B981' : colors.secondary }]}>
            {report.eligibleForUpcomingCouponPayout ? `+₹${(report.upcomingSemiAnnualCouponPerGramInr * 50).toLocaleString('en-IN')}` : '₹0 (Seller Gets)'}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#F59E0B15', borderColor: '#F59E0B40' }]}>
        <Ionicons name="information-circle-outline" size={16} color="#F59E0B" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.tradingGuidance}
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
    gap: 12,
    marginBottom: 10,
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
  catRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  catBtn: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
  },
  catText: {
    fontSize: 11,
    fontWeight: '600',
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
