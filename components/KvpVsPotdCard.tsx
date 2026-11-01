import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { compareKvpVsPotd } from '@/lib/kvpVsPotdComparator';

export const KvpVsPotdCard: React.FC = () => {
  const { colors } = useTheme();
  const [depositAmount, setDepositAmount] = useState('500000');

  const report = compareKvpVsPotd({
    investmentAmountInr: parseFloat(depositAmount) || 500000,
    kvpInterestRatePct: 7.5,
    potd5YearRatePct: 7.5,
    taxSlabRatePct: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="repeat" size={20} color="#F59E0B" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>KVP (2x) vs POTD (Quarterly)</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>Doubling Horizon (115 Mo) vs 5Y Compounding</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#F59E0B20' }]}>
          <Text style={[styles.badgeText, { color: '#F59E0B' }]}>DOUBLING</Text>
        </View>
      </View>

      <View style={styles.inputWrap}>
        <Text style={[styles.label, { color: colors.secondary }]}>Investment Amount (₹):</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={depositAmount}
          onChangeText={setDepositAmount}
          keyboardType="numeric"
          placeholder="500000"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <View style={styles.compareRow}>
        <View style={[styles.compareBox, { backgroundColor: colors.background, borderColor: colors.border, borderWidth: 1 }]}>
          <Text style={[styles.compareTitle, { color: colors.text }]}>KVP (115 Months)</Text>
          <Text style={[styles.compareMaturity, { color: '#F59E0B' }]}>
            ₹{report.kvpMaturityInr.toLocaleString('en-IN')}
          </Text>
          <Text style={[styles.compareSub, { color: colors.secondary }]}>Guaranteed 2x Doubling</Text>
        </View>

        <View style={[styles.compareBox, { backgroundColor: colors.background, borderColor: '#10B981', borderWidth: 1 }]}>
          <Text style={[styles.compareTitle, { color: '#10B981' }]}>POTD (10Y Rolled)</Text>
          <Text style={[styles.compareMaturity, { color: '#10B981' }]}>
            ₹{report.potd10YearReinvestedMaturityInr.toLocaleString('en-IN')}
          </Text>
          <Text style={[styles.compareSub, { color: colors.secondary }]}>Quarterly Compounded</Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#F59E0B15', borderColor: '#F59E0B40' }]}>
        <Ionicons name="information-circle-outline" size={16} color="#F59E0B" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.recommendation} Both schemes carry {report.sovereignSafetyRating}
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
    backgroundColor: '#F59E0B20',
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
    marginBottom: 12,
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
  compareRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  compareBox: {
    flex: 1,
    padding: 10,
    borderRadius: 8,
  },
  compareTitle: {
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 4,
  },
  compareMaturity: {
    fontSize: 14,
    fontWeight: '800',
  },
  compareSub: {
    fontSize: 10,
    marginTop: 2,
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

