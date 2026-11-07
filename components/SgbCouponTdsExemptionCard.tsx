import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSgbCouponRules } from '@/lib/sgbCouponTdsExemptionRules';

export const SgbCouponTdsExemptionCard: React.FC = () => {
  const { colors } = useTheme();
  const [issuePrice, setIssuePrice] = useState('5000');
  const [grams, setGrams] = useState('100');
  const [taxSlab, setTaxSlab] = useState('30');

  const report = calculateSgbCouponRules({
    nominalIssuePricePerGram: parseFloat(issuePrice) || 0,
    totalGramsHeld: parseFloat(grams) || 0,
    annualCouponRatePercent: 2.5,
    investorTaxSlabPercent: parseFloat(taxSlab) || 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="card" size={20} color="#EAB308" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>SGB 2.5% Coupon &amp; Sec 193 Exemption</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Zero TDS Bank Credit &amp; Schedule OS Tax Disclosure
          </Text>
        </View>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Nominal Issue Price (₹/g)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={issuePrice}
            onChangeText={setIssuePrice}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Total Units (Grams)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={grams}
            onChangeText={setGrams}
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Semi-Annual Payout</Text>
          <Text style={[styles.statValue, { color: '#EAB308' }]}>
            ₹{report.semiAnnualGrossCreditAmount.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>1.25% Every 6 Mos</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>TDS Withheld</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>0% ZERO</Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Sec 193 Proviso (iv)</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Annual Credit</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.annualTotalGrossCreditAmount.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>100% Gross ECS</Text>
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
    fontSize: 12,
    marginTop: 2,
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

