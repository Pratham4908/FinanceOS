import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateMsscInvestment } from '@/lib/msscSavingsScheme';

export const MsscSavingsCard: React.FC = () => {
  const { colors } = useTheme();
  const [deposit, setDeposit] = useState('200000');
  const [months, setMonths] = useState('24');
  const [isFemale, setIsFemale] = useState(true);

  const report = calculateMsscInvestment({
    isFemaleOrGirlChild: isFemale,
    depositAmount: parseFloat(deposit) || 200000,
    monthsCompleted: parseInt(months, 10) || 24,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="flower" size={20} color="#F43F5E" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Mahila Samman Savings (MSSC)</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            7.5% Quarterly Compounding & 0% Sec 194A TDS
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.isEligible ? '#10B98120' : '#EF444420' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.isEligible ? '#10B981' : '#EF4444' },
            ]}
          >
            {report.isEligible ? '7.5% YIELD' : 'INELIGIBLE'}
          </Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Deposit (₹2L Cap):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={deposit}
            onChangeText={setDeposit}
            keyboardType="numeric"
            placeholder="200000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Months Held (24 max):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={months}
            onChangeText={setMonths}
            keyboardType="numeric"
            placeholder="24"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <TouchableOpacity
        style={[styles.toggleRow, { backgroundColor: colors.background }]}
        onPress={() => setIsFemale(!isFemale)}
      >
        <Ionicons
          name={isFemale ? 'checkbox' : 'square-outline'}
          size={16}
          color={isFemale ? '#F43F5E' : colors.secondary}
        />
        <Text style={[styles.toggleText, { color: colors.text }]}>Applicant is Female / Girl Child (Statutory Mandate)</Text>
      </TouchableOpacity>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Maturity Payout</Text>
          <Text style={[styles.statValue, { color: '#F43F5E' }]}>
            ₹{report.maturityMaturityGrossValue.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>TDS Deducted</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹0 (Notif 27/2023 Exempt)
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#F43F5E15', borderColor: '#F43F5E40' }]}>
        <Ionicons name="information-circle" size={16} color="#F43F5E" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.regulatoryNote}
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
    backgroundColor: '#F43F5E20',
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
  inputRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  flexHalf: {
    flex: 1,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    fontSize: 12.5,
    fontWeight: '600',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 8,
    gap: 8,
    marginBottom: 10,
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
