import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSection194iaMilestones } from '@/lib/section194iaMilestoneTds';

export const Section194iaMilestoneCard: React.FC = () => {
  const { colors } = useTheme();
  const [totalPrice, setTotalPrice] = useState('7500000');
  const [hasPan, setHasPan] = useState(true);

  const total = parseFloat(totalPrice) || 7500000;
  const milestones = [
    { milestoneName: 'Booking Token (10%)', installmentAmount: Math.round(total * 0.1), paymentDueDate: '2024-02-15', isAdvanceOrBooking: true },
    { milestoneName: 'Plinth Foundation (20%)', installmentAmount: Math.round(total * 0.2), paymentDueDate: '2024-05-10', isAdvanceOrBooking: false },
    { milestoneName: 'Superstructure Slab (30%)', installmentAmount: Math.round(total * 0.3), paymentDueDate: '2024-09-01', isAdvanceOrBooking: false },
    { milestoneName: 'Possession Final (40%)', installmentAmount: Math.round(total * 0.4), paymentDueDate: '2024-12-20', isAdvanceOrBooking: false },
  ];

  const report = calculateSection194iaMilestones({
    totalAgreedConsideration: total,
    milestones,
    sellerHasPan: hasPan,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="home" size={20} color="#3B82F6" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 194-IA Milestone TDS Engine</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            1% TDS on Every Installment & Form 26QB Deadlines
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
            {report.isSection194iaApplicable ? `${report.tdsRate}% TDS` : '0% TDS (<50L)'}
          </Text>
        </View>
      </View>

      <View style={styles.inputWrap}>
        <Text style={[styles.label, { color: colors.secondary }]}>Total Property Deal Value (₹):</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={totalPrice}
          onChangeText={setTotalPrice}
          keyboardType="numeric"
          placeholder="7500000"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <TouchableOpacity
        style={[styles.toggleRow, { backgroundColor: colors.background }]}
        onPress={() => setHasPan(!hasPan)}
      >
        <Ionicons
          name={hasPan ? 'checkbox' : 'square-outline'}
          size={16}
          color={hasPan ? '#3B82F6' : colors.secondary}
        />
        <Text style={[styles.toggleText, { color: colors.text }]}>Builder / Seller PAN Verified (Averts 20% Sec 206AA TDS)</Text>
      </TouchableOpacity>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Total TDS Withheld</Text>
          <Text style={[styles.statValue, { color: '#EF4444' }]}>
            ₹{report.totalTdsAcrossMilestones.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Net Disbursed to Builder</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.totalNetToBuilder.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#3B82F615', borderColor: '#3B82F640' }]}>
        <Ionicons name="information-circle" size={16} color="#3B82F6" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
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
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 8,
    gap: 8,
    marginBottom: 10,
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
