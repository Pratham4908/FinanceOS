import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSection54fExemption } from '@/lib/section54fCapitalGainExemption';

export const Section54fExemptionCard: React.FC = () => {
  const { colors } = useTheme();
  const [netSale, setNetSale] = useState('50000000');
  const [ltcg, setLtcg] = useState('35000000');
  const [newHouseCost, setNewHouseCost] = useState('40000000');
  const [housesOwned, setHousesOwned] = useState('1');
  const [buysAnother, setBuysAnother] = useState(false);

  const report = calculateSection54fExemption({
    netSaleConsideration: parseFloat(netSale) || 0,
    longTermCapitalGain: parseFloat(ltcg) || 0,
    costOfNewResidentialHouseOrCgasDeposit: parseFloat(newHouseCost) || 0,
    numberOfExistingResidentialHousesOwnedOnDateOfTransfer: parseInt(housesOwned, 10) || 1,
    buysAnotherHouseWithin1YearOrConstructsWithin3Years: buysAnother,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="home" size={20} color="#059669" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 54F Capital Gain Exemption</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Budget 2023 ₹10 Cr Cap &amp; Proportionate Reinvestment
          </Text>
        </View>
      </View>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[styles.toggleBtn, parseInt(housesOwned, 10) <= 1 && { backgroundColor: '#059669' }]}
          onPress={() => setHousesOwned(housesOwned === '1' ? '2' : '1')}
        >
          <Text style={[styles.toggleText, parseInt(housesOwned, 10) <= 1 && styles.toggleTextActive]}>
            {parseInt(housesOwned, 10) <= 1 ? '✓ Owns <= 1 House' : '> 1 House Owned (Disqualified)'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Net Sale Consideration (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={netSale}
            onChangeText={setNetSale}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Total LTCG (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={ltcg}
            onChangeText={setLtcg}
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>New House / CGAS (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={newHouseCost}
            onChangeText={setNewHouseCost}
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>54F Exemption</Text>
          <Text style={[styles.statValue, { color: '#059669' }]}>
            ₹{report.approvedSection54fExemption.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>
            {report.proportionateExemptionFormulaPercent}% Reinvested
          </Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Net Taxable LTCG</Text>
          <Text
            style={[
              styles.statValue,
              { color: report.netTaxableLongTermCapitalGain > 0 ? '#EF4444' : '#10B981' },
            ]}
          >
            ₹{report.netTaxableLongTermCapitalGain.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>12.5% Tax Rate</Text>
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

