import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSgbJointHoldingTaxAllocation } from '@/lib/sgbJointHoldingTaxShield';

export const SgbJointHoldingTaxCard: React.FC = () => {
  const { colors } = useTheme();
  const [grams, setGrams] = useState('4000');
  const [goldPrice, setGoldPrice] = useState('5000');
  const [isRbiRedemption, setIsRbiRedemption] = useState(true);

  const report = calculateSgbJointHoldingTaxAllocation({
    totalGramsHeldJointly: parseFloat(grams) || 4000,
    primaryApplicantInvestedSharePercent: 50,
    secondaryApplicantInvestedSharePercent: 50,
    goldIssuePricePerGram: parseFloat(goldPrice) || 5000,
    isRedeemedViaRbiWindow: isRbiRedemption,
    primaryHolderTaxSlabPercent: 30,
    secondaryHolderTaxSlabPercent: 20,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="people-circle" size={20} color="#EAB308" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>SGB Joint Holding Quota Shield</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Primary 4kg Cap Allocation & Sec 47(viic) Tax-Free Exit
          </Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#EAB30820' }]}>
          <Text style={[styles.badgeText, { color: '#EAB308' }]}>
            {report.capitalGainsExemptionStatus === '100%_TAX_FREE_SECTION_47_VIIC'
              ? '100% TAX FREE'
              : 'TAXABLE'}
          </Text>
        </View>
      </View>

      <View style={styles.gridRow}>
        <View style={[styles.inputHalf, { marginRight: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Joint Holding (Grams):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={grams}
            onChangeText={setGrams}
            keyboardType="numeric"
            placeholder="4000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={[styles.inputHalf, { marginLeft: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Issue Price/g (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={goldPrice}
            onChangeText={setGoldPrice}
            keyboardType="numeric"
            placeholder="5000"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={[styles.resultBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>1st Applicant Quota Used:</Text>
          <Text style={[styles.statValue, { color: colors.text, fontWeight: 'bold' }]}>
            {report.primaryHolderGramsAccountedUnderLimit}g / 4,000g
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>2nd Applicant Free Quota:</Text>
          <Text style={[styles.statValue, { color: '#10B981', fontWeight: 'bold' }]}>
            {report.secondaryHolderRemainingIndividualQuotaGrams}g intact (0g consumed)
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Annual 2.5% Coupon Total:</Text>
          <Text style={[styles.statValue, { color: '#EAB308', fontWeight: 'bold' }]}>
            ₹{report.totalAnnualCouponIncome.toLocaleString()} / yr
          </Text>
        </View>
        <Text style={[styles.advisoryText, { color: colors.secondary }]}>
          {report.rbiJointQuotaGuidance}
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
    backgroundColor: '#EAB30815',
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

