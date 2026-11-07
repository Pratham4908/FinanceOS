import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import {
  calculateRoyaltyTaxDeduction,
  RoyaltyIncomeType,
} from '@/lib/royaltyDeductionSection80qqb80rrb';

export const RoyaltyDeduction80qqb80rrbCard: React.FC = () => {
  const { colors } = useTheme();
  const [royaltyType, setRoyaltyType] = useState<RoyaltyIncomeType>(
    'AUTHORS_LITERARY_ARTISTIC_SCIENTIFIC_BOOKS'
  );
  const [grossRoyalty, setGrossRoyalty] = useState('450000');
  const [expenses, setExpenses] = useState('50000');
  const [isLumpSum, setIsLumpSum] = useState(true);
  const [hasCert, setHasCert] = useState(true);

  const report = calculateRoyaltyTaxDeduction({
    royaltyType,
    grossRoyaltyIncomeReceived: parseFloat(grossRoyalty) || 450000,
    isLumpSumConsideration: isLumpSum,
    expensesIncurredEarningRoyalty: parseFloat(expenses) || 0,
    hasForm10cceOr10ccdCertificate: hasCert,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="book" size={20} color="#8B5CF6" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 80QQB & 80RRB Royalty Shield</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            ₹3 Lakhs Statutory Cap for Authors & Patent Holders
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.isEligible ? '#10B98120' : '#EF444420' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.isEligible ? '#10B981' : '#EF4444' },
            ]}
          >
            {report.isEligible ? report.applicableSection : 'INELIGIBLE'}
          </Text>
        </View>
      </View>

      <View style={styles.typeSelectorRow}>
        <TouchableOpacity
          style={[
            styles.typeBtn,
            {
              borderColor: colors.border,
              backgroundColor:
                royaltyType === 'AUTHORS_LITERARY_ARTISTIC_SCIENTIFIC_BOOKS'
                  ? '#8B5CF620'
                  : 'transparent',
            },
          ]}
          onPress={() => setRoyaltyType('AUTHORS_LITERARY_ARTISTIC_SCIENTIFIC_BOOKS')}
        >
          <Text style={[styles.typeBtnText, { color: colors.text }]}>Book Author (80QQB)</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.typeBtn,
            {
              borderColor: colors.border,
              backgroundColor:
                royaltyType === 'PATENT_REGISTERED_UNDER_PATENTS_ACT_1970'
                  ? '#8B5CF620'
                  : 'transparent',
            },
          ]}
          onPress={() => setRoyaltyType('PATENT_REGISTERED_UNDER_PATENTS_ACT_1970')}
        >
          <Text style={[styles.typeBtnText, { color: colors.text }]}>Patent Holder (80RRB)</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.gridRow}>
        <View style={[styles.inputHalf, { marginRight: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Gross Royalty (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={grossRoyalty}
            onChangeText={setGrossRoyalty}
            keyboardType="numeric"
            placeholder="450000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={[styles.inputHalf, { marginLeft: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Expenses (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={expenses}
            onChangeText={setExpenses}
            keyboardType="numeric"
            placeholder="50000"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={[styles.resultBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Deduction Approved:</Text>
          <Text style={[styles.statValue, { color: '#10B981', fontWeight: 'bold' }]}>
            ₹{report.netSectionDeductionApproved.toLocaleString()} / ₹{report.statutoryMaxCap.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Taxable Royalty Remaining:</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.taxableRoyaltyRemaining.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Tax Saved (~31.2% slab):</Text>
          <Text style={[styles.statValue, { color: '#10B981', fontWeight: 'bold' }]}>
            ₹{report.taxSavedEstimateAt30Pct.toLocaleString()}
          </Text>
        </View>
        <Text style={[styles.advisoryText, { color: colors.secondary }]}>
          {report.complianceReason}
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
    backgroundColor: '#8B5CF615',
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
  typeSelectorRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  typeBtn: {
    flex: 1,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  typeBtnText: {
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

