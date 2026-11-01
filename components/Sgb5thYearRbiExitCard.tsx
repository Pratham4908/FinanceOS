import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateSgb5thYearRbiExit } from '@/lib/sgb5thYearRbiExit';

export const Sgb5thYearRbiExitCard: React.FC = () => {
  const { colors } = useTheme();
  const [unitsGrams, setUnitsGrams] = useState('50');
  const [issuePrice, setIssuePrice] = useState('3833');
  const [ibjaPrice, setIbjaPrice] = useState('7750');
  const [submittedPrior, setSubmittedPrior] = useState(true);

  const report = evaluateSgb5thYearRbiExit({
    issueDate: '2019-10-15',
    requestDate: '2024-10-15',
    unitsInGrams: parseFloat(unitsGrams) || 50,
    issuePricePerGram: parseFloat(issuePrice) || 3833,
    ibja3DayAveragePrice: parseFloat(ibjaPrice) || 7750,
    isSubmittedToBankPriorWindow: submittedPrior,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="sparkles" size={20} color="#EAB308" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>SGB 5th-Yr RBI Premature Exit</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Section 47(viic) 100% Tax-Exempt Buyback Window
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
            {report.isEligibleForRbiWindow ? '0% CAPITAL GAINS' : 'WINDOW CLOSED'}
          </Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>Units (Grams):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={unitsGrams}
            onChangeText={setUnitsGrams}
            keyboardType="numeric"
            placeholder="50"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>Issue Price (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={issuePrice}
            onChangeText={setIssuePrice}
            keyboardType="numeric"
            placeholder="3833"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>IBJA 3-Day (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={ibjaPrice}
            onChangeText={setIbjaPrice}
            keyboardType="numeric"
            placeholder="7750"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <TouchableOpacity
        style={[styles.toggleRow, { backgroundColor: colors.background }]}
        onPress={() => setSubmittedPrior(!submittedPrior)}
      >
        <Ionicons
          name={submittedPrior ? 'checkbox' : 'square-outline'}
          size={16}
          color={submittedPrior ? '#10B981' : colors.secondary}
        />
        <Text style={[styles.toggleText, { color: colors.text }]}>Submitted Notice 10–30 Days Before Coupon Date</Text>
      </TouchableOpacity>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Redemption Payout</Text>
          <Text style={[styles.statValue, { color: '#EAB308' }]}>
            ₹{report.grossRedemptionProceeds.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Capital Gains Tax</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.capitalGainsTaxPayable.toLocaleString('en-IN')} (0%)
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#EAB30815', borderColor: '#EAB30840' }]}>
        <Ionicons name="shield-checkmark" size={16} color="#EAB308" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.statusMessage}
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
