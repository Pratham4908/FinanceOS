import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSection194daInsuranceTds } from '@/lib/section194daLifeInsuranceTds';

export const Section194daLifeInsuranceCard: React.FC = () => {
  const { colors } = useTheme();
  const [payout, setPayout] = useState('1000000');
  const [premiums, setPremiums] = useState('600000');
  const [is10_10D, setIs10_10D] = useState(false);
  const [hasPan, setHasPan] = useState(true);

  const report = calculateSection194daInsuranceTds({
    maturityPayoutAmount: parseFloat(payout) || 1000000,
    totalPremiumsPaid: parseFloat(premiums) || 600000,
    isExemptUnderSection10_10D: is10_10D,
    hasValidPan: hasPan,
    hasSubmittedForm15G15H: false,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="umbrella" size={20} color="#10B981" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 194DA Insurance Maturity TDS</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            5% TDS Exclusively on Net Income Component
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
            {report.isTdsApplicable ? `${report.tdsRate}% TDS` : '0% TDS'}
          </Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Maturity Payout (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={payout}
            onChangeText={setPayout}
            keyboardType="numeric"
            placeholder="1000000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Premiums Paid (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={premiums}
            onChangeText={setPremiums}
            keyboardType="numeric"
            placeholder="600000"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.togglesRow}>
        <TouchableOpacity
          style={[styles.toggleBtn, { backgroundColor: colors.background }]}
          onPress={() => setIs10_10D(!is10_10D)}
        >
          <Ionicons
            name={is10_10D ? 'checkbox' : 'square-outline'}
            size={16}
            color={is10_10D ? '#10B981' : colors.secondary}
          />
          <Text style={[styles.toggleText, { color: colors.text }]}>Sec 10(10D) Exempt</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.toggleBtn, { backgroundColor: colors.background }]}
          onPress={() => setHasPan(!hasPan)}
        >
          <Ionicons
            name={hasPan ? 'checkbox' : 'square-outline'}
            size={16}
            color={hasPan ? '#10B981' : colors.secondary}
          />
          <Text style={[styles.toggleText, { color: colors.text }]}>Valid PAN Provided</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Taxable Net Income</Text>
          <Text style={[styles.statValue, { color: '#3B82F6' }]}>
            ₹{report.netIncomeComponent.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>5% TDS Amount</Text>
          <Text style={[styles.statValue, { color: report.tdsAmount > 0 ? '#EF4444' : '#10B981' }]}>
            ₹{report.tdsAmount.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#10B98115', borderColor: '#10B98140' }]}>
        <Ionicons name="information-circle" size={16} color="#10B981" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.regulatoryReason}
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
    backgroundColor: '#10B98120',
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
  flexHalf: {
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
  togglesRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  toggleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 7,
    borderRadius: 8,
    gap: 6,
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
