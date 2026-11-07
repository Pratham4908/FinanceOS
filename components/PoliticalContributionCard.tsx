import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluatePoliticalContributionDeduction, ContributorTaxpayerType } from '@/lib/politicalContributionSection80ggb80ggc';

export const PoliticalContributionCard: React.FC = () => {
  const { colors } = useTheme();
  const [amount, setAmount] = useState('50000');
  const [taxpayerType, setTaxpayerType] = useState<ContributorTaxpayerType>('INDIVIDUAL_OR_HUF_OR_FIRM');
  const [isCash, setIsCash] = useState(false);
  const [isRegistered, setIsRegistered] = useState(true);

  const report = evaluatePoliticalContributionDeduction({
    contributorType: taxpayerType,
    contributionAmount: parseFloat(amount) || 50000,
    paymentMode: isCash ? 'CASH' : 'ELECTRONIC_BANK_TRANSFER',
    isRegisteredPoliticalPartyOrElectoralTrust: isRegistered,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="flag" size={20} color="#10B981" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 80GGB / 80GGC Political Shield</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            100% Tax Deduction & Strict Cash Disqualification
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.isDeductionAllowed ? '#10B98120' : '#EF444420' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.isDeductionAllowed ? '#10B981' : '#EF4444' },
            ]}
          >
            {report.isDeductionAllowed ? report.applicableSection : 'DISALLOWED'}
          </Text>
        </View>
      </View>

      <View style={styles.inputWrap}>
        <Text style={[styles.label, { color: colors.secondary }]}>Contribution Amount (₹):</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={amount}
          onChangeText={setAmount}
          keyboardType="numeric"
          placeholder="50000"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <View style={styles.scenarioGrid}>
        {(
          [
            ['INDIVIDUAL_OR_HUF_OR_FIRM', 'Individual (Sec 80GGC)'],
            ['INDIAN_COMPANY', 'Corporate (Sec 80GGB)'],
          ] as [ContributorTaxpayerType, string][]
        ).map(([c, label]) => (
          <TouchableOpacity
            key={c}
            style={[
              styles.scenarioBtn,
              { backgroundColor: taxpayerType === c ? '#10B98120' : colors.background, borderColor: taxpayerType === c ? '#10B981' : colors.border },
            ]}
            onPress={() => setTaxpayerType(c)}
          >
            <Text style={[styles.scenarioBtnText, { color: taxpayerType === c ? '#10B981' : colors.text }]}>
              {label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.togglesRow}>
        <TouchableOpacity
          style={[styles.toggleBtn, { backgroundColor: colors.background }]}
          onPress={() => setIsCash(!isCash)}
        >
          <Ionicons
            name={isCash ? 'checkbox' : 'square-outline'}
            size={16}
            color={isCash ? '#EF4444' : colors.secondary}
          />
          <Text style={[styles.toggleText, { color: colors.text }]}>Paid via Cash (100% Disqualified by Statute)</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.toggleBtn, { backgroundColor: colors.background }]}
          onPress={() => setIsRegistered(!isRegistered)}
        >
          <Ionicons
            name={isRegistered ? 'checkbox' : 'square-outline'}
            size={16}
            color={isRegistered ? '#10B981' : colors.secondary}
          />
          <Text style={[styles.toggleText, { color: colors.text }]}>Section 29A Registered Political Party / Electoral Trust</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Deduction Approved</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.eligibleDeductionAmount.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Estimated Tax Saved</Text>
          <Text style={[styles.statValue, { color: '#3B82F6' }]}>
            ₹{report.taxSavedEstimateAt30Pct.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: report.isDeductionAllowed ? '#10B98115' : '#EF444415', borderColor: report.isDeductionAllowed ? '#10B98140' : '#EF444440' }]}>
        <Ionicons name={report.isDeductionAllowed ? 'shield-checkmark' : 'close-circle'} size={16} color={report.isDeductionAllowed ? '#10B981' : '#EF4444'} />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.complianceVerdict}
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
  inputWrap: {
    marginBottom: 10,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 13,
    fontWeight: '600',
  },
  scenarioGrid: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 10,
  },
  scenarioBtn: {
    flex: 1,
    paddingVertical: 6,
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
  },
  scenarioBtnText: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  togglesRow: {
    flexDirection: 'column',
    gap: 6,
    marginBottom: 10,
  },
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 7,
    borderRadius: 8,
    gap: 6,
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

