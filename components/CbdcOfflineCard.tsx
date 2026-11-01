import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { processCbdcOfflineTransfer, OfflineTransmissionChannel } from '@/lib/cbdcOfflineEngine';

export const CbdcOfflineCard: React.FC = () => {
  const { colors } = useTheme();
  const [walletBalance, setWalletBalance] = useState('15000');
  const [transferAmount, setTransferAmount] = useState('3500');
  const [channel, setChannel] = useState<OfflineTransmissionChannel>('NFC_NEAR_FIELD');

  const report = processCbdcOfflineTransfer({
    walletBalanceInr: parseFloat(walletBalance) || 15000,
    offlineTransferAmountInr: parseFloat(transferAmount) || 3500,
    transmissionChannel: channel,
    consecutiveOfflineTransactionsCount: 2,
    timeSinceLastNetworkSyncHours: 6,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="wifi" size={20} color="#059669" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>Digital Rupee Offline P2P Vault</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>RBI e₹ CBDC • NFC & Bluetooth Secure Element</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: report.isTransferPermitted ? '#10B98120' : '#EF444420' }]}>
          <Text style={[styles.badgeText, { color: report.isTransferPermitted ? '#10B981' : '#EF4444' }]}>
            {report.isTransferPermitted ? 'OFFLINE READY' : 'REJECTED'}
          </Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>e₹ Offline Balance (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={walletBalance}
            onChangeText={setWalletBalance}
            keyboardType="numeric"
            placeholder="15000"
            placeholderTextColor={colors.secondary}
          />
        </View>
        <View style={styles.flexHalf}>
          <Text style={[styles.label, { color: colors.secondary }]}>Transfer (₹ Max 10k)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            value={transferAmount}
            onChangeText={setTransferAmount}
            keyboardType="numeric"
            placeholder="3500"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>

      <View style={styles.channelsRow}>
        {(['NFC_NEAR_FIELD', 'BLUETOOTH_LOW_ENERGY', 'OFFLINE_QR_CODE'] as const).map((ch) => (
          <TouchableOpacity
            key={ch}
            style={[
              styles.chBtn,
              { borderColor: channel === ch ? '#059669' : colors.border },
              channel === ch && { backgroundColor: '#05966920' },
            ]}
            onPress={() => setChannel(ch)}
          >
            <Text style={[styles.chText, { color: channel === ch ? '#059669' : colors.secondary }]}>
              {ch.replace('_', ' ').split(' ')[0]}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Remaining Balance</Text>
          <Text style={[styles.statValue, { color: '#059669' }]}>
            ₹{report.remainingOfflineBalanceInr.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.background }]}>
          <Text style={[styles.statLabel, { color: colors.secondary }]}>Cash Privacy Status</Text>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            {report.cashEquivalentPrivacyStatus}
          </Text>
        </View>
      </View>

      <View style={[styles.advisoryBox, { backgroundColor: '#05966915', borderColor: '#05966940' }]}>
        <Ionicons name="hardware-chip-outline" size={16} color="#059669" />
        <Text style={[styles.advisoryText, { color: colors.text }]}>
          {report.securityProtocolGuidance} Nonce Hash: {report.offlineNonceHash.substring(0, 24)}... Sync window remaining: {report.mandatoryOnlineSyncDueHours} hours.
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
  channelsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  chBtn: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
  },
  chText: {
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

