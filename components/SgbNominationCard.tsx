import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateSgbNominationTransmission } from '@/lib/sgbNominationRules';

export const SgbNominationCard: React.FC = () => {
  const { colors } = useTheme();
  const [unitsGrams, setUnitsGrams] = useState('100');
  const [isDeceased, setIsDeceased] = useState(false);
  const [nominee1Share, setNominee1Share] = useState('50');
  const [nominee2Share, setNominee2Share] = useState('50');

  const n1 = parseFloat(nominee1Share) || 0;
  const n2 = parseFloat(nominee2Share) || 0;

  const nominees = [];
  if (n1 > 0) {
    nominees.push({ name: 'Nominee 1 (Spouse)', isMinor: false, percentageShare: n1 });
  }
  if (n2 > 0) {
    nominees.push({ name: 'Nominee 2 (Child)', isMinor: false, percentageShare: n2 });
  }

  const report = evaluateSgbNominationTransmission({
    originalInvestorDeceased: isDeceased,
    unitsHeldGrams: parseFloat(unitsGrams) || 100,
    currentGoldPricePerGram: 7600,
    nominees,
    hasSuccessionCertificateOrProbate: false,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="people" size={20} color="#F59E0B" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>SGB Nomination & Inheritance Rules</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Section 47(iii) Zero-Tax Transmission Shield
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.isTransmissionValid ? '#10B98120' : '#EF444420' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.isTransmissionValid ? '#10B981' : '#EF4444' },
            ]}
          >
            {report.isTransmissionValid ? 'VALID 100%' : 'INVALID NOMINATION'}
          </Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>Holdings (g):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={unitsGrams}
            onChangeText={setUnitsGrams}
            keyboardType="numeric"
            placeholder="100"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>Nominee 1 (%):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={nominee1Share}
            onChangeText={setNominee1Share}
            keyboardType="numeric"
            placeholder="50"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexThird}>
          <Text style={[styles.label, { color: colors.secondary }]}>Nominee 2 (%):</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={nominee2Share}
            onChangeText={setNominee2Share}
            keyboardType="numeric"
            placeholder="50"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <TouchableOpacity
        style={[styles.toggleRow, { backgroundColor: colors.background }]}
        onPress={() => setIsDeceased(!isDeceased)}
      >
        <Ionicons
          name={isDeceased ? 'checkbox' : 'square-outline'}
          size={16}
          color={isDeceased ? '#EF4444' : colors.secondary}
        />
        <Text style={[styles.toggleText, { color: colors.text }]}>Simulate Transmission on Deceased Investor</Text>
      </TouchableOpacity>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Portfolio Market Val</Text>
          <Text style={[styles.statValue, { color: '#F59E0B' }]}>
            ₹{report.transmittedValue.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Inheritance Tax</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            ₹0 (Sec 47(iii) Exempt)
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#F59E0B15', borderColor: '#F59E0B40' }]}>
        <Ionicons name="information-circle" size={16} color="#F59E0B" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.regulatoryGuidance}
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
    backgroundColor: '#F59E0B20',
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
