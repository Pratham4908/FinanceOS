import {useEffect} from "react";
import {View,Text} from "react-native";
import * as LocalAuthentication from "expo-local-authentication";

export default function AuthTest(){

  useEffect(()=>{
    (async()=>{
      try{

        const hardware =
          await LocalAuthentication.hasHardwareAsync();

        const enrolled =
          await LocalAuthentication.isEnrolledAsync();

        const types =
          await LocalAuthentication.supportedAuthenticationTypesAsync();

        const level =
          await LocalAuthentication.getEnrolledLevelAsync();

        console.log(
          "AUTH TEST DIAGNOSTICS",
          {hardware,enrolled,types,level}
        );

        const result =
          await LocalAuthentication.authenticateAsync({
            promptMessage:"Finance OS Authentication Test",
            cancelLabel:"Cancel",
            disableDeviceFallback:false,
            biometricsSecurityLevel:"weak"
          });

        console.log(
          "AUTH TEST RESULT",
          result
        );

      }catch(error){

        console.error(
          "AUTH TEST EXCEPTION",
          error
        );

      }
    })();
  },[]);

  return(
    <View
      style={{
        flex:1,
        alignItems:"center",
        justifyContent:"center"
      }}
    >
      <Text>Authentication test running…</Text>
    </View>
  );
}
