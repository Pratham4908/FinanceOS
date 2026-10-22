import {useEffect,useState} from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import {Ionicons} from "@expo/vector-icons";
import {router} from "expo-router";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {colors} from "@/constants/theme";
import {getRealtimeStatus,RealtimeStatus} from "@/lib/realtimeStatus";
import {supabase} from "@/lib/supabase";

function statusLabel(status:RealtimeStatus){
  if(status==="connected")return "Live updates connected";
  if(status==="connecting")return "Connecting…";
  if(status==="error")return "Realtime error";
  return "Connection closed";
}

export default function Realtime(){
  const insets = useSafeAreaInsets();
  const [status,setStatus]=
    useState<RealtimeStatus>(
      getRealtimeStatus()
    );

  useEffect(()=>{

    const timer=
      setInterval(()=>{
        setStatus(
          getRealtimeStatus()
        );
      },500);

    return()=>{
      clearInterval(timer);
    };

  },[]);

  const connected=
    status==="connected";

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

      <View style={s.topNav}>
        <TouchableOpacity
          style={s.backBtn}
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
        </TouchableOpacity>
        <View style={s.headerIconSmall}>
          <Ionicons name="radio-outline" size={20} color={colors.primary} />
        </View>
      </View>

      <View style={s.icon}>
        <Ionicons
          name="radio-outline"
          size={28}
          color={colors.primary}
        />
      </View>

      <Text style={s.t}>
        Live Sync
      </Text>

      <Text style={s.sub}>
        {supabase
          ?"Transaction/account updates can appear without a full refresh."
          :"Configure Supabase to enable live updates."
        }
      </Text>

      <View style={s.card}>

        <View
          style={[
            s.dot,
            {
              backgroundColor:
                connected
                  ?colors.primary
                  :status==="connecting"
                    ?colors.secondary
                    :colors.red
            }
          ]}
        />

        <Text style={s.status}>
          {statusLabel(status)}
        </Text>

      </View>

      <Text style={s.note}>
        Realtime is intentionally limited to user-owned financial records.
        Provider credentials are never broadcast.
      </Text>

    </ScrollView>
  );
}

const s=StyleSheet.create({
  v:{
    flex:1,
    backgroundColor:colors.background,
  },
  c:{
    padding:22,
    maxWidth:800,
    width:"100%",
    alignSelf:"center",
  },
  topNav:{
    flexDirection:"row",
    alignItems:"center",
    justifyContent:"space-between",
    marginBottom:16,
  },
  backBtn:{
    width:42,
    height:42,
    borderRadius:14,
    backgroundColor:colors.card,
    borderWidth:1,
    borderColor:colors.border,
    alignItems:"center",
    justifyContent:"center",
  },
  headerIconSmall:{
    width:42,
    height:42,
    borderRadius:14,
    backgroundColor:colors.lightBlue,
    alignItems:"center",
    justifyContent:"center",
  },
  icon:{
    width:62,
    height:62,
    borderRadius:20,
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
  sub:{
    fontSize:13,
    lineHeight:19,
    color:colors.secondary,
    marginTop:5
  },
  card:{
    marginTop:20,
    backgroundColor:colors.card,
    borderWidth:1,
    borderColor:colors.border,
    borderRadius:18,
    padding:16,
    flexDirection:"row",
    alignItems:"center"
  },
  dot:{
    width:11,
    height:11,
    borderRadius:6,
    marginRight:10
  },
  status:{
    fontWeight:"800",
    color:colors.text
  },
  note:{
    fontSize:11,
    lineHeight:16,
    color:colors.muted,
    marginTop:16
  }
});
