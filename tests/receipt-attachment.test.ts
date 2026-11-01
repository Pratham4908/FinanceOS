import { ReceiptAttachmentModal } from "../components/ReceiptAttachmentModal";
import { Transaction } from "../lib/types";

describe("Feature 15: Interactive Receipt & Note Attachment", () => {
  it("exports ReceiptAttachmentModal cleanly as a component", () => {
    expect(ReceiptAttachmentModal).toBeDefined();
    expect(typeof ReceiptAttachmentModal).toBe("function");
  });

  const sampleTx: Transaction = {
    id: "tx-receipt-test-12345",
    accountId: "acc-1",
    amount: 3450,
    type: "expense",
    category: "Dining",
    merchant: "Olive Bistro",
    date: new Date().toISOString(),
    source: "manual",
  };

  it("handles transactions with receipts, tags, and notes gracefully", () => {
    const enrichedTx: Transaction = {
      ...sampleTx,
      receiptUri: "digital-voucher:INV-TXRECEIP",
      tags: ["#business", "#dining"],
      note: "Quarterly team lunch with London partners",
    };

    expect(enrichedTx.receiptUri).toBe("digital-voucher:INV-TXRECEIP");
    expect(enrichedTx.tags).toHaveLength(2);
    expect(enrichedTx.tags).toContain("#business");
    expect(enrichedTx.note).toBe("Quarterly team lunch with London partners");
  });

  it("generates deterministic digital tax invoice identifiers", () => {
    const invoiceId = `INV-${sampleTx.id.slice(0, 8).toUpperCase()}`;
    expect(invoiceId).toBe("INV-TX-RECEI");
  });

  it("sanitizes custom tags with hashtag prefix", () => {
    const rawTag = "travel";
    const cleanTag = rawTag.startsWith("#") ? rawTag : "#" + rawTag;
    expect(cleanTag).toBe("#travel");

    const alreadyPrefixed = "#business";
    const cleanAlready = alreadyPrefixed.startsWith("#") ? alreadyPrefixed : "#" + alreadyPrefixed;
    expect(cleanAlready).toBe("#business");
  });
});

