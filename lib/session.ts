import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY="finance-os-security";

export type SecurityPrefs={
  privacyMode:boolean;
};

const defaults:SecurityPrefs={
  privacyMode:false
};

export async function getSecurityPrefs():Promise<SecurityPrefs>{
  try{
    const raw=await AsyncStorage.getItem(KEY);
    const saved=raw ? JSON.parse(raw) as Record<string, unknown> : {};
    const prefs={
      privacyMode:saved.privacyMode===true,
    };

    // Also strips biometricEnabled/autoLockMinutes from existing installs.
    if(raw && raw!==JSON.stringify(prefs)){
      await AsyncStorage.setItem(KEY,JSON.stringify(prefs));
    }

    return prefs;
  }catch{
    return defaults;
  }
}

export async function setSecurityPrefs(
  p:Partial<SecurityPrefs>
){
  const current=await getSecurityPrefs();
  const next={
    privacyMode:p.privacyMode ?? current.privacyMode,
  };

  await AsyncStorage.setItem(
    KEY,
    JSON.stringify(next)
  );

  return next;
}
