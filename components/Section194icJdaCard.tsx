import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSection194icJdaTds } from '@/lib/section194icJdaTds';

export const Section194icJdaCard: React.FC = () => {
  const { colors } = useTheme();
  const [monetaryPayment, setMonetaryPayment] = useState('5000000');
  const [flatShareValue, setFlatShareValue] = useState('20000000');
  const [hasPan, setHasPan] = useState(true);

  const report = calculateSection194icJdaTds({
    developerName: 'Lead Developer Ltd',
    landownerName: 'Landowner Family Trust',
    totalMonetaryConsiderationPaid: parseFloat(monetaryPayment) || 5000000,
    landownerHasValidPan: hasPan,
    totalEstimatedMarketValueOfBuiltUpShareInKind: parseFloat(flatShareValue) || 20000000,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="construct" size={20} color="#6366F1" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 194-IC JDA 10% TDS Sentinel</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Joint Development Monetary Payout vs Excluded Flat Share
          </Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#6366F120' }]}>
          <Text style={[styles.badgeText, { color: '#6366F1' }]}>
            {report.tdsRatePercent}% TDS
          </Text>
        </View>
      </View>

      <View style={styles.gridRow}>
        <View style={[styles.inputHalf, { marginRight: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Monetary Cheque (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={monetaryPayment}
            onChangeText={setMonetaryPayment}
            keyboardType="numeric"
            placeholder="5000000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={[styles.inputHalf, { marginLeft: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>In-Kind Flats Value (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={flatShareValue}
            onChangeText={setFlatShareValue}
            keyboardType="numeric"
            placeholder="20000000"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[
            styles.toggleBtn,
            { borderColor: colors.border, backgroundColor: hasPan ? '#10B98120' : '#EF444420' },
          ]}
          onPress={() => setHasPan(!hasPan)}
        >
          <Ionicons
            name={hasPan ? 'checkmark-circle' : 'close-circle'}
            size={16}
            color={hasPan ? '#10B981' : '#EF4444'}
          />
          <Text style={[styles.toggleBtnText, { color: colors.text }]}>
            {hasPan ? 'Landowner Furnished PAN (10%)' : 'No PAN (20% Sec 206AA)'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.resultBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>TDS Withholding Amount:</Text>
          <Text style={[styles.statValue, { color: '#EF4444', fontWeight: 'bold' }]}>
            ₹{report.tdsAmountWithheld.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Net Monetary to Landowner:</Text>
          <Text style={[styles.statValue, { color: '#10B981', fontWeight: 'bold' }]}>
            ₹{report.netMonetaryPayoutToLandowner.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Exempt In-Kind Area Share:</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.inKindConsiderationExemptFromTds.toLocaleString()} (0% TDS)
          </Text>
        </View>
        <Text style={[styles.advisoryText, { color: colors.secondary }]}>
          {report.statutoryComplianceAdvisory}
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
    backgroundColor: '#6366F115',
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
  toggleRow: {
    marginBottom: 10,
  },
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    gap: 6,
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

