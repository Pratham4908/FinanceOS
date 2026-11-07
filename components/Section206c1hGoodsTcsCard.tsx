import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSection206c1hGoodsTcs } from '@/lib/section206c1hGoodsTcs';

export const Section206c1hGoodsTcsCard: React.FC = () => {
  const { colors } = useTheme();
  const [turnover, setTurnover] = useState('15');
  const [cumulativeReceipts, setCumulativeReceipts] = useState('6500000');
  const [currentInvoice, setCurrentInvoice] = useState('2000000');
  const [hasPan, setHasPan] = useState(true);

  const report = calculateSection206c1hGoodsTcs({
    sellerPrecedingYearBusinessTurnoverCrores: parseFloat(turnover) || 15,
    buyerReceiptConsiderationInFy: parseFloat(cumulativeReceipts) || 6500000,
    currentInvoiceReceiptAmount: parseFloat(currentInvoice) || 2000000,
    buyerHasValidPanOrAadhaar: hasPan,
    isExportOfGoods: false,
    isGoodsSubjectToImportOrOtherTdsUnderAct: false,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="cart" size={20} color="#059669" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 206C(1H) Goods TCS Sentinel</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            0.1% TCS on Receipts Exceeding ₹50L & ₹10Cr Turnover Gate
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.isTcsApplicable ? '#05966920' : '#64748B20' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.isTcsApplicable ? '#059669' : '#64748B' },
            ]}
          >
            {report.isTcsApplicable ? `${report.tcsRatePercent}% TCS ACTIVE` : 'EXEMPT'}
          </Text>
        </View>
      </View>

      <View style={styles.gridRow}>
        <View style={[styles.inputHalf, { marginRight: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Seller Turnover (₹ Cr):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={turnover}
            onChangeText={setTurnover}
            keyboardType="numeric"
            placeholder="15"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={[styles.inputHalf, { marginLeft: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>FY Cumulative Receipts (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={cumulativeReceipts}
            onChangeText={setCumulativeReceipts}
            keyboardType="numeric"
            placeholder="6500000"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.gridRow}>
        <View style={[styles.inputHalf, { marginRight: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Current Invoice Receipt (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={currentInvoice}
            onChangeText={setCurrentInvoice}
            keyboardType="numeric"
            placeholder="2000000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={[styles.inputHalf, { marginLeft: 8, justifyContent: 'center' }]}>
          <TouchableOpacity
            style={[
              styles.toggleBtn,
              { borderColor: colors.border, backgroundColor: hasPan ? '#05966920' : 'transparent' },
            ]}
            onPress={() => setHasPan(!hasPan)}
          >
            <Ionicons
              name={hasPan ? 'checkmark-circle' : 'close-circle'}
              size={18}
              color={hasPan ? '#059669' : '#EF4444'}
            />
            <Text style={[styles.toggleBtnText, { color: colors.text }]}>
              {hasPan ? 'PAN Furnished' : 'No PAN (1%)'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={[styles.resultBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Amount Subject to TCS:</Text>
          <Text style={[styles.statValue, { color: colors.text, fontWeight: 'bold' }]}>
            ₹{report.excessAmountSubjectToTcs.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>TCS Rate:</Text>
          <Text style={[styles.statValue, { color: report.isTcsApplicable ? '#059669' : colors.secondary, fontWeight: 'bold' }]}>
            {report.tcsRatePercent}%
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>TCS Amount to Collect:</Text>
          <Text style={[styles.statValue, { color: '#059669', fontWeight: 'bold' }]}>
            ₹{report.tcsAmountToCollect.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Total Invoice + TCS:</Text>
          <Text style={[styles.statValue, { color: colors.text, fontWeight: 'bold' }]}>
            ₹{report.totalInvoiceWithTcs.toLocaleString()}
          </Text>
        </View>
        <Text style={[styles.advisoryText, { color: colors.secondary }]}>
          {report.complianceNotice}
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
    backgroundColor: '#05966915',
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

