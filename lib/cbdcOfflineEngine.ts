export type OfflineTransmissionChannel = 'NFC_NEAR_FIELD' | 'BLUETOOTH_LOW_ENERGY' | 'OFFLINE_QR_CODE';

export interface CbdcOfflineInput {
  walletBalanceInr: number; // e.g. ₹15,000
  offlineTransferAmountInr: number; // e.g. ₹3,500
  transmissionChannel?: OfflineTransmissionChannel;
  consecutiveOfflineTransactionsCount?: number; // RBI risk threshold resets after sync
  timeSinceLastNetworkSyncHours?: number;
}

export interface CbdcOfflineReport {
  isTransferPermitted: boolean;
  offlineTransferAmountInr: number;
  remainingOfflineBalanceInr: number;
  transmissionChannel: OfflineTransmissionChannel;
  cryptographicTokenSigned: boolean;
  offlineNonceHash: string;
  mandatoryOnlineSyncDueHours: number;
  cashEquivalentPrivacyStatus: 'PRESERVED' | 'REPORTABLE_AML_CHECK';
  securityProtocolGuidance: string;
}

export const CBDC_MAX_SINGLE_OFFLINE_INR = 10000;
export const CBDC_MAX_CONSECUTIVE_OFFLINE_TXNS = 10;
export const CBDC_ANONYMITY_THRESHOLD_INR = 50000;
export const CBDC_OFFLINE_SYNC_MAX_HOURS = 48;

/**
 * Simulates RBI Central Bank Digital Currency (e₹ - CBDC) Offline P2P Protocol
 * operating via NFC / Bluetooth Secure Elements without active internet access.
 */
export function processCbdcOfflineTransfer(input: CbdcOfflineInput): CbdcOfflineReport {
  const balance = Math.max(0, input.walletBalanceInr);
  const amount = Math.max(1, input.offlineTransferAmountInr);
  const channel = input.transmissionChannel ?? 'NFC_NEAR_FIELD';
  const offlineCount = input.consecutiveOfflineTransactionsCount ?? 0;
  const hoursSinceSync = input.timeSinceLastNetworkSyncHours ?? 0;

  const hasSufficientFunds = balance >= amount;
  const withinSingleLimit = amount <= CBDC_MAX_SINGLE_OFFLINE_INR;
  const withinCounterLimit = offlineCount < CBDC_MAX_CONSECUTIVE_OFFLINE_TXNS;
  const withinTimeWindow = hoursSinceSync <= CBDC_OFFLINE_SYNC_MAX_HOURS;

  const isPermitted = hasSufficientFunds && withinSingleLimit && withinCounterLimit && withinTimeWindow;

  const remainingBalance = isPermitted ? balance - amount : balance;
  const isPrivate = amount <= CBDC_ANONYMITY_THRESHOLD_INR;

  // Generate deterministic mock cryptographic token signature
  const nonce = `CBDC-RBI-OFFLINE-${Date.now()}-${Math.floor(Math.random() * 90000 + 10000)}`;

  let advice = "";
  if (!hasSufficientFunds) {
    advice = "Transfer failed: Insufficient offline token balance in hardware secure element.";
  } else if (!withinSingleLimit) {
    advice = `Transfer failed: Offline transfer exceeds single transaction threshold of ₹${CBDC_MAX_SINGLE_OFFLINE_INR.toLocaleString('en-IN')}.`;
  } else if (!withinCounterLimit) {
    advice = `Transfer failed: Max ${CBDC_MAX_CONSECUTIVE_OFFLINE_TXNS} consecutive offline transactions reached. Reconnect to internet to sync with RBI CBDC core ledger.`;
  } else if (!withinTimeWindow) {
    advice = `Transfer failed: Offline wallet expired. Maximum 48-hour offline validity window lapsed. Network sync required.`;
  } else {
    advice = `Offline transfer of ₹${amount.toLocaleString('en-IN')} approved via ${channel}. Cryptographically signed with RBI secure element. Syncs automatically on next internet handshake.`;
  }

  return {
    isTransferPermitted: isPermitted,
    offlineTransferAmountInr: isPermitted ? amount : 0,
    remainingOfflineBalanceInr: remainingBalance,
    transmissionChannel: channel,
    cryptographicTokenSigned: isPermitted,
    offlineNonceHash: nonce,
    mandatoryOnlineSyncDueHours: Math.max(0, CBDC_OFFLINE_SYNC_MAX_HOURS - hoursSinceSync),
    cashEquivalentPrivacyStatus: isPrivate ? 'PRESERVED' : 'REPORTABLE_AML_CHECK',
    securityProtocolGuidance: advice,
  };
}

