function safeNumber(value:any):number{
 const n=Number(value);
 return Number.isFinite(n)?n:0;
}

export function normalizeAccount(row: any) {
  return {
    ...row,
    id: String(row.id),
    name: row.name ?? "",
    institution: row.institution ?? "",
    accountNumber: row.account_number_last4 ?? row.accountNumber ?? undefined,
    type: row.type ?? "bank",
    balance: safeNumber(row.balance),
    currency: row.currency ?? "INR",
    connected: !!row.connected,
    archived: Boolean(row.archived),
    lastSyncedAt: row.last_synced_at ?? row.lastSyncedAt,
    clientVersion: row.client_version ?? row.clientVersion ?? undefined,
    updatedAt: row.updated_at ?? row.updatedAt ?? undefined,
    isDeleted: Boolean(row.is_deleted ?? row.isDeleted),
    deletedAt: row.deleted_at ?? row.deletedAt ?? undefined,
  };
}
export function normalizeTransactionTypeValue(rawType: unknown): string {
 const normalized = String(rawType ?? "").trim().toLowerCase();
 if (normalized === "credit" || normalized === "cr" || normalized === "credited") return "income";
 if (normalized === "debit" || normalized === "dr" || normalized === "debited") return "expense";
 return normalized;
}

export function normalizeTransaction(row:any){
 const normalizedType=row?.type==null?row?.type:normalizeTransactionTypeValue(row.type);
  return {
    ...row,
    id: String(row.id),
    accountId: row.account_id ?? row.accountId,
    destinationAccountId: row.destination_account_id ?? row.destinationAccountId,
    amount: Math.abs(safeNumber(row.amount)),
    type: normalizedType,
  category:row.category??"Other",
  subcategory:row.subcategory??undefined,
  merchant:row.merchant??"",
  date:row.transaction_date??row.date,
  note:row.note??row.description??undefined,
  receiptUri:row.receipt_uri??row.receiptUri??undefined,
  tags:Array.isArray(row.tags)?row.tags:undefined,
  paymentMethod:row.payment_method??row.paymentMethod,
  source:row.source??"sync",
  externalId:row.external_id??row.externalId,
  clientVersion:row.client_version??row.clientVersion??undefined,
  updatedAt:row.updated_at??row.updatedAt??undefined,
  isDeleted:Boolean(row.is_deleted??row.isDeleted),
  deletedAt:row.deleted_at??row.deletedAt??undefined,
 };
}
export function normalizeRecurring(row: any) {
  const rawAnchor = row.anchor_day ?? row.anchorDay;
  const anchorNum = Number(rawAnchor);
  const anchorDay = Number.isInteger(anchorNum) && anchorNum >= 1 && anchorNum <= 31 ? anchorNum : undefined;
  return {
    ...row,
    id: String(row.id),
    accountId: row.account_id ?? row.accountId,
    amount: Math.abs(safeNumber(row.amount)),
    frequency: row.frequency,
    nextRun: row.next_run ?? row.nextRun,
    category: row.category ?? "Other",
    merchant: row.merchant ?? "",
    note: row.note ?? row.description,
    anchorDay,
    clientVersion: row.client_version ?? row.clientVersion ?? undefined,
    updatedAt: row.updated_at ?? row.updatedAt ?? undefined,
    isDeleted: Boolean(row.is_deleted ?? row.isDeleted),
    deletedAt: row.deleted_at ?? row.deletedAt ?? undefined,
  };
}
export function normalizeBudget(row: any) {
  const rollover = !!row.rollover;
  const rawUnused = row.unused_action ?? row.unusedAction;
  const unusedAction =
    rawUnused === "carry_over" || rawUnused === "transfer_to_savings"
      ? rawUnused
      : rollover
      ? "carry_over"
      : "transfer_to_savings";
  return {
    ...row,
    id: String(row.id),
    category: row.category ?? "Other",
    monthlyLimit: Math.max(0, safeNumber(row.monthly_limit ?? row.monthlyLimit)),
    rollover: unusedAction === "carry_over",
    unusedAction,
    createdAt: row.created_at ?? row.createdAt ?? undefined,
    clientVersion: row.client_version ?? row.clientVersion ?? undefined,
    updatedAt: row.updated_at ?? row.updatedAt ?? undefined,
    isDeleted: Boolean(row.is_deleted ?? row.isDeleted),
    deletedAt: row.deleted_at ?? row.deletedAt ?? undefined,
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
  purchaseDate:row.purchase_date??row.purchaseDate??undefined,
  clientVersion:row.client_version??row.clientVersion??undefined,
  updatedAt:row.updated_at??row.updatedAt??undefined,
  isDeleted:Boolean(row.is_deleted??row.isDeleted),
  deletedAt:row.deleted_at??row.deletedAt??undefined,
 };
}
export function normalizeLiability(row:any){
 return {
  ...row,
  id:String(row.id),
  name:String(row.name??"Liability"),
  originalAmount:safeNumber(row.original_amount??row.originalAmount),
  outstandingAmount:safeNumber(row.outstanding_amount??row.outstandingAmount),
  clientVersion:row.client_version??row.clientVersion??undefined,
  updatedAt:row.updated_at??row.updatedAt??undefined,
  isDeleted:Boolean(row.is_deleted??row.isDeleted),
  deletedAt:row.deleted_at??row.deletedAt??undefined,
 };
}
export function normalizeGoal(row:any){
 return {
  ...row,
  id:String(row.id),
  name:String(row.name??"Goal"),
  target:safeNumber(row.target),
  current:safeNumber(row.current),
  deadline:row.deadline??undefined,
  clientVersion:row.client_version??row.clientVersion??undefined,
  updatedAt:row.updated_at??row.updatedAt??undefined,
  isDeleted:Boolean(row.is_deleted??row.isDeleted),
  deletedAt:row.deleted_at??row.deletedAt??undefined,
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
  currency:row.currency??"INR",
  clientVersion:row.client_version??row.clientVersion??undefined,
  updatedAt:row.updated_at??row.updatedAt??undefined,
  isDeleted:Boolean(row.is_deleted??row.isDeleted),
  deletedAt:row.deleted_at??row.deletedAt??undefined,
 };
}

