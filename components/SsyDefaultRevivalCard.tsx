import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateSsyDefaultRevival } from '@/lib/ssyDefaultRevivalRules';

export const SsyDefaultRevivalCard: React.FC = () => {
  const { colors } = useTheme();
  const [balance, setBalance] = useState('180000');
  const [defaultYears, setDefaultYears] = useState('3');
  const [currentDeposit, setCurrentDeposit] = useState('5000');

  const report = evaluateSsyDefaultRevival({
    currentAccountBalance: parseFloat(balance) || 180000,
    yearsOfDefaultCount: parseInt(defaultYears, 10) || 3,
    yearsCompletedSinceAccountOpening: 6,
    proposedCurrentYearDepositAmount: parseFloat(currentDeposit) || 5000,
    applicableInterestRatePercent: 8.2,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="heart" size={20} color="#EC4899" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>SSY Default Account Revival</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            ₹50 Penalty + ₹250 Arrears Rule & Sovereign 8.2% Yield
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.accountStatusPostPayment === 'REGULARIZED_ACTIVE' ? '#10B98120' : '#EF444420' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.accountStatusPostPayment === 'REGULARIZED_ACTIVE' ? '#10B981' : '#EF4444' },
            ]}
          >
            {report.accountStatusPostPayment === 'REGULARIZED_ACTIVE' ? 'REVIVED ACTIVE' : 'DEFAULT'}
          </Text>
        </View>
      </View>

      <View style={styles.gridRow}>
        <View style={[styles.inputHalf, { marginRight: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Defaulted Missed Yrs:</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={defaultYears}
            onChangeText={setDefaultYears}
            keyboardType="numeric"
            placeholder="3"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={[styles.inputHalf, { marginLeft: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Fresh Deposit (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={currentDeposit}
            onChangeText={setCurrentDeposit}
            keyboardType="numeric"
            placeholder="5000"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={[styles.resultBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Statutory Penalty (₹50/yr):</Text>
          <Text style={[styles.statValue, { color: '#EF4444', fontWeight: 'bold' }]}>
            ₹{report.totalPenaltyPayable.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Missed Arrears (₹250/yr):</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.totalArrearsPrincipalPayable.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Total Amount to Regularize:</Text>
          <Text style={[styles.statValue, { color: '#10B981', fontWeight: 'bold' }]}>
            ₹{report.totalAmountRequiredToReviveAccount.toLocaleString()}
          </Text>
        </View>
        <Text style={[styles.advisoryText, { color: colors.secondary }]}>
          {report.statutoryAdvisory}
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
    backgroundColor: '#EC489915',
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

