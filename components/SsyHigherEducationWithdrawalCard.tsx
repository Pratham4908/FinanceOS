import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateSsyHigherEducationWithdrawal } from '@/lib/ssyHigherEducationWithdrawalRules';

export const SsyHigherEducationWithdrawalCard: React.FC = () => {
  const { colors } = useTheme();
  const [childAge, setChildAge] = useState('18');
  const [passed10th, setPassed10th] = useState(true);
  const [fyBalance, setFyBalance] = useState('1200000');
  const [collegeFee, setCollegeFee] = useState('450000');
  const [hasAdmissionOffer, setHasAdmissionOffer] = useState(true);
  const [isLumpSum, setIsLumpSum] = useState(true);

  const report = evaluateSsyHigherEducationWithdrawal({
    girlChildAge: parseInt(childAge, 10) || 18,
    hasPassedClass10: passed10th,
    balanceAtEndOfPrecedingFy: parseFloat(fyBalance) || 0,
    actualCollegeAdmissionFeeRequired: parseFloat(collegeFee) || 0,
    hasConfirmedAdmissionOfferOrFeeSlip: hasAdmissionOffer,
    withdrawalMode: isLumpSum ? 'LUMP_SUM' : 'FIVE_ANNUAL_INSTALLMENTS',
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="school" size={20} color="#3B82F6" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>SSY Higher Education 50% Rule</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Rule 8 (Age 18 / 10th Pass &amp; Preceding FY Cap)
          </Text>
        </View>
      </View>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[styles.toggleBtn, passed10th && { backgroundColor: '#3B82F6' }]}
          onPress={() => setPassed10th(!passed10th)}
        >
          <Text style={[styles.toggleText, passed10th && styles.toggleTextActive]}>
            {passed10th ? '✓ Passed Class 10' : 'Below Class 10'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.toggleBtn, hasAdmissionOffer && { backgroundColor: '#10B981' }]}
          onPress={() => setHasAdmissionOffer(!hasAdmissionOffer)}
        >
          <Text style={[styles.toggleText, hasAdmissionOffer && styles.toggleTextActive]}>
            {hasAdmissionOffer ? '✓ Fee Slip / Offer' : 'No Documentation'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Preceding FY Balance (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={fyBalance}
            onChangeText={setFyBalance}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>College Fee (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={collegeFee}
            onChangeText={setCollegeFee}
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>50% Stat Cap</Text>
          <Text style={[styles.statValue, { color: '#3B82F6' }]}>
            ₹{report.statutoryMax50PercentCap.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Preceding FY Limit</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Approved Payout</Text>
          <Text
            style={[
              styles.statValue,
              { color: report.isEligibleForWithdrawal ? '#10B981' : '#EF4444' },
            ]}
          >
            ₹{report.actualPermissibleWithdrawal.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Sec 10(11A) Tax Free</Text>
        </View>
      </View>

      <Text style={[styles.guidance, { color: colors.secondary }]}>{report.complianceGuidance}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 8,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#3B82F620',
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
    fontSize: 12,
    marginTop: 2,
  },
  toggleRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: '#88888820',
    alignItems: 'center',
  },
  toggleText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
  },
  toggleTextActive: {
    color: '#fff',
  },
  inputGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  inputItem: {
    flex: 1,
  },
  label: {
    fontSize: 11,
    fontWeight: '500',
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 13,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  statBox: {
    flex: 1,
    padding: 8,
    borderRadius: 10,
    backgroundColor: '#88888810',
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '500',
  },
  statValue: {
    fontSize: 14,
    fontWeight: '700',
    marginVertical: 2,
  },
  statSub: {
    fontSize: 9,
    textAlign: 'center',
  },
  guidance: {
    fontSize: 11,
    lineHeight: 16,
    fontStyle: 'italic',
  },
});

