import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateScssJointAccount, ScssJointRelationship } from '@/lib/scssSpouseJointRules';

export const ScssSpouseJointCard: React.FC = () => {
  const { colors } = useTheme();
  const [primaryAge, setPrimaryAge] = useState('64');
  const [spouseAge, setSpouseAge] = useState('58');
  const [deposit, setDeposit] = useState('3000000');
  const [spouseDeposit, setSpouseDeposit] = useState('3000000');
  const [relationship, setRelationship] = useState<ScssJointRelationship>('SPOUSE');
  const [spouseEligible, setSpouseEligible] = useState(false);

  const report = evaluateScssJointAccount({
    primaryHolderAge: parseInt(primaryAge, 10) || 64,
    isPrimaryHolderVrs: false,
    jointHolderAge: parseInt(spouseAge, 10) || 58,
    jointHolderRelationship: relationship,
    primaryDepositAmount: parseFloat(deposit) || 3000000,
    spouseSeparateDepositAmount: parseFloat(spouseDeposit) || 0,
    isSpouseIndependentlyEligible: spouseEligible,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="heart" size={20} color="#EC4899" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>SCSS Spouse-Only Joint Account</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Rule 3(2) Sole Ownership & ₹60L Household Cap
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.isJointAccountPermitted ? '#10B98120' : '#EF444420' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.isJointAccountPermitted ? '#10B981' : '#EF4444' },
            ]}
          >
            {report.isJointAccountPermitted ? 'PERMITTED' : 'REJECTED'}
          </Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Primary Age:</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={primaryAge}
            onChangeText={setPrimaryAge}
            keyboardType="numeric"
            placeholder="64"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Deposit (₹):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={deposit}
            onChangeText={setDeposit}
            keyboardType="numeric"
            placeholder="3000000"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.relationshipRow}>
        {(['SPOUSE', 'SON_DAUGHTER'] as ScssJointRelationship[]).map((r) => (
          <TouchableOpacity
            key={r}
            style={[
              styles.relBtn,
              { backgroundColor: relationship === r ? '#EC489920' : colors.background, borderColor: relationship === r ? '#EC4899' : colors.border },
            ]}
            onPress={() => setRelationship(r)}
          >
            <Text style={[styles.relBtnText, { color: relationship === r ? '#EC4899' : colors.text }]}>
              {r === 'SPOUSE' ? 'Spouse (Permitted)' : 'Other Relative (Barred)'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity
        style={[styles.toggleRow, { backgroundColor: colors.background }]}
        onPress={() => setSpouseEligible(!spouseEligible)}
      >
        <Ionicons
          name={spouseEligible ? 'checkbox' : 'square-outline'}
          size={16}
          color={spouseEligible ? '#EC4899' : colors.secondary}
        />
        <Text style={[styles.toggleText, { color: colors.text }]}>Spouse Age 60+ (Unlocks 2nd ₹30L Account = ₹60L Total)</Text>
      </TouchableOpacity>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Household Limit</Text>
          <Text style={[styles.statValue, { color: '#EC4899' }]}>
            ₹{(report.maxCombinedHouseholdLimit / 100000).toFixed(0)} Lakhs
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Quarterly Interest (8.2%)</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹{report.quarterlyInterestEstimate.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: report.isJointAccountPermitted ? '#10B98115' : '#EF444415', borderColor: report.isJointAccountPermitted ? '#10B98140' : '#EF444440' }]}>
        <Ionicons name={report.isJointAccountPermitted ? 'checkmark-circle' : 'close-circle'} size={16} color={report.isJointAccountPermitted ? '#10B981' : '#EF4444'} />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.regulatoryNotice}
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
    backgroundColor: '#EC489920',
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
  relationshipRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 10,
  },
  relBtn: {
    flex: 1,
    paddingVertical: 6,
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
  },
  relBtnText: {
    fontSize: 10.5,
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
    fontSize: 10.5,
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
