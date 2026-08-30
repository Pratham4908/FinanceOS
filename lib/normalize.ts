function safeNumber(value:any):number{
 const n=Number(value);
 return Number.isFinite(n)?n:0;
}

export function normalizeAccount(row:any){
 return {...row,id:String(row.id),name:row.name??"",institution:row.institution??"",type:row.type??"bank",balance:safeNumber(row.balance),currency:row.currency??"INR",connected:!!row.connected,lastSyncedAt:row.last_synced_at??row.lastSyncedAt};
}
export function normalizeTransaction(row:any){
 return {...row,id:String(row.id),accountId:row.account_id??row.accountId,amount:Number(row.amount??0),type:row.type,category:row.category??"Other",merchant:row.merchant??"",date:row.transaction_date??row.date,note:row.description??row.note,paymentMethod:row.payment_method??row.paymentMethod,source:row.source??"sync",externalId:row.external_id??row.externalId};
}
export function normalizeRecurring(row:any){
 return {...row,id:String(row.id),accountId:row.account_id??row.accountId,amount:Number(row.amount??0),frequency:row.frequency,nextRun:row.next_run??row.nextRun,category:row.category??"Other",merchant:row.merchant??"",note:row.note??row.description};
}
