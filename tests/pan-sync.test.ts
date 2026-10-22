import { validatePAN, verifyAndSyncPAN, getLinkedPANData, unlinkPAN } from "../lib/panSync";
import { useFinanceStore } from "../lib/store";

describe("PAN Card Verification & Auto-Sync Engine", () => {
  beforeEach(async () => {
    useFinanceStore.setState({
      accounts: [],
      transactions: [],
      assets: [],
      liabilities: [],
      holdings: [],
    });
    await unlinkPAN();
  });

  describe("validatePAN", () => {
    it("accepts valid 10-character alphanumeric individual PAN", () => {
      const res = validatePAN("ABCPE1234F");
      expect(res.valid).toBe(true);
      expect(res.panType).toBe("Individual");
    });

    it("accepts valid company PAN (4th character C)", () => {
      const res = validatePAN("AAACR1234K");
      expect(res.valid).toBe(true);
      expect(res.panType).toBe("Company");
    });

    it("rejects invalid format with less than 10 characters", () => {
      const res = validatePAN("ABCD1234");
      expect(res.valid).toBe(false);
      expect(res.error).toBeDefined();
    });

    it("rejects invalid pattern with numbers first", () => {
      const res = validatePAN("12345ABCDE");
      expect(res.valid).toBe(false);
    });

    it("handles lowercase input cleanly", () => {
      const res = validatePAN("abcpe1234f");
      expect(res.valid).toBe(true);
      expect(res.panType).toBe("Individual");
    });
  });

  describe("verifyAndSyncPAN", () => {
    it("successfully verifies PAN and syncs all accounts, FDs, investments, and liabilities", async () => {
      const result = await verifyAndSyncPAN("ABCDE1234F", "Rahul Sharma");
      expect(result.success).toBe(true);
      expect(result.summary).toBeDefined();
      expect(result.summary?.accountsSynced).toBeGreaterThan(0);
      expect(result.summary?.transactionsSynced).toBeGreaterThan(0);
      expect(result.summary?.investmentsSynced).toBeGreaterThan(0);
      expect(result.summary?.fdsSynced).toBeGreaterThan(0);
      expect(result.summary?.liabilitiesSynced).toBeGreaterThan(0);

      const store = useFinanceStore.getState();
      expect(store.accounts.length).toBeGreaterThanOrEqual(4);
      expect(store.assets.length).toBeGreaterThanOrEqual(3);
      expect(store.holdings.length).toBeGreaterThanOrEqual(6);
      expect(store.liabilities.length).toBeGreaterThanOrEqual(2);

      const panRecord = await getLinkedPANData();
      expect(panRecord).not.toBeNull();
      expect(panRecord?.pan).toBe("ABCDE1234F");
      expect(panRecord?.fullName).toBe("Rahul Sharma");
      expect(panRecord?.isVerified).toBe(true);
      expect(panRecord?.netWorth).toBeDefined();
    });

    it("is idempotent: re-syncing the same PAN does not duplicate transactions or accounts", async () => {
      await verifyAndSyncPAN("ABCDE1234F", "Rahul Sharma");
      const firstStore = useFinanceStore.getState();
      const firstAccountsCount = firstStore.accounts.length;
      const firstTransactionsCount = firstStore.transactions.length;

      // Re-sync with same PAN
      const secondResult = await verifyAndSyncPAN("ABCDE1234F", "Rahul Sharma");
      expect(secondResult.success).toBe(true);

      const secondStore = useFinanceStore.getState();
      expect(secondStore.accounts.length).toBe(firstAccountsCount);
      // Transactions must not duplicate
      expect(secondStore.transactions.length).toBe(firstTransactionsCount);
    });
  });
});
