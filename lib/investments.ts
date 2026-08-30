export type Holding={id:string;symbol:string;name:string;quantity:number;averageCost:number;currentPrice:number;assetClass:"equity"|"mutual_fund"|"etf"|"bond"|"gold"|"crypto"|"other";currency:string};

export const investedValue=(h:Holding)=>h.quantity*h.averageCost;
export const marketValue=(h:Holding)=>h.quantity*h.currentPrice;
export const pnl=(h:Holding)=>marketValue(h)-investedValue(h);
export const pnlPct=(h:Holding)=>investedValue(h)?pnl(h)/investedValue(h)*100:0;
export const portfolioSummary=(hs:Holding[])=>hs.reduce((o,h)=>{
 o.invested+=investedValue(h);o.market+=marketValue(h);return o;
},{invested:0,market:0});
