import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateEpf5YearContinuousServiceTds, ServiceTerminationReason } from '@/lib/epf5YearContinuousService';

export const Epf5YearContinuousServiceCard: React.FC = () => {
  const { colors } = useTheme();
  const [months, setMonths] = useState('48');
  const [amount, setAmount] = useState('250000');
  const [reason, setReason] = useState<ServiceTerminationReason>('NORMAL_RESIGNATION');
  const [hasPan, setHasPan] = useState(true);

  const report = evaluateEpf5YearContinuousServiceTds({
    totalServiceMonths: parseInt(months, 10) || 48,
    epfWithdrawalAmount: parseFloat(amount) || 250000,
    reasonForTermination: reason,
    hasValidPan: hasPan,
    hasSubmittedForm15G15H: false,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="briefcase" size={20} color="#06B6D4" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>EPF 5-Yr Service TDS Sentinel</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Section 192A 10% vs MMR TDS & Rule 8 Shield
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.isWithdrawalTaxExempt ? '#10B98120' : '#EF444420' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.isWithdrawalTaxExempt ? '#10B981' : '#EF4444' },
            ]}
          >
            {report.isWithdrawalTaxExempt ? '100% EXEMPT' : `${report.tdsRate}% TDS`}
          </Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Total Service (Months):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={months}
            onChangeText={setMonths}
            keyboardType="numeric"
            placeholder="48"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>EPF Amount (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={amount}
            onChangeText={setAmount}
            keyboardType="numeric"
            placeholder="250000"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.scenarioGrid}>
        {(
          [
            ['NORMAL_RESIGNATION', 'Resignation'],
            ['ILL_HEALTH', 'Ill Health'],
            ['CONTRACTION_OR_DISCONTINUANCE_OF_BUSINESS', 'Employer Closure'],
          ] as [ServiceTerminationReason, string][]
        ).map(([r, label]) => (
          <TouchableOpacity
            key={r}
            style={[
              styles.scenarioBtn,
              { backgroundColor: reason === r ? '#06B6D420' : colors.background, borderColor: reason === r ? '#06B6D4' : colors.border },
            ]}
            onPress={() => setReason(r)}
          >
            <Text style={[styles.scenarioBtnText, { color: reason === r ? '#06B6D4' : colors.text }]}>
              {label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity
        style={[styles.toggleRow, { backgroundColor: colors.background }]}
        onPress={() => setHasPan(!hasPan)}
      >
        <Ionicons
          name={hasPan ? 'checkbox' : 'square-outline'}
          size={16}
          color={hasPan ? '#06B6D4' : colors.secondary}
        />
        <Text style={[styles.toggleText, { color: colors.text }]}>Valid PAN Provided (Averts 31.2% MMR TDS)</Text>
      </TouchableOpacity>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>TDS Withheld</Text>
          <Text style={[styles.statValue, { color: report.tdsAmount > 0 ? '#EF4444' : '#10B981' }]}>
            ₹{report.tdsAmount.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Net Bank Credit</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.netPayoutToEmployee.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#06B6D415', borderColor: '#06B6D440' }]}>
        <Ionicons name="information-circle" size={16} color="#06B6D4" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.statutoryReason}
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
    backgroundColor: '#06B6D420',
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
  scenarioGrid: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 10,
  },
  scenarioBtn: {
    flex: 1,
    paddingVertical: 5,
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
  },
  scenarioBtnText: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 8,
    gap: 8,
    marginBottom: 10,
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
