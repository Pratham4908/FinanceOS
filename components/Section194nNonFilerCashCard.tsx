import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSection194nCashTds } from '@/lib/section194nNonFilerCashTdsRules';

export const Section194nNonFilerCashCard: React.FC = () => {
  const { colors } = useTheme();
  const [currentWithdrawal, setCurrentWithdrawal] = useState('3000000');
  const [priorWithdrawal, setPriorWithdrawal] = useState('1500000');
  const [hasFiled3Yrs, setHasFiled3Yrs] = useState(false);

  const report = calculateSection194nCashTds({
    currentCashWithdrawalAmount: parseFloat(currentWithdrawal) || 0,
    aggregateCashWithdrawnInFySoFar: parseFloat(priorWithdrawal) || 0,
    hasFiledItrForPreceding3Years: hasFiled3Yrs,
    isExemptEntityGovtOrBank: false,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="cash" size={20} color="#DC2626" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 194N Non-Filer Cash TDS</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            ₹20L Slashed Threshold &amp; 2% / 5% Punitive Bank Withholding
          </Text>
        </View>
      </View>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[styles.toggleBtn, hasFiled3Yrs && { backgroundColor: '#10B981' }]}
          onPress={() => setHasFiled3Yrs(!hasFiled3Yrs)}
        >
          <Text style={[styles.toggleText, hasFiled3Yrs && styles.toggleTextActive]}>
            {hasFiled3Yrs ? '✓ Filed 3 Yrs ITR (₹1 Cr Threshold)' : 'Non-Filer Proviso (₹20L Threshold)'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Current Withdrawal (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={currentWithdrawal}
            onChangeText={setCurrentWithdrawal}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Prior Cash in FY (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={priorWithdrawal}
            onChangeText={setPriorWithdrawal}
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Threshold Floor</Text>
          <Text style={[styles.statValue, { color: '#DC2626' }]}>
            ₹{(report.applicableThreshold / 100000).toFixed(0)}L
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>
            {report.punitiveNonFilerStatusApplied ? 'Punitive Proviso' : 'Standard Cap'}
          </Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>TDS Withheld</Text>
          <Text style={[styles.statValue, { color: '#EF4444' }]}>
            ₹{report.totalTdsAmountToDeduct.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>
            {report.tdsTier5PercentAmount > 0 ? '2% + 5% Mixed' : '2% Bracket'}
          </Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Net Cash Given</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.netCashDisbursedToCustomer.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Over Counter</Text>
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
    backgroundColor: '#DC262620',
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

