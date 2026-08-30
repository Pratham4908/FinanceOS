import {describe,it,expect} from "@jest/globals";
import {assertProviderRecordSafe,forbiddenClientSecrets} from "../lib/providerBoundary";
describe("provider boundary",()=>{
 it("accepts safe INR records",()=>expect(assertProviderRecordSafe({externalId:"x",connectionId:"c",accountExternalId:"a",amount:100,currency:"INR",date:"2026-01-01"})).toBe(true));
 it("documents forbidden client secrets",()=>expect(forbiddenClientSecrets).toContain("upiPin"));
});
