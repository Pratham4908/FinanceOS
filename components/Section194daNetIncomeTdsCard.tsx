import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateLifeInsuranceMaturityTds } from '@/lib/section194daLifeInsuranceTdsRules';

export const Section194daNetIncomeTdsCard: React.FC = () => {
  const { colors } = useTheme();
  const [grossPayout, setGrossPayout] = useState('1500000');
  const [totalPremiums, setTotalPremiums] = useState('900000');
  const [annualPrem, setAnnualPrem] = useState('180000');
  const [sumAssured, setSumAssured] = useState('1000000');
  const [isDeath, setIsDeath] = useState(false);
  const [hasPan, setHasPan] = useState(true);

  const report = evaluateLifeInsuranceMaturityTds({
    grossMaturityPayoutAmount: parseFloat(grossPayout) || 0,
    totalPremiumsPaidOverTerm: parseFloat(totalPremiums) || 0,
    annualPremiumAmount: parseFloat(annualPrem) || 0,
    minimumSumAssured: parseFloat(sumAssured) || 0,
    policyIssueDate: '2018-05-10',
    isDeathClaim: isDeath,
    isIssuedPostApril2023TraditionalWithPremiumAbove5L: false,
    hasValidPan: hasPan,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="umbrella" size={20} color="#0284C7" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 194DA Life Insurance 5% Net TDS</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Sec 10(10D) 10% Ratio Sentinel &amp; Net Income Basis
          </Text>
        </View>
      </View>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[styles.toggleBtn, isDeath && { backgroundColor: '#10B981' }]}
          onPress={() => setIsDeath(!isDeath)}
        >
          <Text style={[styles.toggleText, isDeath && styles.toggleTextActive]}>
            {isDeath ? '✓ Death Claim (100% Tax Free)' : 'Maturity Payout'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.toggleBtn, hasPan && { backgroundColor: '#0284C7' }]}
          onPress={() => setHasPan(!hasPan)}
        >
          <Text style={[styles.toggleText, hasPan && styles.toggleTextActive]}>
            {hasPan ? '✓ Valid PAN (5%)' : 'No PAN (20%)'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Gross Maturity Payout (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={grossPayout}
            onChangeText={setGrossPayout}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Total Premiums Paid (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={totalPremiums}
            onChangeText={setTotalPremiums}
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Annual Premium (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={annualPrem}
            onChangeText={setAnnualPrem}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Sum Assured (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={sumAssured}
            onChangeText={setSumAssured}
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>10(10D) Status</Text>
          <Text
            style={[
              styles.statValue,
              { color: report.isExemptUnderSection10_10D ? '#10B981' : '#EF4444' },
            ]}
          >
            {report.isExemptUnderSection10_10D ? 'EXEMPT' : 'TAXABLE'}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>
            {report.isExemptUnderSection10_10D ? '100% Tax Free' : 'Fails 10% Ratio'}
          </Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Net Taxable Income</Text>
          <Text style={[styles.statValue, { color: '#0284C7' }]}>
            ₹{report.taxableNetIncomeComponent.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Payout - Premiums</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>5% TDS Withheld</Text>
          <Text style={[styles.statValue, { color: '#EF4444' }]}>
            ₹{report.tdsAmountToDeduct.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Form 26AS</Text>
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
    backgroundColor: '#0284C720',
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
    gap: 8,
    marginBottom: 10,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 8,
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

