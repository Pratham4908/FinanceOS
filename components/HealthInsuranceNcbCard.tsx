import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateHealthInsuranceNcb } from '@/lib/healthInsuranceNcb';

export const HealthInsuranceNcbCard: React.FC = () => {
  const { colors } = useTheme();
  const [baseCover, setBaseCover] = useState('1000000');
  const [claimFreeYears, setClaimFreeYears] = useState('3');
  const [claimAmount, setClaimAmount] = useState('12000');

  const report = evaluateHealthInsuranceNcb({
    baseSumInsuredInr: parseFloat(baseCover) || 1000000,
    claimFreeYearsConsecutive: parseInt(claimFreeYears, 10) || 3,
    potentialClaimAmountInr: parseFloat(claimAmount) || 12000,
    annualNcbIncrementPct: 20,
    ncbPenaltyPerClaimPct: 20,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="shield-half" size={20} color="#06B6D4" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Health NCB Preservation Sentinel</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>Cumulative Bonus Protection • Small Claim Breakeven</Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.claimDecisionVerdict === 'PAY_OUT_OF_POCKET_PROTECT_NCB' ? '#EF444420' : '#10B98120' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.claimDecisionVerdict === 'PAY_OUT_OF_POCKET_PROTECT_NCB' ? '#EF4444' : '#10B981' },
            ]}
          >
            {report.claimDecisionVerdict === 'PAY_OUT_OF_POCKET_PROTECT_NCB' ? 'PROTECT NCB' : 'CLAIM'}
          </Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>Base Sum (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={baseCover}
            onChangeText={setBaseCover}
            keyboardType="numeric"
            placeholder="1000000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>No-Claim Yrs</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={claimFreeYears}
            onChangeText={setClaimFreeYears}
            keyboardType="numeric"
            placeholder="3"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>Claim Amt (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={claimAmount}
            onChangeText={setClaimAmount}
            keyboardType="numeric"
            placeholder="12000"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Current Total Cover</Text>
          <Text style={[styles.statValue, { color: '#06B6D4' }]}>
            ₹{report.totalCurrentCoverInr.toLocaleString('en-IN')}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>NCB: +₹{report.currentAccumulatedNcbInr.toLocaleString('en-IN')}</Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>NCB Lost If Claimed</Text>
          <Text style={[styles.statValue, { color: '#EF4444' }]}>
            -₹{report.ncbLostIfClaimFiledInr.toLocaleString('en-IN')}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Cover Drops to: ₹{report.projectedCoverAfterClaimInr.toLocaleString('en-IN')}</Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#06B6D415', borderColor: '#06B6D440' }]}>
        <Ionicons name="information-circle-outline" size={16} color="#06B6D4" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.strategicAdvisory} {report.irdaiPortabilityRight}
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
  inputRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  flexThird: {
    flex: 1,
  },
  label: {
    fontSize: 10,
    marginBottom: 4,
    fontWeight: '500',
  },
  input: {
    height: 40,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 6,
    fontSize: 12,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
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
  statSub: {
    fontSize: 10,
    marginTop: 2,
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

