import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateUnlistedSharesTax } from '@/lib/unlistedSharesTaxation';

export const UnlistedSharesTaxCard: React.FC = () => {
  const { colors } = useTheme();
  const [shares, setShares] = useState('1000');
  const [buyPrice, setBuyPrice] = useState('200');
  const [sellPrice, setSellPrice] = useState('650');
  const [holdingMonths, setHoldingMonths] = useState('26');

  const report = calculateUnlistedSharesTax({
    numberOfShares: parseInt(shares, 10) || 1000,
    purchasePricePerShareInr: parseFloat(buyPrice) || 200,
    salePricePerShareInr: parseFloat(sellPrice) || 650,
    holdingPeriodMonths: parseInt(holdingMonths, 10) || 26,
    taxSlabRatePct: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="rocket" size={20} color="#8B5CF6" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Pre-IPO & Unlisted Equity Tax</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>Finance Act 2024: 12.5% LTCG • 24M Period</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: report.isLongTermCapitalGain ? '#10B98120' : '#F59E0B20' }]}>
          <Text style={[styles.badgeText, { color: report.isLongTermCapitalGain ? '#10B981' : '#F59E0B' }]}>
            {report.isLongTermCapitalGain ? 'LTCG (12.5%)' : 'STCG (SLAB)'}
          </Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexQuarter}>
          <Text style={[styles.label, { color: colors.secondary }]}>Qty</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={shares}
            onChangeText={setShares}
            keyboardType="numeric"
            placeholder="1000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexQuarter}>
          <Text style={[styles.label, { color: colors.secondary }]}>Buy (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={buyPrice}
            onChangeText={setBuyPrice}
            keyboardType="numeric"
            placeholder="200"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexQuarter}>
          <Text style={[styles.label, { color: colors.secondary }]}>Sell (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={sellPrice}
            onChangeText={setSellPrice}
            keyboardType="numeric"
            placeholder="650"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexQuarter}>
          <Text style={[styles.label, { color: colors.secondary }]}>Months</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={holdingMonths}
            onChangeText={setHoldingMonths}
            keyboardType="numeric"
            placeholder="26"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Total Capital Gain</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.grossCapitalGainInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Tax Due ({report.applicableTaxRatePct}%)</Text>
          <Text style={[styles.statValue, { color: '#EF4444' }]}>
            ₹{report.estimatedTaxPayableInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#8B5CF615', borderColor: '#8B5CF640' }]}>
        <Ionicons name="information-circle-outline" size={16} color="#8B5CF6" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.taxNotes} Net post-tax profit: ₹{report.netPostTaxProfitInr.toLocaleString('en-IN')}.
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

