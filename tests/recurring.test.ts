import {
  materializeDueRules,
  nextOccurrence,
  transactionFromRule
} from "../lib/recurring";

describe("recurring engine",()=>{

  const baseRule={
    id:"rule-1",
    name:"Monthly Rent",
    accountId:"account-1",
    amount:15000,
    type:"expense" as const,
    category:"Rent",
    merchant:"Landlord",
    frequency:"monthly" as const,
    nextRun:"2026-06-01T00:00:00.000Z",
    active:true
  };

  test("advances weekly occurrence",()=>{
    const rule={
      ...baseRule,
      frequency:"weekly" as const
    };

    expect(
      nextOccurrence(
        rule,
        new Date("2026-06-01T00:00:00.000Z")
      )
    ).toBe("2026-06-08T00:00:00.000Z");
  });

  test("advances monthly occurrence",()=>{
    expect(
      nextOccurrence(
        baseRule,
        new Date("2026-06-01T00:00:00.000Z")
      )
    ).toBe("2026-07-01T00:00:00.000Z");
  });

  test("does not materialize future rules",()=>{
    const result=materializeDueRules(
      [baseRule],
      new Date("2026-05-01T00:00:00.000Z")
    );

    expect(result.due).toHaveLength(0);
    expect(result.updated[0].nextRun)
      .toBe(baseRule.nextRun);
  });

  test("materializes one due occurrence",()=>{
    const result=materializeDueRules(
      [baseRule],
      new Date("2026-06-15T00:00:00.000Z")
    );

    expect(result.due).toHaveLength(1);
    expect(result.due[0].nextRun)
      .toBe("2026-06-01T00:00:00.000Z");

    expect(result.updated[0].nextRun)
      .toBe("2026-07-01T00:00:00.000Z");
  });

  test("materializes missed monthly occurrences",()=>{
    const result=materializeDueRules(
      [baseRule],
      new Date("2026-08-23T00:00:00.000Z")
    );

    expect(result.due).toHaveLength(3);

    expect(result.due.map(x=>x.nextRun)).toEqual([
      "2026-06-01T00:00:00.000Z",
      "2026-07-01T00:00:00.000Z",
      "2026-08-01T00:00:00.000Z"
    ]);

    expect(result.updated[0].nextRun)
      .toBe("2026-09-01T00:00:00.000Z");
  });

  test("inactive rules are untouched",()=>{
    const rule={
      ...baseRule,
      active:false
    };

    const result=materializeDueRules(
      [rule],
      new Date("2026-08-23T00:00:00.000Z")
    );

    expect(result.due).toHaveLength(0);
    expect(result.updated[0]).toEqual(rule);
  });

  test("recurring transaction gets UUID-style ID",()=>{
    const tx=transactionFromRule(
      baseRule,
      new Date("2026-08-23T00:00:00.000Z")
    );

    expect(tx.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
    );

    expect(tx.source).toBe("recurring");
    expect(tx.accountId).toBe("account-1");
    expect(tx.amount).toBe(15000);
    expect(tx.type).toBe("expense");
  });

});
