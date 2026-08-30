import {NativeModules, Platform} from "react-native";
import * as LocalAuthentication from "expo-local-authentication";

const {FinanceSecurity} = NativeModules;

export type DeviceLockState={
  enabled:boolean;
  lastAuthenticatedAt?:string;
};

export type AuthenticationInfo={
  fingerprint:boolean;
  face:boolean;
  biometric:boolean;
  deviceCredential:boolean;
};

export async function getAuthenticationInfo():Promise<AuthenticationInfo>{

  try{

    const types=
      await LocalAuthentication.supportedAuthenticationTypesAsync();

    const enrolled=
      await LocalAuthentication.isEnrolledAsync();

    const level=
      await LocalAuthentication.getEnrolledLevelAsync();

    return {
      fingerprint:
        enrolled &&
        types.includes(
          LocalAuthentication.AuthenticationType.FINGERPRINT
        ),

      face:
        enrolled &&
        types.includes(
          LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION
        ),

      biometric:
        enrolled && types.length>0,

      deviceCredential:
        level===LocalAuthentication.SecurityLevel.SECRET ||
        level===LocalAuthentication.SecurityLevel.BIOMETRIC_WEAK ||
        level===LocalAuthentication.SecurityLevel.BIOMETRIC_STRONG
    };

  }catch{

    return {
      fingerprint:false,
      face:false,
      biometric:false,
      deviceCredential:false
    };

  }
}

export async function authenticateFinanceOS():Promise<{
  success:boolean;
  error?:string;
}>{

  console.log("FINANCE AUTH START");

  try{

    const hardware =
      await LocalAuthentication.hasHardwareAsync();

    console.log(
      "FINANCE AUTH HARDWARE",
      hardware
    );

    const enrolled =
      await LocalAuthentication.isEnrolledAsync();

    console.log(
      "FINANCE AUTH ENROLLED",
      enrolled
    );

    const types =
      await LocalAuthentication.supportedAuthenticationTypesAsync();

    console.log(
      "FINANCE AUTH TYPES",
      types
    );

    const level =
      await LocalAuthentication.getEnrolledLevelAsync();

    console.log(
      "FINANCE AUTH LEVEL",
      level
    );

    const result =
      await LocalAuthentication.authenticateAsync({
        promptMessage:"Unlock Finance OS",
        cancelLabel:"Cancel",
        disableDeviceFallback:false,
        biometricsSecurityLevel:"weak"
      });

    console.log(
      "FINANCE AUTH RESULT",
      JSON.stringify(result)
    );

    if(result.success){

      return {
        success:true
      };

    }

    return {
      success:false,
      error:String(
        result.error ||
        result.warning ||
        "AUTH_FAILED"
      )
    };

  }catch(error:any){

    console.error(
      "FINANCE AUTH EXCEPTION",
      error
    );

    return {
      success:false,
      error:String(
        error?.message ||
        error ||
        "AUTH_EXCEPTION"
      )
    };

  }
}

export async function biometricAvailability(){

  const info=
    await getAuthenticationInfo();

  return info.biometric;

}

export async function biometricDiagnostics(){

  try{

    const hardware=
      await LocalAuthentication.hasHardwareAsync();

    const enrolled=
      await LocalAuthentication.isEnrolledAsync();

    const types=
      await LocalAuthentication.supportedAuthenticationTypesAsync();

    const level=
      await LocalAuthentication.getEnrolledLevelAsync();

    return {
      hardware,
      enrolled,
      types,
      level
    };

  }catch(error:any){

    return {
      hardware:false,
      enrolled:false,
      types:[],
      level:-1,
      error:String(error?.message||error)
    };

  }
}
