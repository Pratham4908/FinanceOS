import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { comparePotdVsTaxSaverFd } from '@/lib/potdVsTaxSaverFd';

export const PotdVsTaxSaverFdCard: React.FC = () => {
  const { colors } = useTheme();
  const [depositAmount, setDepositAmount] = useState('150000');

  const report = comparePotdVsTaxSaverFd({
    depositAmountInr: parseFloat(depositAmount) || 150000,
    potdRatePct: 7.5,
    bankTaxSaverFdRatePct: 7.0,
    taxSlabRatePct: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="business" size={20} color="#F59E0B" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>5Y POTD vs Bank Tax Saver FD</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>Section 80C Sovereign Safety & Yield Spread</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#F59E0B20' }]}>
          <Text style={[styles.badgeText, { color: '#F59E0B' }]}>80C DEDUCTION</Text>
        </View>
      </View>

      <View style={styles.inputWrap}>
        <Text style={[styles.label, { color: colors.secondary }]}>Investment Amount (₹ Max 1.5L for 80C)</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={depositAmount}
          onChangeText={setDepositAmount}
          keyboardType="numeric"
          placeholder="150000"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <View style={styles.compareRow}>
        <View style={[styles.compareBox, { backgroundColor: colors.background, borderColor: '#10B981', borderWidth: 1 }]}>
          <Text style={[styles.compareTitle, { color: '#10B981' }]}>Post Office (7.5%)</Text>
          <Text style={[styles.compareValue, { color: colors.text }]}>
            ₹{report.potdTotalMaturityInr.toLocaleString('en-IN')}
          </Text>
          <Text style={[styles.compareSub, { color: colors.secondary }]}>
            Interest: ₹{report.potdTotalInterestInr.toLocaleString('en-IN')}
          </Text>
        </View>

        <View style={[styles.compareBox, { backgroundColor: colors.background, borderColor: colors.border, borderWidth: 1 }]}>
          <Text style={[styles.compareTitle, { color: colors.secondary }]}>Bank FD (7.0%)</Text>
          <Text style={[styles.compareValue, { color: colors.text }]}>
            ₹{report.bankFdTotalMaturityInr.toLocaleString('en-IN')}
          </Text>
          <Text style={[styles.compareSub, { color: colors.secondary }]}>
            Interest: ₹{report.bankFdTotalInterestInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={styles.gainBanner}>
        <Text style={styles.gainBannerText}>
          POTD Sovereign Advantage: +₹{report.postOfficeSovereignLeadInr.toLocaleString('en-IN')} higher return + Tax Saved: ₹{report.immediateTaxSavedInr.toLocaleString('en-IN')}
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
    marginBottom: 12,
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
  compareRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  compareBox: {
    flex: 1,
    padding: 10,
    borderRadius: 8,
  },
  compareTitle: {
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 4,
  },
  compareValue: {
    fontSize: 15,
    fontWeight: '700',
  },
  compareSub: {
    fontSize: 10,
    marginTop: 2,
  },
  gainBanner: {
    backgroundColor: '#10B98115',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#10B98140',
  },
  gainBannerText: {
    fontSize: 11,
    color: '#10B981',
    fontWeight: '600',
    textAlign: 'center',
  },
});

