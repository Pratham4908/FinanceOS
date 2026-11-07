import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSection194iaJointAllocations } from '@/lib/section194iaJointParties';

export const Section194iaJointPartiesCard: React.FC = () => {
  const { colors } = useTheme();
  const [propertyPrice, setPropertyPrice] = useState('8000000');
  const [coBuyers, setCoBuyers] = useState(true);
  const [coSellers, setCoSellers] = useState(false);

  const buyers = coBuyers
    ? [
        { buyerName: 'Buyer 1 (50%)', pan: 'ABCDE1234F', sharePercentage: 50 },
        { buyerName: 'Buyer 2 (50%)', pan: 'ABCDE5678G', sharePercentage: 50 },
      ]
    : [{ buyerName: 'Sole Buyer', pan: 'ABCDE1234F', sharePercentage: 100 }];

  const sellers = coSellers
    ? [
        { sellerName: 'Seller 1 (50%)', pan: 'XYZPK1111A', sharePercentage: 50 },
        { sellerName: 'Seller 2 (50%)', pan: 'XYZPK2222B', sharePercentage: 50 },
      ]
    : [{ sellerName: 'Sole Seller', pan: 'XYZPK1111A', sharePercentage: 100 }];

  const report = calculateSection194iaJointAllocations({
    totalAgreedPropertyConsideration: parseFloat(propertyPrice) || 8000000,
    buyers,
    sellers,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="business" size={20} color="#3B82F6" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 194-IA Joint Parties Allocation</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Aggregate ₹50L Precedent & Form 26QB Challan Matrix
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.isSection194iaApplicable ? '#EF444420' : '#10B98120' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.isSection194iaApplicable ? '#EF4444' : '#10B981' },
            ]}
          >
            {report.isSection194iaApplicable ? `${report.totalChallansRequiredCount} CHALLANS` : 'EXEMPT'}
          </Text>
        </View>
      </View>

      <View style={styles.inputWrap}>
        <Text style={[styles.label, { color: colors.secondary }]}>Total Property Deal Value (₹):</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={propertyPrice}
          onChangeText={setPropertyPrice}
          keyboardType="numeric"
          placeholder="8000000"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <View style={styles.togglesRow}>
        <TouchableOpacity
          style={[styles.toggleBtn, { backgroundColor: colors.background }]}
          onPress={() => setCoBuyers(!coBuyers)}
        >
          <Ionicons
            name={coBuyers ? 'checkbox' : 'square-outline'}
            size={16}
            color={coBuyers ? '#3B82F6' : colors.secondary}
          />
          <Text style={[styles.toggleText, { color: colors.text }]}>Joint Buyers (2 Co-owners 50/50)</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.toggleBtn, { backgroundColor: colors.background }]}
          onPress={() => setCoSellers(!coSellers)}
        >
          <Ionicons
            name={coSellers ? 'checkbox' : 'square-outline'}
            size={16}
            color={coSellers ? '#3B82F6' : colors.secondary}
          />
          <Text style={[styles.toggleText, { color: colors.text }]}>Joint Sellers (2 Co-sellers 50/50)</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Total TDS (1%)</Text>
          <Text style={[styles.statValue, { color: '#EF4444' }]}>
            ₹{report.totalAggregateTds.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Form 26QB Count</Text>
          <Text style={[styles.statValue, { color: '#3B82F6' }]}>
            {report.totalChallansRequiredCount} Separate Filings
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#3B82F615', borderColor: '#3B82F640' }]}>
        <Ionicons name="information-circle" size={16} color="#3B82F6" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.legalJudicialSettlementSummary}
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
    backgroundColor: '#3B82F620',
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
  togglesRow: {
    flexDirection: 'column',
    gap: 6,
    marginBottom: 10,
  },
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 7,
    borderRadius: 8,
    gap: 6,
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

