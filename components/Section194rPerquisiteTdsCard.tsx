import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSection194rBusinessPerquisiteTds } from '@/lib/section194rBusinessPerquisiteTds';

export const Section194rPerquisiteTdsCard: React.FC = () => {
  const { colors } = useTheme();
  const [inKindValue, setInKindValue] = useState('75000');
  const [cashValue, setCashValue] = useState('0');
  const [priorBenefits, setPriorBenefits] = useState('0');
  const [isSmallBiz, setIsSmallBiz] = useState(false);
  const [hasPan, setHasPan] = useState(true);

  const report = calculateSection194rBusinessPerquisiteTds({
    fairMarketValueOfBenefitInKind: parseFloat(inKindValue) || 0,
    monetaryCashBenefitProvided: parseFloat(cashValue) || 0,
    aggregateBenefitsProvidedInFySoFar: parseFloat(priorBenefits) || 0,
    isProviderIndividualOrHufNonAudit: isSmallBiz,
    recipientProvidedPan: hasPan,
    isBenefitInWhollyKindWithoutCashBuffer: parseFloat(inKindValue) > 0 && parseFloat(cashValue) === 0,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="gift" size={20} color="#F97316" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 194R Business Perk 10% TDS</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            ₹20,000 Threshold &amp; In-Kind Advance Tax Verification
          </Text>
        </View>
      </View>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[styles.toggleBtn, isSmallBiz && { backgroundColor: '#F97316' }]}
          onPress={() => setIsSmallBiz(!isSmallBiz)}
        >
          <Text style={[styles.toggleText, isSmallBiz && styles.toggleTextActive]}>
            {isSmallBiz ? '✓ Non-Audit Small Biz (Exempt)' : 'Audited Entity / Company'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.toggleBtn, hasPan && { backgroundColor: '#10B981' }]}
          onPress={() => setHasPan(!hasPan)}
        >
          <Text style={[styles.toggleText, hasPan && styles.toggleTextActive]}>
            {hasPan ? '✓ Valid PAN (10%)' : 'No PAN (20%)'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>In-Kind Gift Value (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={inKindValue}
            onChangeText={setInKindValue}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Monetary Cash (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={cashValue}
            onChangeText={setCashValue}
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>TDS Rate</Text>
          <Text style={[styles.statValue, { color: '#F97316' }]}>
            {report.tdsRatePercent}%
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>
            {report.isTdsApplicable ? 'Exceeds ₹20k Cap' : 'Within ₹20k Safe Harbor'}
          </Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>TDS Due</Text>
          <Text style={[styles.statValue, { color: '#EF4444' }]}>
            ₹{report.tdsAmountToDeduct.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Challan ITNS 281</Text>
        </View>
      </View>

      {report.releasePreconditionWarning && (
        <View style={[styles.warningBox, { backgroundColor: '#EF444415' }]}>
          <Text style={[styles.warningText, { color: '#EF4444' }]}>
            {report.releasePreconditionWarning}
          </Text>
        </View>
      )}

      <Text style={[styles.guidance, { color: colors.secondary }]}>{report.complianceGuidance}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 8,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F9731620',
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
    fontSize: 12,
    marginTop: 2,
  },
  toggleRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: '#88888820',
    alignItems: 'center',
  },
  toggleText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
  },
  toggleTextActive: {
    color: '#fff',
  },
  inputGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  inputItem: {
    flex: 1,
  },
  label: {
    fontSize: 11,
    fontWeight: '500',
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 13,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  statBox: {
    flex: 1,
    padding: 8,
    borderRadius: 10,
    backgroundColor: '#88888810',
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '500',
  },
  statValue: {
    fontSize: 14,
    fontWeight: '700',
    marginVertical: 2,
  },
  statSub: {
    fontSize: 9,
    textAlign: 'center',
  },
  warningBox: {
    padding: 8,
    borderRadius: 8,
    marginBottom: 8,
  },
  warningText: {
    fontSize: 11,
    fontWeight: '600',
    lineHeight: 15,
  },
  guidance: {
    fontSize: 11,
    lineHeight: 16,
    fontStyle: 'italic',
  },
});

