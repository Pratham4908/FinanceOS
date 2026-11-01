import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateCorporateNps, TaxRegimeType } from '@/lib/corporateNpsSection80ccd2';

export const CorporateNpsCard: React.FC = () => {
  const { colors } = useTheme();
  const [basicSalary, setBasicSalary] = useState('1800000');
  const [regime, setRegime] = useState<TaxRegimeType>('NEW_TAX_REGIME_BUDGET_2024');

  const report = calculateCorporateNps({
    annualBasicPlusDaInr: parseFloat(basicSalary) || 1800000,
    taxRegime: regime,
    sector: 'PRIVATE_SECTOR',
    taxSlabRatePct: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="pie-chart" size={20} color="#4F46E5" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Corporate NPS Sec 80CCD(2)</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>Employer 14% Contribution Extra Tax-Deductible Flow</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#4F46E520' }]}>
          <Text style={[styles.badgeText, { color: '#4F46E5' }]}>{report.eligibleContributionPercentagePct}% Basic</Text>
        </View>
      </View>

      <View style={styles.inputWrap}>
        <Text style={[styles.label, { color: colors.secondary }]}>Annual Basic Salary + DA (₹):</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={basicSalary}
          onChangeText={setBasicSalary}
          keyboardType="numeric"
          placeholder="1800000"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <View style={styles.catRow}>
        <TouchableOpacity
          style={[
            styles.catBtn,
            { borderColor: regime === 'NEW_TAX_REGIME_BUDGET_2024' ? '#4F46E5' : colors.border },
            regime === 'NEW_TAX_REGIME_BUDGET_2024' && { backgroundColor: '#4F46E520' },
          ]}
          onPress={() => setRegime('NEW_TAX_REGIME_BUDGET_2024')}
        >
          <Text style={[styles.catText, { color: regime === 'NEW_TAX_REGIME_BUDGET_2024' ? '#4F46E5' : colors.secondary }]}>
            New Regime (14% Cap)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.catBtn,
            { borderColor: regime === 'OLD_TAX_REGIME' ? '#4F46E5' : colors.border },
            regime === 'OLD_TAX_REGIME' && { backgroundColor: '#4F46E520' },
          ]}
          onPress={() => setRegime('OLD_TAX_REGIME')}
        >
          <Text style={[styles.catText, { color: regime === 'OLD_TAX_REGIME' ? '#4F46E5' : colors.secondary }]}>
            Old Regime (10% Cap)
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Employer NPS Deposit</Text>
          <Text style={[styles.statValue, { color: '#4F46E5' }]}>
            ₹{report.maxEmployerContributionInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Annual Tax Saved</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.annualTaxSavedInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#4F46E515', borderColor: '#4F46E540' }]}>
        <Ionicons name="trending-up" size={16} color="#4F46E5" />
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
    backgroundColor: '#4F46E520',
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
  catRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  catBtn: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
  },
  catText: {
    fontSize: 11,
    fontWeight: '600',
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
