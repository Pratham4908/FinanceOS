import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateSection194laTds } from '@/lib/section194laCompensationTds';

export const Section194laCompensationCard: React.FC = () => {
  const { colors } = useTheme();
  const [compensationAmount, setCompensationAmount] = useState('1500000');
  const [isRfctlarr, setIsRfctlarr] = useState(true);
  const [isAgriLand, setIsAgriLand] = useState(false);
  const [hasPan, setHasPan] = useState(true);

  const report = calculateSection194laTds({
    compensationAmount: parseFloat(compensationAmount) || 1500000,
    isRfctlarrAct: isRfctlarr,
    isAgriculturalLand: isAgriLand,
    hasValidPan: hasPan,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="business" size={20} color="#3B82F6" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Sec 194LA Land Acquisition TDS</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            RFCTLARR Act 2013 Exemption Shield
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.isTaxExempt ? '#10B98120' : '#EF444420' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.isTaxExempt ? '#10B981' : '#EF4444' },
            ]}
          >
            {report.isTaxExempt ? '100% EXEMPT' : `${report.tdsRate}% TDS`}
          </Text>
        </View>
      </View>

      <View style={styles.inputWrap}>
        <Text style={[styles.label, { color: colors.secondary }]}>Compensation Amount (₹):</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={compensationAmount}
          onChangeText={setCompensationAmount}
          keyboardType="numeric"
          placeholder="1500000"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <View style={styles.togglesContainer}>
        <TouchableOpacity
          style={[styles.toggleBtn, { backgroundColor: colors.background }]}
          onPress={() => setIsRfctlarr(!isRfctlarr)}
        >
          <Ionicons
            name={isRfctlarr ? 'checkbox' : 'square-outline'}
            size={16}
            color={isRfctlarr ? '#10B981' : colors.secondary}
          />
          <Text style={[styles.toggleText, { color: colors.text }]}>RFCTLARR Act 2013</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.toggleBtn, { backgroundColor: colors.background }]}
          onPress={() => setIsAgriLand(!isAgriLand)}
        >
          <Ionicons
            name={isAgriLand ? 'checkbox' : 'square-outline'}
            size={16}
            color={isAgriLand ? '#10B981' : colors.secondary}
          />
          <Text style={[styles.toggleText, { color: colors.text }]}>Agri Land</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.toggleBtn, { backgroundColor: colors.background }]}
          onPress={() => setHasPan(!hasPan)}
        >
          <Ionicons
            name={hasPan ? 'checkbox' : 'square-outline'}
            size={16}
            color={hasPan ? '#3B82F6' : colors.secondary}
          />
          <Text style={[styles.toggleText, { color: colors.text }]}>Valid PAN</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>TDS Deducted</Text>
          <Text style={[styles.statValue, { color: report.tdsAmount > 0 ? '#EF4444' : '#10B981' }]}>
            ₹{report.tdsAmount.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Net Bank Credit</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.netDisbursement.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: report.isTaxExempt ? '#10B98115' : '#3B82F615', borderColor: report.isTaxExempt ? '#10B98140' : '#3B82F640' }]}>
        <Ionicons name={report.isTaxExempt ? 'shield-checkmark' : 'alert-circle'} size={16} color={report.isTaxExempt ? '#10B981' : '#3B82F6'} />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.guidanceNote}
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
  inputWrap: {
    marginBottom: 10,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 13,
    fontWeight: '600',
  },
  togglesContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  toggleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
    borderRadius: 8,
    gap: 4,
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
