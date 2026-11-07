import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSection194qGoodsPurchaseTds } from '@/lib/section194qGoodsPurchaseTds';

export const Section194qGoodsPurchaseCard: React.FC = () => {
  const { colors } = useTheme();
  const [turnover, setTurnover] = useState('20');
  const [cumulativePurchases, setCumulativePurchases] = useState('7500000');
  const [currentInvoice, setCurrentInvoice] = useState('2500000');
  const [hasPan, setHasPan] = useState(true);

  const report = calculateSection194qGoodsPurchaseTds({
    buyerPrecedingYearTurnoverCrores: parseFloat(turnover) || 20,
    aggregatePurchasesFromSellerInFy: parseFloat(cumulativePurchases) || 7500000,
    currentInvoicePurchaseAmount: parseFloat(currentInvoice) || 2500000,
    sellerHasValidPan: hasPan,
    isPurchaseOfServices: false,
    isImportOfGoodsFromAbroad: false,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="cart-outline" size={20} color="#0284C7" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 194Q Goods Purchase 0.1% TDS</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Buyer-Side ₹50L Threshold & Sec 206C(1H) Priority Override
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.isSection194qApplicable ? '#0284C720' : '#64748B20' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.isSection194qApplicable ? '#0284C7' : '#64748B' },
            ]}
          >
            {report.isSection194qApplicable ? `${report.tdsRatePercent}% TDS` : 'EXEMPT'}
          </Text>
        </View>
      </View>

      <View style={styles.gridRow}>
        <View style={[styles.inputHalf, { marginRight: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Buyer Turnover (₹ Cr):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={turnover}
            onChangeText={setTurnover}
            keyboardType="numeric"
            placeholder="20"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={[styles.inputHalf, { marginLeft: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>FY Purchases (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={cumulativePurchases}
            onChangeText={setCumulativePurchases}
            keyboardType="numeric"
            placeholder="7500000"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.gridRow}>
        <View style={[styles.inputHalf, { marginRight: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Current Invoice (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={currentInvoice}
            onChangeText={setCurrentInvoice}
            keyboardType="numeric"
            placeholder="2500000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={[styles.inputHalf, { marginLeft: 8, justifyContent: 'center' }]}>
          <TouchableOpacity
            style={[
              styles.toggleBtn,
              { borderColor: colors.border, backgroundColor: hasPan ? '#0284C720' : '#EF444420' },
            ]}
            onPress={() => setHasPan(!hasPan)}
          >
            <Ionicons
              name={hasPan ? 'checkmark-circle' : 'close-circle'}
              size={16}
              color={hasPan ? '#0284C7' : '#EF4444'}
            />
            <Text style={[styles.toggleBtnText, { color: colors.text }]}>
              {hasPan ? 'PAN Valid (0.1%)' : 'No PAN (5%)'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={[styles.resultBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Amount Subject to TDS:</Text>
          <Text style={[styles.statValue, { color: colors.text, fontWeight: 'bold' }]}>
            ₹{report.excessPurchaseSubjectToTds.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>TDS Amount to Deduct:</Text>
          <Text style={[styles.statValue, { color: '#0284C7', fontWeight: 'bold' }]}>
            ₹{report.tdsAmountToDeduct.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Net Payable to Seller:</Text>
          <Text style={[styles.statValue, { color: '#10B981', fontWeight: 'bold' }]}>
            ₹{report.netPayableToSeller.toLocaleString()}
          </Text>
        </View>
        <Text style={[styles.advisoryText, { color: colors.secondary }]}>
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
    backgroundColor: '#0284C715',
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
  inputHalf: {
    flex: 1,
  },
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 38,
    paddingHorizontal: 8,
    borderRadius: 8,
    borderWidth: 1,
    gap: 6,
    marginTop: 18,
  },
  toggleBtnText: {
    fontSize: 11,
    fontWeight: '600',
  },
  label: {
    fontSize: 12,
    marginBottom: 4,
  },
  input: {
    height: 38,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    fontSize: 13,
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

