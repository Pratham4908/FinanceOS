import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateDisabilityTaxDeduction, DisabilitySeverity, DisabilityClaimType } from '@/lib/disabilitySection80uVs80dd';

export const DisabilitySection80uCard: React.FC = () => {
  const { colors } = useTheme();
  const [claimType, setClaimType] = useState<DisabilityClaimType>('SELF_SECTION_80U');
  const [severity, setSeverity] = useState<DisabilitySeverity>('SEVERE_80_AND_ABOVE');
  const [hasCert, setHasCert] = useState(true);
  const [doubleDip, setDoubleDip] = useState(false);

  const report = evaluateDisabilityTaxDeduction({
    claimType,
    severity,
    hasForm10iaCertificate: hasCert,
    isAlsoClaiming80ddForSamePerson: doubleDip,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="fitness" size={20} color="#10B981" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 80U / 80DD Disability Shield</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            ₹75k / ₹1.25L Flat Statutory Deduction Matrix
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.isDeductionAllowed ? '#10B98120' : '#EF444420' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.isDeductionAllowed ? '#10B981' : '#EF4444' },
            ]}
          >
            {report.isDeductionAllowed ? `₹${(report.statutoryFlatDeduction / 1000).toFixed(0)}k DEDUCTION` : 'BLOCKED'}
          </Text>
        </View>
      </View>

      <View style={styles.scenarioGrid}>
        {(
          [
            ['SELF_SECTION_80U', 'Self (Sec 80U)'],
            ['DEPENDENT_SECTION_80DD', 'Dependent (Sec 80DD)'],
          ] as [DisabilityClaimType, string][]
        ).map(([t, label]) => (
          <TouchableOpacity
            key={t}
            style={[
              styles.scenarioBtn,
              { backgroundColor: claimType === t ? '#10B98120' : colors.background, borderColor: claimType === t ? '#10B981' : colors.border },
            ]}
            onPress={() => setClaimType(t)}
          >
            <Text style={[styles.scenarioBtnText, { color: claimType === t ? '#10B981' : colors.text }]}>
              {label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.scenarioGrid}>
        {(
          [
            ['DISABILITY_40_TO_79', '40%-79% (₹75k)'],
            ['SEVERE_80_AND_ABOVE', '80%+ Severe (₹1.25L)'],
            ['MILD_UNDER_40', '<40% (Ineligible)'],
          ] as [DisabilitySeverity, string][]
        ).map(([s, label]) => (
          <TouchableOpacity
            key={s}
            style={[
              styles.scenarioBtn,
              { backgroundColor: severity === s ? '#3B82F620' : colors.background, borderColor: severity === s ? '#3B82F6' : colors.border },
            ]}
            onPress={() => setSeverity(s)}
          >
            <Text style={[styles.scenarioBtnText, { color: severity === s ? '#3B82F6' : colors.text }]}>
              {label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity
        style={[styles.toggleRow, { backgroundColor: colors.background }]}
        onPress={() => setHasCert(!hasCert)}
      >
        <Ionicons
          name={hasCert ? 'checkbox' : 'square-outline'}
          size={16}
          color={hasCert ? '#10B981' : colors.secondary}
        />
        <Text style={[styles.toggleText, { color: colors.text }]}>Form 10-IA Medical Certificate Available</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.toggleRow, { backgroundColor: colors.background }]}
        onPress={() => setDoubleDip(!doubleDip)}
      >
        <Ionicons
          name={doubleDip ? 'checkbox' : 'square-outline'}
          size={16}
          color={doubleDip ? '#EF4444' : colors.secondary}
        />
        <Text style={[styles.toggleText, { color: colors.text }]}>Claim 80DD in Family for Same Person (Double-Dipping)</Text>
      </TouchableOpacity>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Flat Tax Deduction</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.statutoryFlatDeduction.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Est. Tax Saved (30%)</Text>
          <Text style={[styles.statValue, { color: '#3B82F6' }]}>
            ₹{report.taxSavedAt30Pct.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: report.isDeductionAllowed ? '#10B98115' : '#EF444415', borderColor: report.isDeductionAllowed ? '#10B98140' : '#EF444440' }]}>
        <Ionicons name={report.isDeductionAllowed ? 'shield-checkmark' : 'alert-circle'} size={16} color={report.isDeductionAllowed ? '#10B981' : '#EF4444'} />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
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
    backgroundColor: '#10B98120',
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
  scenarioGrid: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 8,
  },
  scenarioBtn: {
    flex: 1,
    paddingVertical: 6,
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
  },
  scenarioBtnText: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 7,
    borderRadius: 8,
    gap: 8,
    marginBottom: 8,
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
