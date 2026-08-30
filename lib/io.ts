import {Transaction} from "./types";
export function transactionsToCSV(ts:Transaction[]){
 const header="id,date,type,amount,category,merchant,accountId,paymentMethod,note,externalId";
 const esc=(v:any)=>`"${String(v??"").replace(/"/g,'""')}"`;
 return [header,...ts.map(t=>[t.id,t.date,t.type,t.amount,t.category,t.merchant,t.accountId,t.paymentMethod,t.note,t.externalId].map(esc).join(","))].join("\n");
}
export function financeBackupJSON(data:any){return JSON.stringify({schemaVersion:2,exportedAt:new Date().toISOString(),...data},null,2);}
export function parseCSVLine(line:string){const out:string[]=[];let cur="",quoted=false;for(let i=0;i<line.length;i++){const c=line[i];if(c==='"'){if(quoted&&line[i+1]==='"'){cur+='"';i++;}else quoted=!quoted;}else if(c===","&&!quoted){out.push(cur);cur="";}else cur+=c;}out.push(cur);return out;}
export function csvToTransactions(csv:string):Partial<Transaction>[]{
 const lines=csv.split(/\r?\n/).filter(Boolean);if(lines.length<2)return [];
 const h=parseCSVLine(lines[0]);return lines.slice(1).map(line=>{const v=parseCSVLine(line),o:any={};h.forEach((k,i)=>o[k]=v[i]||"");o.amount=Number(o.amount||0);return o;});
}
export function validateBackup(data:any){return !!data&&data.schemaVersion>=1&&Array.isArray(data.accounts)&&Array.isArray(data.transactions);}
