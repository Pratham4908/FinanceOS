import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateMedicalExpenditure80d } from '@/lib/medicalExpenditure80d';

export const MedicalExpenditure80dCard: React.FC = () => {
  const { colors } = useTheme();
  const [selfInsurance, setSelfInsurance] = useState('22000');
  const [parentsMedicalExp, setParentsMedicalExp] = useState('48000');
  const [seniorParents, setSeniorParents] = useState(true);

  const report = calculateMedicalExpenditure80d({
    isSelfSeniorCitizen: false,
    selfHealthInsurancePremiumPaidInr: parseFloat(selfInsurance) || 22000,
    areParentsSeniorCitizens: seniorParents,
    parentsDirectMedicalExpenditureInr: parseFloat(parentsMedicalExp) || 48000,
    preventiveHealthCheckupPaidInr: 3000,
    taxSlabRatePct: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="fitness" size={20} color="#10B981" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Section 80D Senior Medical Bill Shield</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>Claim Up to ₹50,000 Direct Medical Bills for Uninsured Seniors</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#10B98120' }]}>
          <Text style={[styles.badgeText, { color: '#10B981' }]}>₹{report.totalSection80dDeductionInr.toLocaleString('en-IN')}</Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Self Insurance (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={selfInsurance}
            onChangeText={setSelfInsurance}
            keyboardType="numeric"
            placeholder="22000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Senior Medical Bills (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={parentsMedicalExp}
            onChangeText={setParentsMedicalExp}
            keyboardType="numeric"
            placeholder="48000"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <TouchableOpacity
        style={[styles.catRow, { marginBottom: 12 }]}
        onPress={() => setSeniorParents(!seniorParents)}
      >
        <View style={[styles.catBtn, { borderColor: seniorParents ? '#10B981' : colors.border, backgroundColor: seniorParents ? '#10B98120' : 'transparent' }]}>
          <Text style={[styles.catText, { color: seniorParents ? '#10B981' : colors.secondary }]}>
            {seniorParents ? 'Parents are Senior Citizens (60+) - ₹50k Cap Active' : 'Parents under 60 (₹25k Cap)'}
          </Text>
        </View>
      </TouchableOpacity>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Self/Family Claim</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.selfFamilyDeductionClaimedInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Senior Medical Claim</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.parentsDeductionClaimedInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Total 80D Deduction</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.totalSection80dDeductionInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Annual Tax Saved</Text>
          <Text style={[styles.statValue, { color: '#3B82F6' }]}>
            ₹{report.annualTaxSavedInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#10B98115', borderColor: '#10B98140' }]}>
        <Ionicons name="checkmark-circle" size={16} color="#10B981" />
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
    backgroundColor: '#10B98120',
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
  catRow: {
    flexDirection: 'row',
  },
  catBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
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
