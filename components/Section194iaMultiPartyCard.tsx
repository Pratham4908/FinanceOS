import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateMultiPartySection194ia } from '@/lib/section194iaMultiPartyAggregateRules';

export const Section194iaMultiPartyCard: React.FC = () => {
  const { colors } = useTheme();
  const [totalAgreed, setTotalAgreed] = useState('8000000');
  const [totalSdv, setTotalSdv] = useState('8500000');
  const [numBuyers, setNumBuyers] = useState('2');
  const [numSellers, setNumSellers] = useState('2');

  const buyersCount = parseInt(numBuyers, 10) || 2;
  const sellersCount = parseInt(numSellers, 10) || 2;

  const buyersList = Array.from({ length: buyersCount }, (_, i) => ({
    id: `b${i + 1}`,
    name: `Buyer ${i + 1}`,
    pan: `BUYER${i + 1}111A`,
    sharePercentage: 100 / buyersCount,
  }));

  const sellersList = Array.from({ length: sellersCount }, (_, i) => ({
    id: `s${i + 1}`,
    name: `Seller ${i + 1}`,
    pan: `SELLER${i + 1}222B`,
    sharePercentage: 100 / sellersCount,
  }));

  const report = evaluateMultiPartySection194ia({
    totalPropertyAgreedConsideration: parseFloat(totalAgreed) || 0,
    totalStampDutyValue: parseFloat(totalSdv) || 0,
    buyers: buyersList,
    sellers: sellersList,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="people" size={20} color="#F59E0B" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 194-IA Multi-Party Aggregator</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Budget 2024 Aggregate ₹50L Rule &amp; Form 26QB Allocator
          </Text>
        </View>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Agreed Value (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={totalAgreed}
            onChangeText={setTotalAgreed}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Stamp Duty (SDV) (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={totalSdv}
            onChangeText={setTotalSdv}
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Number of Buyers</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={numBuyers}
            onChangeText={setNumBuyers}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Number of Sellers</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={numSellers}
            onChangeText={setNumSellers}
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Aggregate Taxable</Text>
          <Text style={[styles.statValue, { color: '#F59E0B' }]}>
            ₹{report.higherValuationBasis.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Max(Agreed, SDV)</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Total 1% TDS</Text>
          <Text style={[styles.statValue, { color: '#EF4444' }]}>
            ₹{report.totalTdsAcrossAllParties.toLocaleString()}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Total Tax Remitted</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Forms 26QB</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            {report.totalForm26qbFilingsRequired}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>Filings Required</Text>
        </View>
      </View>

      <Text style={[styles.guidance, { color: colors.secondary }]}>{report.complianceGuidance}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 8,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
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
    fontSize: 12,
    marginTop: 2,
  },
  inputGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  inputItem: {
    flex: 1,
  },
  label: {
    fontSize: 11,
    fontWeight: '500',
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 13,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  statBox: {
    flex: 1,
    padding: 8,
    borderRadius: 10,
    backgroundColor: '#88888810',
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '500',
  },
  statValue: {
    fontSize: 14,
    fontWeight: '700',
    marginVertical: 2,
  },
  statSub: {
    fontSize: 9,
    textAlign: 'center',
  },
  guidance: {
    fontSize: 11,
    lineHeight: 16,
    fontStyle: 'italic',
  },
});

