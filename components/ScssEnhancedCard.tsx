import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateScssEnhanced } from '@/lib/scssEnhancedLimit';

export const ScssEnhancedCard: React.FC = () => {
  const { colors } = useTheme();
  const [deposit, setDeposit] = useState('3000000');
  const [hasForm15H, setHasForm15H] = useState(true);

  const report = calculateScssEnhanced({
    depositAmountInr: parseFloat(deposit) || 3000000,
    depositorAgeYears: 65,
    isForm15hSubmitted: hasForm15H,
    interestRatePct: 8.20,
    taxSlabRatePct: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="ribbon" size={20} color="#059669" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>SCSS Enhanced ₹30 Lakh Limit</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>8.2% Sovereign Quarterly Yield &amp; ₹1.5L Sec 80C Shield</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#05966920' }]}>
          <Text style={[styles.badgeText, { color: '#059669' }]}>8.2% Sovereign</Text>
        </View>
      </View>

      <View style={styles.inputWrap}>
        <Text style={[styles.label, { color: colors.secondary }]}>Deposit Amount (Max ₹30 Lakhs):</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={deposit}
          onChangeText={setDeposit}
          keyboardType="numeric"
          placeholder="3000000"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <TouchableOpacity
        style={[styles.catRow, { marginBottom: 12 }]}
        onPress={() => setHasForm15H(!hasForm15H)}
      >
        <View style={[styles.catBtn, { borderColor: hasForm15H ? '#059669' : colors.border, backgroundColor: hasForm15H ? '#05966920' : 'transparent' }]}>
          <Text style={[styles.catText, { color: hasForm15H ? '#059669' : colors.secondary }]}>
            {hasForm15H ? 'Form 15H Submitted (Zero 10% TDS)' : 'No Form 15H (10% TDS applies)'}
          </Text>
        </View>
      </TouchableOpacity>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Quarterly Payout</Text>
          <Text style={[styles.statValue, { color: '#059669' }]}>
            ₹{report.quarterlyInterestPayoutInr.toLocaleString('en-IN')} / qtr
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Annual Payout</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.annualInterestPayoutInr.toLocaleString('en-IN')} / yr
          </Text>
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Sec 80C Claim (Y1)</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.section80cDeductionYear1Inr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Sec 80TTB Exemption</Text>
          <Text style={[styles.statValue, { color: '#3B82F6' }]}>
            ₹{report.section80TtbExemptionInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#05966915', borderColor: '#05966940' }]}>
        <Ionicons name="shield-checkmark" size={16} color="#059669" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.statutorySummary}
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
    backgroundColor: '#05966920',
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
  },
  catBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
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
