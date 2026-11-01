import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateSection269stCashPenalty } from '@/lib/cashPenaltySection269st';

export const CashPenalty269stCard: React.FC = () => {
  const { colors } = useTheme();
  const [cashAmount, setCashAmount] = useState('250000');
  const [isDigital, setIsDigital] = useState(false);

  const report = evaluateSection269stCashPenalty({
    cashReceivedAmountInr: parseFloat(cashAmount) || 250000,
    hasAccountPayeeDigitalReceipt: isDigital,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="warning" size={20} color="#DC2626" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Section 269ST Cash Receipt Radar</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>₹2 Lakh Prohibition & 100% Penalty Defense</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: report.isIllegalUnder269st ? '#EF444420' : '#10B98120' }]}>
          <Text style={[styles.badgeText, { color: report.isIllegalUnder269st ? '#EF4444' : '#10B981' }]}>
            {report.isIllegalUnder269st ? '100% Penalty Risk' : 'Compliant'}
          </Text>
        </View>
      </View>

      <View style={styles.inputWrap}>
        <Text style={[styles.label, { color: colors.secondary }]}>Transaction Receipt Amount (₹):</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={cashAmount}
          onChangeText={setCashAmount}
          keyboardType="numeric"
          placeholder="250000"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <View style={styles.catRow}>
        <TouchableOpacity
          style={[
            styles.catBtn,
            { borderColor: !isDigital ? '#DC2626' : colors.border },
            !isDigital && { backgroundColor: '#DC262620' },
          ]}
          onPress={() => setIsDigital(false)}
        >
          <Text style={[styles.catText, { color: !isDigital ? '#DC2626' : colors.secondary }]}>
            Cash Payment
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.catBtn,
            { borderColor: isDigital ? '#10B981' : colors.border },
            isDigital && { backgroundColor: '#10B98120' },
          ]}
          onPress={() => setIsDigital(true)}
        >
          <Text style={[styles.catText, { color: isDigital ? '#10B981' : colors.secondary }]}>
            UPI / NEFT / Cheque
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Statutory Cap</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.statutoryLimitInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Sec 271DA Penalty</Text>
          <Text style={[styles.statValue, { color: report.potentialPenaltySection271DaInr > 0 ? '#EF4444' : '#10B981' }]}>
            ₹{report.potentialPenaltySection271DaInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[
        styles.advisoryBox,
        {
          backgroundColor: report.isIllegalUnder269st ? '#EF444415' : '#10B98115',
          borderColor: report.isIllegalUnder269st ? '#EF444440' : '#10B98140',
        }
      ]}>
        <Ionicons
          name={report.isIllegalUnder269st ? 'alert-circle' : 'checkmark-circle'}
          size={16}
          color={report.isIllegalUnder269st ? '#EF4444' : '#10B981'}
        />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.statutoryAdvisory}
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
    backgroundColor: '#DC262620',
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
