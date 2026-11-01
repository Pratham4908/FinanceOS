import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateAffordableHousingStack } from '@/lib/affordableHousingStack';

export const AffordableHousingStackCard: React.FC = () => {
  const { colors } = useTheme();
  const [interestPaid, setInterestPaid] = useState('320000');
  const [propertyValue, setPropertyValue] = useState('4200000');
  const [isFirstTime, setIsFirstTime] = useState(true);

  const report = calculateAffordableHousingStack({
    actualAnnualInterestPaidInr: parseFloat(interestPaid) || 320000,
    stampDutyPropertyValueInr: parseFloat(propertyValue) || 4200000,
    isFirstTimeHomeBuyer: isFirstTime,
    taxSlabRatePct: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="home" size={20} color="#06B6D4" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Affordable Housing Double-Stack</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>Sec 24(b) ₹2L + Sec 80EEA ₹1.5L = ₹3.5L Shield</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: report.isEligibleForStack ? '#06B6D420' : '#F59E0B20' }]}>
          <Text style={[styles.badgeText, { color: report.isEligibleForStack ? '#06B6D4' : '#F59E0B' }]}>
            {report.isEligibleForStack ? '₹3.5L Stack Active' : 'Sec 24(b) Only'}
          </Text>
        </View>
      </View>

      <View style={styles.inputWrap}>
        <Text style={[styles.label, { color: colors.secondary }]}>Annual Interest Paid (₹):</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={interestPaid}
          onChangeText={setInterestPaid}
          keyboardType="numeric"
          placeholder="320000"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <View style={styles.inputWrap}>
        <Text style={[styles.label, { color: colors.secondary }]}>Stamp Duty Property Value (Max ₹45L for 80EEA):</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={propertyValue}
          onChangeText={setPropertyValue}
          keyboardType="numeric"
          placeholder="4200000"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <View style={styles.catRow}>
        <TouchableOpacity
          style={[
            styles.catBtn,
            { borderColor: isFirstTime ? '#06B6D4' : colors.border },
            isFirstTime && { backgroundColor: '#06B6D420' },
          ]}
          onPress={() => setIsFirstTime(true)}
        >
          <Text style={[styles.catText, { color: isFirstTime ? '#06B6D4' : colors.secondary }]}>
            First-Time Home Buyer
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.catBtn,
            { borderColor: !isFirstTime ? '#06B6D4' : colors.border },
            !isFirstTime && { backgroundColor: '#06B6D420' },
          ]}
          onPress={() => setIsFirstTime(false)}
        >
          <Text style={[styles.catText, { color: !isFirstTime ? '#06B6D4' : colors.secondary }]}>
            Owns Other Property
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Sec 24(b) Claim</Text>
          <Text style={[styles.statValue, { color: '#06B6D4' }]}>
            ₹{report.section24bDeductionInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Sec 80EEA Extra</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.section80eeaDeductionInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Total Deduction</Text>
          <Text style={[styles.statValue, { color: '#06B6D4' }]}>
            ₹{report.totalCombinedDeductionInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Annual Tax Saved</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.annualTaxSavedInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#06B6D415', borderColor: '#06B6D440' }]}>
        <Ionicons name="shield-checkmark" size={16} color="#06B6D4" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.statutoryGuidance}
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
