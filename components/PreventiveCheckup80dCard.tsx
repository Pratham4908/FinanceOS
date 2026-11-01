import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculatePreventiveCheckup80D } from '@/lib/preventiveCheckup80d';

export const PreventiveCheckup80dCard: React.FC = () => {
  const { colors } = useTheme();
  const [selfExpense, setSelfExpense] = useState('5000');
  const [existingPremium, setExistingPremium] = useState('18000');

  const report = calculatePreventiveCheckup80D({
    actualCheckupExpenseInr: parseFloat(selfExpense) || 5000,
    healthInsurancePremiumSelfInr: parseFloat(existingPremium) || 18000,
    isSeniorCitizen: false,
    taxSlabRatePct: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="medkit" size={20} color="#06B6D4" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>80D Preventive Health Shield</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>₹5,000 Annual Quota • Cash Payments Permitted</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#06B6D420' }]}>
          <Text style={[styles.badgeText, { color: '#06B6D4' }]}>CASH ALLOWED</Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Check-Up Spent (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={selfExpense}
            onChangeText={setSelfExpense}
            keyboardType="numeric"
            placeholder="5000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Existing Health Premium</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={existingPremium}
            onChangeText={setExistingPremium}
            keyboardType="numeric"
            placeholder="18000"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Claimable 80D Deduction</Text>
          <Text style={[styles.statValue, { color: '#06B6D4' }]}>
            ₹{report.totalCheckupDeductionInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Tax Saved (30% Slab)</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.taxSavedInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#06B6D415', borderColor: '#06B6D440' }]}>
        <Ionicons name="information-circle-outline" size={16} color="#06B6D4" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.advisory} Includes blood tests, whole-body checkups, and diagnostic screenings.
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
    backgroundColor: '#06B6D420',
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
    marginBottom: 12,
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

