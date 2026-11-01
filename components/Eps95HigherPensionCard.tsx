import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateEps95HigherPension } from '@/lib/eps95HigherPension';

export const Eps95HigherPensionCard: React.FC = () => {
  const { colors } = useTheme();
  const [salary, setSalary] = useState('85000');
  const [service, setService] = useState('30');

  const report = calculateEps95HigherPension({
    actualAverageMonthlySalary60MonthsInr: parseFloat(salary) || 85000,
    pensionableServiceYears: parseInt(service, 10) || 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="school" size={20} color="#6366F1" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>EPS-95 Higher Pension Verdict</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>Supreme Court Actual Salary vs ₹15,000 Wage Ceiling</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#6366F120' }]}>
          <Text style={[styles.badgeText, { color: '#6366F1' }]}>+{report.bonusServiceYearsAdded}Y Bonus</Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Avg Monthly Salary (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={salary}
            onChangeText={setSalary}
            keyboardType="numeric"
            placeholder="85000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Service (Years):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={service}
            onChangeText={setService}
            keyboardType="numeric"
            placeholder="30"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Capped Wage Pension</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.monthlyPensionOnStatutoryCeilingInr.toLocaleString('en-IN')} / mo
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Higher Wage Pension</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.monthlyPensionOnActualSalaryInr.toLocaleString('en-IN')} / mo
          </Text>
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Monthly Increment</Text>
          <Text style={[styles.statValue, { color: '#6366F1' }]}>
            +₹{report.monthlyPensionIncrementInr.toLocaleString('en-IN')} / mo
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>EPF Transfer Demand</Text>
          <Text style={[styles.statValue, { color: '#F59E0B' }]}>
            ₹{report.estimatedEpfToEpsTransferDemandInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#6366F115', borderColor: '#6366F140' }]}>
        <Ionicons name="information-circle-outline" size={16} color="#6366F1" />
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
    backgroundColor: '#6366F120',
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
