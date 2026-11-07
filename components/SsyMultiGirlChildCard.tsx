import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateSsyMultiGirlChildRules } from '@/lib/ssyMultiGirlChild80cRules';

export const SsyMultiGirlChildCard: React.FC = () => {
  const { colors } = useTheme();
  const [hasTwins, setHasTwins] = useState(true);
  const [depositChild1, setDepositChild1] = useState('50000');
  const [depositChild2, setDepositChild2] = useState('50000');
  const [depositChild3, setDepositChild3] = useState('50000');

  const report = evaluateSsyMultiGirlChildRules({
    girlChildrenAccounts: [
      {
        girlChildName: 'Child 1',
        depositAmountInFy: parseFloat(depositChild1) || 50000,
        isMultipleBirthSecondOrFirstOrder: false,
        hasDoctorMedicalCertificate: false,
      },
      {
        girlChildName: 'Child 2 (Twin)',
        depositAmountInFy: parseFloat(depositChild2) || 50000,
        isMultipleBirthSecondOrFirstOrder: hasTwins,
        hasDoctorMedicalCertificate: hasTwins,
      },
      {
        girlChildName: 'Child 3 (Twin)',
        depositAmountInFy: parseFloat(depositChild3) || 50000,
        isMultipleBirthSecondOrFirstOrder: hasTwins,
        hasDoctorMedicalCertificate: hasTwins,
      },
    ],
    otherSection80cInvestments: 0,
    taxRegime: 'OLD_TAX_REGIME',
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="people" size={20} color="#EC4899" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>SSY Multi-Girl Child 80C Stack</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Rule 3(2) Twins/Triplets Statutory Exemption Radar
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.isAllAccountsLegallyPermitted ? '#10B98120' : '#EF444420' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.isAllAccountsLegallyPermitted ? '#10B981' : '#EF4444' },
            ]}
          >
            {report.isAllAccountsLegallyPermitted ? '3 ACCOUNTS VALID' : 'VIOLATION'}
          </Text>
        </View>
      </View>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[
            styles.toggleBtn,
            { borderColor: colors.border, backgroundColor: hasTwins ? '#EC489920' : 'transparent' },
          ]}
          onPress={() => setHasTwins(!hasTwins)}
        >
          <Ionicons
            name={hasTwins ? 'checkbox' : 'square-outline'}
            size={16}
            color={hasTwins ? '#EC4899' : colors.secondary}
          />
          <Text style={[styles.toggleBtnText, { color: colors.text }]}>
            {hasTwins ? 'Certified Twins/Triplets Birth' : 'Single Normal Births Only'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.gridRow}>
        <View style={[styles.inputThird, { marginRight: 4 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Child 1 (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={depositChild1}
            onChangeText={setDepositChild1}
            keyboardType="numeric"
            placeholder="50000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={[styles.inputThird, { marginHorizontal: 4 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Child 2 (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={depositChild2}
            onChangeText={setDepositChild2}
            keyboardType="numeric"
            placeholder="50000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={[styles.inputThird, { marginLeft: 4 }]}>
          <Text style={[styles.label, { color: colors.secondary }]}>Child 3 (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={depositChild3}
            onChangeText={setDepositChild3}
            keyboardType="numeric"
            placeholder="50000"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={[styles.resultBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Permissible Accounts:</Text>
          <Text style={[styles.statValue, { color: colors.text, fontWeight: 'bold' }]}>
            {report.permissibleAccountsCount} of {report.totalGirlChildrenCount} accounts
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Approved Sec 80C Claim:</Text>
          <Text style={[styles.statValue, { color: '#10B981', fontWeight: 'bold' }]}>
            ₹{report.approvedSection80cDeduction.toLocaleString()} / ₹{report.statutoryMax80cCap.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Annual 8.2% Tax-Free Yield:</Text>
          <Text style={[styles.statValue, { color: '#EC4899', fontWeight: 'bold' }]}>
            +₹{report.annualSovereignYieldEarnedAt8_2Pct.toLocaleString()} / yr
          </Text>
        </View>
        <Text style={[styles.advisoryText, { color: colors.secondary }]}>
          {report.statutoryComplianceReport}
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
    backgroundColor: '#EC489915',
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
    fontSize: 12,
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  toggleRow: {
    marginBottom: 10,
  },
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    gap: 6,
  },
  toggleBtnText: {
    fontSize: 11,
    fontWeight: '600',
  },
  gridRow: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  inputThird: {
    flex: 1,
  },
  label: {
    fontSize: 11,
    marginBottom: 4,
  },
  input: {
    height: 38,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    fontSize: 12,
  },
  resultBox: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 6,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  statLabel: {
    fontSize: 12,
  },
  statValue: {
    fontSize: 12,
  },
  advisoryText: {
    fontSize: 11,
    fontStyle: 'italic',
    marginTop: 4,
    lineHeight: 16,
  },
});

