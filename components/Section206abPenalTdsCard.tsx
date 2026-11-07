import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateNonFilerTdsTcs } from '@/lib/section206abNonFilerTdsSentinel';

export const Section206abPenalTdsCard: React.FC = () => {
  const { colors } = useTheme();
  const [section, setSection] = useState('194J');
  const [rate, setRate] = useState('10.0');
  const [amount, setAmount] = useState('200000');
  const [hasFiledItr, setHasFiledItr] = useState(false);
  const [priorTds, setPriorTds] = useState('65000');

  const report = evaluateNonFilerTdsTcs({
    sectionCode: section,
    standardTdsTcsRatePercent: parseFloat(rate) || 10.0,
    transactionAmount: parseFloat(amount) || 0,
    hasFiledItrForPrecedingFy: hasFiledItr,
    precedingFyAggregateTdsTcsCredited: parseFloat(priorTds) || 0,
    isNonResidentWithoutPermanentEstablishment: false,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="alert-circle" size={20} color="#DC2626" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 206AB/CCA Non-Filer TDS Sentinel</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Double Rate / 5% Floor on Defaulting ITR Payees
          </Text>
        </View>
      </View>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[styles.toggleBtn, hasFiledItr && { backgroundColor: '#10B981' }]}
          onPress={() => setHasFiledItr(!hasFiledItr)}
        >
          <Text style={[styles.toggleText, hasFiledItr && styles.toggleTextActive]}>
            {hasFiledItr ? '✓ Payee Filed ITR' : 'Non-Filer Payee (Sec 206AB)'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Section Code</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={section}
            onChangeText={setSection}
          />
        </View>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Normal Rate (%)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={rate}
            onChangeText={setRate}
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Transaction (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={amount}
            onChangeText={setAmount}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Prior TDS (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={priorTds}
            onChangeText={setPriorTds}
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Effective TDS</Text>
          <Text
            style={[
              styles.statValue,
              { color: report.isPayeeSpecifiedNonFiler ? '#DC2626' : '#10B981' },
            ]}
          >
            {report.effectiveTdsTcsRatePercent}%
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>
            {report.statutoryCalculationBasis}
          </Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Total TDS</Text>
          <Text style={[styles.statValue, { color: '#DC2626' }]}>
            ₹{report.taxWithheldOrCollectedAmount.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>
            Extra: ₹{report.excessTaxDueToNonCompliance.toLocaleString()}
          </Text>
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
    backgroundColor: '#DC262620',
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
    marginBottom: 10,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 8,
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

