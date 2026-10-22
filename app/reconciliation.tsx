import {useState} from "react";
import {
  Alert,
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
import {pullAll} from "@/lib/cloud";
import {reconcileTransactions} from "@/lib/reconcile";
import {normalizeTransaction} from "@/lib/normalize";
import {useFinanceStore} from "@/lib/store";

export default function Reconciliation(){
  const insets = useSafeAreaInsets();

  const {
    transactions,
    syncFromCloud
  }=useFinanceStore();

  const [
    busy,
    setBusy
  ]=useState(false);

  const [
    result,
    setResult
  ]=useState<any>(null);

  const run=async()=>{

    try{

      setBusy(true);

      const cloud=await pullAll();

      if(!cloud){

        Alert.alert(
          "Sign in required",
          "Connect Supabase to reconcile local and cloud records."
        );

        return;
      }

      const cloudTransactions=
        (cloud.transactions||[])
          .map(normalizeTransaction);

      const r=reconcileTransactions(
        transactions,
        cloudTransactions
      );

      console.log(
        "RECONCILIATION MATCH FINGERPRINTS",
        r.duplicates.map((t:any)=>({
          localId:t.id,
          fingerprint:[
            t.accountId||"",
            t.externalId||"",
            Number(t.amount||0).toFixed(2),
            t.type||"",
            t.merchant||"",
            (t.date||"").slice(0,16)
          ].join("|").toLowerCase()
        }))
      );

      console.log("RECONCILIATION COUNTS",{
        local:transactions.length,
        cloud:cloudTransactions.length,
        matching:r.duplicates.length,
        localOnly:r.localOnly.length,
        cloudOnly:r.cloudOnly.length,
        conflicts:r.conflicts.length
      });

      console.log("LOCAL ONLY IDS",
        r.localOnly.map(t=>({
          id:t.id,
          amount:t.amount,
          type:t.type,
          accountId:t.accountId,
          date:t.date,
          externalId:t.externalId
        }))
      );

      console.log("CLOUD ONLY IDS",
        r.cloudOnly.map(t=>({
          id:t.id,
          amount:t.amount,
          type:t.type,
          accountId:t.accountId,
          date:t.date,
          externalId:t.externalId
        }))
      );

      setResult(r);

    }catch(e:any){

      Alert.alert(
        "Reconciliation failed",
        e?.message||
        "Unable to compare local and cloud records."
      );

    }finally{

      setBusy(false);

    }
  };

  const applyCloud=async()=>{

    if(!result)return;

    Alert.alert(
      "Apply cloud records?",
      "This will replace the current local records with the authenticated cloud snapshot.",
      [
        {
          text:"Cancel",
          style:"cancel"
        },
        {
          text:"Apply",
          style:"destructive",
          onPress:async()=>{

            try{

              setBusy(true);

              const cloud=await pullAll();

              if(cloud){

                syncFromCloud(cloud);

                Alert.alert(
                  "Reconciliation complete",
                  "The cloud snapshot has been applied."
                );

              }

            }catch(e:any){

              Alert.alert(
                "Apply failed",
                e?.message||
                "Unable to apply cloud records."
              );

            }finally{

              setBusy(false);

            }

          }
        }
      ]
    );
  };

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
          <Ionicons name="git-compare-outline" size={20} color={colors.primary} />
        </View>
      </View>

      <Text style={s.title}>
        Reconciliation
      </Text>

      <Text style={s.sub}>
        Compare local records with your authenticated cloud copy before applying changes.
      </Text>

      <Pressable
        style={s.primary}
        onPress={run}
        disabled={busy}
      >

        <Ionicons
          name="sync-outline"
          size={19}
          color="#fff"
        />

        <Text style={s.primaryText}>
          {busy
            ?"Checking…"
            :"Run reconciliation"}
        </Text>

      </Pressable>

      {result&&(

        <View style={s.card}>

          <Text style={s.heading}>
            Reconciliation result
          </Text>

          <View style={s.grid}>

            <Stat
              icon="checkmark-circle-outline"
              label="Matching"
              value={result.duplicates.length}
              tone="good"
            />

            <Stat
              icon="add-circle-outline"
              label="Local only"
              value={result.localOnly.length}
              tone="info"
            />

            <Stat
              icon="cloud-outline"
              label="Cloud only"
              value={result.cloudOnly.length}
              tone="info"
            />

            <Stat
              icon="warning-outline"
              label="Conflicts"
              value={result.conflicts.length}
              tone="danger"
            />

          </View>

          <View style={s.divider}/>

          <Text style={s.line}>
            🔁 Duplicate matches: {result.duplicates.length}
          </Text>

          <Text style={s.line}>
            ➕ Local-only records: {result.localOnly.length}
          </Text>

          <Text style={s.line}>
            ☁️ Cloud-only records: {result.cloudOnly.length}
          </Text>

          <Text style={s.line}>
            ⚠️ Conflicting records: {result.conflicts.length}
          </Text>

          <Text style={s.line}>
            📊 Resulting transaction set: {result.transactions.length}
          </Text>

          {(result.localOnly.length>0||
            result.cloudOnly.length>0||
            result.conflicts.length>0)&&(

            <View style={s.warning}>

              <Ionicons
                name="shield-checkmark-outline"
                size={19}
                color={colors.primary}
              />

              <Text style={s.warningText}>
                Differences were found. Nothing has been overwritten automatically.
              </Text>

            </View>

          )}

          <Pressable
            style={s.apply}
            onPress={applyCloud}
            disabled={busy}
          >

            <Text style={s.applyText}>
              Apply cloud snapshot
            </Text>

          </Pressable>

          <Text style={s.note}>
            Applying the cloud snapshot is optional. Review the counts above before proceeding.
          </Text>

        </View>

      )}

      {!result&&(

        <View style={s.empty}>

          <Ionicons
            name="git-compare-outline"
            size={42}
            color={colors.muted}
          />

          <Text style={s.emptyTitle}>
            Ready to reconcile
          </Text>

          <Text style={s.emptyText}>
            Finance OS will compare your local transactions with your authenticated cloud copy without changing anything.
          </Text>

        </View>

      )}

    </ScrollView>
  );
}

