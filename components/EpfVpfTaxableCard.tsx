import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateEpfVpfTaxableBuckets } from '@/lib/epfVpfTaxableBucket';

export const EpfVpfTaxableCard: React.FC = () => {
  const { colors } = useTheme();
  const [contribution, setContribution] = useState('350000');
  const [hasEmployer, setHasEmployer] = useState(true);

  const report = calculateEpfVpfTaxableBuckets({
    annualEmployeeContributionInr: parseFloat(contribution) || 350000,
    isEmployerContributionPresent: hasEmployer,
    epfDeclaredInterestRatePct: 8.25,
    taxSlabRatePct: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="pie-chart" size={20} color="#6366F1" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>EPF / VPF Rule 9D Taxable Bucket</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>₹2.5 Lakh Statutory Non-Taxable Threshold Sentinel</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: report.isExcessContributionPresent ? '#EF444420' : '#10B98120' }]}>
          <Text style={[styles.badgeText, { color: report.isExcessContributionPresent ? '#EF4444' : '#10B981' }]}>
            {report.isExcessContributionPresent ? 'Rule 9D Split' : '100% Tax-Free'}
          </Text>
        </View>
      </View>

      <View style={styles.inputWrap}>
        <Text style={[styles.label, { color: colors.secondary }]}>Annual Employee Contribution (EPF + VPF):</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={contribution}
          onChangeText={setContribution}
          keyboardType="numeric"
          placeholder="350000"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <View style={styles.catRow}>
        <TouchableOpacity
          style={[
            styles.catBtn,
            { borderColor: hasEmployer ? '#6366F1' : colors.border },
            hasEmployer && { backgroundColor: '#6366F120' },
          ]}
          onPress={() => setHasEmployer(true)}
        >
          <Text style={[styles.catText, { color: hasEmployer ? '#6366F1' : colors.secondary }]}>
            Private EPF (₹2.5L Cap)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.catBtn,
            { borderColor: !hasEmployer ? '#6366F1' : colors.border },
            !hasEmployer && { backgroundColor: '#6366F120' },
          ]}
          onPress={() => setHasEmployer(false)}
        >
          <Text style={[styles.catText, { color: !hasEmployer ? '#6366F1' : colors.secondary }]}>
            Govt GPF (₹5.0L Cap)
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Tax-Free Principal</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.nonTaxableBucketContributionInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Taxable Principal (Rule 9D)</Text>
          <Text style={[styles.statValue, { color: report.taxableBucketContributionInr > 0 ? '#EF4444' : colors.secondary }]}>
            ₹{report.taxableBucketContributionInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Tax-Free Interest</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.annualTaxFreeInterestInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Excess Post-Tax Yield</Text>
          <Text style={[styles.statValue, { color: '#6366F1' }]}>
            {report.effectivePostTaxYieldOnExcessPct}% p.a.
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#6366F115', borderColor: '#6366F140' }]}>
        <Ionicons name="information-circle-outline" size={16} color="#6366F1" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.assetAllocationAdvisory}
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
    backgroundColor: '#6366F120',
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
