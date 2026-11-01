import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateMfDividend194kTds } from '@/lib/mfDividend194kTds';

export const MfDividend194kCard: React.FC = () => {
  const { colors } = useTheme();
  const [dividend, setDividend] = useState('60000');

  const report = calculateMfDividend194kTds({
    annualMfDividendReceivedInr: parseFloat(dividend) || 60000,
    hasPanFurnished: true,
    investorTaxSlabPct: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="cash-outline" size={20} color="#EF4444" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>MF Dividend 194K TDS &amp; SWP Shield</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>10% TDS Sentinel &amp; Growth+SWP Tax Arbitrage</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: report.isTdsDeductible ? '#EF444420' : '#10B98120' }]}>
          <Text style={[styles.badgeText, { color: report.isTdsDeductible ? '#EF4444' : '#10B981' }]}>
            {report.isTdsDeductible ? '10% TDS Hit' : 'Zero TDS'}
          </Text>
        </View>
      </View>

      <View style={styles.inputWrap}>
        <Text style={[styles.label, { color: colors.secondary }]}>Annual Mutual Fund IDCW Dividend (₹):</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={dividend}
          onChangeText={setDividend}
          keyboardType="numeric"
          placeholder="60000"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>10% TDS Deducted</Text>
          <Text style={[styles.statValue, { color: '#EF4444' }]}>
            ₹{report.tdsWithheldByAmcInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Total Slab Tax Due</Text>
          <Text style={[styles.statValue, { color: '#EF4444' }]}>
            ₹{report.totalIncomeTaxDueAtSlabInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>SWP Alternative Tax</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.growthSwpAlternativeTaxDragInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Tax Saved by SWP</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            +₹{report.taxSavedBySwitchingToSwpInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#EF444415', borderColor: '#EF444440' }]}>
        <Ionicons name="alert-circle" size={16} color="#EF4444" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.strategicAdvisory}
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
