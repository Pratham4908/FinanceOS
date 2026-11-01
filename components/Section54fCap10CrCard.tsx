import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSection54fExemption } from '@/lib/section54fCap10Cr';

export const Section54fCap10CrCard: React.FC = () => {
  const { colors } = useTheme();
  const [netSale, setNetSale] = useState('150000000'); // ₹15 Cr
  const [capitalGain, setCapitalGain] = useState('90000000'); // ₹9 Cr
  const [houseCost, setHouseCost] = useState('140000000'); // ₹14 Cr

  const report = calculateSection54fExemption({
    netSaleConsiderationInr: parseFloat(netSale) || 150000000,
    capitalGainsEarnedInr: parseFloat(capitalGain) || 90000000,
    costOfNewResidentialHouseInr: parseFloat(houseCost) || 140000000,
    ownsMoreThanOneHouseOnSaleDate: false,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="home" size={20} color="#F59E0B" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Section 54F ₹10 Crore Cap Radar</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>Finance Act 2023 Statutory Reinvestment Ceiling</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: report.statutoryCapApplied ? '#EF444420' : '#10B98120' }]}>
          <Text style={[styles.badgeText, { color: report.statutoryCapApplied ? '#EF4444' : '#10B981' }]}>
            {report.statutoryCapApplied ? '₹10 Cr Cap Hit' : 'Full Shield'}
          </Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Net Sale Value (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={netSale}
            onChangeText={setNetSale}
            keyboardType="numeric"
            placeholder="150000000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Capital Gain (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={capitalGain}
            onChangeText={setCapitalGain}
            keyboardType="numeric"
            placeholder="90000000"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.inputWrap}>
        <Text style={[styles.label, { color: colors.secondary }]}>New Residential House Cost (₹):</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={houseCost}
          onChangeText={setHouseCost}
          keyboardType="numeric"
          placeholder="140000000"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Exemption Claimed</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.calculatedSection54fExemptionInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Tax Due (12.5%)</Text>
          <Text style={[styles.statValue, { color: report.taxPayableInr > 0 ? '#EF4444' : '#10B981' }]}>
            ₹{report.taxPayableInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#F59E0B15', borderColor: '#F59E0B40' }]}>
        <Ionicons name="alert-circle" size={16} color="#F59E0B" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.statutoryGuidance}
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
