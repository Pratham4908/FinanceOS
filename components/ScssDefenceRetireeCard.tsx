import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateScssDefenceRetireeRules } from '@/lib/scssDefenceRetireeRules';

export const ScssDefenceRetireeCard: React.FC = () => {
  const { colors } = useTheme();
  const [age, setAge] = useState('52');
  const [isDefence, setIsDefence] = useState(true);
  const [monthsSinceRetirement, setMonthsSinceRetirement] = useState('0.8');
  const [deposit, setDeposit] = useState('3000000');
  const [monthsCompleted, setMonthsCompleted] = useState('14');

  const report = evaluateScssDefenceRetireeRules({
    retireeAgeYears: parseInt(age, 10) || 50,
    isDefenceServicesPersonnel: isDefence,
    monthsSinceReceiptOfRetirementBenefits: parseFloat(monthsSinceRetirement) || 0.5,
    depositAmount: parseFloat(deposit) || 3000000,
    monthsCompletedSinceAccountOpening: parseInt(monthsCompleted, 10) || 12,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="shield-checkmark" size={20} color="#10B981" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>SCSS Defence Retiree Age 50 Rule</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            1-Month Window & Sovereign 8.2% p.a. Quarterly Payout
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.isEligibleForDefenceRelaxation ? '#10B98120' : '#EF444420' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.isEligibleForDefenceRelaxation ? '#10B981' : '#EF4444' },
            ]}
          >
            {report.isEligibleForDefenceRelaxation ? 'DEFENCE RELAXED' : 'INELIGIBLE'}
          </Text>
        </View>
      </View>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[
            styles.toggleBtn,
            { borderColor: colors.border, backgroundColor: isDefence ? '#10B98120' : 'transparent' },
          ]}
          onPress={() => setIsDefence(!isDefence)}
        >
          <Ionicons
            name={isDefence ? 'checkbox' : 'square-outline'}
            size={18}
            color={isDefence ? '#10B981' : colors.secondary}
          />
          <Text style={[styles.toggleBtnText, { color: colors.text }]}>Retired Defence Services</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.gridRow}>
        <View style={[styles.inputHalf, { marginRight: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Retiree Age (Yrs):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={age}
            onChangeText={setAge}
            keyboardType="numeric"
            placeholder="52"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={[styles.inputHalf, { marginLeft: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Window (Months):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={monthsSinceRetirement}
            onChangeText={setMonthsSinceRetirement}
            keyboardType="numeric"
            placeholder="0.8"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.inputWrap}>
        <Text style={[styles.label, { color: colors.secondary }]}>Deposit Principal (Max ₹30L):</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={deposit}
          onChangeText={setDeposit}
          keyboardType="numeric"
          placeholder="3000000"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <View style={[styles.resultBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Accepted Deposit:</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.acceptedDepositAmount.toLocaleString()} / ₹{report.statutoryMaxLimit.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Quarterly Interest (8.2% p.a.):</Text>
          <Text style={[styles.statValue, { color: '#10B981', fontWeight: 'bold' }]}>
            ₹{report.quarterlyInterestEstimate.toLocaleString()} / qtr
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Premature Penalty:</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            {report.prematurePenaltyPercent}%
          </Text>
        </View>
        <Text style={[styles.advisoryText, { color: colors.secondary }]}>
          {report.regulatoryNotice}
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
  toggleRow: {
    flexDirection: 'row',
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
    fontSize: 12,
    fontWeight: '600',
  },
  gridRow: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  inputHalf: {
    flex: 1,
  },
  inputWrap: {
    marginBottom: 10,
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

