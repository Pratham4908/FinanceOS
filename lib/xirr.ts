export type CashFlow={date:string;amount:number};

function npv(rate:number,flows:CashFlow[]){
 const first=new Date(flows[0].date).getTime();
 return flows.reduce((s,f)=>{
   const years=(new Date(f.date).getTime()-first)/(365.25*24*60*60*1000);
   return s+f.amount/Math.pow(1+rate,years);
 },0);
}

export function xirr(flows:CashFlow[]){
 if(flows.length<2)return null;
 let low=-0.9999,high=10;
 for(let i=0;i<100;i++){
   const mid=(low+high)/2, value=npv(mid,flows);
   if(Math.abs(value)<0.000001)return mid;
   if(value>0)low=mid;else high=mid;
 }
 return (low+high)/2;
}
