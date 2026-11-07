import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateSection194iaLandTds } from '@/lib/section194iaRuralLandExemption';

export const Section194iaRuralLandCard: React.FC = () => {
  const { colors } = useTheme();
  const [dealValue, setDealValue] = useState('25000000');
  const [distanceKm, setDistanceKm] = useState('12');
  const [population, setPopulation] = useState('1500000');
  const [isAgriRecord, setIsAgriRecord] = useState(true);

  const report = evaluateSection194iaLandTds({
    totalAgreedConsideration: parseFloat(dealValue) || 25000000,
    isAgriculturalLandInRevenueRecords: isAgriRecord,
    distanceFromNearestMunicipalityKm: parseFloat(distanceKm) || 12,
    municipalityPopulationCount: parseFloat(population) || 1500000,
    hasValidSellerPan: true,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="leaf" size={20} color="#10B981" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 194-IA Rural Agri Land Exemption</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Explanation & Sec 2(14)(iii) Distance Buffer Zero TDS Shield
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: !report.isSection194iaTdsApplicable ? '#10B98120' : '#EF444420' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: !report.isSection194iaTdsApplicable ? '#10B981' : '#EF4444' },
            ]}
          >
            {!report.isSection194iaTdsApplicable ? '100% EXEMPT' : '1% TDS ACTIVE'}
          </Text>
        </View>
      </View>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[
            styles.toggleBtn,
            { borderColor: colors.border, backgroundColor: isAgriRecord ? '#10B98120' : 'transparent' },
          ]}
          onPress={() => setIsAgriRecord(!isAgriRecord)}
        >
          <Ionicons
            name={isAgriRecord ? 'checkmark-circle' : 'close-circle'}
            size={16}
            color={isAgriRecord ? '#10B981' : colors.secondary}
          />
          <Text style={[styles.toggleBtnText, { color: colors.text }]}>
            {isAgriRecord ? 'Classified as Agricultural Land' : 'Non-Agricultural Land'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.gridRow}>
        <View style={[styles.inputHalf, { marginRight: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Deal Value (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={dealValue}
            onChangeText={setDealValue}
            keyboardType="numeric"
            placeholder="25000000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={[styles.inputHalf, { marginLeft: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Distance to City (km):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={distanceKm}
            onChangeText={setDistanceKm}
            keyboardType="numeric"
            placeholder="12"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={[styles.resultBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Land Classification:</Text>
          <Text style={[styles.statValue, { color: !report.isSection194iaTdsApplicable ? '#10B981' : '#EF4444', fontWeight: 'bold' }]}>
            {report.landClassification}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Sec 194-IA TDS Rate:</Text>
          <Text style={[styles.statValue, { color: !report.isSection194iaTdsApplicable ? '#10B981' : '#EF4444', fontWeight: 'bold' }]}>
            {report.statutoryTdsRatePercent}% {report.statutoryTdsRatePercent === 0 ? '(Excluded from Immovable Property)' : ''}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>TDS Amount Withheld:</Text>
          <Text style={[styles.statValue, { color: colors.text, fontWeight: 'bold' }]}>
            ₹{report.totalTdsDeductibleAmount.toLocaleString()}
          </Text>
        </View>
        <Text style={[styles.advisoryText, { color: colors.secondary }]}>
          {report.statutoryExemptionReason}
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
    backgroundColor: '#10B98115',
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
    fontSize: 11,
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

