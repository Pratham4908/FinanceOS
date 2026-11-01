import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSection194oEcomTds, SellerEntityType } from '@/lib/section194oEcomTds';

export const Section194oEcomCard: React.FC = () => {
  const { colors } = useTheme();
  const [sales, setSales] = useState('1500000');
  const [entityType, setEntityType] = useState<SellerEntityType>('INDIVIDUAL_OR_HUF');

  const report = calculateSection194oEcomTds({
    annualGrossSalesInr: parseFloat(sales) || 1500000,
    sellerEntityType: entityType,
    hasSellerPanFurnished: true,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="cart" size={20} color="#6366F1" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Section 194-O Marketplace TDS</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>Budget 2024 Slashed 0.1% TDS &amp; ₹5 Lakh Exemption</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: report.isExemptUnder5LakhThreshold ? '#10B98120' : '#6366F120' }]}>
          <Text style={[styles.badgeText, { color: report.isExemptUnder5LakhThreshold ? '#10B981' : '#6366F1' }]}>
            {report.isExemptUnder5LakhThreshold ? '100% Exempt' : `${report.statutoryTdsRatePct}% TDS`}
          </Text>
        </View>
      </View>

      <View style={styles.inputWrap}>
        <Text style={[styles.label, { color: colors.secondary }]}>Gross Annual Marketplace Sales (₹):</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={sales}
          onChangeText={setSales}
          keyboardType="numeric"
          placeholder="1500000"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <View style={styles.catRow}>
        <TouchableOpacity
          style={[
            styles.catBtn,
            { borderColor: entityType === 'INDIVIDUAL_OR_HUF' ? '#6366F1' : colors.border },
            entityType === 'INDIVIDUAL_OR_HUF' && { backgroundColor: '#6366F120' },
          ]}
          onPress={() => setEntityType('INDIVIDUAL_OR_HUF')}
        >
          <Text style={[styles.catText, { color: entityType === 'INDIVIDUAL_OR_HUF' ? '#6366F1' : colors.secondary }]}>
            Individual / HUF (₹5L Cap)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.catBtn,
            { borderColor: entityType === 'COMPANY_OR_PARTNERSHIP_FIRM' ? '#6366F1' : colors.border },
            entityType === 'COMPANY_OR_PARTNERSHIP_FIRM' && { backgroundColor: '#6366F120' },
          ]}
          onPress={() => setEntityType('COMPANY_OR_PARTNERSHIP_FIRM')}
        >
          <Text style={[styles.catText, { color: entityType === 'COMPANY_OR_PARTNERSHIP_FIRM' ? '#6366F1' : colors.secondary }]}>
            Company / Firm (0.1%)
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Platform TDS Withheld</Text>
          <Text style={[styles.statValue, { color: report.totalTdsDeductedByPlatformInr > 0 ? '#EF4444' : '#10B981' }]}>
            ₹{report.totalTdsDeductedByPlatformInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Net Seller Remittance</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.netSellerPayoutInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#6366F115', borderColor: '#6366F140' }]}>
        <Ionicons name="information-circle-outline" size={16} color="#6366F1" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.sellerCashflowImpactAdvisory}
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
