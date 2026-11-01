import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateGoldMonetizationScheme, GmsDepositTenor } from '@/lib/goldMonetizationScheme';

export const GoldMonetizationCard: React.FC = () => {
  const { colors } = useTheme();
  const [goldGrams, setGoldGrams] = useState('50');
  const [tenor, setTenor] = useState<GmsDepositTenor>('LONG_TERM_LTGD_15Y');

  const report = calculateGoldMonetizationScheme({
    goldWeightGrams: parseFloat(goldGrams) || 50,
    depositTenorOption: tenor,
    prevailingGoldRatePerGramInr: 7200,
    investorTaxSlabPct: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="sparkles" size={20} color="#EAB308" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Gold Monetization Scheme (R-GMS)</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>Turn Idle Physical Gold into Tax-Free Sovereign Yield</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#EAB30820' }]}>
          <Text style={[styles.badgeText, { color: '#EAB308' }]}>{report.annualInterestRatePct}% p.a.</Text>
        </View>
      </View>

      <View style={styles.inputWrap}>
        <Text style={[styles.label, { color: colors.secondary }]}>Gold Weight (Grams - Min 10g):</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={goldGrams}
          onChangeText={setGoldGrams}
          keyboardType="numeric"
          placeholder="50"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <View style={styles.catRow}>
        {(['SHORT_TERM_STBD_3Y', 'MEDIUM_TERM_MTGD_7Y', 'LONG_TERM_LTGD_15Y'] as const).map((t) => (
          <TouchableOpacity
            key={t}
            style={[
              styles.catBtn,
              { borderColor: tenor === t ? '#EAB308' : colors.border },
              tenor === t && { backgroundColor: '#EAB30820' },
            ]}
            onPress={() => setTenor(t)}
          >
            <Text style={[styles.catText, { color: tenor === t ? '#EAB308' : colors.secondary }]}>
              {t === 'SHORT_TERM_STBD_3Y' ? '3Y (0.75%)' : t === 'MEDIUM_TERM_MTGD_7Y' ? '7Y (2.25%)' : '15Y (2.5%)'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Annual Yield (Grams)</Text>
          <Text style={[styles.statValue, { color: '#EAB308' }]}>
            {report.annualInterestEarnedGrams} g / yr
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Cumulative Interest</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.cumulativeInterestOverTenureInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#EAB30815', borderColor: '#EAB30840' }]}>
        <Ionicons name="shield-checkmark" size={16} color="#EAB308" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.capitalGainsTaxExemptStatus} Tax saved vs taxable FD: ₹{report.taxSavedVsTaxableBondInr.toLocaleString('en-IN')}.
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
    marginBottom: 12,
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
