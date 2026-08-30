import {describe,it,expect} from "@jest/globals";
import {fingerprint,reconcileTransactions} from "../lib/reconcile";
import {budgetStatus} from "../lib/budget";
import {xirr} from "../lib/xirr";
import {csvToTransactions,validateBackup} from "../lib/io";

describe("reconciliation",()=>{
 it("creates stable transaction fingerprints",()=>{
  const a:any={accountId:"a1",amount:100,type:"expense",merchant:"Cafe",date:"2026-01-01T10:00:00Z"};
  expect(fingerprint(a)).toBe(fingerprint({...a}));
 });
 it("removes exact duplicate cloud/local records",()=>{
  const a:any={id:"1",accountId:"a1",amount:100,type:"expense",category:"Food",merchant:"Cafe",date:"2026-01-01T10:00:00Z"};
  const r=reconcileTransactions([a],[{...a,id:"2"}]);
  expect(r.duplicates.length).toBe(1);
  expect(r.transactions.length).toBe(1);
 });
});
describe("budgets",()=>{
 it("marks overspending",()=>{
  const b:any={id:"b",category:"Food",monthlyLimit:1000,rollover:false};
  const ts:any=[{id:"1",accountId:"a",amount:1200,type:"expense",category:"Food",date:new Date().toISOString()}];
  expect(budgetStatus(b,ts).over).toBe(true);
 });
});
describe("xirr",()=>{
 it("returns a positive annualized return for a profitable flow",()=>{
  const r=xirr([{date:"2025-01-01",amount:-1000},{date:"2026-01-01",amount:1100}]);
  expect(r).not.toBeNull(); expect(r as number).toBeGreaterThan(0);
 });
});
describe("data IO",()=>{
 it("parses CSV transactions",()=>{
  const rows=csvToTransactions('id,date,type,amount,category\n1,2026-01-01,expense,250,Food');
  expect(rows[0].amount).toBe(250);
 });
 it("validates a backup shape",()=>{
  expect(validateBackup({schemaVersion:2,accounts:[],transactions:[]})).toBe(true);
 });
});
