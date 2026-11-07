import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateScssHouseholdCeiling } from '@/lib/scssSpouseJointCeilingMatrix';

export const ScssSpouseJointCeilingCard: React.FC = () => {
  const { colors } = useTheme();
  const [spouse1Dep, setSpouse1Dep] = useState('3000000');
  const [spouse2Dep, setSpouse2Dep] = useState('3000000');

  const report = evaluateScssHouseholdCeiling({
    spouse1Name: 'Spouse 1',
    spouse1Age: 64,
    spouse1PrimaryDeposits: 0,
    spouse2Name: 'Spouse 2',
    spouse2Age: 62,
    spouse2PrimaryDeposits: 0,
    jointAccountDepositWhereSpouse1IsPrimary: parseFloat(spouse1Dep) || 0,
    jointAccountDepositWhereSpouse2IsPrimary: parseFloat(spouse2Dep) || 0,
    quarterlyCouponRatePercent: 8.2,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="people-circle" size={20} color="#10B981" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>SCSS Spouse ₹60L Household Matrix</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Rule 5(2) Primary Attribution &amp; Dual ₹30L Entitlement
          </Text>
        </View>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Spouse 1 Primary (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={spouse1Dep}
            onChangeText={setSpouse1Dep}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Spouse 2 Primary (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={spouse2Dep}
            onChangeText={setSpouse2Dep}
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Household Corpus</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.householdCombinedEffectiveDeposits.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Max ₹60L Household</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Quarterly Cash Flow</Text>
          <Text style={[styles.statValue, { color: '#3B82F6' }]}>
            ₹{report.householdQuarterlyCashFlow.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>8.2% Payout</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Annual Income</Text>
          <Text style={[styles.statValue, { color: '#EC4899' }]}>
            ₹{report.householdAnnualInterestIncome.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Dual 80TTB Shield</Text>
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

