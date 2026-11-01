import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateSsyPrematureClosure, SsyClosureReason } from '@/lib/ssyPrematureRules';

export const SsyPrematureCard: React.FC = () => {
  const { colors } = useTheme();
  const [balance, setBalance] = useState('1200000');
  const [yearsSinceOpen, setYearsSinceOpen] = useState('6');
  const [girlAge, setGirlAge] = useState('19');
  const [reason, setReason] = useState<SsyClosureReason>('MARRIAGE_AFTER_18');

  const report = evaluateSsyPrematureClosure({
    yearsSinceOpening: parseInt(yearsSinceOpen, 10) || 6,
    girlAgeAtClosure: parseInt(girlAge, 10) || 19,
    closureReason: reason,
    accumulatedBalance: parseFloat(balance) || 1200000,
    contractRate: 8.2,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="ribbon" size={20} color="#EC4899" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sukanya Samriddhi Premature Exit</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Statutory Exceptions & Marriage Rule Radar
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.isClosurePermitted ? '#10B98120' : '#EF444420' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.isClosurePermitted ? '#10B981' : '#EF4444' },
            ]}
          >
            {report.isClosurePermitted ? 'PERMITTED' : 'BLOCKED'}
          </Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>Balance (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={balance}
            onChangeText={setBalance}
            keyboardType="numeric"
            placeholder="1200000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>Years Open:</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={yearsSinceOpen}
            onChangeText={setYearsSinceOpen}
            keyboardType="numeric"
            placeholder="6"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>Girl Age:</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={girlAge}
            onChangeText={setGirlAge}
            keyboardType="numeric"
            placeholder="19"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <Text style={[styles.label, { color: colors.secondary, marginBottom: 4 }]}>Closure Scenario:</Text>
      <View style={styles.scenarioGrid}>
        {(
          [
            ['MARRIAGE_AFTER_18', 'Marriage >=18'],
            ['COMPASSIONATE_MEDICAL_OR_GUARDIAN_DEATH', 'Medical / Death of Guardian'],
            ['MATURITY_21_YEARS', '21y Maturity'],
            ['VOLUNTARY_DISCRETIONARY', 'Discretionary'],
          ] as [SsyClosureReason, string][]
        ).map(([r, label]) => (
          <TouchableOpacity
            key={r}
            style={[
              styles.scenarioBtn,
              { backgroundColor: reason === r ? '#EC489925' : colors.background, borderColor: reason === r ? '#EC4899' : colors.border },
            ]}
            onPress={() => setReason(r)}
          >
            <Text style={[styles.scenarioBtnText, { color: reason === r ? '#EC4899' : colors.text }]}>
              {label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Payable Amount</Text>
          <Text style={[styles.statValue, { color: report.isClosurePermitted ? '#10B981' : '#EF4444' }]}>
            ₹{report.finalPayableAmount.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Tax Exemption</Text>
          <Text style={[styles.statValue, { color: '#EC4899' }]}>
            {report.taxExemptionStatus === 'EXEMPT_SECTION_10_11A' ? 'Sec 10(11A) Exempt' : 'N/A'}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: report.isClosurePermitted ? '#10B98115' : '#EF444415', borderColor: report.isClosurePermitted ? '#10B98140' : '#EF444440' }]}>
        <Ionicons name={report.isClosurePermitted ? 'checkmark-circle' : 'close-circle'} size={16} color={report.isClosurePermitted ? '#10B981' : '#EF4444'} />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.eligibilityNotes}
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
    backgroundColor: '#EC489920',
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
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    fontSize: 12.5,
    fontWeight: '600',
    marginTop: 4,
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
