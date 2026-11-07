import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateScssSection194aTds } from '@/lib/scssSection194aTdsFloor';

export const ScssSection194aTdsFloorCard: React.FC = () => {
  const { colors } = useTheme();
  const [deposit, setDeposit] = useState('1500000');
  const [hasForm15h, setHasForm15h] = useState(false);

  const report = calculateScssSection194aTds({
    seniorCitizenAgeYears: 65,
    annualScssDepositAmount: parseFloat(deposit) || 1500000,
    interestRatePercent: 8.2,
    hasSubmittedForm15h: hasForm15h,
    hasValidPan: true,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="card" size={20} color="#0284C7" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>SCSS Sec 194A ₹50k TDS Floor</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Senior Citizen Post Office 10% Withholding & Form 15H Shield
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.isTdsApplicable ? '#EF444420' : '#10B98120' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.isTdsApplicable ? '#EF4444' : '#10B981' },
            ]}
          >
            {report.isForm15hEffective
              ? 'FORM 15H ZERO TDS'
              : report.isTdsApplicable
              ? '10% TDS'
              : 'EXEMPT'}
          </Text>
        </View>
      </View>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[
            styles.toggleBtn,
            { borderColor: colors.border, backgroundColor: hasForm15h ? '#10B98120' : 'transparent' },
          ]}
          onPress={() => setHasForm15h(!hasForm15h)}
        >
          <Ionicons
            name={hasForm15h ? 'shield-checkmark' : 'square-outline'}
            size={16}
            color={hasForm15h ? '#10B981' : colors.secondary}
          />
          <Text style={[styles.toggleBtnText, { color: colors.text }]}>
            {hasForm15h ? 'Form 15H Submitted (Zero TDS)' : 'No Form 15H Submitted'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputWrap}>
        <Text style={[styles.label, { color: colors.secondary }]}>SCSS Deposit Principal (₹):</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={deposit}
          onChangeText={setDeposit}
          keyboardType="numeric"
          placeholder="1500000"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <View style={[styles.resultBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Annual Interest (8.2% p.a.):</Text>
          <Text style={[styles.statValue, { color: colors.text, fontWeight: 'bold' }]}>
            ₹{report.totalAnnualInterestEarned.toLocaleString()} (Threshold: ₹{report.statutoryTdsExemptionThreshold.toLocaleString()})
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>TDS Amount Withheld:</Text>
          <Text style={[styles.statValue, { color: report.isTdsApplicable ? '#EF4444' : '#10B981', fontWeight: 'bold' }]}>
            ₹{report.totalTdsDeductibleAmount.toLocaleString()} ({report.tdsRatePercent}%)
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Net Quarterly Payout:</Text>
          <Text style={[styles.statValue, { color: '#0284C7', fontWeight: 'bold' }]}>
            ₹{report.quarterlyNetPayout.toLocaleString()} / qtr
          </Text>
        </View>
        <Text style={[styles.advisoryText, { color: colors.secondary }]}>
          {report.statutoryComplianceAdvisory}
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

