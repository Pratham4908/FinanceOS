export type CashFlow={date:string;amount:number};

function npv(rate:number,flows:Array<{time:number;amount:number}>){
 const first=flows[0].time;
 return flows.reduce((s,f)=>{
   const years=(f.time-first)/(365.25*24*60*60*1000);
   return s+f.amount/Math.pow(1+rate,years);
 },0);
}

export function xirr(flows:CashFlow[]){
 const valid=flows
  .map(f=>({time:new Date(f.date).getTime(),amount:f.amount}))
  .filter(f=>Number.isFinite(f.time)&&Number.isFinite(f.amount)&&f.amount!==0)
  .sort((a,b)=>a.time-b.time);

 if(valid.length<2)return null;
 const hasPositive=valid.some(f=>f.amount>0);
 const hasNegative=valid.some(f=>f.amount<0);
 if(!hasPositive||!hasNegative)return null;
 if(valid[0].time===valid[valid.length-1].time)return null;

 let low=-0.9999,high=10;
 let fLow=npv(low,valid);
 let fHigh=npv(high,valid);

 if(fLow*fHigh>0){
   high=100;
   fHigh=npv(high,valid);
 }
 if(!Number.isFinite(fLow)||!Number.isFinite(fHigh)||fLow*fHigh>0)return null;

 for(let i=0;i<100;i++){
   const mid=(low+high)/2,value=npv(mid,valid);
   if(Math.abs(value)<0.000001)return mid;
   if((value>0)===(fLow>0)){
     low=mid;
     fLow=value;
   }else{
     high=mid;
   }
 }
 return (low+high)/2;
}
