import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSection194nCashTds } from '@/lib/section194nCashTds';

export const Section194nCashCard: React.FC = () => {
  const { colors } = useTheme();
  const [cashWithdrawn, setCashWithdrawn] = useState('12000000'); // ₹1.2 Cr
  const [isFiler, setIsFiler] = useState(true);

  const report = calculateSection194nCashTds({
    annualAggregateCashWithdrawnInr: parseFloat(cashWithdrawn) || 12000000,
    hasFiledItrPast3Years: isFiler,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="wallet" size={20} color="#DC2626" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Section 194N Cash Withdrawal TDS</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>₹1 Cr / ₹20 Lakh Banking Withholding Sentinel</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: report.isTdsApplicable ? '#EF444420' : '#10B98120' }]}>
          <Text style={[styles.badgeText, { color: report.isTdsApplicable ? '#EF4444' : '#10B981' }]}>
            {report.isTdsApplicable ? `₹${report.totalTdsDeductedInr.toLocaleString('en-IN')} TDS` : '0% TDS'}
          </Text>
        </View>
      </View>

      <View style={styles.inputWrap}>
        <Text style={[styles.label, { color: colors.secondary }]}>Annual Cash Withdrawn from Bank (₹):</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={cashWithdrawn}
          onChangeText={setCashWithdrawn}
          keyboardType="numeric"
          placeholder="12000000"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <View style={styles.catRow}>
        <TouchableOpacity
          style={[
            styles.catBtn,
            { borderColor: isFiler ? '#10B981' : colors.border },
            isFiler && { backgroundColor: '#10B98120' },
          ]}
          onPress={() => setIsFiler(true)}
        >
          <Text style={[styles.catText, { color: isFiler ? '#10B981' : colors.secondary }]}>
            Regular ITR Filer (₹1 Cr Limit)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.catBtn,
            { borderColor: !isFiler ? '#DC2626' : colors.border },
            !isFiler && { backgroundColor: '#DC262620' },
          ]}
          onPress={() => setIsFiler(false)}
        >
          <Text style={[styles.catText, { color: !isFiler ? '#DC2626' : colors.secondary }]}>
            Non-Filer (₹20 Lakh Limit)
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Bank TDS Deducted</Text>
          <Text style={[styles.statValue, { color: report.totalTdsDeductedInr > 0 ? '#EF4444' : '#10B981' }]}>
            ₹{report.totalTdsDeductedInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Net Cash Received</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.netCashReceivedInHandInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#DC262615', borderColor: '#DC262640' }]}>
        <Ionicons name="alert-circle" size={16} color="#DC2626" />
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
    backgroundColor: '#DC262620',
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
