import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateSgbGiftTaxation, GiftRecipientRelationship } from '@/lib/sgbGiftTaxation';

export const SgbGiftTaxationCard: React.FC = () => {
  const { colors } = useTheme();
  const [units, setUnits] = useState('50');
  const [purchasePrice, setPurchasePrice] = useState('3800');
  const [marketPrice, setMarketPrice] = useState('7600');
  const [relationship, setRelationship] = useState<GiftRecipientRelationship>('SPOUSE');
  const [marriage, setMarriage] = useState(false);

  const report = evaluateSgbGiftTaxation({
    unitsGrams: parseFloat(units) || 50,
    originalPurchasePricePerGram: parseFloat(purchasePrice) || 3800,
    currentFairMarketPricePerGram: parseFloat(marketPrice) || 7600,
    recipientRelationship: relationship,
    isOccasionOfMarriage: marriage,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="gift" size={20} color="#F59E0B" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>SGB Gift & Transfer Tax Shield</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Section 56(2)(x) Relative Exemption & Cost Step-Over
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.isGiftTaxExemptInHandsOfRecipient ? '#10B98120' : '#EF444420' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.isGiftTaxExemptInHandsOfRecipient ? '#10B981' : '#EF4444' },
            ]}
          >
            {report.isGiftTaxExemptInHandsOfRecipient ? '100% EXEMPT' : 'TAXABLE'}
          </Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>Grams:</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={units}
            onChangeText={setUnits}
            keyboardType="numeric"
            placeholder="50"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>Cost (₹/g):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={purchasePrice}
            onChangeText={setPurchasePrice}
            keyboardType="numeric"
            placeholder="3800"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>Market (₹/g):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={marketPrice}
            onChangeText={setMarketPrice}
            keyboardType="numeric"
            placeholder="7600"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.scenarioGrid}>
        {(
          [
            ['SPOUSE', 'Spouse'],
            ['LINEAL_DESCENDANT_CHILDREN_GRANDCHILDREN', 'Child'],
            ['BROTHER_SISTER', 'Sibling'],
            ['FRIEND_OR_NON_RELATIVE', 'Non-Relative'],
          ] as [GiftRecipientRelationship, string][]
        ).map(([r, label]) => (
          <TouchableOpacity
            key={r}
            style={[
              styles.scenarioBtn,
              { backgroundColor: relationship === r ? '#F59E0B20' : colors.background, borderColor: relationship === r ? '#F59E0B' : colors.border },
            ]}
            onPress={() => setRelationship(r)}
          >
            <Text style={[styles.scenarioBtnText, { color: relationship === r ? '#F59E0B' : colors.text }]}>
              {label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity
        style={[styles.toggleRow, { backgroundColor: colors.background }]}
        onPress={() => setMarriage(!marriage)}
      >
        <Ionicons
          name={marriage ? 'checkbox' : 'square-outline'}
          size={16}
          color={marriage ? '#F59E0B' : colors.secondary}
        />
        <Text style={[styles.toggleText, { color: colors.text }]}>Gift on Occasion of Marriage (Exempt Even for Friends)</Text>
      </TouchableOpacity>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Portfolio Market Val</Text>
          <Text style={[styles.statValue, { color: '#F59E0B' }]}>
            ₹{report.fairMarketValueTotal.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Taxable to Recipient</Text>
          <Text style={[styles.statValue, { color: report.taxableGiftAmountRecipient > 0 ? '#EF4444' : '#10B981' }]}>
            ₹{report.taxableGiftAmountRecipient.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#F59E0B15', borderColor: '#F59E0B40' }]}>
        <Ionicons name="information-circle" size={16} color="#F59E0B" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.taxAdvisory}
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
  inputRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  flexThird: {
    flex: 1,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    fontSize: 12.5,
    fontWeight: '600',
  },
  scenarioGrid: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 10,
  },
  scenarioBtn: {
    flex: 1,
    paddingVertical: 5,
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
  },
  scenarioBtnText: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 8,
    gap: 8,
    marginBottom: 10,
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
