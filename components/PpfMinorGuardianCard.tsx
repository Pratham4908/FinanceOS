import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluatePpfGuardianCombinedLimit } from '@/lib/ppfMinorGuardianCeiling';

export const PpfMinorGuardianCard: React.FC = () => {
  const { colors } = useTheme();
  const [selfDeposit, setSelfDeposit] = useState('100000');
  const [minorDeposit, setMinorDeposit] = useState('75000');

  const report = evaluatePpfGuardianCombinedLimit({
    guardianSelfDepositAmount: parseFloat(selfDeposit) || 100000,
    minorAccountDepositAmount: parseFloat(minorDeposit) || 75000,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="shield" size={20} color="#0D9488" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>PPF Minor + Guardian Ceiling</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Combined ₹1.5 Lakh Cap & 0% Penalty on Excess
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.isCeilingBreached ? '#EF444420' : '#10B98120' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.isCeilingBreached ? '#EF4444' : '#10B981' },
            ]}
          >
            {report.isCeilingBreached ? 'LIMIT BREACHED' : 'COMPLIANT'}
          </Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Guardian Self (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={selfDeposit}
            onChangeText={setSelfDeposit}
            keyboardType="numeric"
            placeholder="100000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Minor Account (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={minorDeposit}
            onChangeText={setMinorDeposit}
            keyboardType="numeric"
            placeholder="75000"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Eligible 80C Deposit</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.eligibleDeductionSection80C.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Irregular Excess (0% Int)</Text>
          <Text style={[styles.statValue, { color: report.excessDepositTreatedAsIrregular > 0 ? '#EF4444' : '#10B981' }]}>
            ₹{report.excessDepositTreatedAsIrregular.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: report.isCeilingBreached ? '#EF444415' : '#0D948815', borderColor: report.isCeilingBreached ? '#EF444440' : '#0D948840' }]}>
        <Ionicons name={report.isCeilingBreached ? 'alert-circle' : 'shield-checkmark'} size={16} color={report.isCeilingBreached ? '#EF4444' : '#0D9488'} />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.irregularityResolutionAction}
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
    backgroundColor: '#0D948820',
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
