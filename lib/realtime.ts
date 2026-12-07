import { logger } from "./logger";
import {supabase} from "./supabase";
import {persistCurrentStoreState,useFinanceStore} from "./store";
import {
  normalizeAccount,
  normalizeTransaction
} from "./normalize";
import {
  setRealtimeStatus
} from "./realtimeStatus";

export function subscribeToFinanceChanges(
  onStatus?:(s:"connected"|"closed"|"error")=>void
){

  if(!supabase){
    setRealtimeStatus("disconnected");
    return()=>{};
  }

  setRealtimeStatus("connecting");

  logger.info("REALTIME START");

  const channel=supabase
    .channel("finance-os-private")

    .on(
      "postgres_changes",
      {
        event:"*",
        schema:"public",
        table:"transactions"
      },
      payload=>{

        const state=useFinanceStore.getState();
        const row:any=payload.new||payload.old;

        if(!row?.id)return;

        if(payload.eventType==="DELETE"){

          useFinanceStore.setState({
            transactions:
              state.transactions.filter(
                x=>x.id!==row.id
              )
          });
          void persistCurrentStoreState().catch(()=>{});

          return;
        }

        if(row.user_id){

          const transaction=
            normalizeTransaction(row);

          const existingIndex=
            state.transactions.findIndex(
              x=>x.id===transaction.id
            );

          if(existingIndex>=0){

            const transactions=
              state.transactions.slice();

            transactions[existingIndex]=transaction;

            useFinanceStore.setState({
              transactions
            });

          }else{

            useFinanceStore.setState({
              transactions:[
                transaction,
                ...state.transactions
              ]
            });

          }
          void persistCurrentStoreState().catch(()=>{});

        }
      }
    )

    .on(
      "postgres_changes",
      {
        event:"*",
        schema:"public",
        table:"accounts"
      },
      payload=>{

        const state=useFinanceStore.getState();
        const row:any=payload.new||payload.old;

        if(!row?.id)return;

        if(payload.eventType==="DELETE"){

          useFinanceStore.setState({
            accounts:
              state.accounts.filter(
                x=>x.id!==row.id
              )
          });
          void persistCurrentStoreState().catch(()=>{});

          return;
        }

        if(row.user_id){

          const account=
            normalizeAccount(row);

          useFinanceStore.setState({
            accounts:[
              account,
              ...state.accounts.filter(
                x=>x.id!==account.id
              )
            ]
          });
          void persistCurrentStoreState().catch(()=>{});

        }
      }
    )

      .on(
        "postgres_changes",
        {
          event:"*",
          schema:"public",
          table:"budgets"
        },
        payload=>{
          const state=useFinanceStore.getState();
          const row:any=payload.new||payload.old;

          if(!row?.id)return;

          if(payload.eventType==="DELETE"){

            useFinanceStore.setState({
              budgets:
                state.budgets.filter(
                  x=>x.id!==row.id
                )
            });
            void persistCurrentStoreState().catch(()=>{});

            logger.info("REALTIME BUDGET DELETE");

            return;
          }

          if(!row.user_id)return;

          const budget={
            id:String(row.id),
            category:String(row.category||"Other"),
            monthlyLimit:Number(row.monthly_limit||0),
            rollover:Boolean(row.rollover)
          };

          const existingIndex=
            state.budgets.findIndex(
              x=>x.id===budget.id
            );

          if(existingIndex>=0){

            const budgets=
              state.budgets.slice();

            budgets[existingIndex]=budget;

            useFinanceStore.setState({
              budgets
            });

          }else{

            useFinanceStore.setState({
              budgets:[
                budget,
                ...state.budgets
              ]
            });

          }
          void persistCurrentStoreState().catch(()=>{});

          logger.info("REALTIME BUDGET UPSERT");
        }
      )
    .subscribe((status,error)=>{

      logger.info("REALTIME STATUS");

      if(status==="SUBSCRIBED"){
        setRealtimeStatus("connected");
        onStatus?.("connected");
      }

      else if(status==="CLOSED"){
        setRealtimeStatus("disconnected");
        onStatus?.("closed");
      }

        else if(status==="CHANNEL_ERROR"){
          /*
           * Realtime transport errors can be transient on Android.
           * Supabase may reconnect and emit SUBSCRIBED shortly after.
           * Keep the channel in a connecting state while recovery occurs.
           */
          logger.warn("REALTIME CHANNEL ERROR — RETRYING");

          setRealtimeStatus("connecting");
        }

    });

  return()=>{
    logger.info("REALTIME CLEANUP");

    void supabase!.removeChannel(channel)
      .then(result=>{
        logger.info("REALTIME REMOVE RESULT");
      })
      .catch(error=>{
        logger.error("REALTIME REMOVE FAILED");
      });
  };
}
