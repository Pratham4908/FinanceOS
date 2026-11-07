import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSection80eeDeduction } from '@/lib/section80eeFirstHomeLoanRules';

export const Section80eeFirstHomeLoanCard: React.FC = () => {
  const { colors } = useTheme();
  const [sanctionDate, setSanctionDate] = useState('2016-08-15');
  const [loanAmount, setLoanAmount] = useState('2800000');
  const [propValue, setPropValue] = useState('4200000');
  const [interestPaid, setInterestPaid] = useState('250000');
  const [claimed24b, setClaimed24b] = useState('200000');
  const [isFirstHome, setIsFirstHome] = useState(true);

  const report = calculateSection80eeDeduction({
    loanSanctionDate: sanctionDate,
    loanAmountSanctioned: parseFloat(loanAmount) || 0,
    propertyValueOfResidentialHouse: parseFloat(propValue) || 0,
    ownedAnyHouseOnSanctionDate: !isFirstHome,
    annualInterestPaidInFy: parseFloat(interestPaid) || 0,
    claimedUnderSection24bAlready: parseFloat(claimed24b) || 0,
    taxRegime: 'OLD_TAX_REGIME',
    taxpayerSlabRatePercent: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="key" size={20} color="#3B82F6" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 80EE First-Time Home Loan ₹50k</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            FY 2016-17 Additional Interest Deduction Stack
          </Text>
        </View>
      </View>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[styles.toggleBtn, isFirstHome && { backgroundColor: '#3B82F6' }]}
          onPress={() => setIsFirstHome(!isFirstHome)}
        >
          <Text style={[styles.toggleText, isFirstHome && styles.toggleTextActive]}>
            {isFirstHome ? '✓ First-Time Home Buyer' : 'Owned House on Sanction Date'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Loan Sanctioned (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={loanAmount}
            onChangeText={setLoanAmount}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Property Value (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={propValue}
            onChangeText={setPropValue}
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Total Interest Paid (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={interestPaid}
            onChangeText={setInterestPaid}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Claimed in Sec 24b (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={claimed24b}
            onChangeText={setClaimed24b}
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Approved 80EE</Text>
          <Text style={[styles.statValue, { color: '#3B82F6' }]}>
            ₹{report.approvedSection80eeDeduction.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Max ₹50,000 Cap</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Est. Tax Saved</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.taxSavedEstimate.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>31.2% Slab Benefit</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Total Shelter</Text>
          <Text style={[styles.statValue, { color: '#059669' }]}>
            ₹{(parseFloat(claimed24b) + report.approvedSection80eeDeduction).toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Sec 24b + 80EE</Text>
        </View>
      </View>

      <Text style={[styles.guidance, { color: colors.secondary }]}>{report.complianceGuidance}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 8,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#3B82F620',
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
    fontSize: 12,
    marginTop: 2,
  },
  toggleRow: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#88888820',
    alignItems: 'center',
  },
  toggleText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#666',
  },
  toggleTextActive: {
    color: '#fff',
  },
  inputGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  inputItem: {
    flex: 1,
  },
  label: {
    fontSize: 11,
    fontWeight: '500',
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 13,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  statBox: {
    flex: 1,
    padding: 8,
    borderRadius: 10,
    backgroundColor: '#88888810',
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '500',
  },
  statValue: {
    fontSize: 14,
    fontWeight: '700',
    marginVertical: 2,
  },
  statSub: {
    fontSize: 9,
    textAlign: 'center',
  },
  guidance: {
    fontSize: 11,
    lineHeight: 16,
    fontStyle: 'italic',
  },
});

