import {
  ConnectorAccount,
  ConnectorTransaction
} from "./financialConnector";
import {
  mapProviderAccount,
  mapProviderTransaction,
  findExistingTransaction
} from "./providerMapper";
import {useFinanceStore} from "./store";
import {
  saveAccount,
  rememberCloudAccountId
} from "./cloud";

export type ProviderImportResult={
  accountsImported:number;
  accountsUpdated:number;
  transactionsImported:number;
  transactionsSkipped:number;
};

export async function importProviderData(
  connectionId:string,
  providerAccounts:ConnectorAccount[],
  providerTransactions:ConnectorTransaction[]
):Promise<ProviderImportResult>{

  const store=
    useFinanceStore.getState();

  let accountsImported=0;
  let accountsUpdated=0;
  let transactionsImported=0;
  let transactionsSkipped=0;

  const accountMap=
    new Map<string,string>();

  /*
   * Import/update provider accounts through the
   * existing Finance OS store actions.
   */
  for(const providerAccount of providerAccounts){

    const mapped=
      mapProviderAccount(providerAccount);

    const existing=
      store.accounts.find(
        x=>
          x.id===mapped.id ||
          (
            x.name===mapped.name &&
            x.institution===mapped.institution
          )
      );

    if(existing){

      const updated={
        ...existing,
        balance:mapped.balance,
        connected:true,
        lastSyncedAt:mapped.lastSyncedAt
      };

      store.updateAccount(
        existing.id,
        {
          balance:mapped.balance,
          connected:true,
          lastSyncedAt:mapped.lastSyncedAt
        }
      );

      const cloudResult=
        await saveAccount(updated);

      if(!cloudResult){
        throw new Error(
          `Cloud account could not be saved for ${existing.id}`
        );
      }

      rememberCloudAccountId(
        existing.id,
        cloudResult.cloudId
      );

      accountMap.set(
        providerAccount.id,
        existing.id
      );

      accountsUpdated++;

    }else{

      store.addAccount(mapped);

      const cloudResult=
        await saveAccount(mapped);

      if(!cloudResult){
        throw new Error(
          `Cloud account could not be saved for ${mapped.id}`
        );
      }

      rememberCloudAccountId(
        mapped.id,
        cloudResult.cloudId
      );

      accountMap.set(
        providerAccount.id,
        mapped.id
      );

      accountsImported++;
    }
  }

  /*
   * Import transactions.
   *
   * Refresh the store after account operations so
   * subsequent transaction processing sees the
   * current account state.
   */
  const currentTransactions=
    useFinanceStore.getState().transactions;

  for(const providerTransaction of providerTransactions){

    const duplicate=
      findExistingTransaction(
        useFinanceStore.getState().transactions,
        providerTransaction.externalId
      );

    if(duplicate){

      transactionsSkipped++;
      continue;
    }

    const financeAccountId=
      accountMap.get(
        providerTransaction.accountId
      );

    if(!financeAccountId){

      transactionsSkipped++;
      continue;
    }

    const mapped=
      mapProviderTransaction(
        providerTransaction,
        financeAccountId,
        connectionId
      );

    /*
     * addTransaction() already performs:
     * - local state update
     * - account balance update
     * - AsyncStorage persistence
     * - cloud persistence
     */
    store.addTransaction(mapped);

    transactionsImported++;
  }

  void currentTransactions;

  return {
    accountsImported,
    accountsUpdated,
    transactionsImported,
    transactionsSkipped
  };
}
