import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, TextInput, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateSection194pExemption } from '@/lib/seniorCitizen194p';

interface SeniorCitizen194pModalProps {
  visible: boolean;
  onClose: () => void;
}

export const SeniorCitizen194pModal: React.FC<SeniorCitizen194pModalProps> = ({ visible, onClose }) => {
  const { colors } = useTheme();
  const [age, setAge] = useState('76');
  const [pension, setPension] = useState('450000');
  const [bankInterest, setBankInterest] = useState('40000');
  const [hasOtherIncome, setHasOtherIncome] = useState(false);
  const [hasOtherBanks, setHasOtherBanks] = useState(false);

  const report = evaluateSection194pExemption({
    ageYears: parseInt(age, 10) || 76,
    isResidentOfIndia: true,
    annualPensionIncomeInr: parseFloat(pension) || 450000,
    annualBankInterestIncomeInr: parseFloat(bankInterest) || 40000,
    hasOtherIncomeSources: hasOtherIncome,
    hasDifferentBankInterest: hasOtherBanks,
  });

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={[styles.sheet, { backgroundColor: colors.card }]}>
          <View style={styles.header}>
            <View style={styles.titleWrap}>
              <Text style={[styles.title, { color: colors.text }]}>Section 194P Senior Citizen Shield</Text>
              <Text style={[styles.subtitle, { color: colors.secondary }]}>Age 75+ Complete Exemption from Filing ITR</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.inputRow}>
              <View style={styles.flexHalf}>
                <Text style={[styles.label, { color: colors.secondary }]}>Age (&gt;= 75 Years):</Text>
                <TextInput
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                  value={age}
                  onChangeText={setAge}
                  keyboardType="numeric"
                  placeholder="76"
                  placeholderTextColor={colors.secondary}
                />
              </View>
              <View style={styles.flexHalf}>
                <Text style={[styles.label, { color: colors.secondary }]}>Pension Bank Interest (₹):</Text>
                <TextInput
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                  value={bankInterest}
                  onChangeText={setBankInterest}
                  keyboardType="numeric"
                  placeholder="40000"
                  placeholderTextColor={colors.secondary}
                />
              </View>
            </View>

            <View style={styles.inputWrap}>
              <Text style={[styles.label, { color: colors.secondary }]}>Annual Pension Income (₹):</Text>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                value={pension}
                onChangeText={setPension}
                keyboardType="numeric"
                placeholder="450000"
                placeholderTextColor={colors.secondary}
              />
            </View>

            <TouchableOpacity
              style={[styles.toggleBtn, { borderColor: colors.border }]}
              onPress={() => setHasOtherIncome(!hasOtherIncome)}
            >
              <Ionicons name={hasOtherIncome ? 'checkbox' : 'square-outline'} size={18} color="#10B981" />
              <Text style={[styles.toggleText, { color: colors.text }]}>
                Has any outside income (business, capital gains, rental)?
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.toggleBtn, { borderColor: colors.border }]}
              onPress={() => setHasOtherBanks(!hasOtherBanks)}
            >
              <Ionicons name={hasOtherBanks ? 'checkbox' : 'square-outline'} size={18} color="#10B981" />
              <Text style={[styles.toggleText, { color: colors.text }]}>
                Has interest accounts outside the pension bank?
              </Text>
            </TouchableOpacity>

            <View style={styles.summaryCard}>
              <View style={styles.breakdownRow}>
                <Text style={[styles.breakdownLabel, { color: colors.secondary }]}>Total Gross Income:</Text>
                <Text style={[styles.breakdownVal, { color: colors.text }]}>
                  ₹{report.totalGrossIncomeInr.toLocaleString('en-IN')}
                </Text>
              </View>
              <View style={styles.breakdownRow}>
                <Text style={[styles.breakdownLabel, { color: '#10B981' }]}>Standard Deduction (Pension):</Text>
                <Text style={[styles.breakdownVal, { color: '#10B981' }]}>
                  -₹{report.standardDeductionInr.toLocaleString('en-IN')}
                </Text>
              </View>
              <View style={styles.breakdownRow}>
                <Text style={[styles.breakdownLabel, { color: '#10B981' }]}>Sec 80TTB Interest Deduction:</Text>
                <Text style={[styles.breakdownVal, { color: '#10B981' }]}>
                  -₹{report.section80TtbDeductionInr.toLocaleString('en-IN')}
                </Text>
              </View>
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <View style={styles.breakdownRow}>
                <Text style={[styles.totalLabel, { color: colors.text }]}>Net Taxable Income:</Text>
                <Text style={[styles.totalVal, { color: '#10B981' }]}>
                  ₹{report.netTaxableIncomeInr.toLocaleString('en-IN')}
                </Text>
              </View>
              <View style={styles.breakdownRow}>
                <Text style={[styles.taxSavedLabel, { color: colors.secondary }]}>Bank TDS to Deduct (Form 12BBA):</Text>
                <Text style={[styles.taxSavedVal, { color: '#3B82F6' }]}>
                  ₹{report.mandatoryBankTdsInr.toLocaleString('en-IN')}
                </Text>
              </View>
            </View>

            <View style={[
              styles.infoBanner,
              {
                backgroundColor: report.isEligibleFor194pItrExemption ? '#10B98115' : '#EF444415',
                borderColor: report.isEligibleFor194pItrExemption ? '#10B98140' : '#EF444440',
              }
            ]}>
              <Ionicons
                name={report.isEligibleFor194pItrExemption ? 'shield-checkmark' : 'alert-circle'}
                size={18}
                color={report.isEligibleFor194pItrExemption ? '#10B981' : '#EF4444'}
              />
              <Text style={[styles.infoText, { color: colors.text }]}>
                {report.complianceVerdict}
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
    marginBottom: 10,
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
    marginBottom: 10,
  },
  toggleText: {
    fontSize: 11,
    fontWeight: '500',
    flex: 1,
  },
  summaryCard: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#10B98130',
    backgroundColor: '#10B98108',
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
    alignItems: 'flex-start',
  },
  infoText: {
    fontSize: 11,
    flex: 1,
    lineHeight: 16,
  },
});
