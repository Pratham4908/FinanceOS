import {useEffect,useState} from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View
} from "react-native";
import {Ionicons} from "@expo/vector-icons";
import {router} from "expo-router";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {colors} from "@/constants/theme";
import {
  getSecurityPrefs,
  setSecurityPrefs
} from "@/lib/session";
import {
  biometricDiagnostics,
  authenticateFinanceOS
} from "@/lib/deviceSecurity";

export default function Security(){
  const insets = useSafeAreaInsets();

  const [prefs,setPrefs]=useState({
    biometricEnabled:false,
    privacyMode:false,
    autoLockMinutes:5
  });

  const [hardware,setHardware]=useState(false);
  const [enrolled,setEnrolled]=useState(false);
  const [credential,setCredential]=useState(false);
  const [diagnostic,setDiagnostic]=useState("");

  useEffect(()=>{

    void getSecurityPrefs().then(setPrefs);

    void biometricDiagnostics().then(r=>{
      setHardware(r.hardware);
      setEnrolled(r.enrolled);
      setCredential(r.level === 1 || r.level === 2 || r.level === 3);
      setDiagnostic(JSON.stringify(r));
    });

  },[]);

  const update=async(patch:any)=>{

    const next=
      await setSecurityPrefs(patch);

    setPrefs(next);
  };

  const toggleBiometric=async(enabled:boolean)=>{

    if(!enabled){

      await update({
        biometricEnabled:false
      });

      return;
    }

    if(!hardware && !credential){

      Alert.alert(
        "Device security unavailable",
        "Set up a fingerprint, face recognition, PIN, pattern, or password in your device security settings first."
      );

      return;
    }

    if(hardware && enrolled){

      const result=
        await authenticateFinanceOS();

      if(!result.success){

        Alert.alert(
          "Authentication required",
          "Finance OS lock was not enabled."
        );

        return;
      }
    }else if(credential){

      Alert.alert(
        "Device lock ready",
        "Your device PIN, pattern, or password will be used to protect Finance OS."
      );
    }

    await update({
      biometricEnabled:true
    });
  };

  return(

    <ScrollView
      style={s.v}
      contentContainerStyle={[
        s.c,
        {
          paddingTop: Math.max(insets.top, Platform.OS === "web" ? 24 : 16) + 12,
          paddingBottom: Math.max(insets.bottom, 20) + 50,
        },
      ]}
    >

      <View style={s.head}>
        <Pressable
          style={s.backBtn}
          hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace("/(tabs)/home");
            }
          }}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </Pressable>
        <View style={s.headerIcon}>
          <Ionicons
            name="shield-checkmark-outline"
            size={24}
            color={colors.primary}
          />
        </View>
      </View>

      <Text style={s.t}>
        Security & Privacy
      </Text>

      <Text style={s.p}>
        Protect your private Finance OS records with device-level security.
      </Text>

      <View style={s.card}>

        <View style={s.cardTop}>

          <View style={s.icon}>
            <Ionicons
              name="finger-print-outline"
              size={21}
              color={colors.primary}
            />
          </View>

          <View style={{flex:1}}>

            <Text style={s.name}>
              Biometric app lock
            </Text>

            <Text style={s.desc}>
              Require device authentication when Finance OS starts.
            </Text>

          </View>

          <Switch
            value={prefs.biometricEnabled}
            onValueChange={toggleBiometric}
          />

        </View>

        <View style={s.status}>

          <View
            style={[
              s.dot,
              {
                backgroundColor:
                  hardware&&enrolled
                    ?colors.primary
                    :colors.red
              }
            ]}
          />

          <Text style={s.statusText}>

            {hardware&&enrolled
              ?"Biometrics ready"
              :credential
              ?"Device PIN / password ready"
              :hardware
                ?"Biometric hardware found — enrollment required"
                :"Biometrics unavailable"}

          </Text>

          <Text style={s.debug}>
            {diagnostic}
          </Text>

        </View>

      </View>

      <View style={s.card}>

        <View style={s.cardTop}>

          <View style={s.icon}>
            <Ionicons
              name="eye-off-outline"
              size={21}
              color={colors.primary}
            />
          </View>

          <View style={{flex:1}}>

            <Text style={s.name}>
              Privacy mode
            </Text>

            <Text style={s.desc}>
              Hide sensitive financial values from normal screens.
            </Text>

          </View>

          <Switch
            value={prefs.privacyMode}
            onValueChange={v=>update({
              privacyMode:v
            })}
          />

        </View>

      </View>

      <View style={s.card}>

        <View style={s.icon}>
          <Ionicons
            name="shield-checkmark-outline"
            size={21}
            color={colors.primary}
          />
        </View>

        <Text style={s.name}>
          Credential safety
        </Text>

        <Text style={s.desc}>
          Finance OS should never store bank passwords,
          UPI PINs, CVVs, or OTPs.
        </Text>

      </View>

    </ScrollView>
  );
}

const s=StyleSheet.create({

  v:{
    flex:1,
    backgroundColor:colors.background
  },

  c:{
    padding:20,
    maxWidth:800,
    width:"100%",
    alignSelf:"center",
  },

  head:{
    flexDirection:"row",
    alignItems:"center",
    gap:14,
    marginBottom:8
  },

  backBtn:{
    width:42,
    height:42,
    borderRadius:14,
    backgroundColor:colors.card,
    borderWidth:1,
    borderColor:colors.border,
    alignItems:"center",
    justifyContent:"center"
  },

  headerIcon:{
    width:48,
    height:48,
    borderRadius:16,
    backgroundColor:colors.lightBlue,
    alignItems:"center",
    justifyContent:"center"
  },

  t:{
    fontSize:30,
    fontWeight:"900",
    color:colors.text,
    marginTop:15
  },

  p:{
    fontSize:13,
    lineHeight:19,
    color:colors.secondary,
    marginTop:5,
    marginBottom:18
  },

  card:{
    backgroundColor:colors.card,
    borderWidth:1,
    borderColor:colors.border,
    borderRadius:18,
    padding:16,
    marginBottom:10
  },

  cardTop:{
    flexDirection:"row",
    alignItems:"center"
  },

  icon:{
    width:42,
    height:42,
    borderRadius:13,
    backgroundColor:colors.lightBlue,
    alignItems:"center",
    justifyContent:"center",
    marginRight:12
  },

  name:{
    fontSize:14,
    fontWeight:"800",
    color:colors.text
  },

  desc:{
    fontSize:11,
    lineHeight:16,
    color:colors.secondary,
    marginTop:4
  },

  status:{
    marginTop:14,
    flexDirection:"row",
    alignItems:"center"
  },

  dot:{
    width:9,
    height:9,
    borderRadius:5,
    marginRight:8
  },

  statusText:{
    fontSize:11,
    fontWeight:"700",
    color:colors.secondary
  },

  debug:{
    fontSize:10,
    lineHeight:14,
    color:colors.muted,
    marginTop:8
  }

});
