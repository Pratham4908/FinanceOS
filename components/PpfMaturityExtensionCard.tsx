import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluatePpfMaturityExtension } from '@/lib/ppfMaturityExtensionRules';

export const PpfMaturityExtensionCard: React.FC = () => {
  const { colors } = useTheme();
  const [balance, setBalance] = useState('3500000');
  const [isWithContribution, setIsWithContribution] = useState(true);
  const [annualContrib, setAnnualContrib] = useState('150000');

  const report = evaluatePpfMaturityExtension({
    balanceAtMaturity: parseFloat(balance) || 3500000,
    extensionMode: isWithContribution
      ? 'EXTENSION_WITH_CONTRIBUTION'
      : 'EXTENSION_WITHOUT_CONTRIBUTION',
    monthsSinceMaturity: 6,
    annualContributionPlanned: parseFloat(annualContrib) || 150000,
    currentBlockYearsCompleted: 1,
    ppfInterestRatePercent: 7.1,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="time" size={20} color="#0D9488" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>PPF 15Y Maturity Extension Rules</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Form 4 (With Contrib / 60% Cap) vs Auto Default Mode
          </Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#0D948820' }]}>
          <Text style={[styles.badgeText, { color: '#0D9488' }]}>
            {isWithContribution ? 'WITH CONTRIB' : 'WITHOUT CONTRIB'}
          </Text>
        </View>
      </View>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[
            styles.toggleBtn,
            {
              borderColor: colors.border,
              backgroundColor: isWithContribution ? '#0D948820' : 'transparent',
            },
          ]}
          onPress={() => setIsWithContribution(!isWithContribution)}
        >
          <Ionicons
            name={isWithContribution ? 'add-circle' : 'remove-circle'}
            size={16}
            color={isWithContribution ? '#0D9488' : colors.secondary}
          />
          <Text style={[styles.toggleBtnText, { color: colors.text }]}>
            {isWithContribution ? 'Extension WITH Contribution (Form 4)' : 'Extension WITHOUT Contribution'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.gridRow}>
        <View style={[styles.inputHalf, { marginRight: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Maturity Balance (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={balance}
            onChangeText={setBalance}
            keyboardType="numeric"
            placeholder="3500000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={[styles.inputHalf, { marginLeft: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Annual Deposit (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={annualContrib}
            onChangeText={setAnnualContrib}
            keyboardType="numeric"
            placeholder="150000"
            placeholderTextColor={colors.secondary}
            editable={isWithContribution}
          />
        </View>
      </View>

      <View style={[styles.resultBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Max Partial Withdrawal Allowed:</Text>
          <Text style={[styles.statValue, { color: '#0D9488', fontWeight: 'bold' }]}>
            ₹{report.maxWithdrawalAllowedInBlock.toLocaleString()} ({isWithContribution ? '60% Rule 12(2) Cap' : '100% Flexible'})
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Projected Corpus in 5 Years:</Text>
          <Text style={[styles.statValue, { color: '#10B981', fontWeight: 'bold' }]}>
            ₹{report.projectedBalanceAfterFiveYears.toLocaleString()} (7.1% EEE Tax-Free)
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
    backgroundColor: '#0D948815',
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
  toggleRow: {
    marginBottom: 10,
  },
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    gap: 6,
  },
  toggleBtnText: {
    fontSize: 11,
    fontWeight: '600',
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

