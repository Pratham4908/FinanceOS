import {useEffect,useState} from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View
} from "react-native";
import {Ionicons} from "@expo/vector-icons";
import {router} from "expo-router";
import {colors} from "@/constants/theme";
import {authenticateFinanceOS} from "@/lib/deviceSecurity";
import {setFinanceOSUnlocked} from "@/lib/session";

export default function Lock(){

  const [busy,setBusy]=useState(true);
  const [error,setError]=useState("");

  const authenticate=async()=>{

    console.log("FINANCE LOCK AUTH START");

    setBusy(true);
    setError("");

    const result=await authenticateFinanceOS();

    console.log(
      "FINANCE LOCK AUTH RESULT",
      result
    );

    if(result.success){

      console.log(
        "FINANCE LOCK SET UNLOCKED"
      );

      setFinanceOSUnlocked(true);

      console.log(
        "FINANCE LOCK NAVIGATING HOME"
      );

      setBusy(false);

      setTimeout(()=>{
        console.log("FINANCE LOCK -> HOME ROUTE");
        router.replace("/(tabs)/home");
      },100);

      return;
    }

    setError(
      result.error||"Authentication failed."
    );

    setBusy(false);

  };

  useEffect(()=>{

    console.log(
      "FINANCE LOCK SCREEN MOUNTED"
    );

    void authenticate();

  },[]);

  return(
    <View style={s.v}>

      <Ionicons
        name={
          busy
            ?"finger-print-outline"
            :"lock-closed"
        }
        size={52}
        color={colors.primary}
      />

      <Text style={s.t}>
        Finance OS is locked
      </Text>

      <Text style={s.p}>
        {busy
          ?"Authenticating securely…"
          :error||"Authentication was not completed."}
      </Text>

      {busy&&(
        <ActivityIndicator
          color={colors.primary}
          style={{marginTop:18}}
        />
      )}

      {!busy&&(
        <Pressable
          style={s.btn}
          onPress={()=>void authenticate()}
        >
          <Ionicons
            name="finger-print-outline"
            size={20}
            color="#fff"
          />

          <Text style={s.btnText}>
            Try again
          </Text>
        </Pressable>
      )}

    </View>
  );
}

const s=StyleSheet.create({

  v:{
    flex:1,
    backgroundColor:colors.background,
    alignItems:"center",
    justifyContent:"center",
    padding:25
  },

  t:{
    fontSize:24,
    fontWeight:"900",
    color:colors.text,
    marginTop:12
  },

  p:{
    fontSize:13,
    color:colors.secondary,
    marginTop:7,
    textAlign:"center",
    maxWidth:330
  },

  btn:{
    marginTop:20,
    height:50,
    paddingHorizontal:24,
    borderRadius:15,
    backgroundColor:colors.primary,
    flexDirection:"row",
    alignItems:"center",
    justifyContent:"center",
    gap:8
  },

  btnText:{
    color:"#fff",
    fontSize:15,
    fontWeight:"800"
  }

});
