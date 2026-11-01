import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { modelTermInsurancePayout } from '@/lib/termInsurancePayoutModel';

export const TermInsurancePayoutCard: React.FC = () => {
  const { colors } = useTheme();
  const [sumAssured, setSumAssured] = useState('15000000');
  const [lumpPct, setLumpPct] = useState('50');

  const report = modelTermInsurancePayout({
    totalSumAssuredInr: parseFloat(sumAssured) || 15000000,
    lumpSumPercentage: parseFloat(lumpPct) || 50,
    monthlyIncomeTenureYears: 10,
    annualMonthlyIncomeEscalationPct: 10,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="shield" size={20} color="#8B5CF6" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Term Insurance Payout Modeler</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>Lump-Sum vs Escalating Monthly Inflation Hedge</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#8B5CF620' }]}>
          <Text style={[styles.badgeText, { color: '#8B5CF6' }]}>FAMILY RUNWAY</Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexTwoThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>Total Cover Sum Assured (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={sumAssured}
            onChangeText={setSumAssured}
            keyboardType="numeric"
            placeholder="15000000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexOneThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>Lump Sum %</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={lumpPct}
            onChangeText={setLumpPct}
            keyboardType="numeric"
            placeholder="50"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Upfront Cash (Debts/Goals)</Text>
          <Text style={[styles.statValue, { color: '#8B5CF6' }]}>
            ₹{report.upfrontLumpSumInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Initial Monthly Payout</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.initialMonthlyIncomeInr.toLocaleString('en-IN')}/mo
          </Text>
        </View>
      </View>

      <View style={styles.payoutTrajectoryBanner}>
        <Text style={styles.trajectoryText}>
          Monthly Income Escalates by +10%/year to ₹{report.terminalYearMonthlyIncomeInr.toLocaleString('en-IN')}/mo in Year {report.nomineeFinancialRunwayYears}
        </Text>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#8B5CF615', borderColor: '#8B5CF640' }]}>
        <Ionicons name="information-circle-outline" size={16} color="#8B5CF6" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.protectionVerdict} Total lifetime payout to nominee: ₹{report.cumulativeTotalReceivedInr.toLocaleString('en-IN')}.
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
    gap: 12,
    marginBottom: 12,
  },
  flexTwoThird: {
    flex: 2,
  },
  flexOneThird: {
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
  payoutTrajectoryBanner: {
    backgroundColor: '#8B5CF615',
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#8B5CF630',
    marginBottom: 10,
  },
  trajectoryText: {
    fontSize: 11,
    color: '#8B5CF6',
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

