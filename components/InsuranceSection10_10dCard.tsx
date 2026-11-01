import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateInsuranceSection10_10D } from '@/lib/insuranceSection10_10d';

export const InsuranceSection10_10dCard: React.FC = () => {
  const { colors } = useTheme();
  const [premium, setPremium] = useState('650000');
  const [ppt, setPpt] = useState('10');
  const [maturity, setMaturity] = useState('9500000');
  const [isPostApril2023, setIsPostApril2023] = useState(true);
  const [isDeathClaim, setIsDeathClaim] = useState(false);

  const report = calculateInsuranceSection10_10D({
    annualPremiumInr: parseFloat(premium) || 650000,
    policyTermYears: 10,
    premiumPayingTermYears: parseInt(ppt, 10) || 10,
    estimatedMaturityProceedsInr: parseFloat(maturity) || 9500000,
    isIssuedPostApril2023: isPostApril2023,
    isDeathClaim: isDeathClaim,
    taxSlabRatePct: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="shield" size={20} color="#F59E0B" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Life Insurance 10(10D) Tax Sentinel</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>Finance Act 2023 ₹5 Lakh Annual Premium Limit</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: report.isMaturityTaxExempt ? '#10B98120' : '#EF444420' }]}>
          <Text style={[styles.badgeText, { color: report.isMaturityTaxExempt ? '#10B981' : '#EF4444' }]}>
            {report.isMaturityTaxExempt ? '100% Tax-Free' : 'Sec 56(2) Taxable'}
          </Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Annual Premium (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={premium}
            onChangeText={setPremium}
            keyboardType="numeric"
            placeholder="650000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Maturity Inflow (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={maturity}
            onChangeText={setMaturity}
            keyboardType="numeric"
            placeholder="9500000"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.catRow}>
        <TouchableOpacity
          style={[
            styles.catBtn,
            { borderColor: isPostApril2023 ? '#F59E0B' : colors.border },
            isPostApril2023 && { backgroundColor: '#F59E0B20' },
          ]}
          onPress={() => setIsPostApril2023(!isPostApril2023)}
        >
          <Text style={[styles.catText, { color: isPostApril2023 ? '#F59E0B' : colors.secondary }]}>
            {isPostApril2023 ? 'Post-Apr 2023 (₹5L Cap)' : 'Pre-Apr 2023 (Grandfathered)'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.catBtn,
            { borderColor: isDeathClaim ? '#10B981' : colors.border },
            isDeathClaim && { backgroundColor: '#10B98120' },
          ]}
          onPress={() => setIsDeathClaim(!isDeathClaim)}
        >
          <Text style={[styles.catText, { color: isDeathClaim ? '#10B981' : colors.secondary }]}>
            {isDeathClaim ? 'Death Benefit (Exempt)' : 'Maturity Survival'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Total Premiums Paid</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.totalPremiumsPaidInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Tax Due (Slab Rate)</Text>
          <Text style={[styles.statValue, { color: report.estimatedTaxPayableInr > 0 ? '#EF4444' : '#10B981' }]}>
            ₹{report.estimatedTaxPayableInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>5% Sec 194DA TDS</Text>
          <Text style={[styles.statValue, { color: report.tdsUnder194DaInr > 0 ? '#F59E0B' : colors.secondary }]}>
            ₹{report.tdsUnder194DaInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Net Post-Tax Inflow</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.netPostTaxInflowInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[
        styles.advisoryBox,
        {
          backgroundColor: report.isMaturityTaxExempt ? '#10B98115' : '#EF444415',
          borderColor: report.isMaturityTaxExempt ? '#10B98140' : '#EF444440',
        }
      ]}>
        <Ionicons
          name={report.isMaturityTaxExempt ? 'shield-checkmark' : 'alert-circle'}
          size={16}
          color={report.isMaturityTaxExempt ? '#10B981' : '#EF4444'}
        />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.statutoryNotes}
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
    backgroundColor: '#F59E0B20',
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
