import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSection194jTds, ServiceCategory194J } from '@/lib/section194jTds';

export const Section194jCard: React.FC = () => {
  const { colors } = useTheme();
  const [invoiceAmount, setInvoiceAmount] = useState('60000');
  const [category, setCategory] = useState<ServiceCategory194J>('TECHNICAL_SERVICES_FTS');

  const report = calculateSection194jTds({
    invoiceAmountInr: parseFloat(invoiceAmount) || 60000,
    serviceCategory: category,
    hasPanFurnished: true,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="briefcase" size={20} color="#3B82F6" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Section 194J Professional TDS</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>2% Technical (FTS) vs 10% Professional Fees</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#3B82F620' }]}>
          <Text style={[styles.badgeText, { color: '#3B82F6' }]}>{report.statutoryTdsRatePct}% TDS</Text>
        </View>
      </View>

      <View style={styles.inputWrap}>
        <Text style={[styles.label, { color: colors.secondary }]}>Invoice Amount (₹):</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={invoiceAmount}
          onChangeText={setInvoiceAmount}
          keyboardType="numeric"
          placeholder="60000"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <View style={styles.catRow}>
        {(['TECHNICAL_SERVICES_FTS', 'PROFESSIONAL_SERVICES', 'DIRECTOR_REMUNERATION'] as const).map((cat) => (
          <TouchableOpacity
            key={cat}
            style={[
              styles.catBtn,
              { borderColor: category === cat ? '#3B82F6' : colors.border },
              category === cat && { backgroundColor: '#3B82F620' },
            ]}
            onPress={() => setCategory(cat)}
          >
            <Text style={[styles.catText, { color: category === cat ? '#3B82F6' : colors.secondary }]}>
              {cat === 'TECHNICAL_SERVICES_FTS' ? 'Tech (2%)' : cat === 'PROFESSIONAL_SERVICES' ? 'Prof (10%)' : 'Director'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>TDS Withheld</Text>
          <Text style={[styles.statValue, { color: '#EF4444' }]}>
            ₹{report.tdsDeductibleInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Net Payee Payout</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.netPayoutToPayeeInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#3B82F615', borderColor: '#3B82F640' }]}>
        <Ionicons name="information-circle-outline" size={16} color="#3B82F6" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.statutoryNotes} Threshold status: {report.thresholdApplied}.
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
