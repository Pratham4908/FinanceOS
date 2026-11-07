import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateSection194jSplitTds, ServiceSubcategory194J } from '@/lib/section194jSplitSentinel';

export const Section194jSplitCard: React.FC = () => {
  const { colors } = useTheme();
  const [invoice, setInvoice] = useState('50000');
  const [serviceType, setServiceType] = useState<ServiceSubcategory194J>('FEES_FOR_TECHNICAL_SERVICES_FTS');
  const [hasPan, setHasPan] = useState(true);

  const report = evaluateSection194jSplitTds({
    serviceType,
    invoiceAmount: parseFloat(invoice) || 50000,
    aggregatePaidInFyForCategory: parseFloat(invoice) || 50000,
    hasValidPan: hasPan,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="code-working" size={20} color="#0D9488" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 194J Technical 2% vs Prof 10%</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            FTS / Tech Rate Split & Director Fee Zero-Threshold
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
            {report.isTdsApplicable ? `${report.applicableTdsRate}% TDS` : 'EXEMPT'}
          </Text>
        </View>
      </View>

      <View style={styles.inputWrap}>
        <Text style={[styles.label, { color: colors.secondary }]}>Service Invoice Amount (₹):</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={invoice}
          onChangeText={setInvoice}
          keyboardType="numeric"
          placeholder="50000"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <View style={styles.scenarioGrid}>
        {(
          [
            ['FEES_FOR_TECHNICAL_SERVICES_FTS', 'Tech / FTS (2%)'],
            ['PROFESSIONAL_SERVICES_LEGAL_MEDICAL_CA_TECH_CONSULTANCY', 'Professional (10%)'],
            ['DIRECTOR_REMUNERATION_SITTING_FEES', 'Director Fee (₹0 Limit)'],
          ] as [ServiceSubcategory194J, string][]
        ).map(([s, label]) => (
          <TouchableOpacity
            key={s}
            style={[
              styles.scenarioBtn,
              { backgroundColor: serviceType === s ? '#0D948820' : colors.background, borderColor: serviceType === s ? '#0D9488' : colors.border },
            ]}
            onPress={() => setServiceType(s)}
          >
            <Text style={[styles.scenarioBtnText, { color: serviceType === s ? '#0D9488' : colors.text }]}>
              {label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity
        style={[styles.toggleRow, { backgroundColor: colors.background }]}
        onPress={() => setHasPan(!hasPan)}
      >
        <Ionicons
          name={hasPan ? 'checkbox' : 'square-outline'}
          size={16}
          color={hasPan ? '#0D9488' : colors.secondary}
        />
        <Text style={[styles.toggleText, { color: colors.text }]}>Vendor PAN Provided (Averts 20% Sec 206AA TDS)</Text>
      </TouchableOpacity>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>TDS Deducted</Text>
          <Text style={[styles.statValue, { color: report.tdsDeductibleAmount > 0 ? '#EF4444' : '#10B981' }]}>
            ₹{report.tdsDeductibleAmount.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Net Bank Remittance</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.netPayableToServiceVendor.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#0D948815', borderColor: '#0D948840' }]}>
        <Ionicons name="information-circle" size={16} color="#0D9488" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.complianceClassification}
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
    backgroundColor: '#0D948820',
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
  inputWrap: {
    marginBottom: 10,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 13,
    fontWeight: '600',
  },
  scenarioGrid: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 10,
  },
  scenarioBtn: {
    flex: 1,
    paddingVertical: 5,
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
  },
  scenarioBtnText: {
    fontSize: 10,
    fontWeight: '600',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 8,
    gap: 8,
    marginBottom: 10,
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

