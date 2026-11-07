import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateSgbExtendedPrematureRedemption } from '@/lib/sgbExtendedPrematureWindows';

export const SgbExtendedPrematureCard: React.FC = () => {
  const { colors } = useTheme();
  const [units, setUnits] = useState('50');
  const [yearsHeld, setYearsHeld] = useState('6.0');
  const [issuePrice, setIssuePrice] = useState('3114');
  const [ibjaGold, setIbjaGold] = useState('7600');
  const [withinNotice, setWithinNotice] = useState(true);

  const report = evaluateSgbExtendedPrematureRedemption({
    trancheIssueDate: '2018-05-15',
    unitsInGrams: parseFloat(units) || 50,
    issuePricePerGram: parseFloat(issuePrice) || 3114,
    ibja3DayAverageGoldPrice: parseFloat(ibjaGold) || 7600,
    yearsHeldAtRequest: parseFloat(yearsHeld) || 6.0,
    isRequestWithinCouponNoticeWindow: withinNotice,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="calendar" size={20} color="#EAB308" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>SGB 6th & 7th-Yr Coupon Exit</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Semi-Annual RBI Buyback Windows & 0% LTCG Tax
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.isEligibleForRbiWindow ? '#10B98120' : '#EF444420' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.isEligibleForRbiWindow ? '#10B981' : '#EF4444' },
            ]}
          >
            {report.isEligibleForRbiWindow ? `COUPON #${report.couponNumber}` : 'WINDOW CLOSED'}
          </Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>Units (Grams):</Text>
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
          <Text style={[styles.label, { color: colors.secondary }]}>Years Held:</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={yearsHeld}
            onChangeText={setYearsHeld}
            keyboardType="numeric"
            placeholder="6.0"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>IBJA Price (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={ibjaGold}
            onChangeText={setIbjaGold}
            keyboardType="numeric"
            placeholder="7600"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <TouchableOpacity
        style={[styles.toggleRow, { backgroundColor: colors.background }]}
        onPress={() => setWithinNotice(!withinNotice)}
      >
        <Ionicons
          name={withinNotice ? 'checkbox' : 'square-outline'}
          size={16}
          color={withinNotice ? '#10B981' : colors.secondary}
        />
        <Text style={[styles.toggleText, { color: colors.text }]}>Submitted Request 10–30 Days Before Coupon Date</Text>
      </TouchableOpacity>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Gold Principal</Text>
          <Text style={[styles.statValue, { color: '#EAB308' }]}>
            ₹{report.grossGoldRedemptionProceeds.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Accrued Coupon</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            +₹{report.semiAnnualCouponInterestPaid.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Total Cash Payout</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.totalCashSettlement.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Capital Gains Tax</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹0 (Sec 47(viic) 100% Exempt)
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#EAB30815', borderColor: '#EAB30840' }]}>
        <Ionicons name="information-circle" size={16} color="#EAB308" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.regulatoryNotice}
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
    backgroundColor: '#EAB30820',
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

