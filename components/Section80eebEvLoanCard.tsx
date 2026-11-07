import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSection80eebEvDeduction } from '@/lib/section80eebEvLoanDeduction';

export const Section80eebEvLoanCard: React.FC = () => {
  const { colors } = useTheme();
  const [interestPaid, setInterestPaid] = useState('165000');
  const [isOldRegime, setIsOldRegime] = useState(true);

  const report = calculateSection80eebEvDeduction({
    loanSanctionDateIso: '2022-09-15',
    isElectricVehicle: true,
    isIndividualBorrower: true,
    isClaimedAsBusinessExpenseUnderSec36Or37: false,
    annualInterestPaidInFy: parseFloat(interestPaid) || 165000,
    taxRegime: isOldRegime ? 'OLD_TAX_REGIME' : 'NEW_TAX_REGIME',
    taxpayerSlabRatePercent: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="flash" size={20} color="#10B981" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 80EEB EV Loan Interest Shield</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            ₹1.5 Lakhs Annual Deduction for Electric Vehicles
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.isEligibleForDeduction ? '#10B98120' : '#EF444420' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.isEligibleForDeduction ? '#10B981' : '#EF4444' },
            ]}
          >
            {report.isEligibleForDeduction ? '80EEB ACTIVE' : 'INELIGIBLE'}
          </Text>
        </View>
      </View>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[
            styles.toggleBtn,
            { borderColor: colors.border, backgroundColor: isOldRegime ? '#10B98120' : 'transparent' },
          ]}
          onPress={() => setIsOldRegime(!isOldRegime)}
        >
          <Ionicons
            name={isOldRegime ? 'checkbox' : 'square-outline'}
            size={16}
            color={isOldRegime ? '#10B981' : colors.secondary}
          />
          <Text style={[styles.toggleBtnText, { color: colors.text }]}>
            {isOldRegime ? 'Old Tax Regime (Eligible)' : 'New Regime (Barred)'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputWrap}>
        <Text style={[styles.label, { color: colors.secondary }]}>Annual EV Loan Interest Paid (₹):</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={interestPaid}
          onChangeText={setInterestPaid}
          keyboardType="numeric"
          placeholder="165000"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <View style={[styles.resultBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Statutory Cap:</Text>
          <Text style={[styles.statValue, { color: colors.text, fontWeight: 'bold' }]}>
            ₹{report.statutoryMaxCap.toLocaleString()} / year
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Approved 80EEB Deduction:</Text>
          <Text style={[styles.statValue, { color: '#10B981', fontWeight: 'bold' }]}>
            ₹{report.approvedDeductionAmount.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Tax Saved (~31.2% slab):</Text>
          <Text style={[styles.statValue, { color: '#10B981', fontWeight: 'bold' }]}>
            ₹{report.taxSavedEstimate.toLocaleString()}
          </Text>
        </View>
        <Text style={[styles.advisoryText, { color: colors.secondary }]}>
          {report.complianceReason}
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

