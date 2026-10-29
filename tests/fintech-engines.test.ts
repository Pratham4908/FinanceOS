import { describe, it, expect } from "@jest/globals";
import { parseBankStatement, classifyIndianNarration } from "../lib/statementParser";
import { parseFinancialSMS, parseMultipleSMS } from "../lib/smsTracker";
import { SUPPORTED_FIPS } from "../lib/accountAggregator";

describe("FinTech Integration Engines", () => {
  it("classifies Indian narrations correctly", () => {
    const swiggy = classifyIndianNarration("UPI/4291829/DR/swiggy@icici/Order123");
    expect(swiggy.cleanMerchant).toBe("Swiggy");
    expect(swiggy.category).toBe("Food");
    expect(swiggy.paymentMethod).toBe("UPI");

    const amazon = classifyIndianNarration("POS 4019281 AMAZON INDIA RETAIL MUMBAI");
    expect(amazon.cleanMerchant).toBe("Amazon India");
    expect(amazon.category).toBe("Shopping");

    const salary = classifyIndianNarration("NEFT CR-CITI001-ACME TECH SALARY OCT 2026");
    expect(salary.cleanMerchant).toBe("Company Payroll");
    expect(salary.category).toBe("Salary");
  });

  it("parses bank statement entries with dates and debit/credit", () => {
    const sampleStatement = `
HDFC Bank Statement
Date, Narration, Withdrawal, Deposit, Balance
15/10/2026, UPI/429102/swiggy@icici, 450.00, 0.00, 184550.00
16/10/2026, Salary Credit NEFT ACME, 0.00, 145000.00, 329550.00
18/10/2026, Amazon India POS 4012, 2499.00, 0.00, 327051.00
    `;

    const parsed = parseBankStatement(sampleStatement);
    expect(parsed.totalTransactions).toBeGreaterThanOrEqual(3);
    expect(parsed.totalCredits).toBe(145000);
    expect(parsed.totalDebits).toBeCloseTo(2949);
    expect(parsed.detectedBank).toBe("HDFC Bank");
  });

  it("parses Indian transactional banking SMS alerts", () => {
    const sms = "Dear Customer, Rs. 650.00 debited from A/C **4821 to SWIGGY on 21-Oct-26 via UPI. Ref 4291802912.";
    const parsed = parseFinancialSMS(sms, "HDFCBK");

    expect(parsed).not.toBeNull();
    expect(parsed?.amount).toBe(650);
    expect(parsed?.type).toBe("expense");
    expect(parsed?.merchant).toBe("Swiggy");
    expect(parsed?.category).toBe("Food");
    expect(parsed?.accountTail).toBe("4821");
    expect(parsed?.paymentMethod).toBe("UPI");
  });

  it("parses multiple SMS messages in batch cleanly", () => {
    const bulk = `Dear Customer, Rs. 650.00 debited from A/C **4821 to SWIGGY on 21-Oct-26 via UPI. Ref 4291802912.
    
Your A/c **1920 credited by INR 1,45,000.00 on 20-Oct-26 by NEFT/ACME GLOBAL TECH CORP. Available Bal: Rs 2,10,400.00.`;
    const list = parseMultipleSMS(bulk);
    expect(list.length).toBe(2);
    expect(list[0].amount).toBe(650);
    expect(list[0].type).toBe("expense");
    expect(list[1].amount).toBe(145000);
    expect(list[1].type).toBe("income");
  });


  it("supports Indian FIPs for Account Aggregator", () => {
    expect(SUPPORTED_FIPS.length).toBeGreaterThanOrEqual(5);
    const names = SUPPORTED_FIPS.map((f) => f.name);
    expect(names).toContain("HDFC Bank");
    expect(names).toContain("State Bank of India");
  });
});
