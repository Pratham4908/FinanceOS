import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateBharatBondEtf } from '@/lib/bharatBondEtf';

export const BharatBondEtfCard: React.FC = () => {
  const { colors } = useTheme();
  const [investmentAmount, setInvestmentAmount] = useState('300000');
  const [tenor, setTenor] = useState('5');
  const [isPre2023, setIsPre2023] = useState(false);

  const report = calculateBharatBondEtf({
    investmentAmountInr: parseFloat(investmentAmount) || 300000,
    indicativeYtmPct: 7.45,
    tenorYears: parseFloat(tenor) || 5,
    isPurchasedPreApril2023: isPre2023,
    taxSlabRatePct: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="bar-chart" size={20} color="#059669" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Bharat Bond ETF (Target Maturity)</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>0.0005% Expense Ratio • AAA PSU Portfolio</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#05966920' }]}>
          <Text style={[styles.badgeText, { color: '#059669' }]}>AAA PSUs</Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Investment (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={investmentAmount}
            onChangeText={setInvestmentAmount}
            keyboardType="numeric"
            placeholder="300000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Tenor (Years)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={tenor}
            onChangeText={setTenor}
            keyboardType="numeric"
            placeholder="5"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <TouchableOpacity
        style={[styles.toggleBtn, { borderColor: colors.border }]}
        onPress={() => setIsPre2023(!isPre2023)}
      >
        <Ionicons name={isPre2023 ? 'checkbox' : 'square-outline'} size={18} color="#059669" />
        <Text style={[styles.toggleText, { color: colors.text }]}>
          Purchased before April 1, 2023? (Grandfathered Indexation)
        </Text>
      </TouchableOpacity>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Gross Maturity</Text>
          <Text style={[styles.statValue, { color: '#059669' }]}>
            ₹{report.estimatedMaturityInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Net Post-Tax</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.netPostTaxMaturityInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#05966915', borderColor: '#05966940' }]}>
        <Ionicons name="information-circle-outline" size={16} color="#059669" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          Tax Regime: {report.taxRegimeApplied === 'PRE_2023_INDEXATION_20PCT' ? 'Grandfathered 20% with Indexation' : 'Section 50AA Slab Rate'}. Estimated tax: ₹{report.estimatedTaxPayableInr.toLocaleString('en-IN')}. {report.psuCreditQuality}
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
    backgroundColor: '#05966920',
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
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
  },
  toggleText: {
    fontSize: 11,
    fontWeight: '500',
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

