import {supabase} from "./supabase";
import {useFinanceStore} from "./store";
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

  console.log("REALTIME START");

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

            console.log(
              "REALTIME BUDGET DELETE",
              row.id
            );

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

          console.log(
            "REALTIME BUDGET UPSERT",
            budget.id,
            budget.category,
            budget.monthlyLimit
          );
        }
      )
    .subscribe((status,error)=>{

      console.log(
        "REALTIME STATUS",
        status,
        error ? {
          message:error.message,
          name:error.name,
          details:error
        } : null
      );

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
          console.warn(
            "REALTIME CHANNEL ERROR — RETRYING",
            error?.message || error
          );

          setRealtimeStatus("connecting");
        }

    });

  return()=>{
    console.log("REALTIME CLEANUP");

    void supabase!.removeChannel(channel)
      .then(result=>{
        console.log(
          "REALTIME REMOVE RESULT",
          result
        );
      })
      .catch(error=>{
        console.error(
          "REALTIME REMOVE FAILED",
          error
        );
      });
  };
}
