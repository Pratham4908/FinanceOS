import {describe,it,expect} from "@jest/globals";
import {
  normalizeAccount,
  normalizeAsset,
  normalizeBudget,
  normalizeGoal,
  normalizeHolding,
  normalizeLiability,
  normalizeRecurring,
  normalizeTransaction,
} from "../lib/normalize";

describe("cloud normalization",()=>{
 it("maps account fields",()=>expect(normalizeAccount({id:1,balance:"1200",last_synced_at:"2026-01-01"})).toMatchObject({id:"1",balance:1200,lastSyncedAt:"2026-01-01"}));
 it("maps transaction fields",()=>expect(normalizeTransaction({id:2,account_id:"a",amount:"250",transaction_date:"2026-01-01",description:"Lunch"})).toMatchObject({id:"2",accountId:"a",amount:250,date:"2026-01-01",note:"Lunch"}));
 it("maps recurring fields",()=>expect(normalizeRecurring({id:3,account_id:"a",amount:"500",next_run:"2026-02-01"})).toMatchObject({id:"3",accountId:"a",amount:500,nextRun:"2026-02-01"}));
 it("maps budget fields",()=>expect(normalizeBudget({id:4,category:"Food",monthly_limit:"6000",rollover:true})).toMatchObject({id:"4",category:"Food",monthlyLimit:6000,rollover:true,unusedAction:"carry_over"}));
 it("maps asset, liability, goal, and holding fields",()=>{
  expect(normalizeAsset({id:5,name:"Gold",purchase_value:"50000",current_value:"75000"})).toMatchObject({id:"5",purchaseValue:50000,currentValue:75000});
  expect(normalizeLiability({id:6,name:"Loan",original_amount:"100000",outstanding_amount:"40000"})).toMatchObject({id:"6",originalAmount:100000,outstandingAmount:40000});
  expect(normalizeGoal({id:7,name:"Emergency",target:"200000",current:"50000"})).toMatchObject({id:"7",target:200000,current:50000});
  expect(normalizeHolding({id:8,symbol:"TCS",name:"TCS",quantity:"10",average_cost:"3500",current_price:"3900",asset_class:"equity"})).toMatchObject({id:"8",averageCost:3500,currentPrice:3900,assetClass:"equity"});
 });
});
