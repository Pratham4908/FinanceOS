import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculatePomisToRdCompounding } from '@/lib/pomisToRdCompoundingEngine';

export const PomisToRdCompoundingCard: React.FC = () => {
  const { colors } = useTheme();
  const [pomisDeposit, setPomisDeposit] = useState('900000');

  const report = calculatePomisToRdCompounding({
    pomisPrincipalDeposit: parseFloat(pomisDeposit) || 900000,
    pomisAnnualInterestRatePercent: 7.4,
    rdAnnualInterestRatePercent: 6.7,
    tenureYears: 5,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="repeat" size={20} color="#059669" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>POMIS to RD Auto-SIP Compounding</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Sovereign Monthly Interest Reinvestment & CAGR Maximizer
          </Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#05966920' }]}>
          <Text style={[styles.badgeText, { color: '#059669' }]}>
            {report.effectiveCompoundedAnnualReturnPercent}% CAGR
          </Text>
        </View>
      </View>

      <View style={styles.inputWrap}>
        <Text style={[styles.label, { color: colors.secondary }]}>POMIS Principal Deposit (₹):</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={pomisDeposit}
          onChangeText={setPomisDeposit}
          keyboardType="numeric"
          placeholder="900000"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <View style={[styles.resultBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Monthly Auto-SIP into RD:</Text>
          <Text style={[styles.statValue, { color: '#059669', fontWeight: 'bold' }]}>
            ₹{report.monthlyPomisPayout.toLocaleString()} / mo
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>RD 5-Year Maturity Corpus:</Text>
          <Text style={[styles.statValue, { color: colors.text, fontWeight: 'bold' }]}>
            ₹{report.rdMaturityCorpusAccumulated.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Compounded Interest Bonus:</Text>
          <Text style={[styles.statValue, { color: '#059669', fontWeight: 'bold' }]}>
            +₹{report.rdInterestBonusGenerated.toLocaleString()} extra profit
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Final Combined Wealth at Year 5:</Text>
          <Text style={[styles.statValue, { color: '#10B981', fontWeight: 'bold' }]}>
            ₹{report.finalTotalCorpusAt5Yrs.toLocaleString()}
          </Text>
        </View>
        <Text style={[styles.advisoryText, { color: colors.secondary }]}>
          {report.strategicAdvisory}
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
    backgroundColor: '#05966915',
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
    fontSize: 12,
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  inputWrap: {
    marginBottom: 10,
  },
  label: {
    fontSize: 12,
    marginBottom: 4,
  },
  input: {
    height: 38,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    fontSize: 13,
  },
  resultBox: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 6,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  statLabel: {
    fontSize: 12,
  },
  statValue: {
    fontSize: 12,
  },
  advisoryText: {
    fontSize: 11,
    fontStyle: 'italic',
    marginTop: 4,
    lineHeight: 16,
  },
});

