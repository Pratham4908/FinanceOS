import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSection194cContractorTds, ContractorEntityType } from '@/lib/section194cContractorTds';

export const Section194cContractorCard: React.FC = () => {
  const { colors } = useTheme();
  const [invoice, setInvoice] = useState('45000');
  const [aggregate, setAggregate] = useState('80000');
  const [entityType, setEntityType] = useState<ContractorEntityType>('INDIVIDUAL_OR_HUF');
  const [isTransport, setIsTransport] = useState(false);
  const [hasPan, setHasPan] = useState(true);

  const report = calculateSection194cContractorTds({
    contractorType: entityType,
    singleInvoiceAmount: parseFloat(invoice) || 45000,
    aggregatePaymentsInFy: parseFloat(aggregate) || 80000,
    isGoodsTransportOperatorOwningUnder10Vehicles: isTransport,
    contractorHasValidPan: hasPan,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="construct" size={20} color="#3B82F6" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 194C Contractor 1% vs 2% TDS</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            ₹30k Single / ₹1L Aggregate & 194C(6) Transport Shield
          </Text>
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
            {report.isTdsApplicable ? `${report.tdsRate}% TDS` : 'EXEMPT'}
          </Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Single Invoice (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={invoice}
            onChangeText={setInvoice}
            keyboardType="numeric"
            placeholder="45000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>FY Aggregate (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={aggregate}
            onChangeText={setAggregate}
            keyboardType="numeric"
            placeholder="80000"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.scenarioGrid}>
        {(
          [
            ['INDIVIDUAL_OR_HUF', 'Individual / HUF (1%)'],
            ['COMPANY_OR_PARTNERSHIP_OR_LLP', 'Company / Firm (2%)'],
          ] as [ContractorEntityType, string][]
        ).map(([e, label]) => (
          <TouchableOpacity
            key={e}
            style={[
              styles.scenarioBtn,
              { backgroundColor: entityType === e ? '#3B82F620' : colors.background, borderColor: entityType === e ? '#3B82F6' : colors.border },
            ]}
            onPress={() => setEntityType(e)}
          >
            <Text style={[styles.scenarioBtnText, { color: entityType === e ? '#3B82F6' : colors.text }]}>
              {label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.togglesRow}>
        <TouchableOpacity
          style={[styles.toggleBtn, { backgroundColor: colors.background }]}
          onPress={() => setIsTransport(!isTransport)}
        >
          <Ionicons
            name={isTransport ? 'checkbox' : 'square-outline'}
            size={16}
            color={isTransport ? '#10B981' : colors.secondary}
          />
          <Text style={[styles.toggleText, { color: colors.text }]}>194C(6) Transport Operator (≤10 Vehicles)</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.toggleBtn, { backgroundColor: colors.background }]}
          onPress={() => setHasPan(!hasPan)}
        >
          <Ionicons
            name={hasPan ? 'checkbox' : 'square-outline'}
            size={16}
            color={hasPan ? '#3B82F6' : colors.secondary}
          />
          <Text style={[styles.toggleText, { color: colors.text }]}>PAN Verified</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>TDS Amount</Text>
          <Text style={[styles.statValue, { color: report.tdsDeductibleAmount > 0 ? '#EF4444' : '#10B981' }]}>
            ₹{report.tdsDeductibleAmount.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Net Contractor Payout</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.netPayoutToContractor.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: report.isTdsApplicable ? '#EF444415' : '#10B98115', borderColor: report.isTdsApplicable ? '#EF444440' : '#10B98140' }]}>
        <Ionicons name={report.isTdsApplicable ? 'alert-circle' : 'shield-checkmark'} size={16} color={report.isTdsApplicable ? '#EF4444' : '#10B981'} />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.complianceGuidance}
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
    backgroundColor: '#3B82F620',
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
  flexHalf: {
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
  scenarioGrid: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 10,
  },
  scenarioBtn: {
    flex: 1,
    paddingVertical: 6,
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
  },
  scenarioBtnText: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  togglesRow: {
    flexDirection: 'column',
    gap: 6,
    marginBottom: 10,
  },
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 7,
    borderRadius: 8,
    gap: 6,
  },
  toggleText: {
    fontSize: 11,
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

