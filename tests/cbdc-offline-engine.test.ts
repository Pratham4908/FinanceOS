import { processCbdcOfflineTransfer, CBDC_MAX_SINGLE_OFFLINE_INR } from '../lib/cbdcOfflineEngine';

describe('processCbdcOfflineTransfer (Feature 145)', () => {
  it('permits valid offline CBDC token transfer via NFC without internet', () => {
    const report = processCbdcOfflineTransfer({
      walletBalanceInr: 15000,
      offlineTransferAmountInr: 3500,
      transmissionChannel: 'NFC_NEAR_FIELD',
      consecutiveOfflineTransactionsCount: 2,
      timeSinceLastNetworkSyncHours: 6,
    });

    expect(report.isTransferPermitted).toBe(true);
    expect(report.offlineTransferAmountInr).toBe(3500);
    expect(report.remainingOfflineBalanceInr).toBe(11500);
    expect(report.cryptographicTokenSigned).toBe(true);
    expect(report.transmissionChannel).toBe('NFC_NEAR_FIELD');
    expect(report.cashEquivalentPrivacyStatus).toBe('PRESERVED');
    expect(report.securityProtocolGuidance).toContain('Offline transfer of ₹3,500 approved');
  });

  it('rejects offline transfer exceeding single limit of ₹10,000', () => {
    const report = processCbdcOfflineTransfer({
      walletBalanceInr: 25000,
      offlineTransferAmountInr: 12000,
    });

    expect(report.isTransferPermitted).toBe(false);
    expect(report.securityProtocolGuidance).toContain('exceeds single transaction threshold');
  });
});

