import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateLtcCashVoucherExemption } from '@/lib/ltcCashVoucherScheme';

export const LtcCashVoucherCard: React.FC = () => {
  const { colors } = useTheme();
  const [members, setMembers] = useState('4');
  const [actualSpend, setActualSpend] = useState('450000');
  const [isDigital, setIsDigital] = useState(true);

  const report = calculateLtcCashVoucherExemption({
    numberOfFamilyMembers: parseInt(members, 10) || 4,
    travelClassEntitlement: 'ECONOMY_AIR',
    actualGstSpendingInr: parseFloat(actualSpend) || 450000,
    isDigitalPaymentMode: isDigital,
    hasValidGstInvoice: true,
    taxSlabRatePct: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="airplane" size={20} color="#0EA5E9" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>LTC Cash Voucher Shield</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>₹36,000 Deemed Fare • 3x GST Spend Rule</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: report.isFullyExempt ? '#10B98120' : '#0EA5E920' }]}>
          <Text style={[styles.badgeText, { color: report.isFullyExempt ? '#10B981' : '#0EA5E9' }]}>
            {report.isFullyExempt ? '100% EXEMPT' : 'PARTIAL'}
          </Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Family Count (Max 4)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={members}
            onChangeText={setMembers}
            keyboardType="numeric"
            placeholder="4"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>12%+ GST Spend (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={actualSpend}
            onChangeText={setActualSpend}
            keyboardType="numeric"
            placeholder="450000"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <TouchableOpacity
        style={[styles.toggleBtn, { borderColor: colors.border }]}
        onPress={() => setIsDigital(!isDigital)}
      >
        <Ionicons name={isDigital ? 'checkbox' : 'square-outline'} size={18} color="#0EA5E9" />
        <Text style={[styles.toggleText, { color: colors.text }]}>
          100% Digital Payment (UPI / Card / NetBanking)?
        </Text>
      </TouchableOpacity>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Exemption Claimed</Text>
          <Text style={[styles.statValue, { color: '#0EA5E9' }]}>
            ₹{report.exemptionClaimableInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Tax Saved (30%)</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.taxSavedInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#0EA5E915', borderColor: '#0EA5E940' }]}>
        <Ionicons name="information-circle-outline" size={16} color="#0EA5E9" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.advisory} Total deemed fare: ₹{report.totalDeemedFareInr.toLocaleString('en-IN')}. Mandatory spend threshold: ₹{report.mandatorySpendingThresholdInr.toLocaleString('en-IN')}.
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
    backgroundColor: '#0EA5E920',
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
    marginBottom: 10,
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
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
  },
  toggleText: {
    fontSize: 11,
    fontWeight: '500',
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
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

