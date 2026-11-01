import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, TextInput, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSpecialAllowances10_14 } from '@/lib/specialAllowances10_14';

interface SpecialAllowancesModalProps {
  visible: boolean;
  onClose: () => void;
}

export const SpecialAllowancesModal: React.FC<SpecialAllowancesModalProps> = ({ visible, onClose }) => {
  const { colors } = useTheme();
  const [childrenCount, setChildrenCount] = useState('2');
  const [hostelCount, setHostelCount] = useState('1');
  const [isDivyang, setIsDivyang] = useState(false);

  const report = calculateSpecialAllowances10_14({
    numberOfChildren: parseInt(childrenCount, 10) || 0,
    childrenLivingInHostelCount: parseInt(hostelCount, 10) || 0,
    isPhysicallyChallenged: isDivyang,
    taxSlabRatePct: 30,
  });

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={[styles.sheet, { backgroundColor: colors.card }]}>
          <View style={styles.header}>
            <View style={styles.titleWrap}>
              <Text style={[styles.title, { color: colors.text }]}>Section 10(14) Allowances</Text>
              <Text style={[styles.subtitle, { color: colors.secondary }]}>Children Education & Hostel Allowance Exemption</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.inputRow}>
              <View style={styles.flexHalf}>
                <Text style={[styles.label, { color: colors.secondary }]}>Children (Max 2 for CEA)</Text>
                <TextInput
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                  value={childrenCount}
                  onChangeText={setChildrenCount}
                  keyboardType="numeric"
                  maxLength={1}
                />
              </View>
              <View style={styles.flexHalf}>
                <Text style={[styles.label, { color: colors.secondary }]}>In Hostel (Max 2)</Text>
                <TextInput
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                  value={hostelCount}
                  onChangeText={setHostelCount}
                  keyboardType="numeric"
                  maxLength={1}
                />
              </View>
            </View>

            <TouchableOpacity
              style={[styles.toggleBtn, { borderColor: colors.border }]}
              onPress={() => setIsDivyang(!isDivyang)}
            >
              <Ionicons name={isDivyang ? 'checkbox' : 'square-outline'} size={18} color="#0284C7" />
              <Text style={[styles.toggleText, { color: colors.text }]}>Divyang Transport Allowance (₹3,200/mo)</Text>
            </TouchableOpacity>

            <View style={styles.summaryCard}>
              <View style={styles.breakdownRow}>
                <Text style={[styles.breakdownLabel, { color: colors.secondary }]}>Education Allowance (₹100/mo/child):</Text>
                <Text style={[styles.breakdownVal, { color: colors.text }]}>
                  ₹{report.annualEducationAllowanceExemptInr.toLocaleString('en-IN')}/yr
                </Text>
              </View>
              <View style={styles.breakdownRow}>
                <Text style={[styles.breakdownLabel, { color: colors.secondary }]}>Hostel Allowance (₹300/mo/child):</Text>
                <Text style={[styles.breakdownVal, { color: colors.text }]}>
                  ₹{report.annualHostelAllowanceExemptInr.toLocaleString('en-IN')}/yr
                </Text>
              </View>
              {isDivyang && (
                <View style={styles.breakdownRow}>
                  <Text style={[styles.breakdownLabel, { color: colors.secondary }]}>Divyang Transport Allowance:</Text>
                  <Text style={[styles.breakdownVal, { color: colors.text }]}>
                    ₹{report.annualTransportAllowanceExemptInr.toLocaleString('en-IN')}/yr
                  </Text>
                </View>
              )}
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <View style={styles.breakdownRow}>
                <Text style={[styles.totalLabel, { color: colors.text }]}>Total 10(14) Exemption:</Text>
                <Text style={[styles.totalVal, { color: '#10B981' }]}>
                  ₹{report.totalAnnualExemptionInr.toLocaleString('en-IN')}
                </Text>
              </View>
              <View style={styles.breakdownRow}>
                <Text style={[styles.taxSavedLabel, { color: colors.secondary }]}>Tax Saved (30% + cess):</Text>
                <Text style={[styles.taxSavedVal, { color: '#0284C7' }]}>
                  ₹{report.taxSavedInr.toLocaleString('en-IN')}
                </Text>
              </View>
            </View>

            <View style={[styles.infoBanner, { backgroundColor: '#0284C715', borderColor: '#0284C740' }]}>
              <Ionicons name="information-circle-outline" size={16} color="#0284C7" />
              <Text style={[styles.infoText, { color: colors.text }]}>
                {report.regimeApplicability} Deductible directly against salary income before computing taxable total.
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
    maxHeight: '80%',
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
    textAlign: 'center',
  },
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginBottom: 16,
  },
  toggleText: {
    fontSize: 12,
    fontWeight: '500',
  },
  summaryCard: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#0284C730',
    backgroundColor: '#0284C708',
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

