import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSsy15Vs21Maturity } from '@/lib/ssy15YearDeposit21YearMaturityEngine';

export const Ssy15YrDeposit21YrMaturityCard: React.FC = () => {
  const { colors } = useTheme();
  const [annualDep, setAnnualDep] = useState('150000');

  const report = calculateSsy15Vs21Maturity({
    annualDepositAmount: parseFloat(annualDep) || 0,
    interestRatePercent: 8.2,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="sparkles" size={20} color="#EC4899" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>SSY 15-Yr Deposit vs 21-Yr Maturity</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Rule 5 &amp; 13 (6 Years Pure Compounding Without Deposits)
          </Text>
        </View>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Annual Deposit (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={annualDep}
            onChangeText={setAnnualDep}
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Year 15 Corpus</Text>
          <Text style={[styles.statValue, { color: '#3B82F6' }]}>
            ₹{report.corpusAtEndOfYear15.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Deposits Stop</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Yrs 16-21 Gain</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            +₹{report.growthOnlyPhaseInterestGain.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Zero Extra Deposit</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Year 21 Maturity</Text>
          <Text style={[styles.statValue, { color: '#EC4899' }]}>
            ₹{report.corpusAtMaturityYear21.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>100% Tax-Free</Text>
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

