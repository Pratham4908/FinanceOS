import {executeDueRecurring} from "../lib/automation";

describe("recurring automation execution",()=>{

  const rule={
    id:"rule-rent",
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

  test("catch-up creates one transaction per missed occurrence",()=>{

    const result=executeDueRecurring(
      [rule],
      new Date("2026-08-23T00:00:00.000Z")
    );

    expect(result.transactions).toHaveLength(3);

    expect(
      result.transactions.map(t=>t.date)
    ).toEqual([
      "2026-06-01T00:00:00.000Z",
      "2026-07-01T00:00:00.000Z",
      "2026-08-01T00:00:00.000Z"
    ]);

    expect(
      result.transactions.map(t=>t.externalId)
    ).toEqual([
      "recurring:rule-rent:2026-06-01T00:00:00.000Z",
      "recurring:rule-rent:2026-07-01T00:00:00.000Z",
      "recurring:rule-rent:2026-08-01T00:00:00.000Z"
    ]);

    expect(
      new Set(
        result.transactions.map(t=>t.externalId)
      ).size
    ).toBe(3);
  });

  test("future occurrence is not executed",()=>{

    const result=executeDueRecurring(
      [{
        ...rule,
        nextRun:"2026-09-01T00:00:00.000Z"
      }],
      new Date("2026-08-23T00:00:00.000Z")
    );

    expect(result.transactions).toHaveLength(0);

    expect(result.rules[0].nextRun)
      .toBe("2026-09-01T00:00:00.000Z");
  });

});
