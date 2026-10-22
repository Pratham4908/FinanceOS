import {useCallback,useState} from "react";
import {
  Platform,
  Pressable,
  RefreshControl,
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

function overallLabel(state:HealthState){
  if(state==="ok")return "SYSTEM READY";
  if(state==="warning")return "NEEDS ATTENTION";
  return "ACTION REQUIRED";
}

export default function Status(){
  const insets = useSafeAreaInsets();
  const [health,setHealth]=useState<SystemHealth|null>(null);
  const [busy,setBusy]=useState(false);

  const check=useCallback(async()=>{

    setBusy(true);

    try{
      setHealth(await runSystemHealth());
    }finally{
      setBusy(false);
    }

  },[]);

  return(
    <ScrollView
      style={s.screen}
      contentContainerStyle={[
        s.content,
        {
          paddingTop: Math.max(insets.top, Platform.OS === "web" ? 24 : 16) + 12,
          paddingBottom: Math.max(insets.bottom, 20) + 50,
        },
      ]}
      refreshControl={
        <RefreshControl
          refreshing={busy}
          onRefresh={()=>void check()}
        />
      }>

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
          <Ionicons name="pulse-outline" size={20} color={colors.primary} />
        </View>
      </View>

      <Text style={s.title}>
        System Status
      </Text>

      <Text style={s.sub}>
        Live production-readiness checks for Finance OS.
      </Text>

      


      {!health&&(
        <View style={s.empty}>
          <Ionicons
            name="pulse-outline"
            size={36}
            color={colors.primary}
          />

          <Text style={s.emptyTitle}>
            System check ready
          </Text>

          <Text style={s.emptyText}>
            Run a health check to inspect authentication,
            cloud, local data, sync queue, realtime and security.
          </Text>
        </View>
      )}

      {health&&(

        <>

          <View
            style={[
              s.overall,
              {
                borderColor:
                  colorFor(health.overall)
              }
            ]}
          >

            <Ionicons
              name={iconFor(health.overall) as any}
              size={32}
              color={colorFor(health.overall)}
            />

            <View style={{flex:1}}>
              <Text
                style={[
                  s.overallTitle,
                  {
                    color:
                      colorFor(health.overall)
                  }
                ]}
              >
                {overallLabel(health.overall)}
              </Text>

              <Text style={s.overallText}>
                {health.checks.filter(
                  x=>x.state==="ok"
                ).length}
                {" "}healthy of{" "}
                {health.checks.length} checks
              </Text>
            </View>

          </View>

          {health.checks.map(check=>(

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
                  name={
                    iconFor(check.state) as any
                  }
                  size={20}
                  color={
                    colorFor(check.state)
                  }
                />

              </View>

              <View style={{flex:1}}>

                <Text style={s.name}>
                  {check.name}
                </Text>

                <Text style={s.meta}>
                  {check.message}
                </Text>

              </View>

            </View>

          ))}

        </>
      )}

      <View style={s.note}>

        <Ionicons
          name="shield-checkmark-outline"
          size={18}
          color={colors.primary}
        />

        <Text style={s.noteText}>
          Health checks report runtime readiness only.
          They do not replace database security audits,
          provider certification, device testing or release QA.
        </Text>

      </View>

    </ScrollView>
  );
}

const s=StyleSheet.create({

  screen:{
    flex:1,
    backgroundColor:colors.background
  },

  content:{
    padding:20,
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

  title:{
    fontSize:30,
    fontWeight:"900",
    color:colors.text
  },

  sub:{
    fontSize:13,
    color:colors.secondary,
    marginTop:4,
    marginBottom:18
  },

  refresh:{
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

  refreshText:{
    color:"#fff",
    fontWeight:"900"
  },

  empty:{
    backgroundColor:colors.card,
    borderWidth:1,
    borderColor:colors.border,
    borderRadius:18,
    padding:22,
    alignItems:"center",
    marginTop:2
  },

  emptyTitle:{
    fontSize:18,
    fontWeight:"900",
    color:colors.text,
    marginTop:10
  },

  emptyText:{
    fontSize:12,
    lineHeight:18,
    color:colors.secondary,
    textAlign:"center",
    marginTop:6
  },

  overall:{
    backgroundColor:colors.card,
    borderWidth:1,
    borderColor:colors.border,
    borderRadius:18,
    padding:18,
    flexDirection:"row",
    alignItems:"center",
    gap:13,
    marginBottom:12
  },

  overallTitle:{
    fontSize:18,
    fontWeight:"900"
  },

  overallText:{
    fontSize:11,
    color:colors.secondary,
    marginTop:3
  },

  row:{
    backgroundColor:colors.card,
    borderWidth:1,
    borderColor:colors.border,
    borderRadius:16,
    padding:15,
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

  meta:{
    fontSize:11,
    lineHeight:16,
    color:colors.secondary,
    marginTop:3
  },

  note:{
    marginTop:12,
    padding:15,
    borderRadius:16,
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
