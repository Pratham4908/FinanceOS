import { beforeEach, describe, expect, it } from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  addBlockedSmsSender,
  addTrustedSmsSender,
  clearSmsSyncDiagnostics,
  getSmsSyncDiagnosticsSnapshot,
  saveSmsSenderRules,
  verifySmsSender,
} from "../lib/smsSenderRules";
import {
  classifySmsMessage,
  importParsedSMSAlert,
  inspectSmsMessage,
  parseFinancialSMS,
} from "../lib/smsTracker";
import { monthlyCashFlow } from "../lib/finance";
import { resetCachedSecureLedgerKeyForTests } from "../lib/secureLedgerStorage";
import { useFinanceStore } from "../lib/store";
import { processCapturedFinanceMessages, updateSmsAutoImportPreferences } from "../lib/smsAutoSync";
import * as notificationCapture from "../lib/financeNotificationCapture";

describe("FinanceOS 2.0 SMS Auto-Sync Engine", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    resetCachedSecureLedgerKeyForTests();
    await clearSmsSyncDiagnostics();
    await saveSmsSenderRules({
      trustedSenders: [],
      blockedSenders: [],
      requireVerifiedSenderForAutoSync: true,
    });
    useFinanceStore.setState({
      accounts: [
        {
          id: "acc-hdfc",
          name: "HDFC Savings **4821",
          institution: "HDFC Bank",
          type: "bank",
          balance: 50000,
          connected: false,
        },
        {
          id: "acc-sbi",
          name: "SBI Salary **1920",
          institution: "State Bank of India",
          type: "bank",
          balance: 80000,
          connected: false,
        },
        {
          id: "acc-cc",
          name: "HDFC Regalia **9012",
          institution: "HDFC Bank",
          type: "credit_card",
          balance: -3249,
          connected: false,
        },
      ],
      transactions: [],
    });
  });

  it("verifies known DLT bank senders, personal numbers, trusted rules, and blocked rules", async () => {
    const hdfc = verifySmsSender("AD-HDFCBK", { sourceType: "sms" });
    expect(hdfc.trusted).toBe(true);
    expect(hdfc.trustLevel).toBe("trusted_bank");
    expect(hdfc.dltEntityCode).toBe("HDFCBK");

    const personal = verifySmsSender("+919876543210", { sourceType: "sms" });
    expect(personal.trusted).toBe(false);
    expect(personal.trustLevel).toBe("unverified");

    await addTrustedSmsSender("CUSTOMBK");
    const custom = verifySmsSender("VM-CUSTOMBK", { sourceType: "sms" });
    expect(custom.trusted).toBe(true);
    expect(custom.trustLevel).toBe("user_trusted");

    await addBlockedSmsSender("AD-HDFCBK");
    const blocked = verifySmsSender("AD-HDFCBK", { sourceType: "sms" });
    expect(blocked.blocked).toBe(true);
    expect(blocked.trusted).toBe(false);
  });

  it("classifies debit, credit, upi, card, atm, transfer, refund, reversal, failed, pending, balance_only, otp, and promotional accurately", () => {
    expect(classifySmsMessage("Rs 650 debited from A/c **4821 to SWIGGY via UPI. Ref 4291802912.", "AD-HDFCBK")).toBe("upi");
    expect(classifySmsMessage("Your A/c **1920 credited by INR 1,45,000.00 by Salary Payroll.", "VK-SBIINB")).toBe("credit");
    expect(classifySmsMessage("Rs. 500.00 debited from A/c **4821 for merchant fee.", "AD-HDFCBK")).toBe("debit");
    expect(classifySmsMessage("INR 3,249.00 spent on HDFC Credit Card ending 9012 at AMAZON.", "AD-HDFCCC")).toBe("card");
    expect(classifySmsMessage("Rs 2,000 withdrawn at ATM Whitefield using card **4821.", "AD-HDFCBK")).toBe("atm");
    expect(classifySmsMessage("Rs 10,000 transferred via NEFT from A/c **4821.", "AD-HDFCBK")).toBe("bank_transfer");
    expect(classifySmsMessage("Refund of Rs 450 credited to A/c **4821 from SWIGGY.", "AD-HDFCBK")).toBe("refund");
    expect(classifySmsMessage("Rs 650.00 reversed and credited back to A/c **4821. Ref 991122.", "AD-HDFCBK")).toBe("reversal");
    expect(classifySmsMessage("Your UPI payment of Rs 500 to ZOMATO failed due to bank server error.", "AD-HDFCBK")).toBe("failed");
    expect(classifySmsMessage("Your transfer of Rs 1,200 is pending processing.", "AD-HDFCBK")).toBe("pending");
    expect(classifySmsMessage("Your A/c **4821 available balance as on 21-Oct-26 is Rs 45,200.00.", "AD-HDFCBK")).toBe("balance_only");
    expect(classifySmsMessage("492018 is your OTP for Rs 5,000 txn on HDFC Card. Do not share OTP.", "AD-HDFCBK")).toBe("otp");
    expect(classifySmsMessage("Enjoy 25% discount offer on Swiggy up to Rs 200 using code SAVE25.", "AD-PROMOS")).toBe("promotional");
  });

  it("extracts time, currency, available balance, account tail, and UTR ref accurately", () => {
    const parsed = parseFinancialSMS(
      "Dear Customer, Rs. 650.00 debited from A/C **4821 to SWIGGY on 21-Oct-26 19:42 via UPI. Ref 4291802912. Avail Bal: Rs 45,200.00.",
      "AD-HDFCBK"
    );
    expect(parsed).not.toBeNull();
    expect(parsed?.amount).toBe(650);
    expect(parsed?.currency).toBe("INR");
    expect(parsed?.transactionTime).toBe("19:42");
    expect(parsed?.availableBalance).toBe(45200);
    expect(parsed?.accountTail).toBe("4821");
    expect(parsed?.matchedAccountId).toBe("acc-hdfc");
    expect(parsed?.referenceNo).toBe("4291802912");
    expect(parsed?.messageClass).toBe("upi");
    expect(parsed?.senderVerified).toBe(true);
  });

  it("blocks OTP, promotional, failed, pending, and balance-only alerts from parsing/import", () => {
    const messages = [
      "Your OTP is 839201 for Rs. 4,500 transaction on ICICI Card.",
      "Special Offer! Save up to 30% cashback awaits on Flipkart using code BIG30.",
      "UPI transaction of Rs 1,200.00 to ZOMATO failed. Amount not debited.",
      "Payment of Rs 999.00 is pending confirmation from beneficiary bank.",
      "HDFC Bank: Available balance in A/c **4821 is Rs. 45,200.00.",
    ];
    for (const msg of messages) {
      expect(parseFinancialSMS(msg, "AD-HDFCBK")).toBeNull();
    }
  });

  it("never automatically counts a reversal as a new income source", async () => {
    const reversalInspection = inspectSmsMessage(
      "Your UPI txn of Rs. 650.00 has been reversed and credited back to A/c **4821. Ref 88776655.",
      "AD-HDFCBK",
      { id: "cap-rev-1", postedAt: Date.now(), packageName: "android.sms" },
      { sourceType: "sms" }
    );

    expect(reversalInspection.messageClass).toBe("reversal");
    expect(reversalInspection.autoImportEligible).toBe(false);
    expect(reversalInspection.parsed?.isReversal).toBe(true);
    expect(reversalInspection.parsed?.transactionType).toBe("refund");

    // Even if manually reviewed and saved, monthlyCashFlow must not treat a reversal as earned income
    const res = await importParsedSMSAlert(reversalInspection.parsed!);
    expect(res.success).toBe(true);
    const saved = useFinanceStore.getState().transactions[0];
    expect(saved.type).toBe("refund");
    expect(saved.category).toBe("Reversal");

    const flow = monthlyCashFlow([saved], new Date(saved.date));
    expect(flow.income).toBe(0);
  });

  it("prevents duplicate imports by reference ID while allowing two distinct same-amount purchases on the same day", async () => {
    const first = parseFinancialSMS(
      "Rs. 50.00 debited from A/c **4821 to CHAI POINT on 21-Oct-26 09:15 via UPI. Ref 1111222233.",
      "AD-HDFCBK"
    );
    const duplicate = parseFinancialSMS(
      "Rs. 50.00 debited from A/c **4821 to CHAI POINT on 21-Oct-26 09:15 via UPI. Ref 1111222233. Avail Bal: Rs 49,950.00.",
      "AD-HDFCBK"
    );
    const secondCoffee = parseFinancialSMS(
      "Rs. 50.00 debited from A/c **4821 to BLUE TOKAI on 21-Oct-26 17:30 via UPI. Ref 9999888877.",
      "AD-HDFCBK"
    );

    expect(first && duplicate && secondCoffee).toBeTruthy();
    const res1 = await importParsedSMSAlert(first!);
    const resDup = await importParsedSMSAlert(duplicate!);
    const res2 = await importParsedSMSAlert(secondCoffee!);

    expect(res1.isDuplicate).toBe(false);
    expect(resDup.isDuplicate).toBe(true);
    expect(res2.isDuplicate).toBe(false);
    expect(useFinanceStore.getState().transactions.length).toBe(2);
  });

  it("handles credit card bill payments and self-transfers between owned accounts without double-counting", () => {
    const cardBill = parseFinancialSMS(
      "Rs. 3,249.00 debited from A/c **4821 towards Credit Card bill payment on 25-Oct-26. Ref CCB9012.",
      "AD-HDFCBK"
    );
    expect(cardBill?.isCardBillPayment).toBe(true);
    expect(cardBill?.transactionType).toBe("transfer");
    expect(cardBill?.destinationAccountId).toBe("acc-cc");

    const selfTransfer = parseFinancialSMS(
      "Rs. 10,000.00 debited from A/c **4821 and credited to A/c **1920 via NEFT on 26-Oct-26. Ref ST10000.",
      "AD-HDFCBK"
    );
    expect(selfTransfer?.isSelfTransfer).toBe(true);
    expect(selfTransfer?.transactionType).toBe("transfer");
    expect(selfTransfer?.matchedAccountId).toBe("acc-hdfc");
    expect(selfTransfer?.destinationAccountId).toBe("acc-sbi");
  });

  it("logs diagnostics and holds unverified/reversal messages during auto-sync", async () => {
    const now = Date.now();
    await updateSmsAutoImportPreferences({ enabled: true, defaultAccountId: "acc-hdfc" });

    const getSpy = jest.spyOn(notificationCapture, "getCapturedFinanceNotifications").mockResolvedValue([
      {
        id: "n-1",
        packageName: "android.sms",
        title: "AD-HDFCBK",
        text: "Rs. 420.00 debited from A/c **4821 to SWIGGY on 21-Oct-26 20:10 via UPI. Ref 7711223344.",
        postedAt: now + 1000,
      },
      {
        id: "n-2",
        packageName: "android.sms",
        title: "+919988776655",
        text: "Rs. 900.00 debited from A/c **4821 to UNKNOWN via UPI.",
        postedAt: now + 2000,
      },
      {
        id: "n-3",
        packageName: "android.sms",
        title: "AD-HDFCBK",
        text: "Rs. 420.00 reversed and credited back to A/c **4821. Ref REV771122.",
        postedAt: now + 3000,
      },
    ]);
    const removeSpy = jest.spyOn(notificationCapture, "removeCapturedFinanceNotifications").mockResolvedValue(true);

    const count = await processCapturedFinanceMessages("auto");
    expect(count).toBe(1);
    expect(removeSpy).toHaveBeenCalledWith(["n-1"]);

    const snapshot = await getSmsSyncDiagnosticsSnapshot();
    expect(snapshot.logs.length).toBeGreaterThan(0);
    expect(snapshot.logs[0].importedCount).toBe(1);
    expect(snapshot.logs[0].heldForReviewCount).toBe(2);
    expect(snapshot.failedMessages.length).toBeGreaterThanOrEqual(2);

    getSpy.mockRestore();
    removeSpy.mockRestore();
  });

  it("parses paid-you credit notification using combined title+body without self-account merchant", () => {
    const inspection = inspectSmsMessage(
      "Transferred to your bank account State Bank of India XXXX8139",
      "Prathamesh Sande paid you ₹55",
      { id: "gpay-credit-1", postedAt: Date.now(), packageName: "com.google.android.apps.nbu.paisa.user" },
      { sourceType: "notification" }
    );

    expect(inspection.accepted).toBe(true);
    expect(inspection.parsed).not.toBeNull();
    expect(inspection.parsed?.type).toBe("income");
    expect(inspection.parsed?.transactionType).toBe("income");
    expect(inspection.parsed?.amount).toBe(55);
    expect(inspection.parsed?.bankName).toBe("State Bank of India");
    expect(inspection.parsed?.merchant.toLowerCase()).not.toContain("your bank account");
    expect(inspection.parsed?.merchant).toContain("Prathamesh Sande");
  });

  it("gives DLT sender header precedence over counterparty UTR codes and keeps honorific names intact", () => {
    const inspection = inspectSmsMessage(
      "Dear UPI user A/C X8139 credited by 200.73 on date 04Dec26 trf from Mr. PRATHAMESH SANDE Refno 633845129012 UTR HDFCH01454816342",
      "JD-SBIPSG-S",
      { id: "sbi-utr-1", postedAt: Date.now(), packageName: "android.sms" },
      { sourceType: "sms" }
    );

    expect(inspection.accepted).toBe(true);
    expect(inspection.parsed?.bankName).toBe("State Bank of India");
    expect(inspection.parsed?.type).toBe("income");
    expect(inspection.parsed?.amount).toBe(200.73);
    expect(inspection.parsed?.accountTail).toBe("8139");
    expect(inspection.parsed?.merchant).toBe("Mr PRATHAMESH SANDE");
  });

  it("keeps debit+credited wallet phrasing as expense and treats inbound transfer-to-your-account as income", () => {
    const walletDebit = inspectSmsMessage(
      "Your Amazon Pay Wallet has been debited for Rs.149.00 on 04-Dec-26 and merchant@okaxis has been credited.",
      "AX-AMZPAY-S",
      undefined,
      { sourceType: "sms" }
    );
    expect(walletDebit.accepted).toBe(true);
    expect(walletDebit.parsed?.type).toBe("expense");
    expect(walletDebit.parsed?.amount).toBe(149);

    const inboundTransfer = inspectSmsMessage(
      "₹120 transferred to your bank account State Bank of India",
      "Google Pay",
      { id: "gpay-credit-2", postedAt: Date.now(), packageName: "com.google.android.apps.nbu.paisa.user" },
      { sourceType: "notification" }
    );
    expect(inboundTransfer.accepted).toBe(true);
    expect(inboundTransfer.parsed?.type).toBe("income");
    expect(inboundTransfer.parsed?.merchant.toLowerCase()).not.toContain("your bank account");

    const autopayMandate = inspectSmsMessage(
      "Your AutoPay mandate for Netflix Rs.649 has been set successfully.",
      "AD-HDFCBK",
      undefined,
      { sourceType: "sms" }
    );
    expect(autopayMandate.accepted).toBe(false);
    expect(autopayMandate.messageClass).toBe("pending");

    const cloudPromo = inspectSmsMessage(
      "You have upgraded to a paid Google Cloud account\n\u034f\u00ad\u200dExplore full access to Google Cloud",
      "Google Cloud",
      { id: "promo-email-1", postedAt: Date.now(), packageName: "com.google.android.gm" },
      { sourceType: "notification" }
    );
    expect(cloudPromo.accepted).toBe(false);
    expect(cloudPromo.messageClass).toBe("promotional");

    const plainBankCredit = inspectSmsMessage(
      "Your A/c XX8139 has been credited with INR 200.73 via NEFT. Ref UTR123456.",
      "JD-SBIPSG-S",
      { id: "sbi-plain-credit", postedAt: Date.now(), packageName: "android.sms" },
      { sourceType: "sms" }
    );
    expect(plainBankCredit.accepted).toBe(true);
    expect(plainBankCredit.parsed?.merchant).toBe("Bank Credit");
    expect(plainBankCredit.parsed?.category).not.toBe("Salary");
  });

  it("classifies ₹25 / 25 rs inbound credits, wallet top-ups, credit nouns, external-sender transfers, and credit-card credits as income", () => {
    const cases: Array<{
      text: string;
      sender: string;
      sourceType: "sms" | "notification";
      expectedMerchant?: string;
      expectedAccountId?: string;
      expectedIsSelfTransfer?: boolean;
      expectedIsCardBillPayment?: boolean;
    }> = [
      {
        text: "Rahul paid ₹25 to you",
        sender: "Google Pay",
        sourceType: "notification",
        expectedMerchant: "Rahul",
      },
      {
        text: "Rahul sent ₹25 to you",
        sender: "PhonePe",
        sourceType: "notification",
        expectedMerchant: "Rahul",
      },
      {
        text: "₹25 paid to your bank account **4821",
        sender: "AD-HDFCBK",
        sourceType: "sms",
        expectedAccountId: "acc-hdfc",
      },
      {
        text: "Payment Received. ₹25 paid by Rahul",
        sender: "Paytm",
        sourceType: "notification",
        expectedMerchant: "Rahul",
      },
      {
        text: "₹25 added to your Paytm Wallet",
        sender: "Paytm",
        sourceType: "notification",
      },
      {
        text: "Credit of Rs 25 in A/c **4821",
        sender: "AD-HDFCBK",
        sourceType: "sms",
        expectedAccountId: "acc-hdfc",
      },
      {
        text: "Cr. Rs 25 in A/c **4821",
        sender: "AD-HDFCBK",
        sourceType: "sms",
        expectedAccountId: "acc-hdfc",
      },
      {
        text: "Credit Alert: Payment of Rs 25.00 to your A/c **4821 completed",
        sender: "AD-HDFCBK",
        sourceType: "sms",
        expectedAccountId: "acc-hdfc",
      },
      {
        text: "25 rupees credited to A/c **4821",
        sender: "AD-HDFCBK",
        sourceType: "sms",
        expectedAccountId: "acc-hdfc",
      },
      {
        text: "A/c **9911 debited Rs 25 and A/c **4821 credited.",
        sender: "AD-HDFCBK",
        sourceType: "sms",
        expectedAccountId: "acc-hdfc",
        expectedIsSelfTransfer: false,
      },
      {
        text: "Payment of Rs 25 credited to your HDFC Credit Card **9012",
        sender: "AD-HDFCBK",
        sourceType: "sms",
        expectedAccountId: "acc-cc",
        expectedIsCardBillPayment: false,
      },
    ];

    for (const c of cases) {
      const inspection = inspectSmsMessage(c.text, c.sender, undefined, {
        sourceType: c.sourceType,
      });
      expect(inspection.accepted).toBe(true);
      expect(inspection.parsed?.amount).toBe(25);
      expect(inspection.parsed?.type).toBe("income");
      expect(inspection.parsed?.transactionType).toBe("income");
      if (c.expectedMerchant) {
        expect(inspection.parsed?.merchant).toContain(c.expectedMerchant);
      }
      if (c.expectedAccountId) {
        expect(inspection.parsed?.matchedAccountId).toBe(c.expectedAccountId);
      }
      if (c.expectedIsSelfTransfer !== undefined) {
        expect(inspection.parsed?.isSelfTransfer).toBe(c.expectedIsSelfTransfer);
        expect(inspection.parsed?.destinationAccountId).toBeUndefined();
      }
      if (c.expectedIsCardBillPayment !== undefined) {
        expect(inspection.parsed?.isCardBillPayment).toBe(c.expectedIsCardBillPayment);
      }
    }

    const normalExpense = inspectSmsMessage("Paid Rs 25 to Zomato via UPI", "AD-HDFCBK", undefined, {
      sourceType: "sms",
    });
    expect(normalExpense.accepted).toBe(true);
    expect(normalExpense.parsed?.type).toBe("expense");

    const merchantCreditedDebit = inspectSmsMessage(
      "ICICI Bank Acct XX4821 debited for Rs 25.00 on 15-Nov-26; SWIGGY credited.",
      "VM-ICICIB",
      undefined,
      { sourceType: "sms" }
    );
    expect(merchantCreditedDebit.accepted).toBe(true);
    expect(merchantCreditedDebit.parsed?.type).toBe("expense");
  });
});
