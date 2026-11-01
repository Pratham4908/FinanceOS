import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateForeignTravelTcs, ForeignRemittanceType } from '@/lib/foreignTravelTcs';

export const ForeignTravelTcsCard: React.FC = () => {
  const { colors } = useTheme();
  const [amount, setAmount] = useState('1000000');
  const [purpose, setPurpose] = useState<ForeignRemittanceType>('OVERSEAS_TOUR_PACKAGE');

  const report = calculateForeignTravelTcs({
    remittanceAmountInr: parseFloat(amount) || 1000000,
    remittancePurpose: purpose,
    priorRemittancesInCurrentFyInr: 0,
    hasPanFurnished: true,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="airplane" size={20} color="#06B6D4" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Foreign Travel TCS Sec 206C(1G)</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>5% vs 20% Threshold Radar &amp; AIS Tax Credit Offset</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: report.totalTcsPayableInr > 0 ? '#F59E0B20' : '#10B98120' }]}>
          <Text style={[styles.badgeText, { color: report.totalTcsPayableInr > 0 ? '#F59E0B' : '#10B981' }]}>
            {report.totalTcsPayableInr > 0 ? `₹${report.totalTcsPayableInr.toLocaleString('en-IN')} TCS` : 'Zero TCS'}
          </Text>
        </View>
      </View>

      <View style={styles.inputWrap}>
        <Text style={[styles.label, { color: colors.secondary }]}>Foreign Travel Remittance (₹):</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={amount}
          onChangeText={setAmount}
          keyboardType="numeric"
          placeholder="1000000"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <View style={styles.catRow}>
        <TouchableOpacity
          style={[
            styles.catBtn,
            { borderColor: purpose === 'OVERSEAS_TOUR_PACKAGE' ? '#06B6D4' : colors.border },
            purpose === 'OVERSEAS_TOUR_PACKAGE' && { backgroundColor: '#06B6D420' },
          ]}
          onPress={() => setPurpose('OVERSEAS_TOUR_PACKAGE')}
        >
          <Text style={[styles.catText, { color: purpose === 'OVERSEAS_TOUR_PACKAGE' ? '#06B6D4' : colors.secondary }]}>
            Tour Package (5%/20%)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.catBtn,
            { borderColor: purpose === 'EDUCATION_SELF_OR_MEDICAL' ? '#06B6D4' : colors.border },
            purpose === 'EDUCATION_SELF_OR_MEDICAL' && { backgroundColor: '#06B6D420' },
          ]}
          onPress={() => setPurpose('EDUCATION_SELF_OR_MEDICAL')}
        >
          <Text style={[styles.catText, { color: purpose === 'EDUCATION_SELF_OR_MEDICAL' ? '#06B6D4' : colors.secondary }]}>
            Education/Medical (0%/5%)
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Total TCS Collected</Text>
          <Text style={[styles.statValue, { color: '#F59E0B' }]}>
            ₹{report.totalTcsPayableInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Total Cash Outflow</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.totalCashOutflowInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#06B6D415', borderColor: '#06B6D440' }]}>
        <Ionicons name="card" size={16} color="#06B6D4" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.adjustmentAdvisory} Reflected in Form 26AS/AIS.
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
    backgroundColor: '#06B6D420',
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
    marginBottom: 10,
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
  catRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  catBtn: {
    flex: 1,
    paddingVertical: 6,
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
