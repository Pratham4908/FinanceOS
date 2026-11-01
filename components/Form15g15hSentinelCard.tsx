import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateForm15g15hEligibility } from '@/lib/form15g15hSentinel';

export const Form15g15hSentinelCard: React.FC = () => {
  const { colors } = useTheme();
  const [age, setAge] = useState('65');
  const [taxableIncome, setTaxableIncome] = useState('0');
  const [interestIncome, setInterestIncome] = useState('350000');
  const [hasPan, setHasPan] = useState(true);

  const report = evaluateForm15g15hEligibility({
    ageYears: parseInt(age, 10) || 65,
    isResidentIndividualOrHuf: true,
    estimatedTotalTaxableIncome: parseFloat(taxableIncome) || 0,
    estimatedInterestOrSpecifiedIncome: parseFloat(interestIncome) || 350000,
    hasValidPan: hasPan,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="document-text" size={20} color="#6366F1" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Form 15G / 15H Zero-TDS Sentinel</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Senior Citizen Special Privilege & PAN Radar
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.isEligibleToSubmit ? '#10B98120' : '#EF444420' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.isEligibleToSubmit ? '#10B981' : '#EF4444' },
            ]}
          >
            {report.isEligibleToSubmit ? report.formType : 'INELIGIBLE'}
          </Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>Age:</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={age}
            onChangeText={setAge}
            keyboardType="numeric"
            placeholder="65"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>Total Tax (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={taxableIncome}
            onChangeText={setTaxableIncome}
            keyboardType="numeric"
            placeholder="0"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>Interest (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={interestIncome}
            onChangeText={setInterestIncome}
            keyboardType="numeric"
            placeholder="350000"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <TouchableOpacity
        style={[styles.toggleRow, { backgroundColor: colors.background }]}
        onPress={() => setHasPan(!hasPan)}
      >
        <Ionicons
          name={hasPan ? 'checkbox' : 'square-outline'}
          size={16}
          color={hasPan ? '#6366F1' : colors.secondary}
        />
        <Text style={[styles.toggleText, { color: colors.text }]}>Valid PAN Provided (Mandatory for Section 197A)</Text>
      </TouchableOpacity>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Form Type</Text>
          <Text style={[styles.statValue, { color: '#6366F1' }]}>
            {report.formType}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Senior Privilege</Text>
          <Text style={[styles.statValue, { color: report.seniorCitizenPrivilegeApplied ? '#10B981' : colors.text }]}>
            {report.seniorCitizenPrivilegeApplied ? 'Active (No Limit)' : 'Standard'}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: report.isEligibleToSubmit ? '#10B98115' : '#EF444415', borderColor: report.isEligibleToSubmit ? '#10B98140' : '#EF444440' }]}>
        <Ionicons name={report.isEligibleToSubmit ? 'shield-checkmark' : 'alert-circle'} size={16} color={report.isEligibleToSubmit ? '#10B981' : '#EF4444'} />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.guidanceMessage}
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
    backgroundColor: '#6366F120',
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
  flexThird: {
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
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 8,
    gap: 8,
    marginBottom: 10,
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
