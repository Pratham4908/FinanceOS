import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateHealthOpdCostBenefit } from '@/lib/healthOpdCoverEngine';

export const HealthOpdCoverCard: React.FC = () => {
  const { colors } = useTheme();
  const [premium, setPremium] = useState('7500');
  const [limit, setLimit] = useState('15000');
  const [spend, setSpend] = useState('12000');

  const report = calculateHealthOpdCostBenefit({
    annualOpdRiderPremiumInr: parseFloat(premium) || 7500,
    annualCoverageLimitInr: parseFloat(limit) || 15000,
    estimatedAnnualOutpatientSpendInr: parseFloat(spend) || 12000,
    averageDoctorConsultationFeeInr: 1000,
    taxSlabRatePct: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="medkit" size={20} color="#0EA5E9" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Health OPD &amp; Dental Rider Radar</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>Cashless Outpatient Sub-Limits vs Section 80D Tax Value</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: report.isRiderEconomicallyViable ? '#10B98120' : '#EF444420' }]}>
          <Text style={[styles.badgeText, { color: report.isRiderEconomicallyViable ? '#10B981' : '#EF4444' }]}>
            {report.isRiderEconomicallyViable ? 'Cost Viable' : 'Negative Alpha'}
          </Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Rider Premium (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={premium}
            onChangeText={setPremium}
            keyboardType="numeric"
            placeholder="7500"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Est. OPD Spend (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={spend}
            onChangeText={setSpend}
            keyboardType="numeric"
            placeholder="12000"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Sec 80D Tax Saved</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.section80dTaxSavedOnPremiumInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Net Annual Gain</Text>
          <Text style={[styles.statValue, { color: report.netAnnualFinancialGainInr >= 0 ? '#10B981' : '#EF4444' }]}>
            {report.netAnnualFinancialGainInr >= 0 ? '+' : ''}₹{report.netAnnualFinancialGainInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#0EA5E915', borderColor: '#0EA5E940' }]}>
        <Ionicons name="fitness" size={16} color="#0EA5E9" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.costBenefitAdvisory}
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
    backgroundColor: '#0EA5E920',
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
