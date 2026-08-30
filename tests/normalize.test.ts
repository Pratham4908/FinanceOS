import {describe,it,expect} from "@jest/globals";
import {normalizeAccount,normalizeTransaction,normalizeRecurring} from "../lib/normalize";
describe("cloud normalization",()=>{
 it("maps account fields",()=>expect(normalizeAccount({id:1,balance:"1200",last_synced_at:"2026-01-01"})).toMatchObject({id:"1",balance:1200,lastSyncedAt:"2026-01-01"}));
 it("maps transaction fields",()=>expect(normalizeTransaction({id:2,account_id:"a",amount:"250",transaction_date:"2026-01-01",description:"Lunch"})).toMatchObject({id:"2",accountId:"a",amount:250,date:"2026-01-01",note:"Lunch"}));
 it("maps recurring fields",()=>expect(normalizeRecurring({id:3,account_id:"a",amount:"500",next_run:"2026-02-01"})).toMatchObject({id:"3",accountId:"a",amount:500,nextRun:"2026-02-01"}));
});
