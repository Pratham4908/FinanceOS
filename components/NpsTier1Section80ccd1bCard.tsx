import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateNpsTier1Section80ccd1b } from '@/lib/npsTier1Section80ccd1b';

export const NpsTier1Section80ccd1bCard: React.FC = () => {
  const { colors } = useTheme();
  const [contribution, setContribution] = useState('50000');
  const [age, setAge] = useState('30');

  const report = calculateNpsTier1Section80ccd1b({
    annualContributionInr: parseFloat(contribution) || 50000,
    currentAgeYears: parseInt(age, 10) || 30,
    retirementAgeYears: 60,
    expectedAnnualReturnPct: 10.0,
    taxSlabRatePct: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="pie-chart" size={20} color="#6366F1" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>NPS Tier-1 Sec 80CCD(1B) Shield</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>₹50,000 Exclusive Tax Deduction Over &amp; Above Sec 80C</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#10B98120' }]}>
          <Text style={[styles.badgeText, { color: '#10B981' }]}>+₹50k Shield</Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Annual Contribution (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={contribution}
            onChangeText={setContribution}
            keyboardType="numeric"
            placeholder="50000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Current Age:</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={age}
            onChangeText={setAge}
            keyboardType="numeric"
            placeholder="30"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Annual Tax Saved</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.annualTaxSavedInr.toLocaleString('en-IN')} / yr
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Corpus at Age 60</Text>
          <Text style={[styles.statValue, { color: '#6366F1' }]}>
            ₹{report.projectedRetirementCorpusAt60Inr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>60% Tax-Free Lump Sum</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.taxFreeLumpSum60PctInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Monthly Pension</Text>
          <Text style={[styles.statValue, { color: '#6366F1' }]}>
            ₹{report.estimatedMonthlyPensionAt60Inr.toLocaleString('en-IN')} / mo
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#6366F115', borderColor: '#6366F140' }]}>
        <Ionicons name="sparkles" size={16} color="#6366F1" />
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
    backgroundColor: '#6366F120',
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
