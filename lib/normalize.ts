function safeNumber(value:any):number{
 const n=Number(value);
 return Number.isFinite(n)?n:0;
}

export function normalizeAccount(row:any){
 return {...row,id:String(row.id),name:row.name??"",institution:row.institution??"",type:row.type??"bank",balance:safeNumber(row.balance),currency:row.currency??"INR",connected:!!row.connected,lastSyncedAt:row.last_synced_at??row.lastSyncedAt};
}
export function normalizeTransactionTypeValue(rawType: unknown): string {
 const normalized = String(rawType ?? "").trim().toLowerCase();
 if (normalized === "credit" || normalized === "cr" || normalized === "credited") return "income";
 if (normalized === "debit" || normalized === "dr" || normalized === "debited") return "expense";
 return normalized;
}

export function normalizeTransaction(row:any){
 const normalizedType=row?.type==null?row?.type:normalizeTransactionTypeValue(row.type);
 return {...row,id:String(row.id),accountId:row.account_id??row.accountId,amount:Number(row.amount??0),type:normalizedType,category:row.category??"Other",merchant:row.merchant??"",date:row.transaction_date??row.date,note:row.description??row.note,paymentMethod:row.payment_method??row.paymentMethod,source:row.source??"sync",externalId:row.external_id??row.externalId};
}
export function normalizeRecurring(row:any){
 return {...row,id:String(row.id),accountId:row.account_id??row.accountId,amount:Number(row.amount??0),frequency:row.frequency,nextRun:row.next_run??row.nextRun,category:row.category??"Other",merchant:row.merchant??"",note:row.note??row.description};
}
export function normalizeBudget(row:any){
 const rollover=!!row.rollover;
 return {
  ...row,
  id:String(row.id),
  category:row.category??"Other",
  monthlyLimit:safeNumber(row.monthly_limit??row.monthlyLimit),
  rollover,
  unusedAction:row.unused_action??row.unusedAction??(rollover?"carry_over":"none")
 };
}
export function normalizeAsset(row:any){
 return {
  ...row,
  id:String(row.id),
  name:String(row.name??"Asset"),
  type:row.type??"other",
  purchaseValue:safeNumber(row.purchase_value??row.purchaseValue),
  currentValue:safeNumber(row.current_value??row.currentValue),
  purchaseDate:row.purchase_date??row.purchaseDate??undefined
 };
}
export function normalizeLiability(row:any){
 return {
  ...row,
  id:String(row.id),
  name:String(row.name??"Liability"),
  originalAmount:safeNumber(row.original_amount??row.originalAmount),
  outstandingAmount:safeNumber(row.outstanding_amount??row.outstandingAmount)
 };
}
export function normalizeGoal(row:any){
 return {
  ...row,
  id:String(row.id),
  name:String(row.name??"Goal"),
  target:safeNumber(row.target),
  current:safeNumber(row.current),
  deadline:row.deadline??undefined
 };
}
export function normalizeHolding(row:any){
 return {
  ...row,
  id:String(row.id),
  symbol:String(row.symbol??""),
  name:String(row.name??""),
  quantity:safeNumber(row.quantity),
  averageCost:safeNumber(row.average_cost??row.averageCost),
  currentPrice:safeNumber(row.current_price??row.currentPrice),
  assetClass:row.asset_class??row.assetClass??"equity",
  currency:row.currency??"INR"
 };
}
