import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateSgbCapitalLossSetoff } from '@/lib/sgbCapitalLossSetoffRules';

export const SgbCapitalLossSetoffCard: React.FC = () => {
  const { colors } = useTheme();
  const [costPrice, setCostPrice] = useState('350000');
  const [salePrice, setSalePrice] = useState('300000');
  const [months, setMonths] = useState('18');
  const [otherStcg, setOtherStcg] = useState('20000');
  const [otherLtcg, setOtherLtcg] = useState('40000');
  const [isItrTimely, setIsItrTimely] = useState(true);

  const report = evaluateSgbCapitalLossSetoff({
    originalPurchaseCostTotal: parseFloat(costPrice) || 0,
    secondaryMarketSalePriceTotal: parseFloat(salePrice) || 0,
    holdingPeriodMonths: parseInt(months, 10) || 18,
    isSaleViaStockExchangeSecondaryMarket: true,
    currentYearOtherStcg: parseFloat(otherStcg) || 0,
    currentYearOtherLtcg: parseFloat(otherLtcg) || 0,
    isItrFiledOnOrBeforeDueDateSec139_1: isItrTimely,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="trending-down" size={20} color="#EF4444" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>SGB Secondary Capital Loss Set-Off</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Sec 70/74 Set-off &amp; 8-Year Carry Forward Sentinel
          </Text>
        </View>
      </View>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[styles.toggleBtn, isItrTimely && { backgroundColor: '#10B981' }]}
          onPress={() => setIsItrTimely(!isItrTimely)}
        >
          <Text style={[styles.toggleText, isItrTimely && styles.toggleTextActive]}>
            {isItrTimely ? '✓ ITR Filed Timely Sec 139(1)' : 'Belated ITR (Loss Forfeited)'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Cost (₹) / Sale (₹)</Text>
          <View style={styles.doubleInput}>
            <TextInput
              style={[styles.smallInput, { color: colors.text, borderColor: colors.border }]}
              value={costPrice}
              onChangeText={setCostPrice}
              keyboardType="numeric"
            />
            <Text style={{ color: colors.secondary }}>/</Text>
            <TextInput
              style={[styles.smallInput, { color: colors.text, borderColor: colors.border }]}
              value={salePrice}
              onChangeText={setSalePrice}
              keyboardType="numeric"
            />
          </View>
        </View>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Holding Months</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={months}
            onChangeText={setMonths}
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Current STCG (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={otherStcg}
            onChangeText={setOtherStcg}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Current LTCG (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={otherLtcg}
            onChangeText={setOtherLtcg}
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Loss Incurred</Text>
          <Text style={[styles.statValue, { color: '#EF4444' }]}>
            ₹{report.grossCapitalLossIncurred.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>
            {report.lossType === 'SHORT_TERM_CAPITAL_LOSS' ? 'STCL (<=12M)' : 'LTCL (>12M)'}
          </Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Set-Off Current</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.totalLossSetOffInCurrentAy.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Sec 70 Absorbed</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Carry Forward</Text>
          <Text style={[styles.statValue, { color: '#3B82F6' }]}>
            ₹{report.unabsorbedLossToCarryForward.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>8 Yrs Sec 74</Text>
        </View>
      </View>

      <Text style={[styles.guidance, { color: colors.secondary }]}>{report.complianceGuidance}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 8,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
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
    fontSize: 12,
    marginTop: 2,
  },
  toggleRow: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#88888820',
    alignItems: 'center',
  },
  toggleText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#666',
  },
  toggleTextActive: {
    color: '#fff',
  },
  inputGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  inputItem: {
    flex: 1,
  },
  doubleInput: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  smallInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    fontSize: 12,
    textAlign: 'center',
  },
  label: {
    fontSize: 11,
    fontWeight: '500',
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 13,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  statBox: {
    flex: 1,
    padding: 8,
    borderRadius: 10,
    backgroundColor: '#88888810',
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '500',
  },
  statValue: {
    fontSize: 14,
    fontWeight: '700',
    marginVertical: 2,
  },
  statSub: {
    fontSize: 9,
    textAlign: 'center',
  },
  guidance: {
    fontSize: 11,
    lineHeight: 16,
    fontStyle: 'italic',
  },
});

