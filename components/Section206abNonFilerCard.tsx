import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateSection206abNonFilerTds } from '@/lib/section206abNonFilerTds';

export const Section206abNonFilerCard: React.FC = () => {
  const { colors } = useTheme();
  const [payment, setPayment] = useState('500000');
  const [normalRate, setNormalRate] = useState('10');
  const [priorTds, setPriorTds] = useState('80000');
  const [filedItr, setFiledItr] = useState(false);

  const report = evaluateSection206abNonFilerTds({
    hasFiledItrForPrecedingYear: filedItr,
    aggregateTdsTcsPrecedingYear: parseFloat(priorTds) || 80000,
    normalTdsOrTcsRate: parseFloat(normalRate) || 10,
    paymentAmount: parseFloat(payment) || 500000,
    sectionCode: '194J',
    isSalaryOrProvidentFundOrLottery: false,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="warning" size={20} color="#DC2626" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 206AB Non-Filer TDS Sentinel</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Higher Punitive TDS Rate (Higher of 2x or 5%)
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.isSpecifiedPersonNonFiler ? '#EF444420' : '#10B98120' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.isSpecifiedPersonNonFiler ? '#EF4444' : '#10B981' },
            ]}
          >
            {report.isSpecifiedPersonNonFiler ? `${report.finalEffectiveRate}% PUNITIVE` : `${report.finalEffectiveRate}% NORMAL`}
          </Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>Payment (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={payment}
            onChangeText={setPayment}
            keyboardType="numeric"
            placeholder="500000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>Normal Rate (%):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={normalRate}
            onChangeText={setNormalRate}
            keyboardType="numeric"
            placeholder="10"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>Prior TDS (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={priorTds}
            onChangeText={setPriorTds}
            keyboardType="numeric"
            placeholder="80000"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <TouchableOpacity
        style={[styles.toggleRow, { backgroundColor: colors.background }]}
        onPress={() => setFiledItr(!filedItr)}
      >
        <Ionicons
          name={filedItr ? 'checkbox' : 'square-outline'}
          size={16}
          color={filedItr ? '#10B981' : colors.secondary}
        />
        <Text style={[styles.toggleText, { color: colors.text }]}>Payee Filed ITR for Preceding Year (Compliance Verified)</Text>
      </TouchableOpacity>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>TDS To Deduct</Text>
          <Text style={[styles.statValue, { color: report.isSpecifiedPersonNonFiler ? '#EF4444' : '#10B981' }]}>
            ₹{report.punitiveTdsAmount.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Incremental Penalty</Text>
          <Text style={[styles.statValue, { color: report.incrementalTaxPenalty > 0 ? '#DC2626' : '#10B981' }]}>
            +₹{report.incrementalTaxPenalty.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: report.isSpecifiedPersonNonFiler ? '#EF444415' : '#10B98115', borderColor: report.isSpecifiedPersonNonFiler ? '#EF444440' : '#10B98140' }]}>
        <Ionicons name={report.isSpecifiedPersonNonFiler ? 'alert-circle' : 'shield-checkmark'} size={16} color={report.isSpecifiedPersonNonFiler ? '#EF4444' : '#10B981'} />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.complianceVerdict}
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
    backgroundColor: '#DC262620',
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
