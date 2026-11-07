import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateSection194aBankFdTds } from '@/lib/section194aBankFdThresholdSentinel';

export const Section194aBankFdThresholdCard: React.FC = () => {
  const { colors } = useTheme();
  const [interest, setInterest] = useState('48000');
  const [isSenior, setIsSenior] = useState(true);
  const [hasPan, setHasPan] = useState(true);
  const [totIncome, setTotIncome] = useState('450000');
  const [hasForm15, setHasForm15] = useState(false);

  const report = evaluateSection194aBankFdTds({
    annualFdInterestAccruedInBank: parseFloat(interest) || 0,
    isSeniorCitizen: isSenior,
    hasValidPan: hasPan,
    totalAnnualTaxableIncomeFromAllSources: parseFloat(totIncome) || 0,
    isSubmittedForm15GOr15H: hasForm15,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="shield" size={20} color="#3B82F6" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 194A Bank FD TDS Sentinel</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            ₹50k Senior / ₹40k Non-Senior &amp; Form 15G/15H Shield
          </Text>
        </View>
      </View>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[styles.toggleBtn, isSenior && { backgroundColor: '#3B82F6' }]}
          onPress={() => setIsSenior(!isSenior)}
        >
          <Text style={[styles.toggleText, isSenior && styles.toggleTextActive]}>
            {isSenior ? '✓ Senior Citizen (₹50k)' : 'Non-Senior (₹40k)'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.toggleBtn, hasForm15 && { backgroundColor: '#10B981' }]}
          onPress={() => setHasForm15(!hasForm15)}
        >
          <Text style={[styles.toggleText, hasForm15 && styles.toggleTextActive]}>
            {hasForm15 ? `✓ ${isSenior ? 'Form 15H' : 'Form 15G'} Filed` : 'No Form 15 Filed'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Annual FD Interest (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={interest}
            onChangeText={setInterest}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Total Income (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={totIncome}
            onChangeText={setTotIncome}
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>TDS Rate</Text>
          <Text style={[styles.statValue, { color: report.tdsRatePercent > 0 ? '#EF4444' : '#10B981' }]}>
            {report.tdsRatePercent}%
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>
            Floor: ₹{report.statutoryThreshold.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>TDS Withheld</Text>
          <Text style={[styles.statValue, { color: '#EF4444' }]}>
            ₹{report.tdsAmountToDeduct.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Form 26AS</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Net Interest</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.netInterestPayout.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Bank Credit</Text>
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
    fontSize: 12,
    marginTop: 2,
  },
  toggleRow: {
    flexDirection: 'row',
    gap: 8,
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
  guidance: {
    fontSize: 11,
    lineHeight: 16,
    fontStyle: 'italic',
  },
});

