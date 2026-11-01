import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSection194rTds } from '@/lib/section194rPerksTds';

export const Section194rPerksCard: React.FC = () => {
  const { colors } = useTheme();
  const [perkValue, setPerkValue] = useState('65000');
  const [priorPerks, setPriorPerks] = useState('0');
  const [isInKind, setIsInKind] = useState(true);

  const report = calculateSection194rTds({
    perquisiteFairMarketValueInr: parseFloat(perkValue) || 65000,
    cumulativeFinancialYearPerksInr: parseFloat(priorPerks) || 0,
    isInKindOnly: isInKind,
    providerGrossesUpTds: false,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="gift" size={20} color="#EC4899" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Section 194R Business Perks TDS</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>10% TDS on Incentives & Gifts &gt; ₹20,000/FY</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: report.isTdsMandatory ? '#EF444420' : '#10B98120' }]}>
          <Text style={[styles.badgeText, { color: report.isTdsMandatory ? '#EF4444' : '#10B981' }]}>
            {report.isTdsMandatory ? '10% TDS MANDATORY' : 'BELOW THRESHOLD'}
          </Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Current Perk Value (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={perkValue}
            onChangeText={setPerkValue}
            keyboardType="numeric"
            placeholder="65000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Prior FY Perks (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={priorPerks}
            onChangeText={setPriorPerks}
            keyboardType="numeric"
            placeholder="0"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <TouchableOpacity
        style={[styles.toggleBtn, { borderColor: colors.border }]}
        onPress={() => setIsInKind(!isInKind)}
      >
        <Ionicons name={isInKind ? 'checkbox' : 'square-outline'} size={18} color="#EC4899" />
        <Text style={[styles.toggleText, { color: colors.text }]}>
          Perk is wholly in-kind (Goods / Flight tickets / Hotel stay)?
        </Text>
      </TouchableOpacity>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>10% TDS Deductible</Text>
          <Text style={[styles.statValue, { color: '#EF4444' }]}>
            ₹{report.baseTdsDeductionInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Cumulative FY Total</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.cumulativePerksTotalInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#EC489915', borderColor: '#EC489940' }]}>
        <Ionicons name="information-circle-outline" size={16} color="#EC4899" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.complianceRule}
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
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
  },
  toggleText: {
    fontSize: 11,
    fontWeight: '500',
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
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

