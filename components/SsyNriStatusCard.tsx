import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateSsyNriStatusConversion } from '@/lib/ssyNriStatusConversion';

export const SsyNriStatusCard: React.FC = () => {
  const { colors } = useTheme();
  const [balance, setBalance] = useState('1200000');
  const [isNri, setIsNri] = useState(true);
  const [monthsSinceChange, setMonthsSinceChange] = useState('18');

  const report = evaluateSsyNriStatusConversion({
    currentAccountBalance: parseFloat(balance) || 1200000,
    hasGirlOrGuardianBecomeNriOrChangedCitizenship: isNri,
    monthsSinceStatusChange: parseInt(monthsSinceChange, 10) || 18,
    normalSsyRatePercent: 8.2,
    posaSavingsRatePercent: 4.0,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="airplane" size={20} color="#EC4899" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>SSY NRI Status Loss & Deemed Closure</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Rule 13 Sovereign 8.2% Forfeiture to 4.0% POSA Rate
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.isAccountDeemedClosed ? '#EF444420' : '#10B98120' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.isAccountDeemedClosed ? '#EF4444' : '#10B981' },
            ]}
          >
            {report.isAccountDeemedClosed ? 'DEEMED CLOSED' : 'ACTIVE RESIDENT'}
          </Text>
        </View>
      </View>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[
            styles.toggleBtn,
            { borderColor: colors.border, backgroundColor: isNri ? '#EF444420' : 'transparent' },
          ]}
          onPress={() => setIsNri(!isNri)}
        >
          <Ionicons
            name={isNri ? 'warning' : 'checkmark-circle'}
            size={18}
            color={isNri ? '#EF4444' : '#10B981'}
          />
          <Text style={[styles.toggleBtnText, { color: colors.text }]}>
            {isNri ? 'Acquired NRI / Foreign Status' : 'Resident Indian Status'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.gridRow}>
        <View style={[styles.inputHalf, { marginRight: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Account Balance (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={balance}
            onChangeText={setBalance}
            keyboardType="numeric"
            placeholder="1200000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={[styles.inputHalf, { marginLeft: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Months Since NRI Status:</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={monthsSinceChange}
            onChangeText={setMonthsSinceChange}
            keyboardType="numeric"
            placeholder="18"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={[styles.resultBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Effective Interest Rate:</Text>
          <Text
            style={[
              styles.statValue,
              { color: report.isAccountDeemedClosed ? '#EF4444' : '#10B981', fontWeight: 'bold' },
            ]}
          >
            {report.effectiveInterestRatePercent}% p.a. {report.isAccountDeemedClosed ? '(Downgraded to POSA)' : '(Full SSY)'}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Interest Post Status Change:</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.interestAccruedPostChange.toLocaleString()}
          </Text>
        </View>
        {report.forfeitedInterestAmount > 0 && (
          <View style={styles.statRow}>
            <Text style={[styles.statLabel, { color: '#EF4444' }]}>Forfeited Yield Loss:</Text>
            <Text style={[styles.statValue, { color: '#EF4444', fontWeight: 'bold' }]}>
              -₹{report.forfeitedInterestAmount.toLocaleString()}
            </Text>
          </View>
        )}
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Final Redeemable Balance:</Text>
          <Text style={[styles.statValue, { color: colors.text, fontWeight: 'bold' }]}>
            ₹{report.finalRedeemableAmount.toLocaleString()}
          </Text>
        </View>
        <Text style={[styles.advisoryText, { color: colors.secondary }]}>
          {report.actionRequired}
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
    backgroundColor: '#EC489915',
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
  toggleRow: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    gap: 6,
  },
  toggleBtnText: {
    fontSize: 12,
    fontWeight: '600',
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

