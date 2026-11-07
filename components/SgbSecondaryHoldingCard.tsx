import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSgbSecondaryGains } from '@/lib/sgbSecondaryHoldingPeriod';

export const SgbSecondaryHoldingCard: React.FC = () => {
  const { colors } = useTheme();
  const [purchasePrice, setPurchasePrice] = useState('5100');
  const [salePrice, setSalePrice] = useState('7800');
  const [units, setUnits] = useState('20');
  const [months, setMonths] = useState('14');
  const [slabRate, setSlabRate] = useState('30');

  const report = calculateSgbSecondaryGains({
    purchasePricePerGram: parseFloat(purchasePrice) || 5100,
    salePricePerGram: parseFloat(salePrice) || 7800,
    unitsGrams: parseFloat(units) || 20,
    holdingPeriodMonths: parseInt(months, 10) || 14,
    investorTaxSlabRatePercent: parseFloat(slabRate) || 30,
  });

  const isLtcg = report.holdingClassification === 'LONG_TERM_CAPITAL_GAIN_LTCG';

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="trending-up" size={20} color="#EAB308" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>SGB Secondary 1Y Holding LTCG</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Budget 2024 Sec 2(42A) 12M Horizon & 12.5% Flat Rate
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: isLtcg ? '#10B98120' : '#F59E0B20' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: isLtcg ? '#10B981' : '#F59E0B' },
            ]}
          >
            {isLtcg ? 'LTCG 12.5%' : 'STCG SLAB'}
          </Text>
        </View>
      </View>

      <View style={styles.gridRow}>
        <View style={[styles.inputHalf, { marginRight: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Buy Price/g (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={purchasePrice}
            onChangeText={setPurchasePrice}
            keyboardType="numeric"
            placeholder="5100"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={[styles.inputHalf, { marginLeft: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Sell Price/g (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={salePrice}
            onChangeText={setSalePrice}
            keyboardType="numeric"
            placeholder="7800"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.gridRow}>
        <View style={[styles.inputHalf, { marginRight: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Quantity (g):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={units}
            onChangeText={setUnits}
            keyboardType="numeric"
            placeholder="20"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={[styles.inputHalf, { marginLeft: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Holding (Months):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={months}
            onChangeText={setMonths}
            keyboardType="numeric"
            placeholder="14"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={[styles.resultBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Gross Capital Gains:</Text>
          <Text style={[styles.statValue, { color: colors.text, fontWeight: 'bold' }]}>
            ₹{report.grossCapitalGains.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Applicable Tax Rate:</Text>
          <Text style={[styles.statValue, { color: isLtcg ? '#10B981' : '#F59E0B', fontWeight: 'bold' }]}>
            {report.applicableTaxRatePercent}%
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Tax Payable:</Text>
          <Text style={[styles.statValue, { color: '#EF4444' }]}>
            ₹{report.taxPayableAmount.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Net Post-Tax In Hand:</Text>
          <Text style={[styles.statValue, { color: '#10B981', fontWeight: 'bold' }]}>
            ₹{report.netPostTaxGain.toLocaleString()}
          </Text>
        </View>
        <Text style={[styles.advisoryText, { color: colors.secondary }]}>
          {report.regulatoryRuleNote}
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
    backgroundColor: '#EAB30815',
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

