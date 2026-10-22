import {useFinanceStore} from "../lib/store";

describe("runAutomations recurring idempotency",()=>{

  test("repeated automation runs do not duplicate recurring occurrences",async()=>{

    const store=useFinanceStore.getState();

    const accountId=store.accounts[0]?.id;

    if(!accountId){
      throw new Error("No account available");
    }

    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-08-23T12:00:00.000Z"));

    const before=useFinanceStore.getState();

    const accountBefore=
      before.accounts.find(a=>a.id===accountId)!;

    const transactionsBefore=
      before.transactions.length;

    const rule={
      id:"qa-automation-rent",
      name:"QA Monthly Rent",
      accountId,
      amount:15000,
      type:"expense" as const,
      category:"Rent",
      merchant:"QA Landlord",
      frequency:"monthly" as const,
      nextRun:"2026-06-01T00:00:00.000Z",
      active:true
    };

    /*
     * Install the rule.
     */
    useFinanceStore
      .getState()
      .addRecurring(rule);

    /*
     * The production runner uses the real current date.
     * Therefore temporarily make the rule sufficiently old
     * to guarantee it is due when runAutomations executes.
     */
    useFinanceStore
      .getState()
      .updateRecurring(
        rule.id,
        {
          nextRun:"2026-06-01T00:00:00.000Z"
        }
      );

    /*
     * FIRST AUTOMATION RUN
     */
    await useFinanceStore
      .getState()
      .runAutomations();

    const afterFirst=
      useFinanceStore.getState();

    const firstTransactions=
      afterFirst.transactions.filter(
        t=>
          t.externalId?.startsWith(
            "recurring:qa-automation-rent:"
          )
      );

    /*
     * June, July and August should all be materialized
     * when running on August 23, 2026.
     */
    expect(firstTransactions).toHaveLength(3);

    expect(
      firstTransactions.map(t=>t.date).sort()
    ).toEqual([
      "2026-06-01T00:00:00.000Z",
      "2026-07-01T00:00:00.000Z",
      "2026-08-01T00:00:00.000Z"
    ]);

    expect(
      firstTransactions.map(t=>t.externalId).sort()
    ).toEqual([
      "recurring:qa-automation-rent:2026-06-01T00:00:00.000Z",
      "recurring:qa-automation-rent:2026-07-01T00:00:00.000Z",
      "recurring:qa-automation-rent:2026-08-01T00:00:00.000Z"
    ]);

    const expectedBalance=
      accountBefore.balance-(15000*3);

    const firstAccount=
      afterFirst.accounts.find(
        a=>a.id===accountId
      )!;

    expect(firstAccount.balance)
      .toBe(expectedBalance);

    expect(afterFirst.transactions.length)
      .toBe(transactionsBefore+3);

    /*
     * Rule must advance beyond the last materialized occurrence.
     */
    const firstRule=
      afterFirst.recurring.find(
        r=>r.id===rule.id
      )!;

    expect(firstRule.nextRun)
      .toBe("2026-09-01T00:00:00.000Z");

    /*
     * SECOND AUTOMATION RUN
     *
     * This is the critical idempotency assertion.
     */
    await useFinanceStore
      .getState()
      .runAutomations();

    const afterSecond=
      useFinanceStore.getState();

    const secondTransactions=
      afterSecond.transactions.filter(
        t=>
          t.externalId?.startsWith(
            "recurring:qa-automation-rent:"
          )
      );

    const secondAccount=
      afterSecond.accounts.find(
        a=>a.id===accountId
      )!;

    expect(secondTransactions)
      .toHaveLength(3);

    expect(secondAccount.balance)
      .toBe(expectedBalance);

    expect(afterSecond.transactions.length)
      .toBe(transactionsBefore+3);

    expect(
      new Set(
        secondTransactions.map(t=>t.externalId)
      ).size
    ).toBe(3);

    const secondRule=
      afterSecond.recurring.find(
        r=>r.id===rule.id
      )!;

    expect(secondRule.nextRun)
      .toBe("2026-09-01T00:00:00.000Z");

    jest.useRealTimers();
  });

});
