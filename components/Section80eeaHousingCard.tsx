import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSection80eeaHousingDeduction } from '@/lib/section80eeaAffordableHousing';

export const Section80eeaHousingCard: React.FC = () => {
  const { colors } = useTheme();
  const [interestPaid, setInterestPaid] = useState('380000');
  const [stampValue, setStampValue] = useState('4200000');
  const [isOldRegime, setIsOldRegime] = useState(true);

  const report = calculateSection80eeaHousingDeduction({
    loanSanctionDateIso: '2021-08-15',
    stampDutyValueOfProperty: parseFloat(stampValue) || 4200000,
    isFirstTimeHomebuyer: true,
    isEligibleForSection80ee: false,
    totalAnnualHomeLoanInterestPaid: parseFloat(interestPaid) || 380000,
    taxRegime: isOldRegime ? 'OLD_TAX_REGIME' : 'NEW_TAX_REGIME',
    taxpayerSlabRatePercent: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="home-outline" size={20} color="#10B981" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 80EEA ₹3.5L Housing Interest Stack</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Sec 24(b) ₹2L + Sec 80EEA ₹1.5L First-Time Buyer Shield
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.isSection80eeaEligible ? '#10B98120' : '#64748B20' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.isSection80eeaEligible ? '#10B981' : '#64748B' },
            ]}
          >
            {report.isSection80eeaEligible ? '₹3.5L STACK' : 'SEC 24(b) ONLY'}
          </Text>
        </View>
      </View>

      <View style={styles.gridRow}>
        <View style={[styles.inputHalf, { marginRight: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Annual Interest (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={interestPaid}
            onChangeText={setInterestPaid}
            keyboardType="numeric"
            placeholder="380000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={[styles.inputHalf, { marginLeft: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Stamp Duty Value (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={stampValue}
            onChangeText={setStampValue}
            keyboardType="numeric"
            placeholder="4200000"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={[styles.resultBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Sec 24(b) Standard Base:</Text>
          <Text style={[styles.statValue, { color: colors.text, fontWeight: 'bold' }]}>
            ₹{report.section24bDeductionClaimed.toLocaleString()} / ₹2,00,000
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Sec 80EEA Extra Deduction:</Text>
          <Text style={[styles.statValue, { color: '#10B981', fontWeight: 'bold' }]}>
            +₹{report.section80eeaDeductionClaimed.toLocaleString()} / ₹1,50,000
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Total Combined Interest Shield:</Text>
          <Text style={[styles.statValue, { color: '#10B981', fontWeight: 'bold' }]}>
            ₹{report.totalCombinedInterestDeduction.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Tax Saved (~31.2% slab):</Text>
          <Text style={[styles.statValue, { color: '#10B981', fontWeight: 'bold' }]}>
            ₹{report.taxSavedEstimateCombined.toLocaleString()}
          </Text>
        </View>
        <Text style={[styles.advisoryText, { color: colors.secondary }]}>
          {report.complianceGuidance}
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
    backgroundColor: '#10B98115',
    alignItems: 'center',
    justifyContent: 'center',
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
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  gridRow: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  inputHalf: {
    flex: 1,
  },
  label: {
    fontSize: 12,
    marginBottom: 4,
  },
  input: {
    height: 38,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    fontSize: 13,
  },
  resultBox: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 6,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  statLabel: {
    fontSize: 12,
  },
  statValue: {
    fontSize: 12,
  },
  advisoryText: {
    fontSize: 11,
    fontStyle: 'italic',
    marginTop: 4,
    lineHeight: 16,
  },
});

