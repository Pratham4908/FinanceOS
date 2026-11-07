import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateMultiGen80dStack } from '@/lib/section80dMultiGenStackRules';

export const Section80dMultiGenStackCard: React.FC = () => {
  const { colors } = useTheme();
  const [isSelfSenior, setIsSelfSenior] = useState(false);
  const [familyPremium, setFamilyPremium] = useState('24000');
  const [selfPreventive, setSelfPreventive] = useState('4000');
  const [areParentsSenior, setAreParentsSenior] = useState(true);
  const [parentsPremium, setParentsPremium] = useState('48000');
  const [parentsPreventive, setParentsPreventive] = useState('2000');

  const report = calculateMultiGen80dStack({
    isSelfOrSpouseSeniorCitizen: isSelfSenior,
    selfSpouseChildrenHealthInsurancePremium: parseFloat(familyPremium) || 0,
    selfPreventiveCheckupExpense: parseFloat(selfPreventive) || 0,
    areParentsSeniorCitizens: areParentsSenior,
    parentsHealthInsurancePremium: parseFloat(parentsPremium) || 0,
    parentsPreventiveCheckupExpense: parseFloat(parentsPreventive) || 0,
    taxRegime: 'OLD_TAX_REGIME',
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="medkit" size={20} color="#10B981" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 80D Multi-Gen Health Stack</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Family + Senior Parents ₹1,00,000 Combined Deductible
          </Text>
        </View>
      </View>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[styles.toggleBtn, isSelfSenior && { backgroundColor: '#10B981' }]}
          onPress={() => setIsSelfSenior(!isSelfSenior)}
        >
          <Text style={[styles.toggleText, isSelfSenior && styles.toggleTextActive]}>
            {isSelfSenior ? '✓ Self Senior (₹50k)' : 'Self Non-Senior (₹25k)'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.toggleBtn, areParentsSenior && { backgroundColor: '#3B82F6' }]}
          onPress={() => setAreParentsSenior(!areParentsSenior)}
        >
          <Text style={[styles.toggleText, areParentsSenior && styles.toggleTextActive]}>
            {areParentsSenior ? '✓ Parents Senior (₹50k)' : 'Parents Non-Senior (₹25k)'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Family Premium (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={familyPremium}
            onChangeText={setFamilyPremium}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Parents Premium (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={parentsPremium}
            onChangeText={setParentsPremium}
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Family Allowed</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.familyApprovedDeduction.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>
            Cap: ₹{report.familyCategoryStatutoryCap.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Parents Allowed</Text>
          <Text style={[styles.statValue, { color: '#3B82F6' }]}>
            ₹{report.parentsApprovedDeduction.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>
            Cap: ₹{report.parentsCategoryStatutoryCap.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Total 80D Stack</Text>
          <Text style={[styles.statValue, { color: '#EC4899' }]}>
            ₹{report.totalSection80dDeduction.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Max ₹1L Combined</Text>
        </View>
      </View>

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
    fontSize: 11,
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
  guidance: {
    fontSize: 11,
    lineHeight: 16,
    fontStyle: 'italic',
  },
});

