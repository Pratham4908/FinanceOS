import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateRbiChargebackLiability } from '@/lib/creditCardChargeback';

export const CreditCardChargebackCard: React.FC = () => {
  const { colors } = useTheme();
  const [disputedAmount, setDisputedAmount] = useState('45000');
  const [daysPassed, setDaysPassed] = useState('2');
  const [otpShared, setOtpShared] = useState(false);

  const report = evaluateRbiChargebackLiability({
    disputedAmountInr: parseFloat(disputedAmount) || 45000,
    daysPassedSinceFraud: parseInt(daysPassed, 10) || 2,
    creditCardLimitInr: 300000,
    cardHolderSharedOtpOrPin: otpShared,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="alert-circle" size={20} color="#EF4444" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>RBI Fraud Chargeback Sentinel</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>RBI Zero-Liability Circular • 10-Day Shadow Credit</Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.zeroLiabilityStatus ? '#10B98120' : '#EF444420' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.zeroLiabilityStatus ? '#10B981' : '#EF4444' },
            ]}
          >
            {report.zeroLiabilityStatus ? 'ZERO LIABILITY' : report.statutoryCategory}
          </Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Disputed Amount (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={disputedAmount}
            onChangeText={setDisputedAmount}
            keyboardType="numeric"
            placeholder="45000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Days Since Fraud</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={daysPassed}
            onChangeText={setDaysPassed}
            keyboardType="numeric"
            placeholder="2"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <TouchableOpacity
        style={[styles.toggleBtn, { borderColor: colors.border }]}
        onPress={() => setOtpShared(!otpShared)}
      >
        <Ionicons name={otpShared ? 'checkbox' : 'square-outline'} size={18} color="#EF4444" />
        <Text style={[styles.toggleText, { color: colors.text }]}>Shared OTP or PIN inadvertently?</Text>
      </TouchableOpacity>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Max Statutory Liability</Text>
          <Text
            style={[
              styles.statValue,
              { color: report.customerMaxLiabilityInr === 0 ? '#10B981' : '#EF4444' },
            ]}
          >
            ₹{report.customerMaxLiabilityInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Shadow Credit Due</Text>
          <Text style={[styles.statValue, { color: '#3B82F6' }]}>
            Within 10 Days
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#EF444415', borderColor: '#EF444440' }]}>
        <Ionicons name="information-circle-outline" size={16} color="#EF4444" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.actionGuidance} Escalation: {report.escalationStage}.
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
    backgroundColor: '#EF444420',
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
    fontSize: 12,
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

