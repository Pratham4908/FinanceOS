import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { evaluateLandAcquisitionTds } from '@/lib/section194laCompulsoryAcquisition';

export const Section194laCompulsoryAcquisitionCard: React.FC = () => {
  const { colors } = useTheme();
  const [amount, setAmount] = useState('8500000');
  const [acqType, setAcqType] = useState<
    'COMPULSORY_GOVT_ACQUISITION_RFCTLARR' | 'COMPULSORY_ACQUISITION_OTHER_ACT' | 'VOLUNTARY_SALE_TRANSFER'
  >('COMPULSORY_GOVT_ACQUISITION_RFCTLARR');
  const [isAgri, setIsAgri] = useState(false);
  const [hasPan, setHasPan] = useState(true);

  const report = evaluateLandAcquisitionTds({
    compensationOrConsiderationAmount: parseFloat(amount) || 0,
    acquisitionType: acqType,
    isAgriculturalLand: isAgri,
    recipientHasValidPan: hasPan,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="business" size={20} color="#059669" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Land Acquisition TDS Sentinel</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            RFCTLARR Act Sec 96 100% Tax Exemption vs 194LA / 194-IA
          </Text>
        </View>
      </View>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[
            styles.toggleBtn,
            acqType === 'COMPULSORY_GOVT_ACQUISITION_RFCTLARR' && { backgroundColor: '#059669' },
          ]}
          onPress={() => setAcqType('COMPULSORY_GOVT_ACQUISITION_RFCTLARR')}
        >
          <Text
            style={[
              styles.toggleText,
              acqType === 'COMPULSORY_GOVT_ACQUISITION_RFCTLARR' && styles.toggleTextActive,
            ]}
          >
            RFCTLARR Govt (0%)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.toggleBtn,
            acqType === 'VOLUNTARY_SALE_TRANSFER' && { backgroundColor: '#3B82F6' },
          ]}
          onPress={() => setAcqType('VOLUNTARY_SALE_TRANSFER')}
        >
          <Text
            style={[
              styles.toggleText,
              acqType === 'VOLUNTARY_SALE_TRANSFER' && styles.toggleTextActive,
            ]}
          >
            Voluntary Sale (194-IA)
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputGrid}>
        <View style={styles.inputItem}>
          <Text style={[styles.label, { color: colors.secondary }]}>Award / Consideration (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={amount}
            onChangeText={setAmount}
            keyboardType="numeric"
          />
        </View>
        <TouchableOpacity
          style={[styles.agriToggle, isAgri && { backgroundColor: '#10B98120' }]}
          onPress={() => setIsAgri(!isAgri)}
        >
          <Text style={[styles.agriText, { color: isAgri ? '#10B981' : colors.secondary }]}>
            {isAgri ? '✓ Agricultural Land' : 'Non-Agri / Urban Land'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Applicable Provision</Text>
          <Text style={[styles.statValue, { color: '#059669' }]}>
            {report.applicableSection.replace(/_/g, ' ')}
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>
            {report.isCapitalGainTaxExempt ? '100% Tax Free Award' : 'Capital Gains Apply'}
          </Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>TDS Rate</Text>
          <Text
            style={[
              styles.statValue,
              { color: report.tdsRatePercent > 0 ? '#EF4444' : '#10B981' },
            ]}
          >
            {report.tdsRatePercent}%
          </Text>
          <Text style={[styles.statSub, { color: colors.secondary }]}>
            TDS: ₹{report.tdsAmountToDeduct.toLocaleString()}
          </Text>
        </View>
      </View>

      <Text style={[styles.guidance, { color: colors.secondary }]}>{report.complianceGuidance}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 8,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#05966920',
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
    fontSize: 12,
    marginTop: 2,
  },
  toggleRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: '#88888820',
    alignItems: 'center',
  },
  toggleText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#666',
  },
  toggleTextActive: {
    color: '#fff',
  },
  inputGrid: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    marginBottom: 10,
  },
  inputItem: {
    flex: 1.2,
  },
  label: {
    fontSize: 11,
    fontWeight: '500',
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 13,
  },
  agriToggle: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#059669',
  },
  agriText: {
    fontSize: 11,
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  statBox: {
    flex: 1,
    padding: 8,
    borderRadius: 10,
    backgroundColor: '#88888810',
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '500',
  },
  statValue: {
    fontSize: 13,
    fontWeight: '700',
    marginVertical: 2,
    textAlign: 'center',
  },
  statSub: {
    fontSize: 9,
    textAlign: 'center',
  },
  guidance: {
    fontSize: 11,
    lineHeight: 16,
    fontStyle: 'italic',
  },
});

