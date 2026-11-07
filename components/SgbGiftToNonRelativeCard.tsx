import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateSgbGiftTaxation } from '@/lib/sgbGiftToNonRelativeTax';

export const SgbGiftToNonRelativeCard: React.FC = () => {
  const { colors } = useTheme();
  const [grams, setGrams] = useState('10');
  const [goldFmv, setGoldFmv] = useState('7200');
  const [isRelative, setIsRelative] = useState(false);
  const [isMarriage, setIsMarriage] = useState(false);

  const report = evaluateSgbGiftTaxation({
    numberOfGramsGifted: parseFloat(grams) || 10,
    goldFairMarketValuePerGram: parseFloat(goldFmv) || 7200,
    isRecipientRelativeUnderIncomeTaxAct: isRelative,
    isGiftReceivedOnOccasionOfMarriage: isMarriage,
    otherGiftsReceivedFromNonRelativesInFy: 0,
    recipientTaxSlabPercent: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="gift" size={20} color="#EAB308" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>SGB Gift Sec 56(2)(x) ₹50k Trap</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Non-Relative 100% Taxable Trigger vs Relative Exemption
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.isGiftTaxableInHandsOfRecipient ? '#EF444420' : '#10B98120' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.isGiftTaxableInHandsOfRecipient ? '#EF4444' : '#10B981' },
            ]}
          >
            {report.isGiftTaxableInHandsOfRecipient ? 'TAXABLE IN FULL' : 'TAX FREE'}
          </Text>
        </View>
      </View>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[
            styles.toggleBtn,
            { borderColor: colors.border, backgroundColor: isRelative ? '#10B98120' : 'transparent' },
          ]}
          onPress={() => setIsRelative(!isRelative)}
        >
          <Ionicons
            name={isRelative ? 'checkmark-circle' : 'person-outline'}
            size={16}
            color={isRelative ? '#10B981' : colors.secondary}
          />
          <Text style={[styles.toggleBtnText, { color: colors.text }]}>
            {isRelative ? 'Defined Relative (Exempt)' : 'Non-Relative'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.toggleBtn,
            { borderColor: colors.border, backgroundColor: isMarriage ? '#EC489920' : 'transparent' },
          ]}
          onPress={() => setIsMarriage(!isMarriage)}
        >
          <Ionicons
            name={isMarriage ? 'heart' : 'heart-outline'}
            size={16}
            color={isMarriage ? '#EC4899' : colors.secondary}
          />
          <Text style={[styles.toggleBtnText, { color: colors.text }]}>
            Marriage Gift
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.gridRow}>
        <View style={[styles.inputHalf, { marginRight: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Grams Gifted:</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={grams}
            onChangeText={setGrams}
            keyboardType="numeric"
            placeholder="10"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={[styles.inputHalf, { marginLeft: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>FMV Price/g (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={goldFmv}
            onChangeText={setGoldFmv}
            keyboardType="numeric"
            placeholder="7200"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={[styles.resultBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Gift Fair Market Value:</Text>
          <Text style={[styles.statValue, { color: colors.text, fontWeight: 'bold' }]}>
            ₹{report.totalFairMarketValueOfSgbGift.toLocaleString()} (Threshold: ₹{report.statutoryExemptionThreshold.toLocaleString()})
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Taxable Income from Other Sources:</Text>
          <Text style={[styles.statValue, { color: report.isGiftTaxableInHandsOfRecipient ? '#EF4444' : '#10B981', fontWeight: 'bold' }]}>
            ₹{report.taxableIncomeFromOtherSources.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Tax Payable by Recipient:</Text>
          <Text style={[styles.statValue, { color: '#EF4444', fontWeight: 'bold' }]}>
            ₹{report.taxPayableByRecipient.toLocaleString()} (~31.2% slab)
          </Text>
        </View>
        <Text style={[styles.advisoryText, { color: colors.secondary }]}>
          {report.complianceNotice}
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
  toggleRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  toggleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 6,
    borderRadius: 8,
    borderWidth: 1,
    gap: 6,
  },
  toggleBtnText: {
    fontSize: 11,
    fontWeight: '600',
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

