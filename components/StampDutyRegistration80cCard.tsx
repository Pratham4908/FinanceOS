import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateStampDutySection80c } from '@/lib/stampDutyRegistration80c';

export const StampDutyRegistration80cCard: React.FC = () => {
  const { colors } = useTheme();
  const [stampDuty, setStampDuty] = useState('280000');
  const [regFee, setRegFee] = useState('30000');
  const [principalRepay, setPrincipalRepay] = useState('120000');
  const [isPossessionHandedOver, setIsPossessionHandedOver] = useState(true);
  const [isTransferredWithin5Yrs, setIsTransferredWithin5Yrs] = useState(false);

  const report = evaluateStampDutySection80c({
    stampDutyPaidInFy: parseFloat(stampDuty) || 280000,
    registrationFeesPaidInFy: parseFloat(regFee) || 30000,
    homeLoanPrincipalRepaymentInFy: parseFloat(principalRepay) || 0,
    otherSection80cInvestments: 0,
    isPropertyUnderConstructionOrPossessionHandedOver: isPossessionHandedOver
      ? 'POSSESSION_OBTAINED'
      : 'UNDER_CONSTRUCTION',
    isTransferredWithin5YearsOfPossession: isTransferredWithin5Yrs,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="home" size={20} color="#14B8A6" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 80C Stamp Duty & 5Y Clawback</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Section 80C(2)(xviii) ₹1.5L Stack & Sec 80C(5) Sentinel
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.isClawbackTriggered ? '#EF444420' : '#10B98120' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.isClawbackTriggered ? '#EF4444' : '#10B981' },
            ]}
          >
            {report.isClawbackTriggered ? 'CLAWBACK RISK' : 'CLAIMABLE'}
          </Text>
        </View>
      </View>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[
            styles.toggleBtn,
            {
              borderColor: colors.border,
              backgroundColor: isPossessionHandedOver ? '#14B8A620' : 'transparent',
            },
          ]}
          onPress={() => setIsPossessionHandedOver(!isPossessionHandedOver)}
        >
          <Ionicons
            name={isPossessionHandedOver ? 'key' : 'construct'}
            size={16}
            color={isPossessionHandedOver ? '#14B8A6' : colors.secondary}
          />
          <Text style={[styles.toggleBtnText, { color: colors.text }]}>
            {isPossessionHandedOver ? 'Possession Obtained' : 'Under Construction'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.toggleBtn,
            {
              borderColor: colors.border,
              backgroundColor: isTransferredWithin5Yrs ? '#EF444420' : 'transparent',
            },
          ]}
          onPress={() => setIsTransferredWithin5Yrs(!isTransferredWithin5Yrs)}
        >
          <Ionicons
            name={isTransferredWithin5Yrs ? 'warning' : 'shield-checkmark'}
            size={16}
            color={isTransferredWithin5Yrs ? '#EF4444' : colors.secondary}
          />
          <Text style={[styles.toggleBtnText, { color: colors.text }]}>
            Sold within 5 Yrs
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.gridRow}>
        <View style={[styles.inputHalf, { marginRight: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Stamp Duty (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={stampDuty}
            onChangeText={setStampDuty}
            keyboardType="numeric"
            placeholder="280000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={[styles.inputHalf, { marginLeft: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Registration Fee (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={regFee}
            onChangeText={setRegFee}
            keyboardType="numeric"
            placeholder="30000"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={[styles.resultBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Stamp + Reg Fees Paid:</Text>
          <Text style={[styles.statValue, { color: colors.text, fontWeight: 'bold' }]}>
            ₹{report.totalStampDutyAndRegistrationPaid.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Approved 80C Deduction:</Text>
          <Text style={[styles.statValue, { color: '#10B981', fontWeight: 'bold' }]}>
            ₹{report.effectiveDeductionClaimed.toLocaleString()} / ₹{report.statutorySection80cCeiling.toLocaleString()}
          </Text>
        </View>
        {report.isClawbackTriggered && (
          <View style={styles.statRow}>
            <Text style={[styles.statLabel, { color: '#EF4444' }]}>Clawed-back Taxable Income:</Text>
            <Text style={[styles.statValue, { color: '#EF4444', fontWeight: 'bold' }]}>
              +₹{report.clawbackTaxableAmountDeemedIncome.toLocaleString()}
            </Text>
          </View>
        )}
        <Text style={[styles.advisoryText, { color: colors.secondary }]}>
          {report.complianceGuidance}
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
    backgroundColor: '#14B8A615',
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
    gap: 8,
    marginBottom: 10,
  },
  toggleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 6,
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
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

