import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { generateSgbItrDisclosureGuidance } from '@/lib/sgbItrScheduleDisclosure';

export const SgbItrScheduleDisclosureCard: React.FC = () => {
  const { colors } = useTheme();
  const [coupons, setCoupons] = useState('25000');
  const [rbiGains, setRbiGains] = useState('350000');
  const [exchangeGains, setExchangeGains] = useState('80000');

  const report = generateSgbItrDisclosureGuidance({
    totalCouponInterestReceivedInFy: parseFloat(coupons) || 25000,
    capitalGainOnRbiRedemption: parseFloat(rbiGains) || 350000,
    capitalGainOnStockExchangeSale: parseFloat(exchangeGains) || 80000,
    stockExchangeHoldingPeriodMonths: 14,
    taxpayerSlabRatePercent: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="document-text" size={20} color="#F59E0B" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>SGB ITR Schedule Disclosure</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Schedule OS vs Schedule EI vs Schedule CG Mapping
          </Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#F59E0B20' }]}>
          <Text style={[styles.badgeText, { color: '#F59E0B' }]}>ITR SENTINEL</Text>
        </View>
      </View>

      <View style={styles.gridRow}>
        <View style={[styles.inputThird, { marginRight: 4 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Coupons (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={coupons}
            onChangeText={setCoupons}
            keyboardType="numeric"
            placeholder="25000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={[styles.inputThird, { marginHorizontal: 4 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>RBI Gains (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={rbiGains}
            onChangeText={setRbiGains}
            keyboardType="numeric"
            placeholder="350000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={[styles.inputThird, { marginLeft: 4 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Exch Gains (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={exchangeGains}
            onChangeText={setExchangeGains}
            keyboardType="numeric"
            placeholder="80000"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={[styles.resultBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: '#F59E0B' }]}>1. Schedule OS (Other Sources):</Text>
          <Text style={[styles.statValue, { color: colors.text, fontWeight: 'bold' }]}>
            ₹{report.scheduleOsReporting.taxableAmount.toLocaleString()} (Tax: ₹{report.scheduleOsReporting.taxLiabilityEstimate.toLocaleString()})
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: '#10B981' }]}>2. Schedule EI (100% Exempt):</Text>
          <Text style={[styles.statValue, { color: '#10B981', fontWeight: 'bold' }]}>
            ₹{report.scheduleEiReporting.exemptAmount.toLocaleString()} (0% Tax under Sec 47(viic))
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: '#3B82F6' }]}>3. Schedule CG (LTCG 12.5%):</Text>
          <Text style={[styles.statValue, { color: colors.text, fontWeight: 'bold' }]}>
            ₹{report.scheduleCgReporting.taxableGainAmount.toLocaleString()} (Tax: ₹{report.scheduleCgReporting.taxLiabilityEstimate.toLocaleString()})
          </Text>
        </View>
        <Text style={[styles.advisoryText, { color: colors.secondary }]}>
          {report.complianceNoticeRiskPrevention}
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
    backgroundColor: '#F59E0B15',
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
    fontSize: 12,
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  gridRow: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  inputThird: {
    flex: 1,
  },
  label: {
    fontSize: 11,
    marginBottom: 4,
  },
  input: {
    height: 38,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    fontSize: 12,
  },
  resultBox: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 6,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  statLabel: {
    fontSize: 12,
  },
  statValue: {
    fontSize: 12,
  },
  advisoryText: {
    fontSize: 11,
    fontStyle: 'italic',
    marginTop: 4,
    lineHeight: 16,
  },
});

