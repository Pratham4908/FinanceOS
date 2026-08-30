import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY="finance-os-security";

export type SecurityPrefs={
  biometricEnabled:boolean;
  privacyMode:boolean;
  autoLockMinutes:number;
};

const defaults:SecurityPrefs={
  biometricEnabled:false,
  privacyMode:false,
  autoLockMinutes:5
};

export async function getSecurityPrefs():Promise<SecurityPrefs>{
  try{
    const raw=await AsyncStorage.getItem(KEY);
    return raw
      ? {...defaults,...JSON.parse(raw)}
      : defaults;
  }catch{
    return defaults;
  }
}

export async function setSecurityPrefs(
  p:Partial<SecurityPrefs>
){
  const next={
    ...defaults,
    ...await getSecurityPrefs(),
    ...p
  };

  await AsyncStorage.setItem(
    KEY,
    JSON.stringify(next)
  );

  return next;
}

/*
 * Runtime-only authentication state.
 * This is intentionally NOT persisted.
 */
let financeOSUnlocked=false;

export function isFinanceOSUnlocked(){
  return financeOSUnlocked;
}

export function setFinanceOSUnlocked(value:boolean){
  financeOSUnlocked=value;
}
