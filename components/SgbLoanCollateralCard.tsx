import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateSgbLoanCollateral } from '@/lib/sgbLoanCollateralMatrix';

export const SgbLoanCollateralCard: React.FC = () => {
  const { colors } = useTheme();
  const [units, setUnits] = useState('100');
  const [goldPrice, setGoldPrice] = useState('7600');
  const [issuePrice, setIssuePrice] = useState('4000');
  const [loanRequest, setLoanRequest] = useState('450000');

  const report = evaluateSgbLoanCollateral({
    unitsGrams: parseFloat(units) || 100,
    prevailingIbjaGoldPricePerGram: parseFloat(goldPrice) || 7600,
    issuePricePerGram: parseFloat(issuePrice) || 4000,
    requestedLoanAmount: parseFloat(loanRequest) || 450000,
    lenderType: 'SCHEDULED_COMMERCIAL_BANK',
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="lock-closed" size={20} color="#EAB308" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>SGB Loan Collateral & LTV Matrix</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            75% RBI Regulatory Cap & Active Coupon Retention
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.isLoanApproved ? '#10B98120' : '#EF444420' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.isLoanApproved ? '#10B981' : '#EF4444' },
            ]}
          >
            {report.isLoanApproved ? `${report.regulatoryMaxLtvPercent}% LTV APPROVED` : 'EXCEEDS LTV'}
          </Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>Grams:</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={units}
            onChangeText={setUnits}
            keyboardType="numeric"
            placeholder="100"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>Gold (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={goldPrice}
            onChangeText={setGoldPrice}
            keyboardType="numeric"
            placeholder="7600"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>Loan (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={loanRequest}
            onChangeText={setLoanRequest}
            keyboardType="numeric"
            placeholder="450000"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Collateral Valuation</Text>
          <Text style={[styles.statValue, { color: '#EAB308' }]}>
            ₹{report.totalCollateralMarketValue.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Max Loan (75% LTV)</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.maximumSanctionableLoan.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Sanctioned Amount</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.sanctionedLoanAmount.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Annual Coupon Paid to You</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            +₹{report.annualSovereignCouponPreserved.toLocaleString('en-IN')}/yr
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#EAB30815', borderColor: '#EAB30840' }]}>
        <Ionicons name="information-circle" size={16} color="#EAB308" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.lenderAdvisory}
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
    backgroundColor: '#EAB30820',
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
    fontSize: 11,
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  inputRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  flexThird: {
    flex: 1,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    fontSize: 12.5,
    fontWeight: '600',
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  statBox: {
    flex: 1,
    padding: 10,
    borderRadius: 10,
  },
  statLabel: {
    fontSize: 10.5,
    fontWeight: '600',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 13,
    fontWeight: '700',
  },
  advisoryBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    gap: 8,
    marginTop: 4,
  },
  advisoryText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 16,
  },
});

