import {Transaction} from "./types";
export function transactionsToCSV(ts:Transaction[]){
 const header="id,date,type,amount,category,merchant,accountId,paymentMethod,note,externalId";
 const esc=(v:any)=>`"${String(v??"").replace(/"/g,'""')}"`;
 return [header,...ts.map(t=>[t.id,t.date,t.type,t.amount,t.category,t.merchant,t.accountId,t.paymentMethod,t.note,t.externalId].map(esc).join(","))].join("\n");
}
export function financeBackupJSON(data:any){return JSON.stringify({schemaVersion:2,exportedAt:new Date().toISOString(),...data},null,2);}
export function parseCSVLine(line:string){const out:string[]=[];let cur="",quoted=false;for(let i=0;i<line.length;i++){const c=line[i];if(c==='"'){if(quoted&&line[i+1]==='"'){cur+='"';i++;}else quoted=!quoted;}else if(c===","&&!quoted){out.push(cur);cur="";}else cur+=c;}out.push(cur);return out;}
export function csvToTransactions(csv:string):Partial<Transaction>[]{
 const cleanCsv=csv.replace(/^\uFEFF/,"");
 const lines=cleanCsv.split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
 if(lines.length<2)return [];
 const headers=parseCSVLine(lines[0]).map(h=>h.trim().toLowerCase());
 const hasRequired=headers.includes("date")&&headers.includes("type")&&headers.includes("amount")&&headers.includes("category");
 if(!hasRequired)return [];

 return lines.slice(1).map(line=>{
  const v=parseCSVLine(line);
  const o:any={};
  headers.forEach((k,i)=>{
   const val=v[i]||"";
   if(k==="amount"){
    o.amount=Number(val)||0;
   }else if(val!==""){
    o[k]=val;
   }
  });
  return o;
 }).filter(t=>Boolean(t.date&&t.type&&t.category));
}

export function validateBackup(data:any):boolean{
 if(!data||typeof data!=="object"||typeof data.schemaVersion!=="number"||data.schemaVersion<1){
  return false;
 }
 if(!Array.isArray(data.accounts)||!Array.isArray(data.transactions)){
  return false;
 }
 for(const a of data.accounts){
  if(!a||typeof a!=="object"||!a.id||!a.type||typeof a.balance!=="number"||!Number.isFinite(a.balance)){
   return false;
  }
 }
 for(const t of data.transactions){
  if(!t||typeof t!=="object"||!t.date||!t.type||typeof t.amount!=="number"||!Number.isFinite(t.amount)||Number.isNaN(new Date(t.date).getTime())){
   return false;
  }
 }
 return true;
}
