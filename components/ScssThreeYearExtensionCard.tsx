import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateScssExtensionRules } from '@/lib/scssThreeYearExtensionRules';

export const ScssThreeYearExtensionCard: React.FC = () => {
  const { colors } = useTheme();
  const [deposit, setDeposit] = useState('3000000');
  const [monthsCompleted, setMonthsCompleted] = useState('14');

  const report = evaluateScssExtensionRules({
    principalDepositAmount: parseFloat(deposit) || 3000000,
    accountInitialMaturityDateIso: '2024-03-31',
    extensionApplicationDateIso: '2024-05-15',
    monthsCompletedInExtensionPeriod: parseInt(monthsCompleted, 10) || 14,
    applicableInterestRatePercent: 8.2,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="shield-checkmark" size={20} color="#10B981" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>SCSS 3-Year Extension Window</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Rule 8 Block Extension & 0% Penalty Exit After 1 Year
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.isPenaltyFreePrematureClosureAllowed ? '#10B98120' : '#F59E0B20' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.isPenaltyFreePrematureClosureAllowed ? '#10B981' : '#F59E0B' },
            ]}
          >
            {report.isPenaltyFreePrematureClosureAllowed ? '0% PENALTY EXIT' : '1% PENALTY TIER'}
          </Text>
        </View>
      </View>

      <View style={styles.gridRow}>
        <View style={[styles.inputHalf, { marginRight: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Principal (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={deposit}
            onChangeText={setDeposit}
            keyboardType="numeric"
            placeholder="3000000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={[styles.inputHalf, { marginLeft: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Extension Months Done:</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={monthsCompleted}
            onChangeText={setMonthsCompleted}
            keyboardType="numeric"
            placeholder="14"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={[styles.resultBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Quarterly Sovereign Payout:</Text>
          <Text style={[styles.statValue, { color: '#10B981', fontWeight: 'bold' }]}>
            ₹{report.quarterlyInterestPayout.toLocaleString()} / qtr (8.2% p.a.)
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Premature Exit Penalty:</Text>
          <Text style={[styles.statValue, { color: report.applicablePrematurePenaltyPercent === 0 ? '#10B981' : '#F59E0B', fontWeight: 'bold' }]}>
            {report.applicablePrematurePenaltyPercent}% {report.applicablePrematurePenaltyPercent === 0 ? '(Penalty Free!)' : ''}
          </Text>
        </View>
        <Text style={[styles.advisoryText, { color: colors.secondary }]}>
          {report.statutoryGuidance}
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
    backgroundColor: '#10B98115',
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

