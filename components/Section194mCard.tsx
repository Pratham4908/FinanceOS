import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSection194mTds, PaymentCategory194M } from '@/lib/section194mTds';

export const Section194mCard: React.FC = () => {
  const { colors } = useTheme();
  const [paymentAmt, setPaymentAmt] = useState('6000000');
  const [category, setCategory] = useState<PaymentCategory194M>('CONTRACT_WORK');

  const report = calculateSection194mTds({
    annualAggregatePaymentInr: parseFloat(paymentAmt) || 6000000,
    paymentCategory: category,
    hasPayeePanFurnished: true,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="receipt" size={20} color="#F97316" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Section 194M High-Value TDS</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>₹50 Lakh Threshold &amp; 2% Withholding via Form 26QD</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: report.isTdsMandatory ? '#EF444420' : '#10B98120' }]}>
          <Text style={[styles.badgeText, { color: report.isTdsMandatory ? '#EF4444' : '#10B981' }]}>
            {report.isTdsMandatory ? `${report.statutoryTdsRatePct}% TDS` : 'Exempt'}
          </Text>
        </View>
      </View>

      <View style={styles.inputWrap}>
        <Text style={[styles.label, { color: colors.secondary }]}>Annual Payment to Contractor/Vendor (₹):</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={paymentAmt}
          onChangeText={setPaymentAmt}
          keyboardType="numeric"
          placeholder="6000000"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <View style={styles.catRow}>
        {(['CONTRACT_WORK', 'COMMISSION_OR_BROKERAGE', 'PROFESSIONAL_FEES'] as const).map((c) => (
          <TouchableOpacity
            key={c}
            style={[
              styles.catBtn,
              { borderColor: category === c ? '#F97316' : colors.border },
              category === c && { backgroundColor: '#F9731620' },
            ]}
            onPress={() => setCategory(c)}
          >
            <Text style={[styles.catText, { color: category === c ? '#F97316' : colors.secondary }]}>
              {c === 'CONTRACT_WORK' ? 'Contractor' : c === 'COMMISSION_OR_BROKERAGE' ? 'Brokerage' : 'Professional'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>TDS Withheld (2%)</Text>
          <Text style={[styles.statValue, { color: '#EF4444' }]}>
            ₹{report.totalTdsDeductibleInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Net Payee Remittance</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.netPayableToPayeeInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#F9731615', borderColor: '#F9731640' }]}>
        <Ionicons name="alert-circle" size={16} color="#F97316" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.statutoryAdvisory} Challan: {report.challanFormRequired}.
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
    backgroundColor: '#F9731620',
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