function Stat({
  icon,
  label,
  value,
  tone
}:{
  icon:any;
  label:string;
  value:number;
  tone:"good"|"info"|"danger";
}){

  const iconColor=
    tone==="danger"
      ?colors.red
      :colors.primary;

  return(

    <View style={s.stat}>

      <Ionicons
        name={icon}
        size={20}
        color={iconColor}
      />

      <Text style={s.statValue}>
        {value}
      </Text>

      <Text style={s.statLabel}>
        {label}
      </Text>

    </View>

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
    lineHeight:19,
    marginTop:4,
    marginBottom:18
  },

  primary:{
    height:52,
    borderRadius:15,
    backgroundColor:colors.primary,
    alignItems:"center",
    justifyContent:"center",
    flexDirection:"row",
    gap:8
  },

  primaryText:{
    color:"#fff",
    fontWeight:"900"
  },

  card:{
    backgroundColor:colors.card,
    borderWidth:1,
    borderColor:colors.border,
    borderRadius:18,
    padding:18,
    marginTop:15
  },

  heading:{
    fontSize:18,
    fontWeight:"900",
    color:colors.text,
    marginBottom:14
  },

  grid:{
    flexDirection:"row",
    flexWrap:"wrap",
    gap:8
  },

  stat:{
    width:"48%",
    minHeight:95,
    borderRadius:15,
    backgroundColor:colors.background,
    alignItems:"center",
    justifyContent:"center",
    padding:10
  },

  statValue:{
    fontSize:25,
    fontWeight:"900",
    color:colors.text,
    marginTop:4
  },

  statLabel:{
    fontSize:10,
    fontWeight:"800",
    color:colors.secondary,
    marginTop:2
  },

  divider:{
    height:1,
    backgroundColor:colors.border,
    marginVertical:15
  },

  line:{
    fontSize:13,
    color:colors.secondary,
    marginTop:7
  },

  warning:{
    marginTop:16,
    padding:14,
    borderRadius:15,
    backgroundColor:colors.lightBlue,
    flexDirection:"row",
    gap:10,
    alignItems:"center"
  },

  warningText:{
    flex:1,
    fontSize:11,
    lineHeight:16,
    color:colors.deepBlue
  },

  apply:{
    height:48,
    borderRadius:14,
    borderWidth:1,
    borderColor:colors.border,
    alignItems:"center",
    justifyContent:"center",
    marginTop:16
  },

  applyText:{
    color:colors.primary,
    fontWeight:"900"
  },

  note:{
    fontSize:10,
    lineHeight:15,
    color:colors.muted,
    marginTop:10
  },

  empty:{
    backgroundColor:colors.card,
    borderWidth:1,
    borderColor:colors.border,
    borderRadius:18,
    padding:24,
    marginTop:15,
    alignItems:"center"
  },

  emptyTitle:{
    fontSize:17,
    fontWeight:"900",
    color:colors.text,
    marginTop:10
  },

  emptyText:{
    fontSize:12,
    lineHeight:18,
    color:colors.secondary,
    textAlign:"center",
    marginTop:5
  }

});
