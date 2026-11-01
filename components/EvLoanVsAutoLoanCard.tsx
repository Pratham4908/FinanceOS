import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { compareEvLoanVsStandardAutoLoan } from '@/lib/evLoanVsAutoLoan';

export const EvLoanVsAutoLoanCard: React.FC = () => {
  const { colors } = useTheme();
  const [loanAmount, setLoanAmount] = useState('1200000');
  const [runningKm, setRunningKm] = useState('15000');

  const report = compareEvLoanVsStandardAutoLoan({
    vehicleCostInr: 1500000,
    loanAmountInr: parseFloat(loanAmount) || 1200000,
    loanTenureYears: 5,
    interestRatePct: 9.0,
    annualRunningKm: parseFloat(runningKm) || 15000,
    petrolPricePerLiterInr: 105,
    petrolMileageKmpl: 13,
    evElectricityCostPerUnitInr: 8,
    evEfficiencyKmPerKwh: 7,
    taxSlabRatePct: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="car" size={20} color="#10B981" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>EV Loan 80EEB vs Auto Loan</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>₹1.5L Interest Shield + Fuel Arbitrage (5 Years)</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#10B98120' }]}>
          <Text style={[styles.badgeText, { color: '#10B981' }]}>80EEB SHIELD</Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Loan Amount (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={loanAmount}
            onChangeText={setLoanAmount}
            keyboardType="numeric"
            placeholder="1200000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Annual Run (Km)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={runningKm}
            onChangeText={setRunningKm}
            keyboardType="numeric"
            placeholder="15000"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>5Y 80EEB Tax Saved</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.cumulative5Year80eebTaxSavedInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>5Y Fuel Saved</Text>
          <Text style={[styles.statValue, { color: '#3B82F6' }]}>
            ₹{report.cumulative5YearFuelSavingsInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={styles.leadBanner}>
        <Text style={styles.leadBannerText}>
          Total 5-Year EV Advantage: ₹{report.total5YearEvFinancialAdvantageInr.toLocaleString('en-IN')}
        </Text>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#10B98115', borderColor: '#10B98140' }]}>
        <Ionicons name="information-circle-outline" size={16} color="#10B981" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          Annual petrol: ₹{report.annualPetrolCostInr.toLocaleString('en-IN')} vs EV charging: ₹{report.annualEvChargingCostInr.toLocaleString('en-IN')}. {report.verdict}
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
    gap: 12,
    marginBottom: 12,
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
  leadBanner: {
    backgroundColor: '#10B98115',
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#10B98130',
    marginBottom: 10,
  },
  leadBannerText: {
    fontSize: 12,
    color: '#10B981',
    fontWeight: '700',
    textAlign: 'center',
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

