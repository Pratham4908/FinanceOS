import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSection194oEcommerceTds } from '@/lib/section194oEcommerceTds';

export const Section194oEcommerceCard: React.FC = () => {
  const { colors } = useTheme();
  const [salesAmount, setSalesAmount] = useState('800000');
  const [isIndividual, setIsIndividual] = useState(true);
  const [hasPan, setHasPan] = useState(true);
  const [isPostOct2024, setIsPostOct2024] = useState(true);

  const report = calculateSection194oEcommerceTds({
    grossGrossSalesAmountFacilitated: parseFloat(salesAmount) || 0,
    isParticipantIndividualOrHuf: isIndividual,
    participantHasValidPanOrAadhaar: hasPan,
    isTransactionPostOctober2024: isPostOct2024,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="cart" size={20} color="#F59E0B" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 194-O E-Commerce 0.1% TDS Sentinel</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Budget 2024 Slashed Rate &amp; ₹5L Individual Seller Shield
          </Text>
        </View>
      </View>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[styles.toggleBtn, isIndividual && { backgroundColor: '#F59E0B' }]}
          onPress={() => setIsIndividual(!isIndividual)}
        >
          <Text style={[styles.toggleText, isIndividual && styles.toggleTextActive]}>
            {isIndividual ? 'Individual / HUF' : 'Company / LLP'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.toggleBtn, hasPan && { backgroundColor: '#10B981' }]}
          onPress={() => setHasPan(!hasPan)}
        >
          <Text style={[styles.toggleText, hasPan && styles.toggleTextActive]}>
            {hasPan ? '✓ Valid PAN / Aadhaar' : 'No PAN (5% Sec 206AA)'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Gross GMV Facilitated (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={salesAmount}
            onChangeText={setSalesAmount}
            keyboardType="numeric"
          />
        </View>
        <TouchableOpacity
          style={[styles.dateToggleBtn, isPostOct2024 && { backgroundColor: '#6366F1' }]}
          onPress={() => setIsPostOct2024(!isPostOct2024)}
        >
          <Text style={[styles.dateToggleText, isPostOct2024 && styles.toggleTextActive]}>
            {isPostOct2024 ? 'Post-Oct 2024 (0.1%)' : 'Pre-Oct 2024 (1%)'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>TDS Rate</Text>
          <Text style={[styles.statValue, { color: '#F59E0B' }]}>
            {report.tdsRatePercent}%
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>
            {report.isSmallIndividualSellerExempt ? 'Exempt under ₹5L' : 'Marketplace Withholding'}
          </Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>TDS Withheld</Text>
          <Text style={[styles.statValue, { color: '#EF4444' }]}>
            ₹{report.tdsAmountWithheldByPlatform.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Form 26AS Credit</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Net Payout</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.netPayoutToSeller.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Bank Settlement</Text>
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
    backgroundColor: '#F59E0B20',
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
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
  },
  toggleTextActive: {
    color: '#fff',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    marginBottom: 12,
  },
  inputItem: {
    flex: 1.2,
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
  dateToggleBtn: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 8,
    backgroundColor: '#88888820',
    alignItems: 'center',
  },
  dateToggleText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#666',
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

