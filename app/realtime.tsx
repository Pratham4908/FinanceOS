import {useEffect,useState} from "react";
import {StyleSheet,Text,View} from "react-native";
import {Ionicons} from "@expo/vector-icons";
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
    <View style={s.v}>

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

    </View>
  );
}

const s=StyleSheet.create({
  v:{
    flex:1,
    backgroundColor:colors.background,
    padding:22,
    paddingTop:70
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
    backgroundColor:"#fff",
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
