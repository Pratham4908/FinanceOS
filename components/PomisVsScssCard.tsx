import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { comparePomisVsScss } from '@/lib/pomisVsScssComparator';

export const PomisVsScssCard: React.FC = () => {
  const { colors } = useTheme();
  const [depositAmount, setDepositAmount] = useState('900000');
  const [investorAge, setInvestorAge] = useState('64');

  const report = comparePomisVsScss({
    depositAmountInr: parseFloat(depositAmount) || 900000,
    pomisInterestRatePct: 7.4,
    scssInterestRatePct: 8.2,
    investorAgeYears: parseInt(investorAge, 10) || 64,
    taxSlabRatePct: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="git-compare" size={20} color="#10B981" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>POMIS (7.4%) vs SCSS (8.2%)</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>Monthly Income vs Quarterly Senior Citizen Yield</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#10B98120' }]}>
          <Text style={[styles.badgeText, { color: '#10B981' }]}>SOVEREIGN</Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Deposit Amount (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={depositAmount}
            onChangeText={setDepositAmount}
            keyboardType="numeric"
            placeholder="900000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Investor Age (Yrs)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={investorAge}
            onChangeText={setInvestorAge}
            keyboardType="numeric"
            placeholder="64"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.compareRow}>
        <View style={[styles.compareBox, { backgroundColor: colors.background, borderColor: colors.border, borderWidth: 1 }]}>
          <Text style={[styles.compareTitle, { color: colors.text }]}>POMIS (Monthly)</Text>
          <Text style={[styles.comparePayout, { color: '#10B981' }]}>
            ₹{report.pomis.payoutPerPeriodInr.toLocaleString('en-IN')}/mo
          </Text>
          <Text style={[styles.compareSub, { color: colors.secondary }]}>
            ₹{report.pomis.annualGrossInterestInr.toLocaleString('en-IN')}/yr
          </Text>
        </View>

        <View style={[styles.compareBox, { backgroundColor: colors.background, borderColor: '#3B82F6', borderWidth: 1 }]}>
          <Text style={[styles.compareTitle, { color: '#3B82F6' }]}>SCSS (Quarterly)</Text>
          <Text style={[styles.comparePayout, { color: '#3B82F6' }]}>
            ₹{report.scss.payoutPerPeriodInr.toLocaleString('en-IN')}/qtr
          </Text>
          <Text style={[styles.compareSub, { color: colors.secondary }]}>
            ₹{report.scss.annualGrossInterestInr.toLocaleString('en-IN')}/yr
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#10B98115', borderColor: '#10B98140' }]}>
        <Ionicons name="information-circle-outline" size={16} color="#10B981" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.recommendation} 5-Year cumulative spread: +₹{report.cumulative5YearSpreadInr.toLocaleString('en-IN')}.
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
    backgroundColor: '#10B98120',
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
    marginBottom: 12,
  },
  compareBox: {
    flex: 1,
    padding: 10,
    borderRadius: 8,
  },
  compareTitle: {
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 4,
  },
  comparePayout: {
    fontSize: 14,
    fontWeight: '800',
  },
  compareSub: {
    fontSize: 10,
    marginTop: 2,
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

