import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateAlphaDrain } from '@/lib/indexFundAlphaDrain';

export const IndexFundAlphaDrainCard: React.FC = () => {
  const { colors } = useTheme();
  const [monthlySip, setMonthlySip] = useState('20000');
  const [years, setYears] = useState('20');

  const report = calculateAlphaDrain({
    monthlySipAmountInr: parseFloat(monthlySip) || 20000,
    horizonYears: parseFloat(years) || 20,
    benchmarkGrossReturnPct: 12.0,
    indexFundExpenseRatioPct: 0.15,
    activeLargeCapExpenseRatioPct: 1.75,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="trending-down" size={20} color="#EF4444" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Active Fund Fee Drain Radar</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>SPIVA India: 86% Large Cap Underperformance</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#EF444420' }]}>
          <Text style={[styles.badgeText, { color: '#EF4444' }]}>SPIVA RADAR</Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Monthly SIP (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={monthlySip}
            onChangeText={setMonthlySip}
            keyboardType="numeric"
            placeholder="20000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Horizon (Years)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={years}
            onChangeText={setYears}
            keyboardType="numeric"
            placeholder="20"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.compareRow}>
        <View style={[styles.compareBox, { backgroundColor: colors.background, borderColor: '#10B981', borderWidth: 1 }]}>
          <Text style={[styles.compareTitle, { color: '#10B981' }]}>Nifty 50 Index (0.15% TER)</Text>
          <Text style={[styles.compareVal, { color: colors.text }]}>
            ₹{(report.indexFundMaturityInr / 10000000).toFixed(2)} Cr
          </Text>
        </View>
        <View style={[styles.compareBox, { backgroundColor: colors.background, borderColor: '#EF4444', borderWidth: 1 }]}>
          <Text style={[styles.compareTitle, { color: '#EF4444' }]}>Active Fund (1.75% TER)</Text>
          <Text style={[styles.compareVal, { color: colors.text }]}>
            ₹{(report.activeFundMaturityInr / 10000000).toFixed(2)} Cr
          </Text>
        </View>
      </View>

      <View style={styles.drainBanner}>
        <Text style={styles.drainBannerText}>
          Wealth Lost to Expense Drag: ₹{report.wealthLostToExpenseDrainInr.toLocaleString('en-IN')} ({report.percentageWealthErodedPct}% of Corpus)
        </Text>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#EF444415', borderColor: '#EF444440' }]}>
        <Ionicons name="information-circle-outline" size={16} color="#EF4444" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.takeawayAdvice}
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
    backgroundColor: '#EF444420',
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
  compareRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  compareBox: {
    flex: 1,
    padding: 10,
    borderRadius: 8,
  },
  compareTitle: {
    fontSize: 10,
    fontWeight: '700',
    marginBottom: 4,
  },
  compareVal: {
    fontSize: 16,
    fontWeight: '800',
  },
  drainBanner: {
    backgroundColor: '#EF444415',
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#EF444430',
    marginBottom: 10,
  },
  drainBannerText: {
    fontSize: 11,
    color: '#EF4444',
    fontWeight: '700',
    textAlign: 'center',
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

