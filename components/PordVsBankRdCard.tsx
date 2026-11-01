import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { comparePordVsBankRd } from '@/lib/pordVsBankRd';

export const PordVsBankRdCard: React.FC = () => {
  const { colors } = useTheme();
  const [monthlyDeposit, setMonthlyDeposit] = useState('10000');

  const report = comparePordVsBankRd({
    monthlyDepositInr: parseFloat(monthlyDeposit) || 10000,
    pordRatePct: 6.70,
    bankRdRatePct: 6.50,
    investorTaxSlabPct: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="calendar" size={20} color="#14B8A6" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>5Y Post Office RD vs Bank RD</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>6.70% Quarterly Compounding • 50% 1-Year Loan</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#14B8A620' }]}>
          <Text style={[styles.badgeText, { color: '#14B8A6' }]}>SOVEREIGN RD</Text>
        </View>
      </View>

      <View style={styles.inputWrap}>
        <Text style={[styles.label, { color: colors.secondary }]}>Monthly Deposit (₹):</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={monthlyDeposit}
          onChangeText={setMonthlyDeposit}
          keyboardType="numeric"
          placeholder="10000"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <View style={styles.compareRow}>
        <View style={[styles.compareBox, { backgroundColor: colors.background, borderColor: '#14B8A6', borderWidth: 1 }]}>
          <Text style={[styles.compareTitle, { color: '#14B8A6' }]}>Post Office RD (6.7%)</Text>
          <Text style={[styles.compareVal, { color: colors.text }]}>
            ₹{report.pordMaturityInr.toLocaleString('en-IN')}
          </Text>
          <Text style={[styles.compareSub, { color: colors.secondary }]}>Interest: ₹{report.pordTotalInterestInr.toLocaleString('en-IN')}</Text>
        </View>

        <View style={[styles.compareBox, { backgroundColor: colors.background, borderColor: colors.border, borderWidth: 1 }]}>
          <Text style={[styles.compareTitle, { color: colors.secondary }]}>Bank RD (6.5%)</Text>
          <Text style={[styles.compareVal, { color: colors.text }]}>
            ₹{report.bankRdMaturityInr.toLocaleString('en-IN')}
          </Text>
          <Text style={[styles.compareSub, { color: colors.secondary }]}>TDS: -₹{report.bankRdTdsDeductedInr.toLocaleString('en-IN')}</Text>
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>1-Year 50% Loan Eligible</Text>
          <Text style={[styles.statValue, { color: '#14B8A6' }]}>
            ₹{report.pordLoanAvailableAfter1YrInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>PO Sovereign Lead</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            +₹{report.postOfficeSovereignSpreadInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#14B8A615', borderColor: '#14B8A640' }]}>
        <Ionicons name="information-circle-outline" size={16} color="#14B8A6" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.sovereignAdvisory} Total deposited over 60 months: ₹{report.totalDepositedInr.toLocaleString('en-IN')}.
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
    backgroundColor: '#14B8A620',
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
    marginBottom: 12,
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
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 4,
  },
  compareVal: {
    fontSize: 15,
    fontWeight: '800',
  },
  compareSub: {
    fontSize: 10,
    marginTop: 2,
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

