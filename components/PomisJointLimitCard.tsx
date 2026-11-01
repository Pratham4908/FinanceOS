import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculatePomisJointLimit, PomisAccountType } from '@/lib/pomisJointMaxLimit';

export const PomisJointLimitCard: React.FC = () => {
  const { colors } = useTheme();
  const [deposit, setDeposit] = useState('1500000');
  const [acctType, setAcctType] = useState<PomisAccountType>('JOINT_ACCOUNT');

  const report = calculatePomisJointLimit({
    depositAmountInr: parseFloat(deposit) || 1500000,
    accountType: acctType,
    numberOfJointHolders: 2,
    interestRatePct: 7.40,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="mail" size={20} color="#D97706" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Post Office MIS ₹15 Lakh Joint Vault</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>7.4% Guaranteed Sovereign Monthly Income (No TDS)</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#D9770620' }]}>
          <Text style={[styles.badgeText, { color: '#D97706' }]}>7.4% Mo Payout</Text>
        </View>
      </View>

      <View style={styles.inputWrap}>
        <Text style={[styles.label, { color: colors.secondary }]}>Deposit Amount (₹):</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={deposit}
          onChangeText={setDeposit}
          keyboardType="numeric"
          placeholder="1500000"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <View style={styles.catRow}>
        <TouchableOpacity
          style={[
            styles.catBtn,
            { borderColor: acctType === 'JOINT_ACCOUNT' ? '#D97706' : colors.border },
            acctType === 'JOINT_ACCOUNT' && { backgroundColor: '#D9770620' },
          ]}
          onPress={() => setAcctType('JOINT_ACCOUNT')}
        >
          <Text style={[styles.catText, { color: acctType === 'JOINT_ACCOUNT' ? '#D97706' : colors.secondary }]}>
            Joint Account (Max ₹15 Lakhs)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.catBtn,
            { borderColor: acctType === 'SINGLE_ACCOUNT' ? '#D97706' : colors.border },
            acctType === 'SINGLE_ACCOUNT' && { backgroundColor: '#D9770620' },
          ]}
          onPress={() => setAcctType('SINGLE_ACCOUNT')}
        >
          <Text style={[styles.catText, { color: acctType === 'SINGLE_ACCOUNT' ? '#D97706' : colors.secondary }]}>
            Single Account (Max ₹9 Lakhs)
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Monthly Payout</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.monthlyPayoutInr.toLocaleString('en-IN')} / mo
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>5-Year Total Yield</Text>
          <Text style={[styles.statValue, { color: '#D97706' }]}>
            +₹{report.total5YearPayoutInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#D9770615', borderColor: '#D9770640' }]}>
        <Ionicons name="shield-checkmark" size={16} color="#D97706" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.advisoryGuidance}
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
    backgroundColor: '#D9770620',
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
  inputWrap: {
    marginBottom: 10,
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
    gap: 8,
    marginBottom: 12,
  },
  catBtn: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 6,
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
