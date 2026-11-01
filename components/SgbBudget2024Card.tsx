import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSgbBudget2024Tax, SgbExitRoute } from '@/lib/sgbBudget2024Rules';

export const SgbBudget2024Card: React.FC = () => {
  const { colors } = useTheme();
  const [grams, setGrams] = useState('50');
  const [buyPrice, setBuyPrice] = useState('4500');
  const [salePrice, setSalePrice] = useState('7200');
  const [exitRoute, setExitRoute] = useState<SgbExitRoute>('RBI_SOVEREIGN_MATURITY_REDEMPTION');

  const report = calculateSgbBudget2024Tax({
    goldGramsHolding: parseFloat(grams) || 50,
    purchasePricePerGramInr: parseFloat(buyPrice) || 4500,
    marketSalePricePerGramInr: parseFloat(salePrice) || 7200,
    holdingPeriodMonths: 48,
    exitRoute,
    investorTaxSlabPct: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="medal" size={20} color="#F59E0B" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>SGB Budget 2024 Tax Matrix</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>RBI Sovereign Redemption vs 12.5% Secondary LTCG</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: report.applicableTaxRatePct === 0 ? '#10B98120' : '#F59E0B20' }]}>
          <Text style={[styles.badgeText, { color: report.applicableTaxRatePct === 0 ? '#10B981' : '#F59E0B' }]}>
            {report.applicableTaxRatePct}% Tax
          </Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Holding (Grams):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={grams}
            onChangeText={setGrams}
            keyboardType="numeric"
            placeholder="50"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Buy Rate (₹/g):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={buyPrice}
            onChangeText={setBuyPrice}
            keyboardType="numeric"
            placeholder="4500"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.catRow}>
        <TouchableOpacity
          style={[
            styles.catBtn,
            { borderColor: exitRoute === 'RBI_SOVEREIGN_MATURITY_REDEMPTION' ? '#10B981' : colors.border },
            exitRoute === 'RBI_SOVEREIGN_MATURITY_REDEMPTION' && { backgroundColor: '#10B98120' },
          ]}
          onPress={() => setExitRoute('RBI_SOVEREIGN_MATURITY_REDEMPTION')}
        >
          <Text style={[styles.catText, { color: exitRoute === 'RBI_SOVEREIGN_MATURITY_REDEMPTION' ? '#10B981' : colors.secondary }]}>
            RBI Sovereign (0% Tax)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.catBtn,
            { borderColor: exitRoute === 'SECONDARY_MARKET_SALE' ? '#F59E0B' : colors.border },
            exitRoute === 'SECONDARY_MARKET_SALE' && { backgroundColor: '#F59E0B20' },
          ]}
          onPress={() => setExitRoute('SECONDARY_MARKET_SALE')}
        >
          <Text style={[styles.catText, { color: exitRoute === 'SECONDARY_MARKET_SALE' ? '#F59E0B' : colors.secondary }]}>
            NSE/BSE Sale (12.5%)
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Capital Gains</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            +₹{report.grossCapitalGainsInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Tax Drag</Text>
          <Text style={[styles.statValue, { color: report.capitalGainsTaxPayableInr > 0 ? '#EF4444' : '#10B981' }]}>
            ₹{report.capitalGainsTaxPayableInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Net Realization</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.netPostTaxRealizationInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#F59E0B15', borderColor: '#F59E0B40' }]}>
        <Ionicons name="information-circle-outline" size={16} color="#F59E0B" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.actionableRecommendation}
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
    gap: 8,
    marginBottom: 10,
  },
  statBox: {
    flex: 1,
    padding: 8,
    borderRadius: 8,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '600',
  },
  statValue: {
    fontSize: 13,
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
