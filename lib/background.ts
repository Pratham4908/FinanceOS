import { logger } from "./logger";
import {useFinanceStore} from "./store";
import { processCapturedFinanceMessages } from "./smsAutoSync";

export const FINANCE_BACKGROUND_TASK =
  "finance-os-background";

/*
 * Process-level registration state.
 *
 * Expo Router / React startup can cause the root layout to
 * mount more than once during development or startup.
 *
 * Multiple callers must share the same registration promise
 * instead of racing registerTaskAsync().
 */
let financeBackgroundRegistration:
  Promise<boolean> | null = null;

let financeBackgroundRegistered = false;

/*
 * Background execution boundary.
 *
 * IMPORTANT:
 *
 * Background execution cannot rely on the React/Expo UI
 * having already mounted and hydrated the Zustand store.
 *
 * Therefore every background invocation explicitly hydrates
 * local Finance OS state before running automation.
 */
export async function executeFinanceBackgroundTask(){
  try{
    logger.info("FINANCE BACKGROUND EXECUTION START");

    const store=useFinanceStore.getState();

    /*
     * Load persisted Finance OS state first.
     */
    await store.hydrate();

    logger.info("FINANCE BACKGROUND HYDRATED");

    /*
     * Run the canonical automation pipeline.
     *
     * This includes:
     * - daily snapshot
     * - recurring materialization
     * - recurring idempotency
     * - local persistence
     * - cloud upload where available
     */
    await store.runAutomations();

    logger.info("FINANCE BACKGROUND AUTOMATIONS COMPLETE");

    // Captured bank/SMS messages are imported after local ledger hydration.
    // Ambiguous account matches remain queued for review.
    await processCapturedFinanceMessages();

    return true;
  }catch(error){
    logger.error("FINANCE BACKGROUND TASK FAILED");

    return false;
  }
}

/*
 * Define the task once at module scope.
 *
 * Expo TaskManager requires the task definition to be
 * available when the native background task wakes the app.
 */
export function defineFinanceBackgroundTask(){
  try{
    const TaskManager=
      require("expo-task-manager");

    if(
      !TaskManager.isTaskDefined(
        FINANCE_BACKGROUND_TASK
      )
    ){
      TaskManager.defineTask(
        FINANCE_BACKGROUND_TASK,
        async()=>{
          const ok=
            await executeFinanceBackgroundTask();

          return ok;
        }
      );
    }

    return true;
  }catch(error){
    logger.error("FINANCE BACKGROUND TASK DEFINE FAILED");

    return false;
  }
}

/*
 * IMPORTANT:
 *
 * The background worker may start the JavaScript runtime without
 * mounting the React/Expo Router UI first.
 *
 * Therefore the TaskManager definition must exist at module-load
 * time, not only after the root layout effect runs.
 */
defineFinanceBackgroundTask();

export async function registerFinanceBackgroundTask(){

  /*
   * Already registered in this JS process.
   */
  if(financeBackgroundRegistered){
    return true;
  }

  /*
   * Another startup caller is already registering it.
   *
   * Return the SAME promise rather than starting a second
   * native registration request.
   */
  if(financeBackgroundRegistration){
    return financeBackgroundRegistration;
  }

  financeBackgroundRegistration=(async()=>{

    try{
      const BackgroundTask=
        require("expo-background-task");

      const defined=
        defineFinanceBackgroundTask();

      if(!defined){
        return false;
      }

      await BackgroundTask.registerTaskAsync(
        FINANCE_BACKGROUND_TASK,
        {
          minimumInterval:15
        }
      );

      financeBackgroundRegistered=true;

      logger.info("FINANCE BACKGROUND TASK REGISTERED");

      return true;

    }catch(error){

      logger.warn("FINANCE BACKGROUND TASK REGISTRATION FAILED");

      return false;

    }finally{

      /*
       * Keep the completed promise only on success.
       *
       * A failed registration must remain retryable.
       */
      if(!financeBackgroundRegistered){
        financeBackgroundRegistration=null;
      }
    }

  })();

  return financeBackgroundRegistration;
}
