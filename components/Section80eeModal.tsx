import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, TextInput, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSection80eeDeduction } from '@/lib/section80eeHomeLoan';

interface Section80eeModalProps {
  visible: boolean;
  onClose: () => void;
}

export const Section80eeModal: React.FC<Section80eeModalProps> = ({ visible, onClose }) => {
  const { colors } = useTheme();
  const [interestPaid, setInterestPaid] = useState('240000');
  const [loanAmount, setLoanAmount] = useState('2800000');
  const [propertyValue, setPropertyValue] = useState('4200000');
  const [ownsOtherProperty, setOwnsOtherProperty] = useState(false);

  const report = calculateSection80eeDeduction({
    actualAnnualInterestPaidInr: parseFloat(interestPaid) || 240000,
    loanSanctionAmountInr: parseFloat(loanAmount) || 2800000,
    propertyValueInr: parseFloat(propertyValue) || 4200000,
    ownsAnyOtherResidentialHouse: ownsOtherProperty,
    taxSlabRatePct: 30,
  });

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={[styles.sheet, { backgroundColor: colors.card }]}>
          <View style={styles.header}>
            <View style={styles.titleWrap}>
              <Text style={[styles.title, { color: colors.text }]}>Section 80EE Home Loan Shield</Text>
              <Text style={[styles.subtitle, { color: colors.secondary }]}>Extra ₹50,000 Over & Above Sec 24(b)</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.inputWrap}>
              <Text style={[styles.label, { color: colors.secondary }]}>Annual Interest Paid (₹):</Text>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                value={interestPaid}
                onChangeText={setInterestPaid}
                keyboardType="numeric"
                placeholder="240000"
                placeholderTextColor={colors.secondary}
              />
            </View>

            <View style={styles.inputRow}>
              <View style={styles.flexHalf}>
                <Text style={[styles.label, { color: colors.secondary }]}>Loan Sanction (₹ &lt;= 35L)</Text>
                <TextInput
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                  value={loanAmount}
                  onChangeText={setLoanAmount}
                  keyboardType="numeric"
                  placeholder="2800000"
                  placeholderTextColor={colors.secondary}
                />
              </View>
              <View style={styles.flexHalf}>
                <Text style={[styles.label, { color: colors.secondary }]}>Property Value (₹ &lt;= 50L)</Text>
                <TextInput
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                  value={propertyValue}
                  onChangeText={setPropertyValue}
                  keyboardType="numeric"
                  placeholder="4200000"
                  placeholderTextColor={colors.secondary}
                />
              </View>
            </View>

            <TouchableOpacity
              style={[styles.toggleBtn, { borderColor: colors.border }]}
              onPress={() => setOwnsOtherProperty(!ownsOtherProperty)}
            >
              <Ionicons name={ownsOtherProperty ? 'checkbox' : 'square-outline'} size={18} color="#6366F1" />
              <Text style={[styles.toggleText, { color: colors.text }]}>
                Own any other house property on sanction date?
              </Text>
            </TouchableOpacity>

            <View style={styles.summaryCard}>
              <View style={styles.breakdownRow}>
                <Text style={[styles.breakdownLabel, { color: colors.secondary }]}>Section 24(b) Base Deduction:</Text>
                <Text style={[styles.breakdownVal, { color: colors.text }]}>
                  ₹{report.section24bInterestDeductionInr.toLocaleString('en-IN')}
                </Text>
              </View>
              <View style={styles.breakdownRow}>
                <Text style={[styles.breakdownLabel, { color: '#6366F1' }]}>Section 80EE Extra Shield:</Text>
                <Text style={[styles.breakdownVal, { color: '#6366F1', fontWeight: '800' }]}>
                  +₹{report.eligible80eeDeductionInr.toLocaleString('en-IN')}
                </Text>
              </View>
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <View style={styles.breakdownRow}>
                <Text style={[styles.totalLabel, { color: colors.text }]}>Total Interest Shield:</Text>
                <Text style={[styles.totalVal, { color: '#10B981' }]}>
                  ₹{report.totalHomeLoanInterestShieldInr.toLocaleString('en-IN')}
                </Text>
              </View>
              <View style={styles.breakdownRow}>
                <Text style={[styles.taxSavedLabel, { color: colors.secondary }]}>Total Tax Saved (30% slab):</Text>
                <Text style={[styles.taxSavedVal, { color: '#6366F1' }]}>
                  ₹{report.annualTaxSavedInr.toLocaleString('en-IN')}
                </Text>
              </View>
            </View>

            <View style={[styles.infoBanner, { backgroundColor: '#6366F115', borderColor: '#6366F140' }]}>
              <Ionicons name="information-circle-outline" size={16} color="#6366F1" />
              <Text style={[styles.infoText, { color: colors.text }]}>
                {report.statutoryGuidance}
              </Text>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '82%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  titleWrap: {
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  inputWrap: {
    marginBottom: 10,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  flexHalf: {
    flex: 1,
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
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginBottom: 14,
  },
  toggleText: {
    fontSize: 11,
    fontWeight: '500',
  },
  summaryCard: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#6366F130',
    backgroundColor: '#6366F108',
    marginBottom: 14,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  breakdownLabel: {
    fontSize: 12,
  },
  breakdownVal: {
    fontSize: 12,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    marginVertical: 8,
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: '700',
  },
  totalVal: {
    fontSize: 16,
    fontWeight: '800',
  },
  taxSavedLabel: {
    fontSize: 12,
  },
  taxSavedVal: {
    fontSize: 13,
    fontWeight: '700',
  },
  infoBanner: {
    flexDirection: 'row',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    gap: 8,
    marginBottom: 20,
  },
  infoText: {
    fontSize: 11,
    flex: 1,
    lineHeight: 16,
  },
});

