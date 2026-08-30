import {
  Account,
  Transaction
} from "./types";
import {
  ConnectorAccount,
  ConnectorTransaction
} from "./financialConnector";
import {
  ProviderSyncRecord,
  assertProviderRecordSafe
} from "./providerBoundary";

export function mapProviderAccount(
  account:ConnectorAccount
):Account{

  return {
    id:`provider_${account.id}`,
    name:account.name,
    institution:account.institution,
    type:"bank",
    balance:Number(account.balance||0),
    connected:true,
    lastSyncedAt:new Date().toISOString()
  };
}

export function mapProviderTransaction(
  transaction:ConnectorTransaction,
  financeAccountId:string,
  connectionId:string
):Transaction{

  const record:ProviderSyncRecord={
    externalId:String(transaction.externalId),
    connectionId,
    accountExternalId:String(transaction.accountId),
    amount:Number(transaction.amount),
    currency:"INR",
    date:transaction.date,
    merchant:transaction.merchant,
    category:transaction.category
  };

  assertProviderRecordSafe(record);

  const type:Transaction["type"]=
    transaction.type==="income"
      ?"income"
      :transaction.type==="fee"
        ?"fee"
        :"expense";

  return {
    id:`provider_tx_${transaction.externalId}`,
    accountId:financeAccountId,
    amount:Math.abs(Number(transaction.amount)),
    type,
    category:transaction.category||"Other",
    merchant:transaction.merchant||"",
    date:transaction.date,
    source:"sync",
    externalId:String(transaction.externalId)
  };
}

export function findExistingTransaction(
  transactions:Transaction[],
  externalId:string
){

  return transactions.find(
    x=>x.externalId===externalId
  );
}
