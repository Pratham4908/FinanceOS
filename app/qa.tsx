import {useCallback,useState} from "react";
import {
  Platform,
  Pressable,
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
import {useFinanceStore} from "@/lib/store";
import {executeFinanceBackgroundTask} from "@/lib/background";
import {validateBackup} from "@/lib/io";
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

export default function QA(){
  const insets = useSafeAreaInsets();
  const store=useFinanceStore();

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

  const localChecks=[
    ["Local hydration",store.hydrated],
    ["Accounts model",Array.isArray(store.accounts)],
    ["Transactions model",Array.isArray(store.transactions)],
    ["Assets model",Array.isArray(store.assets)],
    ["Liabilities model",Array.isArray(store.liabilities)],
    ["Investment ledger",Array.isArray(store.investmentTransactions)],
    ["Recurring rules",Array.isArray(store.recurring)],
    ["Snapshots",Array.isArray(store.snapshots)],
    [
      "Backup validator",
      validateBackup({
        schemaVersion:2,
        accounts:[],
        transactions:[]
      })
    ]
  ] as [string,boolean][];

  const localPassed=
    localChecks.filter(x=>x[1]).length;

  const runtimePassed=
    health
      ?health.checks.filter(
        x=>x.state==="ok"
      ).length
      :0;

  const total=
    localChecks.length+
    (health?.checks.length||0);

  const passed=
    localPassed+
    runtimePassed;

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
          <Ionicons name="checkbox-outline" size={20} color={colors.primary} />
        </View>
      </View>

      <Text style={s.t}>
        Release QA
      </Text>

      <Text style={s.sub}>
        Combined architecture and runtime checks before shipping.
      </Text>

      <Pressable
        style={[s.btn,busy&&s.disabled]}
        disabled={busy}
        onPress={()=>void run()}
      >

        <Ionicons
          name="rocket-outline"
          size={18}
          color="#fff"
        />

        <Text style={s.btnText}>
          {busy?"Running QA…":"Run release QA"}
        </Text>

      </Pressable>

      <Pressable
        style={s.btn}
        onPress={()=>{
          const current=useFinanceStore.getState();
          const existing=current.transactions.find(
            t=>t.source==="recurring"
          );

          if(!existing){
            console.log(
              "QA RECURRING IDEMPOTENCY: NO RECURRING TRANSACTION"
            );
            return;
          }

          console.log(
            "QA RECURRING IDEMPOTENCY: INJECTING EXISTING TRANSACTION",
            {
              externalId:existing.externalId,
              id:existing.id
            }
          );

          current.addTransaction({
            ...existing,
            id:`qa_duplicate_${Date.now()}`
          });

          const after=useFinanceStore.getState();

          console.log(
            "QA RECURRING IDEMPOTENCY: AFTER",
            {
              totalTransactions:after.transactions.length,
              recurringTransactions:
                after.transactions.filter(
                  t=>t.source==="recurring"
                ).length
            }
          );
        }}
      >
        <Text style={s.btnText}>
          Test recurring idempotency
        </Text>
      </Pressable>

      <Pressable
        style={s.btn}
        onPress={async()=>{
          console.log(
            "QA REAL BACKGROUND EXECUTOR TEST START"
          );

          const result =
            await executeFinanceBackgroundTask();

          console.log(
            "QA REAL BACKGROUND EXECUTOR TEST RESULT",
            result
          );
        }}
      >
        <Text style={s.btnText}>
          Test real recurring catch-up
        </Text>
      </Pressable>


      {health&&(

        <View style={s.summary}>

          <Ionicons
            name={
              health.overall==="ok"
                ?"checkmark-circle"
                :health.overall==="warning"
                  ?"alert-circle"
                  :"close-circle"
            }
            size={34}
            color={colorFor(health.overall)}
          />

          <View style={{flex:1}}>

            <Text
              style={[
                s.summaryTitle,
                {
                  color:
                    colorFor(health.overall)
                }
              ]}
            >
              {health.overall==="ok"
                ?"READY FOR FURTHER QA"
                :health.overall==="warning"
                  ?"QA NEEDS ATTENTION"
                  :"QA BLOCKED"}
            </Text>

            <Text style={s.summaryText}>
              {passed} of {total} checks currently passing
            </Text>

          </View>

        </View>

      )}

      <Text style={s.section}>
        LOCAL ARCHITECTURE
      </Text>

      {localChecks.map(([name,ok])=>(

        <View
          style={s.row}
          key={name}
        >

          <Text style={s.name}>
            {name}
          </Text>

          <Ionicons
            name={
              ok
                ?"checkmark-circle"
                :"close-circle"
            }
            size={20}
            color={
              ok
                ?colors.primary
                :colors.red
            }
          />

        </View>

      ))}

      {health&&(

        <>

          <Text style={s.section}>
            RUNTIME SERVICES
          </Text>

          {health.checks.map(check=>(

            <View
              style={s.row}
              key={`runtime-${check.id}`}
            >

              <View style={{flex:1}}>

                <Text style={s.name}>
                  {check.name}
                </Text>

                <Text style={s.msg}>
                  {check.message}
                </Text>

              </View>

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
          Passing these checks does not constitute a
          production security certification. Perform
          database RLS testing, device testing,
          provider certification and final release
          verification before shipping.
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

  summary:{
    backgroundColor:colors.card,
    borderWidth:1,
    borderColor:colors.border,
    borderRadius:18,
    padding:18,
    flexDirection:"row",
    alignItems:"center",
    gap:12,
    marginBottom:12
  },

  summaryTitle:{
    fontSize:17,
    fontWeight:"900"
  },

  summaryText:{
    fontSize:11,
    color:colors.secondary,
    marginTop:3
  },

  section:{
    fontSize:10,
    fontWeight:"900",
    letterSpacing:1,
    color:colors.secondary,
    marginTop:12,
    marginBottom:7
  },

  row:{
    backgroundColor:colors.card,
    borderWidth:1,
    borderColor:colors.border,
    borderRadius:15,
    padding:15,
    flexDirection:"row",
    alignItems:"center",
    marginBottom:7
  },

  name:{
    flex:1,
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
