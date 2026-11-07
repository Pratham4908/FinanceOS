import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateMsscMahilaSammanRules } from '@/lib/msscMahilaSammanRules';

export const MsscMahilaSammanCard: React.FC = () => {
  const { colors } = useTheme();
  const [deposit, setDeposit] = useState('200000');
  const [priorDeposit, setPriorDeposit] = useState('0');
  const [isFemale, setIsFemale] = useState(true);
  const [months, setMonths] = useState('24');
  const [taxRate, setTaxRate] = useState('20');

  const report = calculateMsscMahilaSammanRules({
    depositAmount: parseFloat(deposit) || 0,
    priorMsscInvestmentsTotal: parseFloat(priorDeposit) || 0,
    isAccountHolderFemaleOrMinorGirl: isFemale,
    monthsActiveBeforeExit: parseInt(months, 10) || 24,
    investorMarginalTaxRatePercent: parseFloat(taxRate) || 20,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="woman" size={20} color="#EC4899" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Mahila Samman (MSSC) 7.5% Yield</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            ₹2L Cap, Compounded Quarterly &amp; No TDS Notification 27/2023
          </Text>
        </View>
      </View>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[styles.toggleBtn, isFemale && { backgroundColor: '#EC4899' }]}
          onPress={() => setIsFemale(!isFemale)}
        >
          <Text style={[styles.toggleText, isFemale && styles.toggleTextActive]}>
            {isFemale ? '✓ Female / Minor Girl Holder' : 'Male Applicant (Ineligible)'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Deposit (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={deposit}
            onChangeText={setDeposit}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Existing MSSC (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={priorDeposit}
            onChangeText={setPriorDeposit}
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Gross Maturity</Text>
          <Text style={[styles.statValue, { color: '#EC4899' }]}>
            ₹{report.maturityGrossAmount.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>
            Int: ₹{report.totalInterestEarned.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>TDS Status</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>0% TDS</Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>CBDT Notif 27/2023</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>40% Partial Exit</Text>
          <Text style={[styles.statValue, { color: '#3B82F6' }]}>
            ₹{report.maxPermissiblePartialWithdrawal.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Eligible post 1-Yr</Text>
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
    backgroundColor: '#EC489920',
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
    marginBottom: 10,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 8,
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

