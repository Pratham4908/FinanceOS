import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluatePpfDeceasedClaim } from '@/lib/ppfDeceasedClaimSettlementRules';

export const PpfDeceasedClaimCard: React.FC = () => {
  const { colors } = useTheme();
  const [balance, setBalance] = useState('1200000');
  const [deathDate, setDeathDate] = useState('2024-01-01');
  const [settleDate, setSettleDate] = useState('2024-04-01');
  const [hasNominee, setHasNominee] = useState(true);

  const report = evaluatePpfDeceasedClaim({
    standingCreditBalance: parseFloat(balance) || 0,
    dateOfDeath: deathDate,
    dateOfClaimSettlement: settleDate,
    hasRegisteredNominee: hasNominee,
    claimantType: hasNominee ? 'REGISTERED_NOMINEE' : 'LEGAL_HEIR_WITH_SUCCESSION_CERTIFICATE',
    ppfBaseRatePercent: 7.1,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="shield-half" size={20} color="#06B6D4" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>PPF Deceased Account Settlement</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Rule 14 (Mandatory Closure, POSA Rate &amp; Court Attachment Shield)
          </Text>
        </View>
      </View>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[styles.toggleBtn, hasNominee && { backgroundColor: '#06B6D4' }]}
          onPress={() => setHasNominee(!hasNominee)}
        >
          <Text style={[styles.toggleText, hasNominee && styles.toggleTextActive]}>
            {hasNominee ? '✓ Registered Nominee (Form G)' : 'Legal Heir (Succession / Form H)'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Standing Balance (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={balance}
            onChangeText={setBalance}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Demise Date</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={deathDate}
            onChangeText={setDeathDate}
          />
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Total Settlement</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.totalNetSettlementPayable.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Principal + POSA Int</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Tax Status</Text>
          <Text style={[styles.statValue, { color: '#06B6D4' }]}>100% EXEMPT</Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Sec 10(11) Immunity</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Creditor Shield</Text>
          <Text style={[styles.statValue, { color: '#8B5CF6' }]}>PROTECTED</Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>No Court Attachment</Text>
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
    backgroundColor: '#06B6D420',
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
    marginBottom: 10,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 8,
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

