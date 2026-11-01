import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateStampDuty80C } from '@/lib/stampDutySection80c';

export const StampDutySection80cCard: React.FC = () => {
  const { colors } = useTheme();
  const [stampDuty, setStampDuty] = useState('220000');
  const [regCharges, setRegCharges] = useState('30000');
  const [existing80c, setExisting80c] = useState('50000');
  const [isPossessionHanded, setIsPossessionHanded] = useState(true);

  const report = calculateStampDuty80C({
    stampDutyPaidInr: parseFloat(stampDuty) || 220000,
    registrationChargesPaidInr: parseFloat(regCharges) || 30000,
    isResidentialProperty: true,
    isUnderConstructionWithoutPossession: !isPossessionHanded,
    existingSection80cUtilizedInr: parseFloat(existing80c) || 50000,
    taxSlabRatePct: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="document-text" size={20} color="#3B82F6" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Stamp Duty & Reg. 80C Claim</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>Section 80C(2)(xviii) • Up to ₹1.5L Headroom</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: report.isEligibleUnder80c ? '#10B98120' : '#DC262620' }]}>
          <Text style={[styles.badgeText, { color: report.isEligibleUnder80c ? '#10B981' : '#EF4444' }]}>
            {report.isEligibleUnder80c ? '80C ELIGIBLE' : 'DISQUALIFIED'}
          </Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>Stamp Duty (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={stampDuty}
            onChangeText={setStampDuty}
            keyboardType="numeric"
            placeholder="220000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>Reg Fee (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={regCharges}
            onChangeText={setRegCharges}
            keyboardType="numeric"
            placeholder="30000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>Used 80C (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={existing80c}
            onChangeText={setExisting80c}
            keyboardType="numeric"
            placeholder="50000"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <TouchableOpacity
        style={[styles.toggleBtn, { borderColor: colors.border }]}
        onPress={() => setIsPossessionHanded(!isPossessionHanded)}
      >
        <Ionicons name={isPossessionHanded ? 'checkbox' : 'square-outline'} size={18} color="#3B82F6" />
        <Text style={[styles.toggleText, { color: colors.text }]}>
          Possession & Title Received in this Financial Year?
        </Text>
      </TouchableOpacity>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>80C Claim Allowed</Text>
          <Text style={[styles.statValue, { color: '#3B82F6' }]}>
            ₹{report.eligible80cDeductionInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Tax Saved (30%)</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.taxSavedInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#3B82F615', borderColor: '#3B82F640' }]}>
        <Ionicons name="information-circle-outline" size={16} color="#3B82F6" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.lockInWarning}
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
  inputRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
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
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
  },
  toggleText: {
    fontSize: 11,
    fontWeight: '500',
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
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

