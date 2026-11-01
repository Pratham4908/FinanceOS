import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculatePpfPartialWithdrawal7thYear } from '@/lib/ppfPartialWithdrawal7thYear';

export const PpfPartialWithdrawalCard: React.FC = () => {
  const { colors } = useTheme();
  const [yearNum, setYearNum] = useState('7');
  const [t1Balance, setT1Balance] = useState('950000');
  const [t4Balance, setT4Balance] = useState('400000');

  const report = calculatePpfPartialWithdrawal7thYear({
    currentFinancialYearNumber: parseInt(yearNum, 10) || 7,
    balanceEndOfPrecedingYearInr: parseFloat(t1Balance) || 950000,
    balanceEndOf4thPrecedingYearInr: parseFloat(t4Balance) || 400000,
    outstandingLoanBalanceInr: 0,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="shield-checkmark" size={20} color="#10B981" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>PPF 7th Year Partial Withdrawal</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>50% Statutory Liquidity Exit (100% Tax-Free EEE)</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#10B98120' }]}>
          <Text style={[styles.badgeText, { color: '#10B981' }]}>50% Cap</Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Current PPF Year (7+):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={yearNum}
            onChangeText={setYearNum}
            keyboardType="numeric"
            placeholder="7"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>T-4 Balance (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={t4Balance}
            onChangeText={setT4Balance}
            keyboardType="numeric"
            placeholder="400000"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.inputWrap}>
        <Text style={[styles.label, { color: colors.secondary }]}>T-1 Balance (Immediate Preceding Year) (₹):</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={t1Balance}
          onChangeText={setT1Balance}
          keyboardType="numeric"
          placeholder="950000"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Lesser Benchmark</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.benchmarkLesserBalanceInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Permissible Withdrawal</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.maximumPermissibleWithdrawalInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#10B98115', borderColor: '#10B98140' }]}>
        <Ionicons name="sparkles" size={16} color="#10B981" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.statutoryAdvisory}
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
    backgroundColor: '#10B98120',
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
    fontSize: 11,
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  inputWrap: {
    marginBottom: 10,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 10,
  },
  flexHalf: {
    flex: 1,
  },
  label: {
    fontSize: 11,
    marginBottom: 4,
    fontWeight: '500',
  },
  input: {
    height: 40,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    fontSize: 14,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  statBox: {
    flex: 1,
    padding: 10,
    borderRadius: 8,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '600',
  },
  statValue: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 4,
  },
  advisoryBox: {
    flexDirection: 'row',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    gap: 8,
    alignItems: 'flex-start',
  },
  advisoryText: {
    fontSize: 11,
    flex: 1,
    lineHeight: 16,
  },
});
