import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSection194rPerquisiteTds, BenefitType } from '@/lib/section194rPerquisiteTds';

export const Section194rPerquisiteCard: React.FC = () => {
  const { colors } = useTheme();
  const [val, setVal] = useState('75000');
  const [benefitType, setBenefitType] = useState<BenefitType>('DEALER_INCENTIVE_TRIP_OR_EVENT');
  const [hasPan, setHasPan] = useState(true);

  const report = calculateSection194rPerquisiteTds({
    recipientName: 'Authorized Channel Partner',
    isIndividualOrHufBusinessPayerExceedingTurnoverLimit: true,
    aggregateValueInFy: parseFloat(val) || 75000,
    benefitType,
    recipientHasPan: hasPan,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="pricetag" size={20} color="#6366F1" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 194R Business Benefits TDS</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            10% Perquisites Radar & Circular 12/2022 Shield
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.isTdsApplicable ? '#EF444420' : '#10B98120' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.isTdsApplicable ? '#EF4444' : '#10B981' },
            ]}
          >
            {report.isTdsApplicable ? `${report.tdsRate}% TDS` : 'EXEMPT / NIL'}
          </Text>
        </View>
      </View>

      <View style={styles.inputWrap}>
        <Text style={[styles.label, { color: colors.secondary }]}>Perquisite / Benefit Value (₹):</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={val}
          onChangeText={setVal}
          keyboardType="numeric"
          placeholder="75000"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <View style={styles.scenarioGrid}>
        {(
          [
            ['DEALER_INCENTIVE_TRIP_OR_EVENT', 'Trip / Event'],
            ['FREE_ELECTRONIC_OR_VEHICLE_GIFT', 'Gift In-Kind'],
            ['SALES_DISCOUNT_OR_CASH_REBATE', 'Trade Discount (Exempt)'],
          ] as [BenefitType, string][]
        ).map(([b, label]) => (
          <TouchableOpacity
            key={b}
            style={[
              styles.scenarioBtn,
              { backgroundColor: benefitType === b ? '#6366F120' : colors.background, borderColor: benefitType === b ? '#6366F1' : colors.border },
            ]}
            onPress={() => setBenefitType(b)}
          >
            <Text style={[styles.scenarioBtnText, { color: benefitType === b ? '#6366F1' : colors.text }]}>
              {label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity
        style={[styles.toggleRow, { backgroundColor: colors.background }]}
        onPress={() => setHasPan(!hasPan)}
      >
        <Ionicons
          name={hasPan ? 'checkbox' : 'square-outline'}
          size={16}
          color={hasPan ? '#6366F1' : colors.secondary}
        />
        <Text style={[styles.toggleText, { color: colors.text }]}>Recipient Has Valid PAN (Averts 20% Sec 206AA TDS)</Text>
      </TouchableOpacity>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>TDS Amount</Text>
          <Text style={[styles.statValue, { color: report.tdsAmountToDeductOrPay > 0 ? '#EF4444' : '#10B981' }]}>
            ₹{report.tdsAmountToDeductOrPay.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Exemption Threshold</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.statutoryThreshold.toLocaleString('en-IN')} / FY
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#6366F115', borderColor: '#6366F140' }]}>
        <Ionicons name="information-circle" size={16} color="#6366F1" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.complianceInstructions}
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
    backgroundColor: '#6366F120',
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
