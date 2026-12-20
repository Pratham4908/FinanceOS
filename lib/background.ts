import { logger } from "./logger";
import { getActiveUserId, setActiveUserId, useFinanceStore } from "./store";
import { processCapturedFinanceMessages } from "./smsAutoSync";
import { supabase } from "./supabase";
import { processSyncQueue } from "./syncEngine";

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

    // Ensure background wakes hydrate the active signed-in user's scoped ledger, not "local"
    let sessionUserId: string | undefined = getActiveUserId() ?? undefined;
    if (supabase) {
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        const sessionResp = await Promise.race([
          supabase.auth.getSession(),
          new Promise<null>((resolve) => {
            timer = setTimeout(() => resolve(null), 5000);
          }),
        ]);
        const uid = sessionResp?.data?.session?.user?.id;
        if (uid) {
          sessionUserId = uid;
          setActiveUserId(uid);
        }
      } catch {
        // Fallback to existing activeUserId scope
      } finally {
        if (timer) clearTimeout(timer);
      }
    }

    /*
     * Load persisted Finance OS state first.
     */
    await store.hydrate(sessionUserId);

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
    await processCapturedFinanceMessages("background");

    // Flush any pending offline changes when network/session permits.
    await processSyncQueue().catch(() => undefined);

    return true;
  }catch(_error){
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

          try {
            const BackgroundTask = require("expo-background-task");
            const BackgroundTaskResult = BackgroundTask?.BackgroundTaskResult;
            if (BackgroundTaskResult) {
              return ok ? BackgroundTaskResult.Success : BackgroundTaskResult.Failed;
            }
          } catch {
            // fallback when running under mocked unit test environment
          }
          return ok;
        }
      );
    }

    return true;
  }catch(_error){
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

    }catch(_error){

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
