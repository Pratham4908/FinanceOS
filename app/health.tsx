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

function colorFor(state:HealthState){
  if(state==="ok")return colors.primary;
  if(state==="warning")return "#D98A00";
  return colors.red;
}

function iconFor(state:HealthState){
  if(state==="ok")return "checkmark-circle";
  if(state==="warning")return "alert-circle";
  return "close-circle";
}

function labelFor(state:HealthState){
  if(state==="ok")return "Healthy";
  if(state==="warning")return "Needs attention";
  return "Action required";
}

export default function Health(){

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
        App Health
      </Text>

      <Text style={s.sub}>
        Overall runtime health of Finance OS.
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
          {busy?"Checking…":"Check app health"}
        </Text>

      </Pressable>

      {!health&&(
        <View style={s.empty}>

          <Ionicons
            name="heart-outline"
            size={38}
            color={colors.primary}
          />

          <Text style={s.emptyTitle}>
            App health ready
          </Text>

          <Text style={s.emptyText}>
            Run the health check to verify the
            application's core runtime services.
          </Text>

        </View>
      )}

      {health&&(

        <>

          <View
            style={[
              s.hero,
              {
                borderColor:
                  colorFor(health.overall)
              }
            ]}
          >

            <Ionicons
              name={
                iconFor(health.overall) as any
              }
              size={38}
              color={colorFor(health.overall)}
            />

            <View style={{flex:1}}>

              <Text
                style={[
                  s.heroTitle,
                  {
                    color:
                      colorFor(health.overall)
                  }
                ]}
              >
                {labelFor(health.overall)}
              </Text>

              <Text style={s.heroText}>
                {health.checks.filter(
                  x=>x.state==="ok"
                ).length}
                {" of "}
                {health.checks.length}
                {" systems healthy"}
              </Text>

            </View>

          </View>

          {health.checks.map(check=>(

            <View
              style={s.row}
              key={check.id}
            >

              <View style={s.icon}>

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

                <Text style={s.msg}>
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
          App Health is a runtime indicator. Production
          release still requires database, security,
          device and provider testing.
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
    padding:22,
    alignItems:"center"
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
    marginTop:6,
    textAlignVertical:"center"
  },

  hero:{
    backgroundColor:"#fff",
    borderWidth:2,
    borderRadius:18,
    padding:18,
    flexDirection:"row",
    alignItems:"center",
    gap:13,
    marginBottom:12
  },

  heroTitle:{
    fontSize:20,
    fontWeight:"900"
  },

  heroText:{
    fontSize:11,
    color:colors.secondary,
    marginTop:3
  },

  row:{
    backgroundColor:"#fff",
    borderRadius:15,
    padding:15,
    flexDirection:"row",
    alignItems:"center",
    marginBottom:8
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
