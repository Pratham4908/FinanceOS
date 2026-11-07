import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSection194sCryptoTds } from '@/lib/section194sCryptoTdsSentinel';

export const Section194sCryptoTdsCard: React.FC = () => {
  const { colors } = useTheme();
  const [tradeAmount, setTradeAmount] = useState('75000');
  const [isSpecified, setIsSpecified] = useState(true);
  const [isExchange, setIsExchange] = useState(false);
  const [hasPan, setHasPan] = useState(true);

  const report = calculateSection194sCryptoTds({
    transactionConsiderationAmount: parseFloat(tradeAmount) || 0,
    aggregateConsiderationInFySoFar: 0,
    isBuyerSpecifiedPerson: isSpecified,
    isExchangeFacilitatedTransaction: isExchange,
    sellerHasValidPan: hasPan,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="logo-bitcoin" size={20} color="#F59E0B" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 194S Crypto 1% TDS Sentinel</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            P2P Form 26QE Buyer Liability &amp; Exchange 26Q Radar
          </Text>
        </View>
      </View>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[styles.toggleBtn, isExchange && { backgroundColor: '#3B82F6' }]}
          onPress={() => setIsExchange(!isExchange)}
        >
          <Text style={[styles.toggleText, isExchange && styles.toggleTextActive]}>
            {isExchange ? 'Exchange Trade (26Q)' : 'P2P Transfer (Form 26QE)'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.toggleBtn, isSpecified && { backgroundColor: '#10B981' }]}
          onPress={() => setIsSpecified(!isSpecified)}
        >
          <Text style={[styles.toggleText, isSpecified && styles.toggleTextActive]}>
            {isSpecified ? 'Specified Person (₹50k)' : 'Corporate / Audited (₹10k)'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Trade Consideration (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={tradeAmount}
            onChangeText={setTradeAmount}
            keyboardType="numeric"
          />
        </View>
        <TouchableOpacity
          style={[styles.panToggle, hasPan && { backgroundColor: '#10B98120' }]}
          onPress={() => setHasPan(!hasPan)}
        >
          <Text style={[styles.panText, { color: hasPan ? '#10B981' : '#EF4444' }]}>
            {hasPan ? '✓ Seller PAN Active (1%)' : 'No PAN (20% Sec 206AA)'}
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
            {report.isTdsApplicable ? `Above ₹${report.statutoryThreshold.toLocaleString()}` : 'Under Threshold'}
          </Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>TDS Deducted</Text>
          <Text style={[styles.statValue, { color: '#EF4444' }]}>
            ₹{report.tdsAmountToDeduct.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>{report.complianceFilingForm}</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Net Settled</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.netPayoutToSeller.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>To Seller Bank</Text>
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
    fontSize: 11,
    fontWeight: '600',
    color: '#666',
  },
  toggleTextActive: {
    color: '#fff',
  },
  inputGrid: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    marginBottom: 10,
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
  panToggle: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#10B981',
  },
  panText: {
    fontSize: 11,
    fontWeight: '600',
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

