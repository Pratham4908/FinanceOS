import AsyncStorage from "@react-native-async-storage/async-storage";
import { getPrivateStorageKey } from "./privateStorage";
const KEY="finance-os-idempotency-v1";
export async function hasSeenExternalId(externalId?:string){
 if(!externalId)return false;
 try{const raw=await AsyncStorage.getItem(getPrivateStorageKey(KEY));const ids:string[]=raw?JSON.parse(raw):[];return ids.includes(externalId)}catch{return false}
}
export async function rememberExternalId(externalId?:string){
 if(!externalId)return;
 try{
  const storageKey=getPrivateStorageKey(KEY);
  const raw=await AsyncStorage.getItem(storageKey);const ids:string[]=raw?JSON.parse(raw):[];
  if(!ids.includes(externalId))await AsyncStorage.setItem(storageKey,JSON.stringify([...ids.slice(-4999),externalId]));
 }catch{}
}
