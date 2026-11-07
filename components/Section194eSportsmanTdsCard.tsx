import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSection194eTds } from '@/lib/section194eSportsmanTdsRules';

export const Section194eSportsmanTdsCard: React.FC = () => {
  const { colors } = useTheme();
  const [payment, setPayment] = useState('2500000');
  const [isIndian, setIsIndian] = useState(false);
  const [hasPan, setHasPan] = useState(true);

  const report = calculateSection194eTds({
    grossPaymentAmount: parseFloat(payment) || 0,
    payeeType: 'NON_RESIDENT_SPORTSMAN',
    isPayeeIndianCitizen: isIndian,
    incomeType: 'GAME_OR_SPORT_PARTICIPATION',
    hasValidPan: hasPan,
    surchargePercent: 0,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="trophy" size={20} color="#F59E0B" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 194E Foreign Sportsman 20% TDS</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Non-Resident Athletes &amp; Entertainers Form 27Q Radar
          </Text>
        </View>
      </View>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[styles.toggleBtn, !isIndian && { backgroundColor: '#F59E0B' }]}
          onPress={() => setIsIndian(!isIndian)}
        >
          <Text style={[styles.toggleText, !isIndian && styles.toggleTextActive]}>
            {!isIndian ? '✓ Non-Resident (Foreign Citizen)' : 'Indian Citizen (194J/C Applies)'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Gross Fee / Match Award (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={payment}
            onChangeText={setPayment}
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Effective Rate</Text>
          <Text style={[styles.statValue, { color: '#F59E0B' }]}>
            {report.effectiveTdsRatePercent}%
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>20% Base + 4% Cess</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>TDS Withheld</Text>
          <Text style={[styles.statValue, { color: '#EF4444' }]}>
            ₹{report.tdsAmountToDeduct.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Form 27Q</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Net Remitted</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.netPayoutToNonResident.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Overseas Payout</Text>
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

