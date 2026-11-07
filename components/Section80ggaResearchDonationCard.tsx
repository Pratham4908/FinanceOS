import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateSection80ggaDonation } from '@/lib/section80ggaResearchDonationRules';

export const Section80ggaResearchDonationCard: React.FC = () => {
  const { colors } = useTheme();
  const [donation, setDonation] = useState('50000');
  const [isCash, setIsCash] = useState(false);
  const [hasBusinessIncome, setHasBusinessIncome] = useState(false);
  const [isApproved, setIsApproved] = useState(true);

  const report = evaluateSection80ggaDonation({
    donationAmount: parseFloat(donation) || 0,
    isApprovedResearchInstitutionOrFund: isApproved,
    paymentMode: isCash ? 'CASH' : 'BANKING_CHANNELS_CHEQUE_UPI_NEFT',
    hasIncomeFromBusinessOrProfessionPgbp: hasBusinessIncome,
    taxRegime: 'OLD_TAX_REGIME',
    taxpayerMarginalRatePercent: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="flask" size={20} color="#8B5CF6" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 80GGA Scientific Research 100%</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Non-Business Donors &amp; ₹2,000 Cash Barrier
          </Text>
        </View>
      </View>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[styles.toggleBtn, !hasBusinessIncome && { backgroundColor: '#8B5CF6' }]}
          onPress={() => setHasBusinessIncome(!hasBusinessIncome)}
        >
          <Text style={[styles.toggleText, !hasBusinessIncome && styles.toggleTextActive]}>
            {!hasBusinessIncome ? '✓ Salaried / Non-Business' : 'Has Business Income (Barred)'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.toggleBtn, !isCash && { backgroundColor: '#10B981' }]}
          onPress={() => setIsCash(!isCash)}
        >
          <Text style={[styles.toggleText, !isCash && styles.toggleTextActive]}>
            {!isCash ? '✓ Banking / UPI' : 'Cash (Max ₹2k)'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Donation Amount (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={donation}
            onChangeText={setDonation}
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Deduction Allowed</Text>
          <Text
            style={[
              styles.statValue,
              { color: report.isEligibleUnderSection80gga ? '#8B5CF6' : '#EF4444' },
            ]}
          >
            ₹{report.approvedDeductionAmount.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>100% Tax Deductible</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Est. Tax Saved</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.taxSavedEstimate.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>31.2% Slab Benefit</Text>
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
    backgroundColor: '#8B5CF620',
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
    gap: 8,
    marginBottom: 10,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 8,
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

