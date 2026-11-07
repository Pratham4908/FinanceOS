import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateSsyNriBanClosure } from '@/lib/ssyNriBanClosureRules';

export const SsyNriBanClosureCard: React.FC = () => {
  const { colors } = useTheme();
  const [balance, setBalance] = useState('800000');
  const [nriDate, setNriDate] = useState('2024-05-01');
  const [noticeDate, setNoticeDate] = useState('2024-05-20');
  const [postDeposits, setPostDeposits] = useState('0');

  const report = evaluateSsyNriBanClosure({
    accountBalanceAtDateOfStatusChange: parseFloat(balance) || 0,
    ssyInterestRatePercent: 8.2,
    dateOfAccountOpening: '2020-01-01',
    dateOfNriStatusAcquisition: nriDate,
    dateOfNoticeToBank: noticeDate,
    subsequentDepositsMadeAfterNriDate: parseFloat(postDeposits) || 0,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="airplane" size={20} color="#EF4444" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>SSY NRI Status Change &amp; Deemed Closure</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Rule 11 (1-Month Notice &amp; POSA Interest Downgrade)
          </Text>
        </View>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Balance at NRI Date (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={balance}
            onChangeText={setBalance}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Post-NRI Deposit (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={postDeposits}
            onChangeText={setPostDeposits}
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>NRI Status Date</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={nriDate}
            onChangeText={setNriDate}
          />
        </View>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Bank Notice Date</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={noticeDate}
            onChangeText={setNoticeDate}
          />
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>30-Day Notice</Text>
          <Text
            style={[
              styles.statValue,
              { color: report.isNoticeWithinStatutoryOneMonthWindow ? '#10B981' : '#EF4444' },
            ]}
          >
            {report.isNoticeWithinStatutoryOneMonthWindow ? 'COMPLIANT' : 'DELAYED'}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Rule 11(1) Window</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Net Refund</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.netPayableToGuardianOrGirlChild.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>POSA Rate till Exit</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Forfeited Interest</Text>
          <Text style={[styles.statValue, { color: '#EF4444' }]}>
            ₹{report.postStatusInterestPenaltyForfeiture.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>SSY Spread Clawback</Text>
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
    backgroundColor: '#EF444420',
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

