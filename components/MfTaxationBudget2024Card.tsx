import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateMfTaxationBudget2024, MfCategoryType } from '@/lib/mfTaxationBudget2024';

export const MfTaxationBudget2024Card: React.FC = () => {
  const { colors } = useTheme();
  const [purchaseAmt, setPurchaseAmt] = useState('500000');
  const [redemptionAmt, setRedemptionAmt] = useState('750000');
  const [category, setCategory] = useState<MfCategoryType>('EQUITY_ORIENTED_OVER_65_PCT');

  const report = calculateMfTaxationBudget2024({
    mfCategory: category,
    purchaseValueInr: parseFloat(purchaseAmt) || 500000,
    redemptionValueInr: parseFloat(redemptionAmt) || 750000,
    holdingPeriodMonths: 18,
    alreadyUtilizedLtcgExemptionInr: 0,
    investorTaxSlabPct: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="bar-chart" size={20} color="#10B981" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>MF Tax Engine Budget 2024</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>12.5% LTCG + ₹1.25L Exemption vs 20% STCG / 50AA Debt</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#10B98120' }]}>
          <Text style={[styles.badgeText, { color: '#10B981' }]}>{report.statutoryTaxRatePct}% Rate</Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Investment Cost (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={purchaseAmt}
            onChangeText={setPurchaseAmt}
            keyboardType="numeric"
            placeholder="500000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Redemption Value (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={redemptionAmt}
            onChangeText={setRedemptionAmt}
            keyboardType="numeric"
            placeholder="750000"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.catRow}>
        {(['EQUITY_ORIENTED_OVER_65_PCT', 'SPECIFIED_DEBT_SEC_50AA', 'HYBRID_MULTI_ASSET_35_TO_65_PCT'] as const).map((cat) => (
          <TouchableOpacity
            key={cat}
            style={[
              styles.catBtn,
              { borderColor: category === cat ? '#10B981' : colors.border },
              category === cat && { backgroundColor: '#10B98120' },
            ]}
            onPress={() => setCategory(cat)}
          >
            <Text style={[styles.catText, { color: category === cat ? '#10B981' : colors.secondary }]}>
              {cat === 'EQUITY_ORIENTED_OVER_65_PCT' ? 'Equity MF' : cat === 'SPECIFIED_DEBT_SEC_50AA' ? 'Debt (50AA)' : 'Hybrid'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Capital Gain</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            +₹{report.grossCapitalGainInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Tax Due</Text>
          <Text style={[styles.statValue, { color: report.netTaxPayableInr > 0 ? '#EF4444' : '#10B981' }]}>
            ₹{report.netTaxPayableInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Exemption Claimed</Text>
          <Text style={[styles.statValue, { color: '#3B82F6' }]}>
            ₹{report.eligibleExemptionSection112AInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Net Inflow</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.netPostTaxRedemptionProceedsInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#10B98115', borderColor: '#10B98140' }]}>
        <Ionicons name="information-circle-outline" size={16} color="#10B981" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.statutoryAdvisory} Section: {report.applicableTaxSection}.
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
