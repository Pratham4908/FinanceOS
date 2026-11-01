import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSsyMilestone } from '@/lib/ssyMilestoneEngine';

export const SsyMilestoneCard: React.FC = () => {
  const { colors } = useTheme();
  const [annualDeposit, setAnnualDeposit] = useState('150000');
  const [childAge, setChildAge] = useState('1');

  const report = calculateSsyMilestone({
    annualDepositInr: parseFloat(annualDeposit) || 150000,
    girlChildCurrentAgeYears: parseInt(childAge, 10) || 1,
    interestRatePct: 8.20,
    taxSlabRatePct: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="heart" size={20} color="#EC4899" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sukanya Samriddhi 21Y Milestone</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>8.2% Sovereign Compounding + 50% Higher Ed Partial Exit</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#EC489920' }]}>
          <Text style={[styles.badgeText, { color: '#EC4899' }]}>8.2% EEE</Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Annual Deposit (Max ₹1.5L):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={annualDeposit}
            onChangeText={setAnnualDeposit}
            keyboardType="numeric"
            placeholder="150000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Child Age (0-10 Yrs):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={childAge}
            onChangeText={setChildAge}
            keyboardType="numeric"
            placeholder="1"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Total 15Y Deposits</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.totalDeposit15YearsInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>21Y Maturity Corpus</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.maturityCorpusAt21YearsInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>50% Exit at Age 18</Text>
          <Text style={[styles.statValue, { color: '#EC4899' }]}>
            ₹{report.partialWithdrawalEligibleAt18Inr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Annual 80C Tax Saved</Text>
          <Text style={[styles.statValue, { color: '#3B82F6' }]}>
            ₹{report.annualSection80cTaxSavedInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#EC489915', borderColor: '#EC489940' }]}>
        <Ionicons name="sparkles" size={16} color="#EC4899" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.statutorySummary}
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
    backgroundColor: '#EC489920',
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
    marginBottom: 10,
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
