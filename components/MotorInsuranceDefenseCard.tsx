import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateMotorInsuranceDefense, VehicleCategory } from '@/lib/motorInsuranceDefense';

export const MotorInsuranceDefenseCard: React.FC = () => {
  const { colors } = useTheme();
  const [vehicleCat, setVehicleCat] = useState<VehicleCategory>('PRIVATE_CAR_1000_TO_1500CC');
  const [hasCpa, setHasCpa] = useState(true);

  const report = calculateMotorInsuranceDefense({
    vehicleCategory: vehicleCat,
    isFirstOffense: true,
    hasCpaCoverSelected: hasCpa,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="car" size={20} color="#3B82F6" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Motor Third-Party Mandate Shield</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>Sec 196 ₹2,000-₹4,000 Fine Defense &amp; Unlimited MACT Cover</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#3B82F620' }]}>
          <Text style={[styles.badgeText, { color: '#3B82F6' }]}>Unlimited Cover</Text>
        </View>
      </View>

      <View style={styles.catGrid}>
        {[
          { type: 'PRIVATE_CAR_UNDER_1000CC' as const, label: 'Car <1000cc' },
          { type: 'PRIVATE_CAR_1000_TO_1500CC' as const, label: 'Car 1.0-1.5L' },
          { type: 'PRIVATE_CAR_ABOVE_1500CC' as const, label: 'Car >1.5L' },
          { type: 'TWO_WHEELER' as const, label: '2-Wheeler' },
        ].map((v) => (
          <TouchableOpacity
            key={v.type}
            style={[
              styles.catBtn,
              { borderColor: vehicleCat === v.type ? '#3B82F6' : colors.border },
              vehicleCat === v.type && { backgroundColor: '#3B82F620' },
            ]}
            onPress={() => setVehicleCat(v.type)}
          >
            <Text style={[styles.catText, { color: vehicleCat === v.type ? '#3B82F6' : colors.secondary }]}>
              {v.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>IRDAI TP Tariff</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.irdaiAnnualTpPremiumInr.toLocaleString('en-IN')} / yr
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Total with 18% GST</Text>
          <Text style={[styles.statValue, { color: '#3B82F6' }]}>
            ₹{report.totalComplianceCostInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Police Fine Avoided</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.section196FineAvoidedInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>CPA Driver Cover</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹15 Lakhs
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#3B82F615', borderColor: '#3B82F640' }]}>
        <Ionicons name="shield-checkmark" size={16} color="#3B82F6" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.complianceSummary}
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
    gap: 10,
    marginBottom: 10,
  },
  statBox: {
    flex: 1,
    padding: 10,
    borderRadius: 8,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '600',
  },
  statValue: {
    fontSize: 14,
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
