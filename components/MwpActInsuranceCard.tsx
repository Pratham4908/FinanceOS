import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateMwpActProtection, MwpBeneficiaryStructure } from '@/lib/mwpActInsuranceShield';

export const MwpActInsuranceCard: React.FC = () => {
  const { colors } = useTheme();
  const [sumAssured, setSumAssured] = useState('20000000');
  const [debts, setDebts] = useState('8000000');
  const [beneficiary, setBeneficiary] = useState<MwpBeneficiaryStructure>('WIFE_AND_CHILDREN_JOINT');

  const report = evaluateMwpActProtection({
    sumAssuredInr: parseFloat(sumAssured) || 20000000,
    beneficiaryStructure: beneficiary,
    hasExistingBusinessOrPersonalLiabilities: true,
    totalOutstandingDebtsInr: parseFloat(debts) || 8000000,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="lock-closed" size={20} color="#6366F1" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>MWP Act 1874 Creditor Shield</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>Irrevocable Trust Immunity from Court/Debt Attachments</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#10B98120' }]}>
          <Text style={[styles.badgeText, { color: '#10B981' }]}>100% Protected</Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Sum Assured (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={sumAssured}
            onChangeText={setSumAssured}
            keyboardType="numeric"
            placeholder="20000000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Business Debts (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={debts}
            onChangeText={setDebts}
            keyboardType="numeric"
            placeholder="8000000"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.catRow}>
        {(['WIFE_ALONE', 'WIFE_AND_CHILDREN_JOINT', 'CHILDREN_ONLY'] as const).map((b) => (
          <TouchableOpacity
            key={b}
            style={[
              styles.catBtn,
              { borderColor: beneficiary === b ? '#6366F1' : colors.border },
              beneficiary === b && { backgroundColor: '#6366F120' },
            ]}
            onPress={() => setBeneficiary(b)}
          >
            <Text style={[styles.catText, { color: beneficiary === b ? '#6366F1' : colors.secondary }]}>
              {b === 'WIFE_ALONE' ? 'Wife Only' : b === 'WIFE_AND_CHILDREN_JOINT' ? 'Wife & Kids' : 'Kids Only'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Protected Wealth</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.protectedFamilyWealthInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Debt Attachment Risk</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹0 (ZERO)
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#6366F115', borderColor: '#6366F140' }]}>
        <Ionicons name="shield-checkmark" size={16} color="#6366F1" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.legalShieldAdvisory}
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
