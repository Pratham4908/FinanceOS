import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateScssDeceasedClaim } from '@/lib/scssDeceasedClaimRules';

export const ScssDeceasedClaimCard: React.FC = () => {
  const { colors } = useTheme();
  const [deposit, setDeposit] = useState('1500000');
  const [isJoint, setIsJoint] = useState(true);
  const [isSpouseClaimant, setIsSpouseClaimant] = useState(true);
  const [spouseExistingScss, setSpouseExistingScss] = useState('1000000');
  const [electsToContinue, setElectsToContinue] = useState(true);

  const report = evaluateScssDeceasedClaim({
    depositAmount: parseFloat(deposit) || 0,
    quarterlyInterestRatePercent: 8.2,
    dateOfAccountOpening: '2023-01-01',
    dateOfDemise: '2024-01-01',
    dateOfClaimSettlement: '2024-03-01',
    accountType: isJoint ? 'JOINT_WITH_SPOUSE' : 'SINGLE',
    isSpouseClaimant,
    spouseAgeAtDemise: 62,
    spouseExistingScssBalance: parseFloat(spouseExistingScss) || 0,
    electsToContinueAccountAsSpouse: electsToContinue,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="heart-dislike" size={20} color="#EC4899" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>SCSS Demise &amp; Spouse Succession</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Rule 6(3) Continuation vs Rule 7 Penalty-Free Settlement
          </Text>
        </View>
      </View>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[styles.toggleBtn, isJoint && { backgroundColor: '#EC4899' }]}
          onPress={() => setIsJoint(!isJoint)}
        >
          <Text style={[styles.toggleText, isJoint && styles.toggleTextActive]}>
            {isJoint ? '✓ Joint Account' : 'Single Account'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.toggleBtn, isSpouseClaimant && { backgroundColor: '#8B5CF6' }]}
          onPress={() => setIsSpouseClaimant(!isSpouseClaimant)}
        >
          <Text style={[styles.toggleText, isSpouseClaimant && styles.toggleTextActive]}>
            {isSpouseClaimant ? '✓ Spouse Claimant' : 'Other Nominee'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>SCSS Deposit (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={deposit}
            onChangeText={setDeposit}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Spouse Existing SCSS (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={spouseExistingScss}
            onChangeText={setSpouseExistingScss}
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Spouse Continuation</Text>
          <Text
            style={[
              styles.statValue,
              { color: report.canSpouseContinueAccount ? '#10B981' : '#EF4444' },
            ]}
          >
            {report.canSpouseContinueAccount ? 'ELIGIBLE' : 'INELIGIBLE'}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>
            {report.canSpouseContinueAccount ? 'Within ₹30L Cap' : 'Exceeds ₹30L / Non-Joint'}
          </Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Penalty Waived</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>100% WAIVED</Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Rule 8(3) Demise Shield</Text>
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
    backgroundColor: '#EC489920',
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
  guidance: {
    fontSize: 11,
    lineHeight: 16,
    fontStyle: 'italic',
  },
});

