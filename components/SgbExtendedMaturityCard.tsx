import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSgbExtendedMaturityYield } from '@/lib/sgbExtendedMaturityYield';

export const SgbExtendedMaturityCard: React.FC = () => {
  const { colors } = useTheme();
  const [issuePrice, setIssuePrice] = useState('2684');
  const [exitPrice, setExitPrice] = useState('6132');
  const [holdingYears, setHoldingYears] = useState('8');
  const [grams, setGrams] = useState('50');

  const report = calculateSgbExtendedMaturityYield({
    initialIssuePricePerGram: parseFloat(issuePrice) || 2684,
    exitPricePerGram: parseFloat(exitPrice) || 6132,
    holdingPeriodYears: parseFloat(holdingYears) || 8,
    quantityGrams: parseFloat(grams) || 50,
    annualCouponRatePercent: 2.75,
    isIndividualResidentInvestor: true,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="sparkles" size={20} color="#EAB308" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>SGB 8Y Maturity & Exit Yield</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Sec 47(viic) 100% Tax-Free Exit & Semi-Annual Coupons
          </Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#EAB30820' }]}>
          <Text style={[styles.badgeText, { color: '#EAB308' }]}>
            {report.exitTenureClassification === 'FINAL_8_YEAR_MATURITY' ? '8Y MATURITY' : 'EARLY EXIT'}
          </Text>
        </View>
      </View>

      <View style={styles.gridRow}>
        <View style={[styles.inputHalf, { marginRight: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Issue Price/g (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={issuePrice}
            onChangeText={setIssuePrice}
            keyboardType="numeric"
            placeholder="2684"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={[styles.inputHalf, { marginLeft: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Exit Price/g (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={exitPrice}
            onChangeText={setExitPrice}
            keyboardType="numeric"
            placeholder="6132"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.gridRow}>
        <View style={[styles.inputHalf, { marginRight: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Holding Tenure (Yrs):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={holdingYears}
            onChangeText={setHoldingYears}
            keyboardType="numeric"
            placeholder="8"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={[styles.inputHalf, { marginLeft: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Quantity (g):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={grams}
            onChangeText={setGrams}
            keyboardType="numeric"
            placeholder="50"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={[styles.resultBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Gross Capital Gains (100% Tax-Free):</Text>
          <Text style={[styles.statValue, { color: '#10B981', fontWeight: 'bold' }]}>
            ₹{report.grossCapitalGains.toLocaleString()} (Tax Saved: ₹{report.taxShieldSavingsAt12_5Pct.toLocaleString()})
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Semi-Annual Coupons ({report.semiAnnualCouponsCount} periods):</Text>
          <Text style={[styles.statValue, { color: '#EAB308', fontWeight: 'bold' }]}>
            +₹{report.totalCouponsEarnedAcrossTenure.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Annualized Return (CAGR):</Text>
          <Text style={[styles.statValue, { color: '#10B981', fontWeight: 'bold' }]}>
            {report.annualizedCagrPercent}% p.a. ({report.absoluteReturnPercent}% abs)
          </Text>
        </View>
        <Text style={[styles.advisoryText, { color: colors.secondary }]}>
          {report.regulatoryGuidance}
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
    backgroundColor: '#EAB30815',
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
    fontSize: 12,
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  gridRow: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  inputHalf: {
    flex: 1,
  },
  label: {
    fontSize: 12,
    marginBottom: 4,
  },
  input: {
    height: 38,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    fontSize: 13,
  },
  resultBox: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 6,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  statLabel: {
    fontSize: 12,
  },
  statValue: {
    fontSize: 12,
  },
  advisoryText: {
    fontSize: 11,
    fontStyle: 'italic',
    marginTop: 4,
    lineHeight: 16,
  },
});

