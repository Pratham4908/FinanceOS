import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSection54ecExemption } from '@/lib/section54ecCapitalGainBonds';

export const Section54ecSentinelCard: React.FC = () => {
  const { colors } = useTheme();
  const [ltcg, setLtcg] = useState('4500000');
  const [investment, setInvestment] = useState('4500000');
  const [isPledged, setIsPledged] = useState(false);

  const report = calculateSection54ecExemption({
    longTermCapitalGainFromLandOrBuilding: parseFloat(ltcg) || 4500000,
    dateOfAssetTransferIso: '2024-04-10',
    dateOfBondInvestmentIso: '2024-08-15',
    bondInvestmentAmount: parseFloat(investment) || 4500000,
    isLoanOrAdvanceTakenAgainstBonds: isPledged,
    yearsHeldSinceBondInvestment: 1,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="business" size={20} color="#10B981" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 54EC Capital Gain Bonds</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            NHAI/REC ₹50L Exemption Cap & 5-Year Lock-in Sentinel
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.isEligibleForExemption ? '#10B98120' : '#EF444420' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.isEligibleForExemption ? '#10B981' : '#EF4444' },
            ]}
          >
            {report.isViolationTriggered
              ? 'PLEDGE VIOLATION'
              : report.isEligibleForExemption
              ? 'LTCG EXEMPT'
              : 'INELIGIBLE'}
          </Text>
        </View>
      </View>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[
            styles.toggleBtn,
            { borderColor: colors.border, backgroundColor: isPledged ? '#EF444420' : 'transparent' },
          ]}
          onPress={() => setIsPledged(!isPledged)}
        >
          <Ionicons
            name={isPledged ? 'warning' : 'shield-checkmark'}
            size={16}
            color={isPledged ? '#EF4444' : '#10B981'}
          />
          <Text style={[styles.toggleBtnText, { color: colors.text }]}>
            {isPledged ? 'Loan/Pledge Taken on Bonds' : 'Clean Holding (No Pledging)'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.gridRow}>
        <View style={[styles.inputHalf, { marginRight: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>LTCG on Land/Building (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={ltcg}
            onChangeText={setLtcg}
            keyboardType="numeric"
            placeholder="4500000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={[styles.inputHalf, { marginLeft: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Bond Investment (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={investment}
            onChangeText={setInvestment}
            keyboardType="numeric"
            placeholder="4500000"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={[styles.resultBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Statutory Cap:</Text>
          <Text style={[styles.statValue, { color: colors.text, fontWeight: 'bold' }]}>
            ₹{report.statutoryMaxCap.toLocaleString()} across FY
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Exempt Capital Gain:</Text>
          <Text style={[styles.statValue, { color: '#10B981', fontWeight: 'bold' }]}>
            ₹{report.exemptCapitalGainAmount.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Remaining Taxable LTCG:</Text>
          <Text style={[styles.statValue, { color: report.remainingTaxableLtcg > 0 ? '#EF4444' : colors.text }]}>
            ₹{report.remainingTaxableLtcg.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Tax Saved (12.5% rate):</Text>
          <Text style={[styles.statValue, { color: '#10B981', fontWeight: 'bold' }]}>
            ₹{report.taxSavedEstimateAt12_5Pct.toLocaleString()}
          </Text>
        </View>
        <Text style={[styles.advisoryText, { color: colors.secondary }]}>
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
  toggleRow: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    gap: 6,
  },
  toggleBtnText: {
    fontSize: 12,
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

