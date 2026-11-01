import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSection194cTds } from '@/lib/section194cWithholding';

export const Section194cCard: React.FC = () => {
  const { colors } = useTheme();
  const [invoiceAmount, setInvoiceAmount] = useState('45000');
  const [cumulativeAmount, setCumulativeAmount] = useState('0');
  const [isCompany, setIsCompany] = useState(false);
  const [hasPan, setHasPan] = useState(true);

  const report = calculateSection194cTds({
    invoiceAmountInr: parseFloat(invoiceAmount) || 45000,
    contractorType: isCompany ? 'COMPANY_OR_FIRM_OR_LLP' : 'INDIVIDUAL_OR_HUF',
    cumulativeFyInvoicesInr: parseFloat(cumulativeAmount) || 0,
    hasPanFurnished: hasPan,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="receipt" size={20} color="#6366F1" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Section 194C Contractor TDS</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>1% Ind / 2% Entity • ₹30k Single / ₹1L FY Limit</Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.isTdsApplicable ? '#EF444420' : '#10B98120' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.isTdsApplicable ? '#EF4444' : '#10B981' },
            ]}
          >
            {report.isTdsApplicable ? `${report.statutoryTdsRatePct}% TDS APPLIES` : 'NO TDS'}
          </Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Invoice Amount (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={invoiceAmount}
            onChangeText={setInvoiceAmount}
            keyboardType="numeric"
            placeholder="45000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Prior FY Invoices (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={cumulativeAmount}
            onChangeText={setCumulativeAmount}
            keyboardType="numeric"
            placeholder="0"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.togglesRow}>
        <TouchableOpacity
          style={[styles.toggleBtn, { borderColor: colors.border }]}
          onPress={() => setIsCompany(!isCompany)}
        >
          <Ionicons name={isCompany ? 'checkbox' : 'square-outline'} size={16} color="#6366F1" />
          <Text style={[styles.toggleText, { color: colors.text }]}>Company/LLP (2%)</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.toggleBtn, { borderColor: colors.border }]}
          onPress={() => setHasPan(!hasPan)}
        >
          <Ionicons name={hasPan ? 'checkbox' : 'square-outline'} size={16} color="#10B981" />
          <Text style={[styles.toggleText, { color: colors.text }]}>PAN Available</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>TDS to Deduct</Text>
          <Text style={[styles.statValue, { color: '#EF4444' }]}>
            ₹{report.tdsDeductibleInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Net Contractor Payout</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.netPayoutToContractorInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#6366F115', borderColor: '#6366F140' }]}>
        <Ionicons name="information-circle-outline" size={16} color="#6366F1" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.guidance} Threshold: {report.thresholdApplied}.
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
    backgroundColor: '#6366F120',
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
  togglesRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  toggleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 8,
    padding: 8,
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

