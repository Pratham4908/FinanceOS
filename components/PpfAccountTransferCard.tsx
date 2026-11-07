import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluatePpfTransferRules } from '@/lib/ppfAccountTransferRules';

export const PpfAccountTransferCard: React.FC = () => {
  const { colors } = useTheme();
  const [balance, setBalance] = useState('650000');
  const [openingYear, setOpeningYear] = useState('2018');
  const [hasLoan, setHasLoan] = useState(false);
  const [isAuthorized, setIsAuthorized] = useState(true);

  const report = evaluatePpfTransferRules({
    standingBalanceAmount: parseFloat(balance) || 0,
    originalAccountOpeningYear: parseInt(openingYear, 10) || 2018,
    currentYear: 2024,
    originInstitution: 'POST_OFFICE',
    destinationInstitution: 'PUBLIC_SECTOR_BANK',
    isAuthorizedPpfAgencyBank: isAuthorized,
    hasPendingPpfLoanOutstanding: hasLoan,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="repeat" size={20} color="#06B6D4" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>PPF Post Office / Bank Transfer</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Rule 12 Zero-Fee Portability &amp; Seniority Preservation
          </Text>
        </View>
      </View>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[styles.toggleBtn, isAuthorized && { backgroundColor: '#06B6D4' }]}
          onPress={() => setIsAuthorized(!isAuthorized)}
        >
          <Text style={[styles.toggleText, isAuthorized && styles.toggleTextActive]}>
            {isAuthorized ? '✓ Authorized Agency Bank' : 'Unauthorized Bank (Blocked)'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.toggleBtn, hasLoan && { backgroundColor: '#F59E0B' }]}
          onPress={() => setHasLoan(!hasLoan)}
        >
          <Text style={[styles.toggleText, hasLoan && styles.toggleTextActive]}>
            {hasLoan ? 'Active Loan Running' : 'No Outstanding Loan'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Standing Balance (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={balance}
            onChangeText={setBalance}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Opening FY Year</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={openingYear}
            onChangeText={setOpeningYear}
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Transfer Fee</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>₹0 FREE</Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Rule 12 Mandate</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Maturity Year</Text>
          <Text style={[styles.statValue, { color: '#06B6D4' }]}>
            {report.effectiveMaturityYear}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Seniority Preserved</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Partial Exit</Text>
          <Text
            style={[
              styles.statValue,
              { color: report.isPartialWithdrawalEligibilityPreserved ? '#10B981' : '#EF4444' },
            ]}
          >
            {report.isPartialWithdrawalEligibilityPreserved ? 'ACTIVE' : 'LOCKED'}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Yr 7+ Facility</Text>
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
    backgroundColor: '#06B6D420',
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
    fontSize: 11,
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

