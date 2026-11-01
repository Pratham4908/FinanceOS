import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateApyPension, ApyMonthlyPensionTier } from '@/lib/apyPensionCalculator';

export const ApyPensionCard: React.FC = () => {
  const { colors } = useTheme();
  const [currentAge, setCurrentAge] = useState('25');
  const [selectedPension, setSelectedPension] = useState<ApyMonthlyPensionTier>(5000);

  const report = calculateApyPension({
    entryAgeYears: parseInt(currentAge, 10) || 25,
    targetMonthlyPensionInr: selectedPension,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="umbrella" size={20} color="#8B5CF6" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Atal Pension Yojana (APY)</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>PFRDA & Central Govt Guaranteed Pension</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: report.isEligibleAgeRange ? '#8B5CF620' : '#DC262620' }]}>
          <Text style={[styles.badgeText, { color: report.isEligibleAgeRange ? '#8B5CF6' : '#EF4444' }]}>
            {report.isEligibleAgeRange ? 'ACTIVE' : 'INELIGIBLE'}
          </Text>
        </View>
      </View>

      <View style={styles.ageRow}>
        <Text style={[styles.label, { color: colors.secondary }]}>Entry Age (18 - 40 yrs):</Text>
        <TextInput
          style={[styles.ageInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={currentAge}
          onChangeText={setCurrentAge}
          keyboardType="numeric"
          maxLength={2}
          placeholder="25"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <Text style={[styles.label, { color: colors.secondary, marginBottom: 6 }]}>Target Monthly Pension (Age 60 onwards):</Text>
      <View style={styles.pensionButtonsRow}>
        {([1000, 2000, 3000, 4000, 5000] as ApyMonthlyPensionTier[]).map((p) => (
          <TouchableOpacity
            key={p}
            style={[
              styles.pensionBtn,
              { borderColor: selectedPension === p ? '#8B5CF6' : colors.border },
              selectedPension === p && { backgroundColor: '#8B5CF620' },
            ]}
            onPress={() => setSelectedPension(p)}
          >
            <Text
              style={[
                styles.pensionBtnText,
                { color: selectedPension === p ? '#8B5CF6' : colors.secondary },
              ]}
            >
              ₹{p / 1000}k
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Monthly Contribution</Text>
          <Text style={[styles.statValue, { color: '#8B5CF6' }]}>
            ₹{report.monthlyContributionInr}/mo
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Guaranteed Corpus</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.guaranteedNomineeCorpusReturnInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#8B5CF615', borderColor: '#8B5CF640' }]}>
        <Ionicons name="information-circle-outline" size={16} color="#8B5CF6" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          Invest ₹{report.totalSubscriberContributionOverTenureInr.toLocaleString('en-IN')} over {report.contributionTenureYears} years. Receive guaranteed ₹{report.targetMonthlyPensionInr.toLocaleString('en-IN')}/mo lifelong, plus ₹{report.guaranteedNomineeCorpusReturnInr.toLocaleString('en-IN')} nominee corpus!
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
  ageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  label: {
    fontSize: 11,
    fontWeight: '500',
  },
  ageInput: {
    width: 60,
    height: 36,
    borderWidth: 1,
    borderRadius: 8,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '600',
  },
  pensionButtonsRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 12,
  },
  pensionBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  pensionBtnText: {
    fontSize: 12,
    fontWeight: '600',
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
