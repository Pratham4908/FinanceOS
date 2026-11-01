import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateVrsExemption } from '@/lib/vrsTaxExemption';

export const VrsTaxExemptionCard: React.FC = () => {
  const { colors } = useTheme();
  const [compensation, setCompensation] = useState('1800000');
  const [serviceYears, setServiceYears] = useState('15');

  const report = calculateVrsExemption({
    vrsCompensationReceivedInr: parseFloat(compensation) || 1800000,
    employeeAgeYears: 52,
    completedYearsOfService: parseInt(serviceYears, 10) || 15,
    lastDrawnMonthlySalaryInr: 80000,
    monthsOfServiceRemaining: 48,
    taxSlabRatePct: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="hand-right" size={20} color="#8B5CF6" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>VRS Section 10(10C) Exemption</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>Golden Handshake Severance ₹5 Lakh Statutory Shield</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#8B5CF620' }]}>
          <Text style={[styles.badgeText, { color: '#8B5CF6' }]}>₹5L Tax-Free</Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>VRS Package (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={compensation}
            onChangeText={setCompensation}
            keyboardType="numeric"
            placeholder="1800000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Service (Years):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={serviceYears}
            onChangeText={setServiceYears}
            keyboardType="numeric"
            placeholder="15"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Exempted Amount</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.eligibleExemptionAmountInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Tax Due (Slab)</Text>
          <Text style={[styles.statValue, { color: report.taxPayableAtSlabRateInr > 0 ? '#EF4444' : '#10B981' }]}>
            ₹{report.taxPayableAtSlabRateInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Taxable Severance</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.taxableVrsCompensationInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Net In-Hand Payout</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.netPostTaxVrsPayoutInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#8B5CF615', borderColor: '#8B5CF640' }]}>
        <Ionicons name="shield-checkmark" size={16} color="#8B5CF6" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.statutoryAdvisory}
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
    backgroundColor: '#8B5CF620',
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
