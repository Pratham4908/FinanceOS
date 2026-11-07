import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSection80ggaDeduction, ResearchDonationTarget } from '@/lib/section80ggaResearchDonation';

export const Section80ggaResearchCard: React.FC = () => {
  const { colors } = useTheme();
  const [donation, setDonation] = useState('50000');
  const [target, setTarget] = useState<ResearchDonationTarget>('APPROVED_SCIENTIFIC_RESEARCH_ASSOCIATION');
  const [hasBusinessIncome, setHasBusinessIncome] = useState(false);
  const [isCash, setIsCash] = useState(false);

  const report = calculateSection80ggaDeduction({
    hasBusinessOrProfessionalIncome: hasBusinessIncome,
    donationAmount: parseFloat(donation) || 50000,
    paymentMode: isCash ? 'CASH' : 'ELECTRONIC_BANK_TRANSFER',
    targetInstitution: target,
    isInstitutionApprovalValidInFy: true,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="flask" size={20} color="#8B5CF6" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 80GGA Scientific Research Donation</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            100% Tax Deduction for Non-Business Taxpayers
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
            {report.isDeductionAllowed ? '100% DEDUCTION' : 'DISALLOWED'}
          </Text>
        </View>
      </View>

      <View style={styles.inputWrap}>
        <Text style={[styles.label, { color: colors.secondary }]}>Donation Amount (₹):</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={donation}
          onChangeText={setDonation}
          keyboardType="numeric"
          placeholder="50000"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <View style={styles.scenarioGrid}>
        {(
          [
            ['APPROVED_SCIENTIFIC_RESEARCH_ASSOCIATION', 'Scientific Research'],
            ['APPROVED_RURAL_DEVELOPMENT_FUND', 'Rural Dev Fund'],
            ['NATIONAL_URBAN_POVERTY_ERADICATION_FUND', 'Urban Poverty Fund'],
          ] as [ResearchDonationTarget, string][]
        ).map(([t, label]) => (
          <TouchableOpacity
            key={t}
            style={[
              styles.scenarioBtn,
              { backgroundColor: target === t ? '#8B5CF620' : colors.background, borderColor: target === t ? '#8B5CF6' : colors.border },
            ]}
            onPress={() => setTarget(t)}
          >
            <Text style={[styles.scenarioBtnText, { color: target === t ? '#8B5CF6' : colors.text }]}>
              {label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.togglesRow}>
        <TouchableOpacity
          style={[styles.toggleBtn, { backgroundColor: colors.background }]}
          onPress={() => setHasBusinessIncome(!hasBusinessIncome)}
        >
          <Ionicons
            name={hasBusinessIncome ? 'checkbox' : 'square-outline'}
            size={16}
            color={hasBusinessIncome ? '#EF4444' : colors.secondary}
          />
          <Text style={[styles.toggleText, { color: colors.text }]}>Has Business/Profession Income (PGBP Bars 80GGA)</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.toggleBtn, { backgroundColor: colors.background }]}
          onPress={() => setIsCash(!isCash)}
        >
          <Ionicons
            name={isCash ? 'checkbox' : 'square-outline'}
            size={16}
            color={isCash ? '#EF4444' : colors.secondary}
          />
          <Text style={[styles.toggleText, { color: colors.text }]}>Paid via Cash (Barred if &gt; ₹2,000)</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Deduction Approved</Text>
          <Text style={[styles.statValue, { color: '#8B5CF6' }]}>
            ₹{report.eligibleDeductionAmount.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Est. Tax Saved (30%)</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.taxSavedEstimateAt30Pct.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: report.isDeductionAllowed ? '#8B5CF615' : '#EF444415', borderColor: report.isDeductionAllowed ? '#8B5CF640' : '#EF444440' }]}>
        <Ionicons name={report.isDeductionAllowed ? 'checkmark-circle' : 'alert-circle'} size={16} color={report.isDeductionAllowed ? '#8B5CF6' : '#EF4444'} />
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
    backgroundColor: '#8B5CF620',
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
    paddingVertical: 5,
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
  },
  scenarioBtnText: {
    fontSize: 10,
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

