import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculatePpfExtension } from '@/lib/ppfBlockExtension';

export const PpfBlockExtensionCard: React.FC = () => {
  const { colors } = useTheme();
  const [maturedBalance, setMaturedBalance] = useState('4000000');
  const [withContribution, setWithContribution] = useState(true);

  const report = calculatePpfExtension({
    maturedCorpusInr: parseFloat(maturedBalance) || 4000000,
    extensionMode: withContribution ? 'WITH_CONTRIBUTION' : 'WITHOUT_CONTRIBUTION',
    annualFreshContributionInr: 150000,
    extensionBlockCount: 1,
    ppfInterestRatePct: 7.10,
    taxSlabRatePct: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="infinite" size={20} color="#3B82F6" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>PPF 5-Year Extension Optimizer</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>7.1% EEE Tax-Free • Form H & 60% Liquidity Rules</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#3B82F620' }]}>
          <Text style={[styles.badgeText, { color: '#3B82F6' }]}>
            {withContribution ? 'WITH DEPOSIT' : 'NO DEPOSIT'}
          </Text>
        </View>
      </View>

      <View style={styles.inputWrap}>
        <Text style={[styles.label, { color: colors.secondary }]}>Matured 15-Year PPF Balance (₹):</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={maturedBalance}
          onChangeText={setMaturedBalance}
          keyboardType="numeric"
          placeholder="4000000"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <TouchableOpacity
        style={[styles.toggleBtn, { borderColor: colors.border }]}
        onPress={() => setWithContribution(!withContribution)}
      >
        <Ionicons name={withContribution ? 'checkbox' : 'square-outline'} size={18} color="#3B82F6" />
        <Text style={[styles.toggleText, { color: colors.text }]}>
          Extend with fresh ₹1.5L annual deposits (Form H within 1 year)?
        </Text>
      </TouchableOpacity>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Corpus After 5 Years</Text>
          <Text style={[styles.statValue, { color: '#3B82F6' }]}>
            ₹{report.projectedExtendedCorpusInr.toLocaleString('en-IN')}
          </Text>
          <Text style={[styles.statSub, { color: '#10B981' }]}>Interest: +₹{report.totalTaxFreeInterestEarnedInr.toLocaleString('en-IN')}</Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Max Permissible Withdrawal</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.maximumPermissibleWithdrawalInr.toLocaleString('en-IN')}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>{withContribution ? '60% of Opening' : '100% Flexible'}</Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#3B82F615', borderColor: '#3B82F640' }]}>
        <Ionicons name="information-circle-outline" size={16} color="#3B82F6" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.advisoryRule} Tax saved on deposits: ₹{report.cumulative80cTaxSavedInr.toLocaleString('en-IN')}.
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
    backgroundColor: '#3B82F620',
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
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
  },
  toggleText: {
    fontSize: 11,
    fontWeight: '500',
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
  statSub: {
    fontSize: 10,
    marginTop: 2,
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

