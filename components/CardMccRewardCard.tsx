import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateMccReward } from '@/lib/cardMccRewardOptimizer';

export const CardMccRewardCard: React.FC = () => {
  const { colors } = useTheme();
  const [spendAmount, setSpendAmount] = useState('25000');
  const [selectedMcc, setSelectedMcc] = useState('6513'); // Default to rent trap

  const report = evaluateMccReward({
    transactionAmountInr: parseFloat(spendAmount) || 25000,
    merchantCategoryCodeOrName: selectedMcc,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="card" size={20} color="#EC4899" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Card MCC Surcharge & Reward Radar</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>Identify 1% Surcharge Traps & Accelerated Reward Multipliers</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: report.isNegativeCarryTrap ? '#EF444420' : '#10B98120' }]}>
          <Text style={[styles.badgeText, { color: report.isNegativeCarryTrap ? '#EF4444' : '#10B981' }]}>
            {report.isNegativeCarryTrap ? 'Surcharge Trap' : 'Positive Yield'}
          </Text>
        </View>
      </View>

      <View style={styles.inputWrap}>
        <Text style={[styles.label, { color: colors.secondary }]}>Transaction Amount (₹):</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={spendAmount}
          onChangeText={setSpendAmount}
          keyboardType="numeric"
          placeholder="25000"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <View style={styles.catGrid}>
        {[
          { code: '6513', label: 'Rent (6513)' },
          { code: '6540', label: 'Wallet (6540)' },
          { code: '4900', label: 'Utility (4900)' },
          { code: '5541', label: 'Fuel (5541)' },
          { code: '5812', label: 'Dining (4x)' },
          { code: '5411', label: 'Grocery (5x)' },
        ].map((m) => (
          <TouchableOpacity
            key={m.code}
            style={[
              styles.catBtn,
              { borderColor: selectedMcc === m.code ? '#EC4899' : colors.border },
              selectedMcc === m.code && { backgroundColor: '#EC489920' },
            ]}
            onPress={() => setSelectedMcc(m.code)}
          >
            <Text style={[styles.catText, { color: selectedMcc === m.code ? '#EC4899' : colors.secondary }]}>
              {m.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Reward Value</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            +₹{report.estimatedRewardValueInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Surcharge + GST</Text>
          <Text style={[styles.statValue, { color: report.estimatedSurchargeFeeInr > 0 ? '#EF4444' : colors.secondary }]}>
            -₹{report.estimatedSurchargeFeeInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Net Gain / Loss</Text>
          <Text style={[styles.statValue, { color: report.netFinancialGainInr >= 0 ? '#10B981' : '#EF4444' }]}>
            {report.netFinancialGainInr >= 0 ? '+' : ''}₹{report.netFinancialGainInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, {
        backgroundColor: report.isNegativeCarryTrap ? '#EF444415' : '#10B98115',
        borderColor: report.isNegativeCarryTrap ? '#EF444440' : '#10B98140'
      }]}>
        <Ionicons
          name={report.isNegativeCarryTrap ? 'alert-circle' : 'checkmark-circle'}
          size={16}
          color={report.isNegativeCarryTrap ? '#EF4444' : '#10B981'}
        />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.recommendation}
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
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  catBtn: {
    paddingVertical: 5,
    paddingHorizontal: 8,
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
    gap: 8,
    marginBottom: 10,
  },
  statBox: {
    flex: 1,
    padding: 8,
    borderRadius: 8,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '600',
  },
  statValue: {
    fontSize: 13,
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
