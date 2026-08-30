import {
  materializeDueRules,
  transactionFromRule
} from "../lib/recurring";

describe("automation idempotency foundation",()=>{

  const rule={
    id:"rule-rent",
    name:"Monthly Rent",
    accountId:"account-1",
    amount:15000,
    type:"expense" as const,
    category:"Rent",
    merchant:"Landlord",
    frequency:"monthly" as const,
    nextRun:"2026-08-01T00:00:00.000Z",
    active:true
  };

  test("same recurring rule occurrence has a deterministic occurrence date",()=>{
    const result=materializeDueRules(
      [rule],
      new Date("2026-08-23T00:00:00.000Z")
    );

    expect(result.due).toHaveLength(1);

    expect(result.due[0].id)
      .toBe(rule.id);

    expect(result.due[0].nextRun)
      .toBe("2026-08-01T00:00:00.000Z");
  });

  test("recurring transaction has stable occurrence identity",()=>{
    const date=new Date(
      "2026-08-01T00:00:00.000Z"
    );

    const tx1=transactionFromRule(rule,date);
    const tx2=transactionFromRule(rule,date);

    /*
     * Database transaction IDs remain unique UUIDs.
     */
    expect(tx1.id).not.toBe(tx2.id);

    /*
     * Automation identity MUST remain identical.
     */
    expect(tx1.externalId)
      .toBe(tx2.externalId);

    expect(tx1.externalId)
      .toBe(
        "recurring:rule-rent:2026-08-01T00:00:00.000Z"
      );
  });

  test("different occurrences have different identities",()=>{
    const tx1=transactionFromRule(
      rule,
      new Date("2026-08-01T00:00:00.000Z")
    );

    const tx2=transactionFromRule(
      rule,
      new Date("2026-09-01T00:00:00.000Z")
    );

    expect(tx1.externalId)
      .not.toBe(tx2.externalId);
  });

  test("different recurring rules have different identities",()=>{
    const rule2={
      ...rule,
      id:"rule-electricity"
    };

    const date=new Date(
      "2026-08-01T00:00:00.000Z"
    );

    const tx1=transactionFromRule(rule,date);
    const tx2=transactionFromRule(rule2,date);

    expect(tx1.externalId)
      .not.toBe(tx2.externalId);
  });

});
