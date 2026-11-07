import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSection194iaLateFee } from '@/lib/section194iaForm26qbLateFee';

export const Section194iaForm26qbLateFeeCard: React.FC = () => {
  const { colors } = useTheme();
  const [dealValue, setDealValue] = useState('8000000');
  const [paymentDate, setPaymentDate] = useState('2024-05-10');
  const [filingDate, setFilingDate] = useState('2024-07-20');

  const report = calculateSection194iaLateFee({
    propertyDealConsideration: parseFloat(dealValue) || 8000000,
    dateOfPaymentOrCreditIso: paymentDate,
    actualDateOfForm26qbFilingIso: filingDate,
    tdsAmountDeducted: Math.round((parseFloat(dealValue) || 8000000) * 0.01),
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="time" size={20} color="#EF4444" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 194-IA Form 26QB Late Fee</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Sec 234E ₹200/Day Fee & Sec 201(1A) 1.5%/Mo Interest Sentinel
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.isDelayed ? '#EF444420' : '#10B98120' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.isDelayed ? '#EF4444' : '#10B981' },
            ]}
          >
            {report.isDelayed ? `${report.daysOfDelay}D DELAY` : 'ON TIME'}
          </Text>
        </View>
      </View>

      <View style={styles.gridRow}>
        <View style={[styles.inputHalf, { marginRight: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Payment Date (ISO):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={paymentDate}
            onChangeText={setPaymentDate}
            placeholder="2024-05-10"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={[styles.inputHalf, { marginLeft: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Actual Filing Date (ISO):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={filingDate}
            onChangeText={setFilingDate}
            placeholder="2024-07-20"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={[styles.resultBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Statutory Due Date:</Text>
          <Text style={[styles.statValue, { color: colors.text, fontWeight: 'bold' }]}>
            {report.statutoryDueDateIso} (30 days post month)
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Sec 234E Late Fee (₹200/day):</Text>
          <Text style={[styles.statValue, { color: report.approvedLateFeeAmount > 0 ? '#EF4444' : colors.text, fontWeight: 'bold' }]}>
            ₹{report.approvedLateFeeAmount.toLocaleString()} (Max Cap: ₹{report.statutoryMaxLateFeeCap.toLocaleString()})
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Sec 201(1A) Interest (1.5%/mo):</Text>
          <Text style={[styles.statValue, { color: report.section201_1aInterest1_5PctPerMonth > 0 ? '#EF4444' : colors.text }]}>
            ₹{report.section201_1aInterest1_5PctPerMonth.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: '#EF4444' }]}>Total Penal Outflow:</Text>
          <Text style={[styles.statValue, { color: '#EF4444', fontWeight: 'bold' }]}>
            ₹{report.totalPenalPayableToIncomeTax.toLocaleString()}
          </Text>
        </View>
        <Text style={[styles.advisoryText, { color: colors.secondary }]}>
          {report.complianceSummary}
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
    backgroundColor: '#EF444415',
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
  gridRow: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  inputHalf: {
    flex: 1,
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

