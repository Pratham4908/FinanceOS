import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateFmv2001BaseReset } from '@/lib/fmv2001StampDutyCapRules';

export const Fmv2001StampDutyCapCard: React.FC = () => {
  const { colors } = useTheme();
  const [actualCost, setActualCost] = useState('150000');
  const [fmv2001, setFmv2001] = useState('3000000');
  const [sdv2001, setSdv2001] = useState('2200000');
  const [isImmovable, setIsImmovable] = useState(true);

  const report = evaluateFmv2001BaseReset({
    actualOriginalPurchaseCost: parseFloat(actualCost) || 0,
    fairMarketValueAsOnApril1_2001: parseFloat(fmv2001) || 0,
    stampDutyCircleRateAsOnApril1_2001: parseFloat(sdv2001) || 0,
    yearOfSaleCii: 363, // FY 2024-25
    isAssetImmovableLandOrBuilding: isImmovable,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="calculator" size={20} color="#6366F1" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>FMV 2001 Base Reset &amp; SDV Cap</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Sec 55(2)(b)(ii) Finance Act 2020 Circle Rate Sentinel
          </Text>
        </View>
      </View>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[styles.toggleBtn, isImmovable && { backgroundColor: '#6366F1' }]}
          onPress={() => setIsImmovable(!isImmovable)}
        >
          <Text style={[styles.toggleText, isImmovable && styles.toggleTextActive]}>
            {isImmovable ? '✓ Immovable Property (SDV Cap Applies)' : 'Other Asset (Shares/Gold)'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Historical Cost (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={actualCost}
            onChangeText={setActualCost}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Valuer FMV 2001 (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={fmv2001}
            onChangeText={setFmv2001}
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Circle Rate / SDV 2001 (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={sdv2001}
            onChangeText={setSdv2001}
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Adopted Base Cost</Text>
          <Text style={[styles.statValue, { color: '#6366F1' }]}>
            ₹{report.adoptedBaseCostOfAcquisition.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>
            {report.isFmvCappedByStampDutyValue ? 'Capped at SDV' : 'Full FMV Adopted'}
          </Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Indexed Cost (CII 363)</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.indexedCostOfAcquisition.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>
            Shield: +₹{report.taxableCapitalGainShieldAmount.toLocaleString()}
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

