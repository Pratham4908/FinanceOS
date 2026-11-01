import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculatePmvvyPension } from '@/lib/pmvvyPensionCalculator';

export const PmvvyPensionCard: React.FC = () => {
  const { colors } = useTheme();
  const [purchasePrice, setPurchasePrice] = useState('1500000');
  const [frequency, setFrequency] = useState<'MONTHLY' | 'QUARTERLY' | 'YEARLY'>('MONTHLY');

  const report = calculatePmvvyPension({
    purchasePriceInr: parseFloat(purchasePrice) || 1500000,
    pensionFrequency: frequency,
    seniorCitizenAgeYears: 65,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="shield" size={20} color="#F59E0B" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>PM Vaya Vandana Yojana (PMVVY)</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>LIC & MoF Guaranteed Senior Citizen Pension</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#F59E0B20' }]}>
          <Text style={[styles.badgeText, { color: '#F59E0B' }]}>AGE 60+</Text>
        </View>
      </View>

      <View style={styles.inputWrap}>
        <Text style={[styles.label, { color: colors.secondary }]}>Purchase Price (₹ Max 15 Lakhs):</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={purchasePrice}
          onChangeText={setPurchasePrice}
          keyboardType="numeric"
          placeholder="1500000"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <View style={styles.freqRow}>
        {(['MONTHLY', 'QUARTERLY', 'YEARLY'] as const).map((f) => (
          <TouchableOpacity
            key={f}
            style={[
              styles.freqBtn,
              { borderColor: frequency === f ? '#F59E0B' : colors.border },
              frequency === f && { backgroundColor: '#F59E0B20' },
            ]}
            onPress={() => setFrequency(f)}
          >
            <Text style={[styles.freqText, { color: frequency === f ? '#F59E0B' : colors.secondary }]}>
              {f}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Assured Pension</Text>
          <Text style={[styles.statValue, { color: '#F59E0B' }]}>
            ₹{report.pensionAmountPerPeriodInr.toLocaleString('en-IN')}/{frequency.toLowerCase().replace('ly', '')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Annual Income</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.annualTotalPensionInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#F59E0B15', borderColor: '#F59E0B40' }]}>
        <Ionicons name="information-circle-outline" size={16} color="#F59E0B" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          Assured rate: {report.assuredInterestRatePct}%. 10-year term with 100% principal refund on maturity (₹{report.maturityRefundInr.toLocaleString('en-IN')}) and 98% surrender value for medical emergencies.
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
  freqRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  freqBtn: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
  },
  freqText: {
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

