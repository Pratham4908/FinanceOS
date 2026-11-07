import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluatePomisAccountConversion } from '@/lib/pomisJointTransferRules';

export const PomisJointTransferCard: React.FC = () => {
  const { colors } = useTheme();
  const [targetHolders, setTargetHolders] = useState<1 | 2 | 3>(2);
  const [existingDeposit, setExistingDeposit] = useState('900000');
  const [secondaryDeposit, setSecondaryDeposit] = useState('600000');

  const report = evaluatePomisAccountConversion({
    conversionType: targetHolders > 1 ? 'SINGLE_TO_JOINT' : 'JOINT_TO_SINGLE',
    existingPrincipalDeposit: parseFloat(existingDeposit) || 900000,
    newSecondaryDepositAmount: parseFloat(secondaryDeposit) || 0,
    currentNumberOfHolders: 1,
    targetNumberOfHolders: targetHolders,
    interestRatePercent: 7.4,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="people" size={20} color="#0284C7" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>POMIS Single to Joint Conversion</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            ₹15 Lakhs Cap Expansion & Equal Monthly Yield Split
          </Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#0284C720' }]}>
          <Text style={[styles.badgeText, { color: '#0284C7' }]}>
            {targetHolders === 1 ? 'SINGLE ₹9L' : `JOINT ${targetHolders} ₹15L`}
          </Text>
        </View>
      </View>

      <View style={styles.holdersSelectorRow}>
        {([1, 2, 3] as const).map((count) => (
          <TouchableOpacity
            key={count}
            style={[
              styles.holderBtn,
              {
                borderColor: colors.border,
                backgroundColor: targetHolders === count ? '#0284C720' : 'transparent',
              },
            ]}
            onPress={() => setTargetHolders(count)}
          >
            <Text
              style={[
                styles.holderBtnText,
                { color: targetHolders === count ? '#0284C7' : colors.text },
              ]}
            >
              {count === 1 ? 'Single Holder' : `${count} Joint Holders`}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.gridRow}>
        <View style={[styles.inputHalf, { marginRight: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Existing Deposit (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={existingDeposit}
            onChangeText={setExistingDeposit}
            keyboardType="numeric"
            placeholder="900000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={[styles.inputHalf, { marginLeft: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Added Secondary (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={secondaryDeposit}
            onChangeText={setSecondaryDeposit}
            keyboardType="numeric"
            placeholder="600000"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={[styles.resultBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Statutory Cap:</Text>
          <Text style={[styles.statValue, { color: colors.text, fontWeight: 'bold' }]}>
            ₹{report.statutoryLimitPerAccount.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Accepted Deposit:</Text>
          <Text style={[styles.statValue, { color: '#10B981', fontWeight: 'bold' }]}>
            ₹{report.acceptedTotalDeposit.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Total Combined Monthly Payout:</Text>
          <Text style={[styles.statValue, { color: '#0284C7', fontWeight: 'bold' }]}>
            ₹{report.totalMonthlyPayoutCombined.toLocaleString()} / mo
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Payout Per Joint Holder:</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{(report.monthlyInterestPerHolder[0]?.monthlyPayout || 0).toLocaleString()} / mo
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
    backgroundColor: '#0284C715',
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
  holdersSelectorRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  holderBtn: {
    flex: 1,
    paddingVertical: 6,
    paddingHorizontal: 6,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  holderBtnText: {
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

