import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { compareScssVsNsc } from '@/lib/scssVsNscComparisonEngine';

export const ScssVsNscComparisonCard: React.FC = () => {
  const { colors } = useTheme();
  const [investAmount, setInvestAmount] = useState('1500000');
  const [age, setAge] = useState('62');
  const [taxSlab, setTaxSlab] = useState('30');
  const [is80cFull, setIs80cFull] = useState(false);

  const report = compareScssVsNsc({
    investmentAmount: parseFloat(investAmount) || 0,
    investorAge: parseInt(age, 10) || 62,
    investorTaxSlabPercent: parseFloat(taxSlab) || 30,
    hasExhaustedSection80cLimit: is80cFull,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="git-compare" size={20} color="#F59E0B" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>SCSS vs NSC Sovereign Comparison</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            8.2% Quarterly Income vs 7.7% Compounding &amp; 80C Reinvestment
          </Text>
        </View>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Investment Amount (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={investAmount}
            onChangeText={setInvestAmount}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Investor Age / Tax Slab</Text>
          <View style={styles.doubleInput}>
            <TextInput
              style={[styles.smallInput, { color: colors.text, borderColor: colors.border }]}
              value={age}
              onChangeText={setAge}
              keyboardType="numeric"
            />
            <Text style={{ color: colors.secondary }}>/</Text>
            <TextInput
              style={[styles.smallInput, { color: colors.text, borderColor: colors.border }]}
              value={taxSlab}
              onChangeText={setTaxSlab}
              keyboardType="numeric"
            />
            <Text style={{ color: colors.secondary }}>%</Text>
          </View>
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>SCSS (8.2%)</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.scss.totalInterestEarnedOver5Years.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Quarterly Cash Flow</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>NSC (7.7%)</Text>
          <Text style={[styles.statValue, { color: '#3B82F6' }]}>
            ₹{report.nsc.totalInterestEarnedOver5Years.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Maturity Compound</Text>
        </View>
      </View>

      <View style={[styles.recBox, { backgroundColor: '#F59E0B15' }]}>
        <Text style={[styles.recTitle, { color: '#F59E0B' }]}>
          Recommended Strategy: {report.recommendedScheme.replace(/_/g, ' ')}
        </Text>
        <Text style={[styles.recDesc, { color: colors.text }]}>{report.recommendationRationale}</Text>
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
    backgroundColor: '#F59E0B20',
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
  doubleInput: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  smallInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    fontSize: 12,
    textAlign: 'center',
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
  recBox: {
    padding: 10,
    borderRadius: 8,
    marginBottom: 8,
  },
  recTitle: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 2,
  },
  recDesc: {
    fontSize: 11,
    lineHeight: 16,
  },
  guidance: {
    fontSize: 11,
    lineHeight: 16,
    fontStyle: 'italic',
  },
});

