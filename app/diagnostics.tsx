import {useCallback,useState} from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View
} from "react-native";
import {Ionicons} from "@expo/vector-icons";
import {colors} from "@/constants/theme";
import {
  runSystemHealth,
  SystemHealth,
  HealthState
} from "@/lib/systemHealth";

function iconFor(state:HealthState){
  if(state==="ok")return "checkmark-circle";
  if(state==="warning")return "alert-circle";
  return "close-circle";
}

function colorFor(state:HealthState){
  if(state==="ok")return colors.primary;
  if(state==="warning")return "#D98A00";
  return colors.red;
}

export default function Diagnostics(){

  const [health,setHealth]=useState<SystemHealth|null>(null);
  const [busy,setBusy]=useState(false);

  const run=useCallback(async()=>{

    setBusy(true);

    try{
      setHealth(await runSystemHealth());
    }finally{
      setBusy(false);
    }

  },[]);

  return(
    <ScrollView
      style={s.v}
      contentContainerStyle={s.c}
    >

      <Text style={s.t}>
        Diagnostics
      </Text>

      <Text style={s.sub}>
        Runtime infrastructure and data-readiness diagnostics.
      </Text>

      <Pressable
        style={[s.btn,busy&&s.disabled]}
        disabled={busy}
        onPress={()=>void run()}
      >
        <Ionicons
          name="pulse-outline"
          size={18}
          color="#fff"
        />

        <Text style={s.btnText}>
          {busy?"Running…":"Run diagnostics"}
        </Text>
      </Pressable>

      {!health&&(
        <View style={s.empty}>
          <Text style={s.emptyTitle}>
            Diagnostics ready
          </Text>

          <Text style={s.emptyText}>
            Run diagnostics to inspect cloud,
            authentication, local storage, sync,
            realtime and security.
          </Text>
        </View>
      )}

      {health&&health.checks.map(check=>(

        <View
          style={s.row}
          key={check.id}
        >

          <View
            style={[
              s.icon,
              {
                backgroundColor:
                  check.state==="ok"
                    ?colors.lightBlue
                    :"#FFF2E8"
              }
            ]}
          >

            <Ionicons
              name={iconFor(check.state) as any}
              size={20}
              color={colorFor(check.state)}
            />

          </View>

          <View style={{flex:1}}>

            <Text style={s.name}>
              {check.name}
            </Text>

            <Text style={s.msg}>
              {check.message}
            </Text>

          </View>

        </View>

      ))}

      <View style={s.note}>

        <Ionicons
          name="information-circle-outline"
          size={18}
          color={colors.primary}
        />

        <Text style={s.noteText}>
          A warning or error identifies a runtime
          condition that should be investigated before
          production release.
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
    paddingTop:58,
    paddingBottom:50
  },

  t:{
    fontSize:30,
    fontWeight:"900",
    color:colors.text
  },

  sub:{
    fontSize:13,
    lineHeight:18,
    color:colors.secondary,
    marginTop:4,
    marginBottom:18
  },

  btn:{
    height:50,
    borderRadius:15,
    backgroundColor:colors.primary,
    flexDirection:"row",
    alignItems:"center",
    justifyContent:"center",
    gap:8,
    marginBottom:12
  },

  disabled:{
    opacity:.55
  },

  btnText:{
    color:"#fff",
    fontWeight:"900"
  },

  empty:{
    backgroundColor:"#fff",
    borderRadius:18,
    padding:20,
    marginTop:2
  },

  emptyTitle:{
    fontSize:17,
    fontWeight:"900",
    color:colors.text
  },

  emptyText:{
    fontSize:12,
    lineHeight:18,
    color:colors.secondary,
    marginTop:5
  },

  row:{
    backgroundColor:"#fff",
    borderRadius:15,
    padding:14,
    flexDirection:"row",
    alignItems:"center",
    marginBottom:8
  },

  icon:{
    width:42,
    height:42,
    borderRadius:13,
    alignItems:"center",
    justifyContent:"center",
    marginRight:12
  },

  name:{
    fontWeight:"800",
    color:colors.text
  },

  msg:{
    fontSize:11,
    lineHeight:16,
    color:colors.secondary,
    marginTop:3
  },

  note:{
    marginTop:10,
    padding:15,
    borderRadius:15,
    backgroundColor:colors.lightBlue,
    flexDirection:"row",
    gap:10
  },

  noteText:{
    flex:1,
    fontSize:11,
    lineHeight:16,
    color:colors.deepBlue
  }

});