export function normalizeInvestmentTransaction(row:any){
 return {
  ...row,
  id:String(row.id),
  holdingId:row.holding_id??row.holdingId??"",
  date:row.transaction_date??row.date??new Date().toISOString(),
  type:row.type??"buy",
  quantity:safeNumber(row.quantity),
  price:safeNumber(row.price),
  fees:safeNumber(row.fees),
  note:row.note??undefined,
  clientVersion:row.client_version??row.clientVersion??undefined,
  updatedAt:row.updated_at??row.updatedAt??undefined,
  isDeleted:Boolean(row.is_deleted??row.isDeleted),
  deletedAt:row.deleted_at??row.deletedAt??undefined,
 };
}

export function normalizeFixedDeposit(row:any){
 return {
  ...row,
  id:String(row.id),
  bankName:String(row.bank_name??row.bankName??"Bank"),
  accountNumber:row.account_number_last4??row.accountNumber??undefined,
  depositAmount:safeNumber(row.deposit_amount??row.depositAmount),
  interestRate:safeNumber(row.interest_rate??row.interestRate),
  compoundingFrequency:row.compounding_frequency??row.compoundingFrequency??"quarterly",
  startDate:String(row.start_date??row.startDate??""),
  tenureMonths:safeNumber(row.tenure_months??row.tenureMonths),
  maturityDate:String(row.maturity_date??row.maturityDate??""),
  maturityAmount:safeNumber(row.maturity_amount??row.maturityAmount),
  periodicPayoutAmount:row.periodic_payout_amount!=null?safeNumber(row.periodic_payout_amount):row.periodicPayoutAmount,
  autoRenewal:Boolean(row.auto_renewal??row.autoRenewal),
  payoutOption:row.payout_option??row.payoutOption??"cumulative",
  taxSaver80C:Boolean(row.tax_saver_80c??row.taxSaver80C),
  notes:row.notes??undefined,
  clientVersion:row.client_version??row.clientVersion??undefined,
  updatedAt:row.updated_at??row.updatedAt??undefined,
  isDeleted:Boolean(row.is_deleted??row.isDeleted),
  deletedAt:row.deleted_at??row.deletedAt??undefined,
 };
}

export function normalizeSavingsSweep(row:any){
 return {
  ...row,
  id:String(row.id),
  month:String(row.sweep_month??row.month??""),
  sweptAt:String(row.swept_at??row.sweptAt??new Date().toISOString()),
  totalSwept:safeNumber(row.total_swept??row.totalSwept),
  breakdown:Array.isArray(row.breakdown)?row.breakdown:[],
  destinationAccountId:String(row.destination_account_id??row.destinationAccountId??""),
  clientVersion:row.client_version??row.clientVersion??undefined,
  updatedAt:row.updated_at??row.updatedAt??undefined,
  isDeleted:Boolean(row.is_deleted??row.isDeleted),
  deletedAt:row.deleted_at??row.deletedAt??undefined,
 };
}

export function normalizeDocument(row: any) {
  const resolvedUri = row.storage_path ?? row.fileUri ?? row.uri ?? "";
  return {
    ...row,
    id: String(row.id),
    name: String(row.title ?? row.name ?? "Document"),
    category: String(row.category ?? "General"),
    fileName: String(row.file_name ?? row.fileName ?? row.title ?? row.name ?? "document"),
    fileUri: resolvedUri,
    uri: resolvedUri,
    mimeType: row.mime_type ?? row.mimeType ?? undefined,
    size: row.file_size != null ? safeNumber(row.file_size) : row.size,
    amount: row.amount != null ? safeNumber(row.amount) : row.amount,
    documentDate: row.document_date ?? row.documentDate ?? undefined,
    notes: row.notes ?? undefined,
    createdAt: row.created_at ?? row.createdAt ?? row.addedAt ?? new Date().toISOString(),
    addedAt: row.created_at ?? row.createdAt ?? row.addedAt ?? new Date().toISOString(),
    isDeleted: Boolean(row.is_deleted ?? row.isDeleted),
    deletedAt: row.deleted_at ?? row.deletedAt ?? undefined,
  };
}
