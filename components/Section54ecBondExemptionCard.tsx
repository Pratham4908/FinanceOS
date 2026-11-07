import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSection54ecBondRules } from '@/lib/section54ecCapitalGainBondRules';

export const Section54ecBondExemptionCard: React.FC = () => {
  const { colors } = useTheme();
  const [ltcg, setLtcg] = useState('7500000');
  const [bondInvest, setBondInvest] = useState('5000000');
  const [months, setMonths] = useState('4');
  const [isLandOrBldg, setIsLandOrBldg] = useState(true);

  const report = calculateSection54ecBondRules({
    longTermCapitalGainOnLandOrBuilding: parseFloat(ltcg) || 0,
    bondInvestmentAmount: parseFloat(bondInvest) || 0,
    priorBondInvestmentsInFyOrSubsequentFyForSameAsset: 0,
    monthsElapsedSinceDateOfTransfer: parseInt(months, 10) || 4,
    isAssetLandOrBuilding: isLandOrBldg,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="shield-checkmark" size={20} color="#059669" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 54EC Capital Gain Bonds ₹50L</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            REC/PFC/NHAI 5-Year Lock-in &amp; 6-Month Window Sentinel
          </Text>
        </View>
      </View>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[styles.toggleBtn, isLandOrBldg && { backgroundColor: '#059669' }]}
          onPress={() => setIsLandOrBldg(!isLandOrBldg)}
        >
          <Text style={[styles.toggleText, isLandOrBldg && styles.toggleTextActive]}>
            {isLandOrBldg ? '✓ Land / Building LTCG' : 'Other Assets (Shares/Gold Barred)'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>LTCG on Property (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={ltcg}
            onChangeText={setLtcg}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Bond Investment (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={bondInvest}
            onChangeText={setBondInvest}
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Approved Exemption</Text>
          <Text style={[styles.statValue, { color: '#059669' }]}>
            ₹{report.approvedSection54ecExemption.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Max ₹50L Cap</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Coupon Yield</Text>
          <Text style={[styles.statValue, { color: '#3B82F6' }]}>
            {report.fixedCouponRatePercent}%
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>5-Yr Annual Payout</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Net Taxable LTCG</Text>
          <Text
            style={[
              styles.statValue,
              { color: report.netTaxableLtcg > 0 ? '#EF4444' : '#10B981' },
            ]}
          >
            ₹{report.netTaxableLtcg.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Remaining Gain</Text>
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
    backgroundColor: '#05966920',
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

