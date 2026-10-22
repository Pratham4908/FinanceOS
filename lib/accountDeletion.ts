import AsyncStorage from "@react-native-async-storage/async-storage";
import {useFinanceStore} from "./store";
import {supabase} from "./supabase";

const DATA_PREFIX="finance-os-data:";
const CONNECTION_PREFIX="finance-os-connections-v1:";
const ENTITY_IDS_PREFIX="finance-os-cloud-entity-ids:";
const IDEMPOTENCY_PREFIX="finance-os-idempotency-v1:";
const LEGACY_IMPORT_PREFIX="finance-os-legacy-imported:";
const LEGACY_OWNER_KEY="finance-os-claimed-by";
const LEGACY_DATA_KEY="finance-os-data";

export async function deleteFinanceAccountAndLocalData(){
  if(!supabase)throw new Error("Account deletion is unavailable because FinanceOS is not connected to its account service.");

  const {data:{session},error:sessionError}=await supabase.auth.getSession();
  if(sessionError)throw sessionError;
  const userId=session?.user.id;
  if(!userId)throw new Error("Sign in again before deleting your account.");

  const {data,error}=await supabase.functions.invoke("delete-account",{body:{}});
  if(error)throw error;
  if(data?.ok!==true)throw new Error(data?.error||"The account service did not confirm deletion.");

  const keys=await AsyncStorage.getAllKeys();
  const legacyClaim=await AsyncStorage.getItem(LEGACY_OWNER_KEY);
  const ownedKeys=keys.filter(key=>
    key===`${DATA_PREFIX}${userId}`||
    key===`${CONNECTION_PREFIX}${userId}`||
    key===`${ENTITY_IDS_PREFIX}${userId}`||
    key===`${LEGACY_IMPORT_PREFIX}${userId}`||
    key.startsWith(`${IDEMPOTENCY_PREFIX}${userId}:`)
  );
  if(legacyClaim===userId)ownedKeys.push(LEGACY_OWNER_KEY,LEGACY_DATA_KEY);
  let localCleanupError:unknown=null;
  try{
    if(ownedKeys.length)await AsyncStorage.multiRemove(ownedKeys);
  }catch(error){
    localCleanupError=error;
  }
  useFinanceStore.getState().clearUserData();

  // The remote account is already deleted. A local sign-out failure must not
  // turn that completed server deletion into a misleading failure message.
  try{
    const {error:signOutError}=await supabase.auth.signOut({scope:"local"});
    if(signOutError&&!localCleanupError)localCleanupError=signOutError;
  }catch(error){
    if(!localCleanupError)localCleanupError=error;
  }
  if(localCleanupError){
    throw new Error("Your cloud account was deleted, but this device could not confirm removal of all local FinanceOS records. Clear FinanceOS app storage before anyone else uses this device.");
  }
}
