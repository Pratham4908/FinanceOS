import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSection194iRentTds, TenantType } from '@/lib/section194iRentTds';

export const Section194iRentCard: React.FC = () => {
  const { colors } = useTheme();
  const [rent, setRent] = useState('65000');
  const [tenantType, setTenantType] = useState<TenantType>('INDIVIDUAL_SALARIED_NON_AUDIT');

  const report = calculateSection194iRentTds({
    monthlyRentInr: parseFloat(rent) || 65000,
    tenantType,
    hasLandlordPanFurnished: true,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="key" size={20} color="#3B82F6" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Section 194-IB / 194-I Rent TDS</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>₹50k/mo Threshold &amp; Form 26QC 2% Withholding</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: report.isTdsMandatory ? '#EF444420' : '#10B98120' }]}>
          <Text style={[styles.badgeText, { color: report.isTdsMandatory ? '#EF4444' : '#10B981' }]}>
            {report.isTdsMandatory ? `${report.statutoryTdsRatePct}% TDS` : 'Exempt'}
          </Text>
        </View>
      </View>

      <View style={styles.inputWrap}>
        <Text style={[styles.label, { color: colors.secondary }]}>Monthly Rent Paid (₹):</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={rent}
          onChangeText={setRent}
          keyboardType="numeric"
          placeholder="65000"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <View style={styles.catRow}>
        <TouchableOpacity
          style={[
            styles.catBtn,
            { borderColor: tenantType === 'INDIVIDUAL_SALARIED_NON_AUDIT' ? '#3B82F6' : colors.border },
            tenantType === 'INDIVIDUAL_SALARIED_NON_AUDIT' && { backgroundColor: '#3B82F620' },
          ]}
          onPress={() => setTenantType('INDIVIDUAL_SALARIED_NON_AUDIT')}
        >
          <Text style={[styles.catText, { color: tenantType === 'INDIVIDUAL_SALARIED_NON_AUDIT' ? '#3B82F6' : colors.secondary }]}>
            Individual / Salaried (194-IB)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.catBtn,
            { borderColor: tenantType === 'BUSINESS_TAX_AUDIT_ENTITY' ? '#3B82F6' : colors.border },
            tenantType === 'BUSINESS_TAX_AUDIT_ENTITY' && { backgroundColor: '#3B82F620' },
          ]}
          onPress={() => setTenantType('BUSINESS_TAX_AUDIT_ENTITY')}
        >
          <Text style={[styles.catText, { color: tenantType === 'BUSINESS_TAX_AUDIT_ENTITY' ? '#3B82F6' : colors.secondary }]}>
            Business / Audit (194-I)
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Monthly TDS</Text>
          <Text style={[styles.statValue, { color: '#EF4444' }]}>
            ₹{report.monthlyTdsDeductibleInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Net Pay to Landlord</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.netMonthlyRentPayableToLandlordInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#3B82F615', borderColor: '#3B82F640' }]}>
        <Ionicons name="document-text" size={16} color="#3B82F6" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.complianceAdvisory} Form: {report.complianceChallanForm}.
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
  inputWrap: {
    marginBottom: 10,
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
  catRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  catBtn: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
  },
  catText: {
    fontSize: 11,
    fontWeight: '600',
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
