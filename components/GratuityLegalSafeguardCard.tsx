import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateGratuityLegalSafeguard } from '@/lib/gratuityLegalSafeguard';

export const GratuityLegalSafeguardCard: React.FC = () => {
  const { colors } = useTheme();
  const [basicSalary, setBasicSalary] = useState('85000');
  const [serviceYears, setServiceYears] = useState('8');
  const [delayedDays, setDelayedDays] = useState('60');

  const report = evaluateGratuityLegalSafeguard({
    lastDrawnMonthlyBasicPlusDa: parseFloat(basicSalary) || 85000,
    completedYearsOfService: parseFloat(serviceYears) || 8,
    daysDelayedBeyond30Days: parseInt(delayedDays, 10) || 0,
    disputeReason: 'unlawful_employer_withholding',
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="shield-checkmark" size={20} color="#10B981" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Gratuity Legal & Delay Sentinel</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>Sec 7(3A) 10% Penal Interest • Sec 13 Protection</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#10B98120' }]}>
          <Text style={[styles.badgeText, { color: '#10B981' }]}>ACT 1972</Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>Basic+DA (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={basicSalary}
            onChangeText={setBasicSalary}
            keyboardType="numeric"
            placeholder="85000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>Service (Yrs)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={serviceYears}
            onChangeText={setServiceYears}
            keyboardType="numeric"
            placeholder="8"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>Days Delayed</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={delayedDays}
            onChangeText={setDelayedDays}
            keyboardType="numeric"
            placeholder="60"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Statutory Gratuity</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.statutoryGratuityPayableInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>10% Delayed Interest</Text>
          <Text style={[styles.statValue, { color: '#EF4444' }]}>
            +₹{report.delayedInterestPayableByEmployerInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#10B98115', borderColor: '#10B98140' }]}>
        <Ionicons name="information-circle-outline" size={16} color="#10B981" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.legalNoticeAdvice} Total payable to employee: ₹{report.netPayableToEmployeeInr.toLocaleString('en-IN')}.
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
    gap: 8,
    marginBottom: 12,
  },
  flexThird: {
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
    paddingHorizontal: 8,
    fontSize: 13,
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
