import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluatePotdPrematureWithdrawal } from '@/lib/potdPrematureRules';

export const PotdPrematureCard: React.FC = () => {
  const { colors } = useTheme();
  const [depositAmount, setDepositAmount] = useState('100000');
  const [monthsCompleted, setMonthsCompleted] = useState('9');
  const [claimed80C, setClaimed80C] = useState(true);

  const report = evaluatePotdPrematureWithdrawal({
    depositAmount: parseFloat(depositAmount) || 100000,
    tenorYears: 5,
    claimed80C,
    monthsCompleted: parseInt(monthsCompleted, 10) || 9,
    contractRate: 7.5,
    posaRate: 4.0,
    completedTenorRate: 6.9,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="time" size={20} color="#F59E0B" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>POTD Premature Rules & 80C Clawback</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Post Office 5-Yr Lock-in & Penalty Radar
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            {
              backgroundColor:
                report.statusBadge === 'BLOCKED'
                  ? '#EF444420'
                  : report.statusBadge === 'MATURED'
                  ? '#10B98120'
                  : '#F59E0B20',
            },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              {
                color:
                  report.statusBadge === 'BLOCKED'
                    ? '#EF4444'
                    : report.statusBadge === 'MATURED'
                    ? '#10B981'
                    : '#F59E0B',
              },
            ]}
          >
            {report.statusBadge}
          </Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Deposit (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={depositAmount}
            onChangeText={setDepositAmount}
            keyboardType="numeric"
            placeholder="100000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Months Held:</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={monthsCompleted}
            onChangeText={setMonthsCompleted}
            keyboardType="numeric"
            placeholder="9"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <TouchableOpacity
        style={[styles.toggleRow, { backgroundColor: colors.background }]}
        onPress={() => setClaimed80C(!claimed80C)}
      >
        <Ionicons
          name={claimed80C ? 'checkbox' : 'square-outline'}
          size={18}
          color={claimed80C ? '#F59E0B' : colors.secondary}
        />
        <Text style={[styles.toggleText, { color: colors.text }]}>Claimed Section 80C Tax Deduction</Text>
      </TouchableOpacity>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Effective Yield</Text>
          <Text style={[styles.statValue, { color: report.effectiveInterestRate > 0 ? '#10B981' : '#EF4444' }]}>
            {report.effectiveInterestRate}% p.a.
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Penalty Applied</Text>
          <Text style={[styles.statValue, { color: '#EF4444' }]}>
            {report.penaltyPercentage}% p.a.
          </Text>
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Gross Payout</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.grossRedemptionAmount.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>80C Clawback Taxable</Text>
          <Text style={[styles.statValue, { color: report.is80CReversed ? '#EF4444' : '#10B981' }]}>
            {report.is80CReversed ? `₹${report.clawbackTaxableAmount.toLocaleString('en-IN')}` : '₹0'}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#F59E0B15', borderColor: '#F59E0B40' }]}>
        <Ionicons name="information-circle" size={16} color="#F59E0B" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.ruleSummary}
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
    backgroundColor: '#F59E0B20',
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
    gap: 10,
    marginBottom: 10,
  },
  flexHalf: {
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
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 13,
    fontWeight: '600',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 8,
    gap: 8,
    marginBottom: 12,
  },
  toggleText: {
    fontSize: 12,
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
