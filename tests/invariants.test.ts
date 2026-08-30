import {describe,it,expect} from "@jest/globals";
import {totalAssets,totalLiabilities,netWorth} from "../lib/finance";

describe("financial invariants",()=>{
  const accounts:any[]=[
    {
      id:"a",
      name:"Bank",
      type:"bank",
      balance:10000
    }
  ];

  const assets:any[]=[
    {
      id:"as",
      name:"Gold",
      type:"gold",
      purchaseValue:5000,
      currentValue:5000
    }
  ];

  const liabilities:any[]=[
    {
      id:"l",
      name:"Loan",
      originalAmount:3000,
      outstandingAmount:3000
    }
  ];

  it("net worth equals assets minus liabilities",()=>{
    expect(netWorth(accounts,assets,liabilities)).toBe(
      totalAssets(accounts,assets)-totalLiabilities(accounts,liabilities)
    );
  });

  it("never produces a different total from its components",()=>{
    expect(totalAssets(accounts,assets)).toBe(15000);
    expect(totalLiabilities(accounts,liabilities)).toBe(3000);
  });
});
