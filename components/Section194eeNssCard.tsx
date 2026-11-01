import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSection194eeNssTds } from '@/lib/section194eeNssTds';

export const Section194eeNssCard: React.FC = () => {
  const { colors } = useTheme();
  const [withdrawalAmount, setWithdrawalAmount] = useState('50000');
  const [isLegalHeir, setIsLegalHeir] = useState(false);
  const [hasPan, setHasPan] = useState(true);
  const [has15G, setHas15G] = useState(false);

  const report = calculateSection194eeNssTds({
    withdrawalAmount: parseFloat(withdrawalAmount) || 50000,
    isPaidToLegalHeirOnDeath: isLegalHeir,
    hasValidPan: hasPan,
    hasSubmitted15G15H: has15G,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="wallet" size={20} color="#8B5CF6" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 194EE NSS Withdrawal TDS</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            National Savings Scheme 20% TDS & Legal Heir Shield
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.isTdsApplicable ? '#EF444420' : '#10B98120' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.isTdsApplicable ? '#EF4444' : '#10B981' },
            ]}
          >
            {report.isTdsApplicable ? `${report.tdsRate}% TDS` : '0% TDS'}
          </Text>
        </View>
      </View>

      <View style={styles.inputWrap}>
        <Text style={[styles.label, { color: colors.secondary }]}>NSS Withdrawal Amount (₹):</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={withdrawalAmount}
          onChangeText={setWithdrawalAmount}
          keyboardType="numeric"
          placeholder="50000"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <View style={styles.togglesContainer}>
        <TouchableOpacity
          style={[styles.toggleBtn, { backgroundColor: colors.background }]}
          onPress={() => setIsLegalHeir(!isLegalHeir)}
        >
          <Ionicons
            name={isLegalHeir ? 'checkbox' : 'square-outline'}
            size={16}
            color={isLegalHeir ? '#10B981' : colors.secondary}
          />
          <Text style={[styles.toggleText, { color: colors.text }]}>Legal Heir Payout</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.toggleBtn, { backgroundColor: colors.background }]}
          onPress={() => setHas15G(!has15G)}
        >
          <Ionicons
            name={has15G ? 'checkbox' : 'square-outline'}
            size={16}
            color={has15G ? '#10B981' : colors.secondary}
          />
          <Text style={[styles.toggleText, { color: colors.text }]}>Form 15G/15H</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.toggleBtn, { backgroundColor: colors.background }]}
          onPress={() => setHasPan(!hasPan)}
        >
          <Ionicons
            name={hasPan ? 'checkbox' : 'square-outline'}
            size={16}
            color={hasPan ? '#8B5CF6' : colors.secondary}
          />
          <Text style={[styles.toggleText, { color: colors.text }]}>PAN Present</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>TDS Withheld</Text>
          <Text style={[styles.statValue, { color: report.tdsAmount > 0 ? '#EF4444' : '#10B981' }]}>
            ₹{report.tdsAmount.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Disbursed Amount</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.netDisbursement.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#8B5CF615', borderColor: '#8B5CF640' }]}>
        <Ionicons name="information-circle" size={16} color="#8B5CF6" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.reason}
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
    backgroundColor: '#8B5CF620',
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
  inputWrap: {
    marginBottom: 10,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 13,
    fontWeight: '600',
  },
  togglesContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  toggleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
    borderRadius: 8,
    gap: 4,
  },
  toggleText: {
    fontSize: 10.5,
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
