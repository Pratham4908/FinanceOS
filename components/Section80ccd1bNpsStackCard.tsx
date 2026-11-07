import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSection80ccd1bStack } from '@/lib/section80ccd1bNpsDeduction';

export const Section80ccd1bNpsStackCard: React.FC = () => {
  const { colors } = useTheme();
  const [npsContrib, setNpsContrib] = useState('60000');
  const [other80c, setOther80c] = useState('140000');
  const [isOldRegime, setIsOldRegime] = useState(true);

  const report = calculateSection80ccd1bStack({
    npsTier1ContributionInFy: parseFloat(npsContrib) || 60000,
    otherSection80cInvestments: parseFloat(other80c) || 140000,
    npsTier1AmountClaimedUnder80ccd1: 0,
    taxRegime: isOldRegime ? 'OLD_TAX_REGIME' : 'NEW_TAX_REGIME',
    taxpayerSlabRatePercent: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="pie-chart" size={20} color="#6366F1" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 80CCD(1B) ₹50k NPS Stack</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Exclusive Over-and-Above ₹1.5L 80C Ceiling (Total ₹2L Shield)
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.isEligibleUnderRegime ? '#6366F120' : '#64748B20' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.isEligibleUnderRegime ? '#6366F1' : '#64748B' },
            ]}
          >
            {report.isEligibleUnderRegime ? '₹2L SHIELD' : 'INELIGIBLE'}
          </Text>
        </View>
      </View>

      <View style={styles.gridRow}>
        <View style={[styles.inputHalf, { marginRight: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>NPS Tier-1 (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={npsContrib}
            onChangeText={setNpsContrib}
            keyboardType="numeric"
            placeholder="60000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={[styles.inputHalf, { marginLeft: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Other 80C (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={other80c}
            onChangeText={setOther80c}
            keyboardType="numeric"
            placeholder="140000"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={[styles.resultBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Sec 80CCD(1B) Exclusive Bucket:</Text>
          <Text style={[styles.statValue, { color: '#6366F1', fontWeight: 'bold' }]}>
            ₹{report.approved80ccd1bClaim.toLocaleString()} / ₹{report.statutoryMax80ccd1bLimit.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Sec 80C Standard Bucket:</Text>
          <Text style={[styles.statValue, { color: colors.text, fontWeight: 'bold' }]}>
            ₹{report.approved80cClaim.toLocaleString()} / ₹{report.statutoryMax80cLimit.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Total Combined Deductions Claimed:</Text>
          <Text style={[styles.statValue, { color: '#10B981', fontWeight: 'bold' }]}>
            ₹{report.totalCombinedDeductionClaimed.toLocaleString()} / ₹{report.combinedTotalMaxPossible.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Tax Saved (~31.2% slab):</Text>
          <Text style={[styles.statValue, { color: '#10B981', fontWeight: 'bold' }]}>
            ₹{report.taxSavedEstimateAtSlab.toLocaleString()}
          </Text>
        </View>
        <Text style={[styles.advisoryText, { color: colors.secondary }]}>
          {report.stackingOptimizationAdvisory}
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
    backgroundColor: '#6366F115',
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
    fontSize: 12,
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  gridRow: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  inputHalf: {
    flex: 1,
  },
  label: {
    fontSize: 12,
    marginBottom: 4,
  },
  input: {
    height: 38,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    fontSize: 13,
  },
  resultBox: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 6,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  statLabel: {
    fontSize: 12,
  },
  statValue: {
    fontSize: 12,
  },
  advisoryText: {
    fontSize: 11,
    fontStyle: 'italic',
    marginTop: 4,
    lineHeight: 16,
  },
});

