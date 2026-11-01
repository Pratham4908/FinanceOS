import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSection80ddbDeduction, CriticalIllnessType } from '@/lib/criticalIllness80ddbRules';

export const CriticalIllness80ddbCard: React.FC = () => {
  const { colors } = useTheme();
  const [patientAge, setPatientAge] = useState('65');
  const [expenses, setExpenses] = useState('120000');
  const [reimbursement, setReimbursement] = useState('30000');
  const [illnessType, setIllnessType] = useState<CriticalIllnessType>('MALIGNANT_CANCERS');
  const [hasPrescription, setHasPrescription] = useState(true);

  const report = calculateSection80ddbDeduction({
    patientAge: parseInt(patientAge, 10) || 65,
    isDependentOrSelf: true,
    illnessType,
    medicalExpensesIncurred: parseFloat(expenses) || 120000,
    insuranceOrEmployerReimbursement: parseFloat(reimbursement) || 30000,
    hasSpecialistPrescription: hasPrescription,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="medkit" size={20} color="#EF4444" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 80DDB Critical Illness Deductions</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            ₹40k / ₹1 Lakh Cap & Rule 11DD Sentinel
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.isEligible ? '#10B98120' : '#EF444420' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.isEligible ? '#10B981' : '#EF4444' },
            ]}
          >
            {report.isEligible ? `₹${(report.maxStatutoryCap / 1000).toFixed(0)}k CAP` : 'INELIGIBLE'}
          </Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>Age:</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={patientAge}
            onChangeText={setPatientAge}
            keyboardType="numeric"
            placeholder="65"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>Expense (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={expenses}
            onChangeText={setExpenses}
            keyboardType="numeric"
            placeholder="120000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>Claim (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={reimbursement}
            onChangeText={setReimbursement}
            keyboardType="numeric"
            placeholder="30000"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.scenarioGrid}>
        {(
          [
            ['MALIGNANT_CANCERS', 'Cancer'],
            ['CHRONIC_RENAL_FAILURE', 'Renal Failure'],
            ['NEUROLOGICAL_DISABILITY_OVER_40', 'Neuro >40%'],
            ['HEMATOLOGICAL_DISORDERS_HEMOPHILIA_THALASSEMIA', 'Thalassemia/Hemo'],
          ] as [CriticalIllnessType, string][]
        ).map(([t, label]) => (
          <TouchableOpacity
            key={t}
            style={[
              styles.scenarioBtn,
              { backgroundColor: illnessType === t ? '#EF444420' : colors.background, borderColor: illnessType === t ? '#EF4444' : colors.border },
            ]}
            onPress={() => setIllnessType(t)}
          >
            <Text style={[styles.scenarioBtnText, { color: illnessType === t ? '#EF4444' : colors.text }]}>
              {label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity
        style={[styles.toggleRow, { backgroundColor: colors.background }]}
        onPress={() => setHasPrescription(!hasPrescription)}
      >
        <Ionicons
          name={hasPrescription ? 'checkbox' : 'square-outline'}
          size={16}
          color={hasPrescription ? '#10B981' : colors.secondary}
        />
        <Text style={[styles.toggleText, { color: colors.text }]}>Rule 11DD Specialist Prescription on Record</Text>
      </TouchableOpacity>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Net 80DDB Deduction</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.netSection80ddbDeduction.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Est. Tax Saved (30%)</Text>
          <Text style={[styles.statValue, { color: '#3B82F6' }]}>
            ₹{report.estimatedTaxSavedAt30Pct.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#EF444415', borderColor: '#EF444440' }]}>
        <Ionicons name="information-circle" size={16} color="#EF4444" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.statutoryReason}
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
    backgroundColor: '#EF444420',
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
  scenarioGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
  },
  scenarioBtn: {
    paddingHorizontal: 8,
    paddingVertical: 5,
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
