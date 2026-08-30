import {useFinanceStore} from "../lib/store";
import {transactionFromRule} from "../lib/recurring";

describe("store recurring transaction idempotency",()=>{

  test("same recurring occurrence cannot be applied twice",()=>{

    const store=useFinanceStore.getState();

    const accountId=store.accounts[0]?.id;

    if(!accountId){
      throw new Error("No account available for test");
    }

    const originalAccount=store.accounts.find(
      a=>a.id===accountId
    );

    if(!originalAccount){
      throw new Error("Test account not found");
    }

    const rule={
      id:"test-recurring-rent",
      name:"Test Recurring Rent",
      accountId,
      amount:15000,
      type:"expense" as const,
      category:"Rent",
      merchant:"Test Landlord",
      frequency:"monthly" as const,
      nextRun:"2026-08-01T00:00:00.000Z",
      active:true
    };

    const occurrenceDate=
      new Date("2026-08-01T00:00:00.000Z");

    const tx1=transactionFromRule(
      rule,
      occurrenceDate
    );

    const tx2=transactionFromRule(
      rule,
      occurrenceDate
    );

    /*
     * Different database transaction UUIDs.
     */
    expect(tx1.id).not.toBe(tx2.id);

    /*
     * Same automation identity.
     */
    expect(tx1.externalId)
      .toBe(tx2.externalId);

    const beforeTransactions=
      useFinanceStore.getState().transactions.length;

    const beforeBalance=
      useFinanceStore.getState().accounts
        .find(a=>a.id===accountId)!
        .balance;

    /*
     * FIRST EXECUTION
     */
    useFinanceStore
      .getState()
      .addTransaction(tx1);

    const afterFirst=
      useFinanceStore.getState();

    const firstAccount=
      afterFirst.accounts.find(
        a=>a.id===accountId
      )!;

    expect(
      firstAccount.balance
    ).toBe(
      beforeBalance-15000
    );

    expect(
      afterFirst.transactions.length
    ).toBe(
      beforeTransactions+1
    );

    /*
     * SECOND EXECUTION — SAME OCCURRENCE
     */
    useFinanceStore
      .getState()
      .addTransaction(tx2);

    const afterSecond=
      useFinanceStore.getState();

    const secondAccount=
      afterSecond.accounts.find(
        a=>a.id===accountId
      )!;

    /*
     * Balance must NOT change again.
     */
    expect(
      secondAccount.balance
    ).toBe(
      beforeBalance-15000
    );

    /*
     * Transaction count must NOT increase again.
     */
    expect(
      afterSecond.transactions.length
    ).toBe(
      beforeTransactions+1
    );

    /*
     * Exactly one transaction with this automation identity.
     */
    expect(
      afterSecond.transactions.filter(
        t=>
          t.externalId===tx1.externalId
      )
    ).toHaveLength(1);
  });

});
