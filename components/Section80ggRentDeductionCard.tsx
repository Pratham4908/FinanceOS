import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSection80ggRentDeduction } from '@/lib/section80ggRentDeduction';

export const Section80ggRentDeductionCard: React.FC = () => {
  const { colors } = useTheme();
  const [rentPaid, setRentPaid] = useState('240000');
  const [atiIncome, setAtiIncome] = useState('1000000');
  const [hasHra, setHasHra] = useState(false);
  const [ownsHouse, setOwnsHouse] = useState(false);
  const [isNewRegime, setIsNewRegime] = useState(false);

  const report = calculateSection80ggRentDeduction({
    annualRentPaid: parseFloat(rentPaid) || 0,
    adjustedTotalIncome: parseFloat(atiIncome) || 0,
    receivesHouseRentAllowanceHra: hasHra,
    ownsResidentialHouseAtWorkplaceOrClaimSelfOccupied: ownsHouse,
    taxRegime: isNewRegime ? 'NEW_TAX_REGIME' : 'OLD_TAX_REGIME',
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="home" size={20} color="#10B981" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 80GG Non-HRA Rent Deduction</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Form 10BA &amp; ₹60,000 Annual Cap Engine
          </Text>
        </View>
      </View>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[styles.toggleBtn, !isNewRegime && { backgroundColor: '#10B981' }]}
          onPress={() => setIsNewRegime(!isNewRegime)}
        >
          <Text style={[styles.toggleText, !isNewRegime && styles.toggleTextActive]}>
            {!isNewRegime ? 'Old Regime (Eligible)' : 'New Regime (Ineligible)'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.toggleBtn, hasHra && { backgroundColor: '#EF4444' }]}
          onPress={() => setHasHra(!hasHra)}
        >
          <Text style={[styles.toggleText, hasHra && styles.toggleTextActive]}>
            {hasHra ? 'Receives HRA (Blocked)' : 'No HRA in Salary'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Annual Rent Paid (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={rentPaid}
            onChangeText={setRentPaid}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Adjusted Total Income (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={atiIncome}
            onChangeText={setAtiIncome}
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Approved 80GG</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.approvedSection80ggDeduction.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Max ₹60k / Yr</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Est. Tax Saved</Text>
          <Text style={[styles.statValue, { color: '#3B82F6' }]}>
            ₹{report.taxSavedEstimate.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>31.2% Slab</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Filing Mandate</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>FORM 10BA</Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>IT Portal Filing</Text>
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

