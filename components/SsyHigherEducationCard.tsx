import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateSsyHigherEducationWithdrawal } from '@/lib/ssyHigherEducationWithdrawal';

export const SsyHigherEducationCard: React.FC = () => {
  const { colors } = useTheme();
  const [balance, setBalance] = useState('2000000');
  const [requestedAmount, setRequestedAmount] = useState('800000');
  const [age, setAge] = useState('18');
  const [hasAdmission, setHasAdmission] = useState(true);
  const [isInstallments, setIsInstallments] = useState(false);

  const report = evaluateSsyHigherEducationWithdrawal({
    girlAgeAtApplication: parseInt(age, 10) || 18,
    hasPassed10thStandard: true,
    precedingFinancialYearClosingBalance: parseFloat(balance) || 2000000,
    requestedWithdrawalAmount: parseFloat(requestedAmount) || 800000,
    hasConfirmedAdmissionOrFeeSlip: hasAdmission,
    chosenPayoutMode: isInstallments ? 'ANNUAL_INSTALLMENTS_5_YEARS' : 'LUMP_SUM_SINGLE',
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="school" size={20} color="#EC4899" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>SSY Higher Education 50% Withdrawal</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Rule 8 Preceding FY Balance Cap & Installment Mode
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.isWithdrawalPermitted ? '#10B98120' : '#EF444420' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.isWithdrawalPermitted ? '#10B981' : '#EF4444' },
            ]}
          >
            {report.isWithdrawalPermitted ? 'APPROVED' : 'BLOCKED'}
          </Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>FY Balance (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={balance}
            onChangeText={setBalance}
            keyboardType="numeric"
            placeholder="2000000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>Request (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={requestedAmount}
            onChangeText={setRequestedAmount}
            keyboardType="numeric"
            placeholder="800000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>Girl Age:</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={age}
            onChangeText={setAge}
            keyboardType="numeric"
            placeholder="18"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <TouchableOpacity
        style={[styles.toggleRow, { backgroundColor: colors.background }]}
        onPress={() => setHasAdmission(!hasAdmission)}
      >
        <Ionicons
          name={hasAdmission ? 'checkbox' : 'square-outline'}
          size={16}
          color={hasAdmission ? '#EC4899' : colors.secondary}
        />
        <Text style={[styles.toggleText, { color: colors.text }]}>Confirmed Admission Offer / College Fee Slip</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.toggleRow, { backgroundColor: colors.background }]}
        onPress={() => setIsInstallments(!isInstallments)}
      >
        <Ionicons
          name={isInstallments ? 'checkbox' : 'square-outline'}
          size={16}
          color={isInstallments ? '#EC4899' : colors.secondary}
        />
        <Text style={[styles.toggleText, { color: colors.text }]}>Payout in 5 Equal Annual Installments (Rule 8)</Text>
      </TouchableOpacity>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Max Cap (50%)</Text>
          <Text style={[styles.statValue, { color: '#EC4899' }]}>
            ₹{report.maxPermissibleWithdrawal.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Approved Payout</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.approvedWithdrawalAmount.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: report.isWithdrawalPermitted ? '#10B98115' : '#EF444415', borderColor: report.isWithdrawalPermitted ? '#10B98140' : '#EF444440' }]}>
        <Ionicons name={report.isWithdrawalPermitted ? 'checkmark-circle' : 'close-circle'} size={16} color={report.isWithdrawalPermitted ? '#10B981' : '#EF4444'} />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.eligibilityNotes}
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
    backgroundColor: '#EC489920',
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
    fontSize: 11,
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  inputRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  flexThird: {
    flex: 1,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    fontSize: 12.5,
    fontWeight: '600',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 8,
    gap: 8,
    marginBottom: 8,
  },
  toggleText: {
    fontSize: 11,
    fontWeight: '600',
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  statBox: {
    flex: 1,
    padding: 10,
    borderRadius: 10,
  },
  statLabel: {
    fontSize: 10.5,
    fontWeight: '600',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 13,
    fontWeight: '700',
  },
  advisoryBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    gap: 8,
    marginTop: 4,
  },
  advisoryText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 16,
  },
});
