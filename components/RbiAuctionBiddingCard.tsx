import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { calculateRbiAuctionBidding, SovereignSecurityType } from '@/lib/rbiAuctionBidding';

export const RbiAuctionBiddingCard: React.FC = () => {
  const { colors } = useTheme();
  const [faceValue, setFaceValue] = useState('500000');
  const [securityType, setSecurityType] = useState<SovereignSecurityType>('T_BILL_364_DAYS');

  const report = calculateRbiAuctionBidding({
    targetFaceValueInr: parseFloat(faceValue) || 500000,
    securityType,
    indicativeCutoffYieldPct: securityType.startsWith('T_BILL') ? 6.85 : 7.15,
    bankAlternativeFdRatePct: 6.50,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="business" size={20} color="#059669" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>RBI Retail Direct Sovereign Auction</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>Primary Non-Competitive Bidding (T-Bills &amp; G-Secs)</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#05966920' }]}>
          <Text style={[styles.badgeText, { color: '#059669' }]}>{report.indicativeCutoffYieldPct}% Yield</Text>
        </View>
      </View>

      <View style={styles.inputWrap}>
        <Text style={[styles.label, { color: colors.secondary }]}>Target Face Value (₹ Multiples of 10k):</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          value={faceValue}
          onChangeText={setFaceValue}
          keyboardType="numeric"
          placeholder="500000"
          placeholderTextColor={colors.secondary}
        />
      </View>

      <View style={styles.catGrid}>
        {[
          { type: 'T_BILL_91_DAYS' as const, label: '91D T-Bill' },
          { type: 'T_BILL_182_DAYS' as const, label: '182D T-Bill' },
          { type: 'T_BILL_364_DAYS' as const, label: '364D T-Bill' },
          { type: 'CENTRAL_GSEC_10Y' as const, label: '10Y G-Sec' },
          { type: 'STATE_DEVELOPMENT_LOAN_SDL' as const, label: 'SDL State' },
        ].map((s) => (
          <TouchableOpacity
            key={s.type}
            style={[
              styles.catBtn,
              { borderColor: securityType === s.type ? '#059669' : colors.border },
              securityType === s.type && { backgroundColor: '#05966920' },
            ]}
            onPress={() => setSecurityType(s.type)}
          >
            <Text style={[styles.catText, { color: securityType === s.type ? '#059669' : colors.secondary }]}>
              {s.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Discounted Bid Price</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ₹{report.discountedPricePayableInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Total Yield Gain</Text>
          <Text style={[styles.statValue, { color: '#059669' }]}>
            +₹{report.totalYieldGainInr.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#05966915', borderColor: '#05966940' }]}>
        <Ionicons name="ribbon" size={16} color="#059669" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.safetyGuarantee} {report.bankFdYieldSpreadBps > 0 ? `+${report.bankFdYieldSpreadBps} bps spread over Bank FD.` : ''} 5% Non-Competitive retail reservation.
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
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  catBtn: {
    paddingVertical: 5,
    paddingHorizontal: 8,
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
