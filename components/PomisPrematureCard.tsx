import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluatePomisPrematureEncashment } from '@/lib/pomisPrematureDeduction';

export const PomisPrematureCard: React.FC = () => {
  const { colors } = useTheme();
  const [deposit, setDeposit] = useState('900000');
  const [months, setMonths] = useState('24');

  const report = evaluatePomisPrematureEncashment({
    depositAmount: parseFloat(deposit) || 900000,
    monthsCompleted: parseInt(months, 10) || 24,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="card" size={20} color="#F59E0B" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>POMIS Premature Deduction Radar</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            1-Yr Complete Lock & 2% vs 1% Principal Slabs
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            {
              backgroundColor:
                report.statusBadge === 'BLOCKED_1_YEAR_LOCK'
                  ? '#EF444420'
                  : report.statusBadge === 'MATURED_FULL_PRINCIPAL'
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
                  report.statusBadge === 'BLOCKED_1_YEAR_LOCK'
                    ? '#EF4444'
                    : report.statusBadge === 'MATURED_FULL_PRINCIPAL'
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
            value={deposit}
            onChangeText={setDeposit}
            keyboardType="numeric"
            placeholder="900000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Months Completed:</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={months}
            onChangeText={setMonths}
            keyboardType="numeric"
            placeholder="24"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Penalty Applied</Text>
          <Text style={[styles.statValue, { color: report.penaltyDeductionPercent > 0 ? '#EF4444' : '#10B981' }]}>
            {report.penaltyDeductionPercent}%
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Principal Deduction</Text>
          <Text style={[styles.statValue, { color: report.principalDeductionAmount > 0 ? '#EF4444' : '#10B981' }]}>
            -₹{report.principalDeductionAmount.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Net Refund Payout</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.netPayoutToDepositor.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Lock-in Status</Text>
          <Text style={[styles.statValue, { color: report.isPrematureAllowed ? '#10B981' : '#EF4444' }]}>
            {report.isPrematureAllowed ? 'Eligible to Exit' : '12m Lock Active'}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: report.isPrematureAllowed ? '#F59E0B15' : '#EF444415', borderColor: report.isPrematureAllowed ? '#F59E0B40' : '#EF444440' }]}>
        <Ionicons name="information-circle" size={16} color={report.isPrematureAllowed ? '#F59E0B' : '#EF4444'} />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.regulatorySummary}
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
    gap: 8,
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
    paddingHorizontal: 8,
    paddingVertical: 6,
    fontSize: 12.5,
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

