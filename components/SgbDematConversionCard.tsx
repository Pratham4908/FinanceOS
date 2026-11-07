import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateSgbDematConversion } from '@/lib/sgbDematConversionRules';

export const SgbDematConversionCard: React.FC = () => {
  const { colors } = useTheme();
  const [grams, setGrams] = useState('50');
  const [price, setPrice] = useState('7600');
  const [isDemat, setIsDemat] = useState(false);
  const [hasDematAcc, setHasDematAcc] = useState(true);
  const [years, setYears] = useState('3');

  const report = evaluateSgbDematConversion({
    numberOfUnitsGrams: parseFloat(grams) || 0,
    currentSecondaryMarketPricePerGram: parseFloat(price) || 0,
    holdingMode: isDemat ? 'DEMAT_NSDL_CDSL' : 'PHYSICAL_CERTIFICATE_OF_HOLDING',
    dematAccountActiveWithMatchingPan: hasDematAcc,
    yearsElapsedSinceIssue: parseInt(years, 10) || 3,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="swap-horizontal" size={20} color="#EAB308" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>SGB Demat Conversion Gateway</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            DRF Depository Gateway &amp; Instant Stock Exchange Liquidity
          </Text>
        </View>
      </View>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[styles.toggleBtn, isDemat && { backgroundColor: '#EAB308' }]}
          onPress={() => setIsDemat(!isDemat)}
        >
          <Text style={[styles.toggleText, isDemat && styles.toggleTextActive]}>
            {isDemat ? '✓ Demat Form (NSDL/CDSL)' : 'Physical Certificate of Holding'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Units (Grams)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={grams}
            onChangeText={setGrams}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Market Price (₹/g)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={price}
            onChangeText={setPrice}
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Portfolio Value</Text>
          <Text style={[styles.statValue, { color: '#EAB308' }]}>
            ₹{report.estimatedPortfolioValue.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Mark to Market</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Exchange Liquidity</Text>
          <Text
            style={[
              styles.statValue,
              { color: report.isEligibleForImmediateExchangeTrading ? '#10B981' : '#EF4444' },
            ]}
          >
            {report.isEligibleForImmediateExchangeTrading ? 'ACTIVE' : 'LOCKED'}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>
            {report.isEligibleForImmediateExchangeTrading ? 'NSE/BSE Tradable' : 'Convert via DRF'}
          </Text>
        </View>
      </View>

      {report.liquidityWarning && (
        <View style={[styles.warningBox, { backgroundColor: '#EF444415' }]}>
          <Text style={[styles.warningText, { color: '#EF4444' }]}>{report.liquidityWarning}</Text>
        </View>
      )}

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
    backgroundColor: '#EAB30820',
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
    paddingHorizontal: 8,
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
  warningBox: {
    padding: 8,
    borderRadius: 8,
    marginBottom: 8,
  },
  warningText: {
    fontSize: 11,
    fontWeight: '600',
    lineHeight: 15,
  },
  guidance: {
    fontSize: 11,
    lineHeight: 16,
    fontStyle: 'italic',
  },
});

