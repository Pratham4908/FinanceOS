import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSection194iaIncidentalTds } from '@/lib/section194iaIncidentalCharges';

export const Section194iaIncidentalCard: React.FC = () => {
  const { colors } = useTheme();
  const [baseCost, setBaseCost] = useState('4800000');
  const [carParking, setCarParking] = useState('400000');
  const [clubMembership, setClubMembership] = useState('150000');
  const [infraFee, setInfraFee] = useState('100000');
  const [hasPan, setHasPan] = useState(true);

  const report = calculateSection194iaIncidentalTds({
    basePropertyAgreedCost: parseFloat(baseCost) || 0,
    carParkingCharges: parseFloat(carParking) || 0,
    clubMembershipFee: parseFloat(clubMembership) || 0,
    electricityAndWaterFacilityFee: parseFloat(infraFee) || 0,
    advanceMaintenanceCharges: 0,
    otherIncidentalCharges: 0,
    hasValidSellerPan: hasPan,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="receipt" size={20} color="#F59E0B" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 194-IA Incidental Cost Aggregator</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Explanation (aa) Parking, Club & Amenities 1% TDS Shield
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            {
              backgroundColor: report.isThresholdCrossedViaIncidentalCharges
                ? '#EF444420'
                : report.isSection194iaApplicable
                ? '#F59E0B20'
                : '#10B98120',
            },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              {
                color: report.isThresholdCrossedViaIncidentalCharges
                  ? '#EF4444'
                  : report.isSection194iaApplicable
                  ? '#F59E0B'
                  : '#10B981',
              },
            ]}
          >
            {report.isThresholdCrossedViaIncidentalCharges
              ? 'EVASION SHIELD'
              : report.isSection194iaApplicable
              ? '1% TDS ACTIVE'
              : 'EXEMPT'}
          </Text>
        </View>
      </View>

      <View style={styles.gridRow}>
        <View style={[styles.inputHalf, { marginRight: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Base Flat Cost (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={baseCost}
            onChangeText={setBaseCost}
            keyboardType="numeric"
            placeholder="4800000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={[styles.inputHalf, { marginLeft: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Car Parking (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={carParking}
            onChangeText={setCarParking}
            keyboardType="numeric"
            placeholder="400000"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.gridRow}>
        <View style={[styles.inputHalf, { marginRight: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Club Fee (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={clubMembership}
            onChangeText={setClubMembership}
            keyboardType="numeric"
            placeholder="150000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={[styles.inputHalf, { marginLeft: 8 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Infra Fee (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={infraFee}
            onChangeText={setInfraFee}
            keyboardType="numeric"
            placeholder="100000"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={[styles.resultBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Aggregated Consideration:</Text>
          <Text style={[styles.statValue, { color: colors.text, fontWeight: 'bold' }]}>
            ₹{report.totalAggregatedConsideration.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>TDS Rate:</Text>
          <Text style={[styles.statValue, { color: report.isSection194iaApplicable ? '#EF4444' : '#10B981' }]}>
            {report.tdsRate}%
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>TDS Withholding Amount:</Text>
          <Text style={[styles.statValue, { color: '#EF4444', fontWeight: 'bold' }]}>
            ₹{report.totalTdsDeductibleAmount.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Net to Builder/Seller:</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.netPayableToBuilderOrSeller.toLocaleString()}
          </Text>
        </View>
        <Text style={[styles.advisoryText, { color: colors.secondary }]}>
          {report.complianceWarning}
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
    backgroundColor: '#F59E0B15',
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

