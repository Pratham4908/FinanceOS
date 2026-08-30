export type InvestmentTxn={
 id:string;holdingId:string;date:string;type:"buy"|"sell"|"dividend"|"fee";
 quantity:number;price:number;fees:number;note?:string;
};
export function signedCashFlow(t:InvestmentTxn){
 const gross=t.quantity*t.price;
 if(t.type==="buy")return -(gross+t.fees);
 if(t.type==="sell")return gross-t.fees;
 if(t.type==="dividend")return gross-t.fees;
 return -t.fees;
}
export function cashFlowForHolding(txns:InvestmentTxn[],currentQuantity:number,currentPrice:number){
 const flows=txns.map(t=>({date:t.date,amount:signedCashFlow(t)}));
 if(currentQuantity>0)flows.push({date:new Date().toISOString(),amount:currentQuantity*currentPrice});
 return flows;
}
export function validateInvestmentTxn(t:Partial<InvestmentTxn>){
 return !!t.holdingId&&!!t.date&&!!t.type&&Number(t.quantity||0)>=0&&Number(t.price||0)>=0&&Number(t.fees||0)>=0;
}
