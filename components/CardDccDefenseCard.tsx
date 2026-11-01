import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateDccDefense } from '@/lib/cardDccDefense';

export const CardDccDefenseCard: React.FC = () => {
  const { colors } = useTheme();
  const [foreignAmount, setForeignAmount] = useState('1000');
  const [exchangeRate, setExchangeRate] = useState('84.0');
  const [dccMarkup, setDccMarkup] = useState('5.5');

  const report = calculateDccDefense({
    transactionAmountForeignCurrency: parseFloat(foreignAmount) || 1000,
    baseInterbankExchangeRateInr: parseFloat(exchangeRate) || 84.0,
    merchantDccMarkupPct: parseFloat(dccMarkup) || 5.5,
    indianBankDccFeePct: 1.0,
    cardStandardForexMarkupPct: 2.0,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="globe" size={20} color="#EF4444" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Foreign Card DCC Markup Defense</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>Avoid Dynamic Currency Conversion at POS Abroad</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#EF444420' }]}>
          <Text style={[styles.badgeText, { color: '#EF4444' }]}>TRAP RADAR</Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>Foreign ($/€)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={foreignAmount}
            onChangeText={setForeignAmount}
            keyboardType="numeric"
            placeholder="1000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>Rate (₹/Unit)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={exchangeRate}
            onChangeText={setExchangeRate}
            keyboardType="numeric"
            placeholder="84.0"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>DCC Mark %</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={dccMarkup}
            onChangeText={setDccMarkup}
            keyboardType="numeric"
            placeholder="5.5"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.compareRow}>
        <View style={[styles.compareBox, { backgroundColor: colors.background, borderColor: '#EF4444', borderWidth: 1 }]}>
          <Text style={[styles.compareTitle, { color: '#EF4444' }]}>Billed in INR (DCC)</Text>
          <Text style={[styles.compareCost, { color: '#EF4444' }]}>
            ₹{report.dccTotalCostInr.toLocaleString('en-IN')}
          </Text>
          <Text style={[styles.compareSub, { color: colors.secondary }]}>Merchant + Bank DCC fee</Text>
        </View>

        <View style={[styles.compareBox, { backgroundColor: colors.background, borderColor: '#10B981', borderWidth: 1 }]}>
          <Text style={[styles.compareTitle, { color: '#10B981' }]}>Local Currency (USD)</Text>
          <Text style={[styles.compareCost, { color: '#10B981' }]}>
            ₹{report.localCurrencyTotalCostInr.toLocaleString('en-IN')}
          </Text>
          <Text style={[styles.compareSub, { color: colors.secondary }]}>Standard 2% Forex</Text>
        </View>
      </View>

      <View style={styles.savedBanner}>
        <Text style={styles.savedBannerText}>
          Instant Money Saved by Choosing Local Currency: ₹{report.directDccLossInr.toLocaleString('en-IN')} (+{report.percentageRipOffPct}% penalty avoided)
        </Text>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#EF444415', borderColor: '#EF444440' }]}>
        <Ionicons name="information-circle-outline" size={16} color="#EF4444" />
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
    gap: 8,
    marginBottom: 12,
  },
  flexThird: {
    flex: 1,
  },
  label: {
    fontSize: 10,
    marginBottom: 4,
    fontWeight: '500',
  },
  input: {
    height: 40,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 6,
    fontSize: 12,
  },
  compareRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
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
  compareCost: {
    fontSize: 15,
    fontWeight: '800',
  },
  compareSub: {
    fontSize: 10,
    marginTop: 2,
  },
  savedBanner: {
    backgroundColor: '#10B98115',
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#10B98130',
    marginBottom: 10,
  },
  savedBannerText: {
    fontSize: 11,
    color: '#10B981',
    fontWeight: '700',
    textAlign: 'center',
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

