import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateScssExtensionBlock } from '@/lib/scssExtensionBlock';

export const ScssExtensionBlockCard: React.FC = () => {
  const { colors } = useTheme();
  const [corpus, setCorpus] = useState('3000000');
  const [months, setMonths] = useState('18');

  const report = calculateScssExtensionBlock({
    maturedScssCorpusInr: parseFloat(corpus) || 3000000,
    extensionInterestRatePct: 8.20,
    monthsElapsedSinceExtension: parseInt(months, 10) || 18,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="repeat" size={20} color="#10B981" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>SCSS 3-Year Extension Block</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>2023 Amendment: Unlimited 3Y Blocks &amp; 0% Penalty After 1Y</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#10B98120' }]}>
          <Text style={[styles.badgeText, { color: '#10B981' }]}>3Y Block</Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Matured SCSS Corpus (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={corpus}
            onChangeText={setCorpus}
            keyboardType="numeric"
            placeholder="3000000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Elapsed Months (Exit Test):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={months}
            onChangeText={setMonths}
            keyboardType="numeric"
            placeholder="18"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Quarterly Cashflow</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.perQuarterPayoutInr.toLocaleString('en-IN')} / qtr
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>3-Year Total Yield</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            +₹{report.total3YearExtensionInterestInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Exit Penalty Status</Text>
          <Text style={[styles.statValue, { color: report.prematurePenaltyPct === 0 ? '#10B981' : '#EF4444' }]}>
            {report.prematurePenaltyPct}% (₹{report.prematureExitPenaltyAmountInr.toLocaleString('en-IN')})
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Net Liquidation Value</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.netPayoutOnPrematureExitInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#10B98115', borderColor: '#10B98140' }]}>
        <Ionicons name="sparkles" size={16} color="#10B981" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.strategicAdvisory}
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
    backgroundColor: '#10B98120',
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
