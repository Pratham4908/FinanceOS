import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSection194sCryptoTds } from '@/lib/section194sCryptoTds';

export const Section194sCryptoCard: React.FC = () => {
  const { colors } = useTheme();
  const [salePrice, setSalePrice] = useState('150000');
  const [annualVolume, setAnnualVolume] = useState('200000');
  const [isSpecified, setIsSpecified] = useState(true);
  const [hasPan, setHasPan] = useState(true);

  const report = calculateSection194sCryptoTds({
    transferConsiderationAmount: parseFloat(salePrice) || 150000,
    isSpecifiedPersonBuyer: isSpecified,
    annualAggregateCryptoTransfersInFy: parseFloat(annualVolume) || 200000,
    sellerHasPan: hasPan,
    isPeerToPeerDirectTransfer: false,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="logo-bitcoin" size={20} color="#F59E0B" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 194S Crypto / VDA TDS</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            1% TDS on Gross Consideration & Sec 115BBH Radar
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
            {report.isTdsApplicable ? `${report.tdsRate}% TDS` : 'BELOW LIMIT'}
          </Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Trade Amount (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={salePrice}
            onChangeText={setSalePrice}
            keyboardType="numeric"
            placeholder="150000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Annual Volume (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={annualVolume}
            onChangeText={setAnnualVolume}
            keyboardType="numeric"
            placeholder="200000"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.togglesRow}>
        <TouchableOpacity
          style={[styles.toggleBtn, { backgroundColor: colors.background }]}
          onPress={() => setIsSpecified(!isSpecified)}
        >
          <Ionicons
            name={isSpecified ? 'checkbox' : 'square-outline'}
            size={16}
            color={isSpecified ? '#F59E0B' : colors.secondary}
          />
          <Text style={[styles.toggleText, { color: colors.text }]}>Retail Buyer (₹50k Threshold)</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.toggleBtn, { backgroundColor: colors.background }]}
          onPress={() => setHasPan(!hasPan)}
        >
          <Ionicons
            name={hasPan ? 'checkbox' : 'square-outline'}
            size={16}
            color={hasPan ? '#10B981' : colors.secondary}
          />
          <Text style={[styles.toggleText, { color: colors.text }]}>Seller PAN Verified</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>194S TDS Deducted</Text>
          <Text style={[styles.statValue, { color: '#EF4444' }]}>
            ₹{report.tdsDeductibleAmount.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Net Bank/Wallet Credit</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.netPayoutToSeller.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#F59E0B15', borderColor: '#F59E0B40' }]}>
        <Ionicons name="information-circle" size={16} color="#F59E0B" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.regulatoryNotice}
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
    backgroundColor: '#F59E0B20',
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
  togglesRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  toggleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 7,
    borderRadius: 8,
    gap: 6,
  },
  toggleText: {
    fontSize: 10.5,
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
